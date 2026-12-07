import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ============================================================================
// CHAUNCEY VILLAGE WEST NORTHWESTERN AVE BLOCK (Across from WL Public Library)
// Verified directly against March 2026 Google Street View & Maps 3D:
//  1. 201-205 Northwestern Ave — Einstein Bros. Bagels / Evergreen Apts (71497505)
//     3-story symmetric Neo-Traditional Collegiate red-brick mixed-use building,
//     charcoal side-gabled roof, 2 projecting front brick gables, 3 barrel-vaulted
//     louvered dormers, forest-green cornice/fascia & balcony railings, flanking
//     3-story stair bays with stacked circular oculus windows & shingle canopies,
//     full-width Einstein Bros. Bagels ground floor with 2 hipped vestibule canopies,
//     2 golden-yellow/mustard center awnings & raised brick/stone planting beds.
//  2. 135-139 Northwestern Ave — Global Village Apts / Mango Mango Dessert (71497489)
//     3-story mottled red-brown brick building, taupe-brown side-gabled roof,
//     3 front-facing brick gables w/ cast-stone coping + arched gable dormer,
//     3rd-floor arched bays w/ cantilevered concrete balconies & black picket rails,
//     2nd-floor Juliette railings, continuous Mango Mango Dessert ground floor
//     w/ 3 copper gooseneck sconces, flanked by symmetric south & north recessed
//     GLOBAL VILLAGE stairwell connectors w/ maroon arched awnings & circular oculi,
//     plus beige stone retaining planter walls w/ boxwoods & black U-loop bike racks.
//  3. 121 Northwestern Ave — Henni's Hair Shop (116427257)
//     2-story narrow commercial loft w/ front-facing light-gray/tan shingle gable roof
//     & circular gable vent, cream horizontal siding + 2 triple Palladian arched windows
//     w/ under-window ACs, taupe brick 1st floor w/ black-mullioned display window,
//     full-width black fascia awning ("121 Northwestern · henni's hairshop"),
//     red/black/white "the color" pier banner, and cream "henni's" south blade sign.
//
// Performance budget: 3 draw calls total (1 merged finishMaterial static mesh,
// 1 merged emissive glow mesh, 1 single packed 512x512 CanvasTexture sign atlas),
// lazy-registered & distance-culled (+0 MB mobile spawn RAM).
// ============================================================================

export const EINSTEIN_BLDG_ID = 71497505;
export const MANGO_GLOBAL_BLDG_ID = 71497489;
export const HENNIS_BLDG_ID = 116427257;

export const chaunceyNorthwesternIds = [
  EINSTEIN_BLDG_ID,
  MANGO_GLOBAL_BLDG_ID,
  HENNIS_BLDG_ID,
];

export const chaunceyNorthwesternHeights = {
  [EINSTEIN_BLDG_ID]: 14.8,
  [MANGO_GLOBAL_BLDG_ID]: 14.6,
  [HENNIS_BLDG_ID]: 8.8,
};

const P = {
  // Einstein Bros. / 201-205 Northwestern palette
  einsteinBrick: '#8d483a',
  einsteinBrickDeep: '#763b30',
  limestone: '#dcd3c0',
  limestoneLight: '#e7dfd0',
  limestoneShade: '#bfb5a0',
  forestGreen: '#234634',
  forestGreenDark: '#193527',
  charcoalRoof: '#3a3e46',
  charcoalRoofDark: '#2c3037',
  dormerBrown: '#4b3b32',
  mustardAwning: '#d4a62a',
  mustardShadow: '#b4871d',

  // Global Village / Mango Mango (135-139 Northwestern) palette
  mangoBrick: '#864c3e',
  mangoBrickWarm: '#965746',
  mangoBrickDeep: '#6f3d32',
  castStone: '#d5cec0',
  castStoneLight: '#e2dcd0',
  taupeRoof: '#6c635c',
  taupeRoofDark: '#57504a',
  taupeMullion: '#9c9282',
  maroonAwning: '#7c2e2c',
  maroonAwningDark: '#5e201e',
  copperSconce: '#c96f3b',
  cmuTan: '#c5ba9f',

  // Henni's Hair Shop (121 Northwestern) palette
  creamSiding: '#e3d7c3',
  creamTrim: '#eee6d8',
  taupeBrick: '#8e8479',
  taupeBrickDeep: '#786f65',
  lightShingle: '#8d877f',
  lightShingleDark: '#757069',
  acGray: '#b7bcc0',

  // Shared materials
  concrete: '#bab5ab',
  blackMetal: '#1f2328',
  whiteTrim: '#eae6dc',
  glassWarmA: '#546872',
  glassWarmB: '#667475',
  glassCool: '#2c3e49',
  glassShop: '#4a5a60',
  shrubA: '#315732',
  shrubB: '#3f6b3c',
  mulch: '#443528',
  glowWarm: '#ffe1a4',
  glowSoft: '#ffd485',
  glowCopper: '#ffb870',
};

function makeBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(rawGeo, hex, finish = 0) {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (g !== rawGeo) rawGeo.dispose();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const finishes = new Float32Array(count);
    tmpColor.set(hex);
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

  function quad(w, h, x, y, z, hex, finish = 0, ry = 0) {
    if (w <= 0.005 || h <= 0.005) return;
    const g = new T.PlaneGeometry(w, h);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function cyl(rt, rb, h, x, y, z, hex, finish = 0, segs = 10, rx = 0, ry = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function shrub(rx, ry, rz, x, y, z, hex) {
    const g = new T.IcosahedronGeometry(1, 0);
    g.scale(rx, ry, rz);
    g.translate(x, y, z);
    add(g, hex, 0);
  }

  function extrudeRing(ring, y0, h, hex, finish = 0) {
    if (!ring || ring.length < 3 || h <= 0.01) return;
    const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)));
    const g = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    add(g, hex, finish);
  }

  // Triangular prism / gable wedge extruded along local depth d (front face normal +Z before ry)
  function gableSolid(w, h, d, x, yBase, z, hex, finish = 0, ry = 0) {
    const shape = new T.Shape([
      new T.Vector2(-w * 0.5, 0),
      new T.Vector2(w * 0.5, 0),
      new T.Vector2(0, h),
    ]);
    const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d * 0.5);
    if (ry) g.rotateY(ry);
    g.translate(x, yBase, z);
    add(g, hex, finish);
  }

  // Semicircular arch or barrel roof extruded along local depth d
  function archSolid(r, d, x, ySpring, z, hex, finish = 0, ry = 0, segs = 8) {
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI;
      pts.push(new T.Vector2(Math.cos(a) * r, Math.sin(a) * r));
    }
    const shape = new T.Shape(pts);
    const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d * 0.5);
    if (ry) g.rotateY(ry);
    g.translate(x, ySpring, z);
    add(g, hex, finish);
  }

  // Semicircular ring (for arched limestone trim or oculus window surround)
  function ringSolid(rIn, rOut, d, x, yCenter, z, hex, finish = 0, ry = 0, fullCircle = false, segs = 10) {
    const shape = new T.Shape();
    const maxA = fullCircle ? Math.PI * 2 : Math.PI;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * maxA;
      const px = Math.cos(a) * rOut;
      const py = Math.sin(a) * rOut;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    if (fullCircle) {
      const hole = new T.Path();
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const px = Math.cos(a) * rIn;
        const py = Math.sin(a) * rIn;
        if (i === 0) hole.moveTo(px, py);
        else hole.lineTo(px, py);
      }
      shape.holes.push(hole);
    } else {
      for (let i = segs; i >= 0; i--) {
        const a = (i / segs) * Math.PI;
        shape.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
      }
      shape.closePath();
    }
    const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d * 0.5);
    if (ry) g.rotateY(ry);
    g.translate(x, yCenter, z);
    add(g, hex, finish);
  }

  function build(material, name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const g of parts) g.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(merged, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  return { add, box, quad, cyl, shrub, extrudeRing, gableSolid, archSolid, ringSolid, build };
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
    const colors = new Float32Array(count * 3);
    tmpColor.set(hex);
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
    const geo = mergeGeometries(parts, false);
    for (const g of parts) g.dispose();
    parts.length = 0;
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      emissive: '#ffffff',
      emissiveIntensity: 0.25,
      roughness: 0.4,
      metalness: 0.0,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return { mesh, geo, mat };
  }

  return { box, quad, build };
}

// Local frame aligned to an East-facing wall along Northwestern Ave:
//   u: runs SOUTH-to-NORTH or NORTH-to-SOUTH along wall (+u = right when facing the wall from street)
//   out: projects EAST toward Northwestern Ave sidewalk (+out = outward normal)
//   y: vertical height relative to group origin refY
function makeEastWallFrame(m, glow, signQuads, xWall, zCenter, yaw = Math.PI * 0.5) {
  // With yaw = Math.PI / 2:
  //   local +Z (out) -> world +X (East toward Northwestern Ave)
  //   local +X (u)   -> world -Z (North, i.e., to the right when facing west from Northwestern Ave!)
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const toWorld = (u, out) => [xWall + u * c + out * s, zCenter - u * s + out * c];

  return {
    yaw,
    toWorld,
    box(w, h, d, u, y, out, hex, finish = 0, rx = 0, ry = 0, rz = 0) {
      const [wx, wz] = toWorld(u, out);
      m.box(w, h, d, wx, y, wz, hex, finish, yaw + ry, rx, rz);
    },
    quad(w, h, u, y, out, hex, finish = 0) {
      const [wx, wz] = toWorld(u, out);
      m.quad(w, h, wx, y, wz, hex, finish, yaw);
    },
    cyl(rt, rb, h, u, y, out, hex, finish = 0, segs = 10, rx = 0, ry = 0, rz = 0) {
      const [wx, wz] = toWorld(u, out);
      m.cyl(rt, rb, h, wx, y, wz, hex, finish, segs, rx, yaw + ry, rz);
    },
    shrub(rx, ry, rz, u, y, out, hex) {
      const [wx, wz] = toWorld(u, out);
      m.shrub(rx, ry, rz, wx, y, wz, hex);
    },
    gableSolid(w, h, d, u, yBase, out, hex, finish = 0) {
      const [wx, wz] = toWorld(u, out);
      m.gableSolid(w, h, d, wx, yBase, wz, hex, finish, yaw);
    },
    archSolid(r, d, u, ySpring, out, hex, finish = 0, segs = 8) {
      const [wx, wz] = toWorld(u, out);
      m.archSolid(r, d, wx, ySpring, wz, hex, finish, yaw, segs);
    },
    ringSolid(rIn, rOut, d, u, yCenter, out, hex, finish = 0, fullCircle = false, segs = 10) {
      const [wx, wz] = toWorld(u, out);
      m.ringSolid(rIn, rOut, d, wx, yCenter, wz, hex, finish, yaw, fullCircle, segs);
    },
    glowBox(w, h, d, u, y, out, hex) {
      const [wx, wz] = toWorld(u, out);
      glow.box(w, h, d, wx, y, wz, hex, yaw);
    },
    glowQuad(w, h, u, y, out, hex) {
      const [wx, wz] = toWorld(u, out);
      glow.quad(w, h, wx, y, wz, hex, yaw);
    },
    sign(w, h, u, y, out, uvRect, extraYaw = 0) {
      const [wx, wz] = toWorld(u, out);
      signQuads.push({ w, h, x: wx, y, z: wz, ry: yaw + extraYaw, uvRect });
    },
  };
}

// Reusable cantilevered balcony with concrete deck & vertical-picket railing
function addCantileveredBalcony(f, u, yDeck, outBase, width, depth, railColor, deckColor = P.concrete, isJuliette = false) {
  const railH = 1.02;
  const effD = isJuliette ? 0.24 : depth;
  const outCenter = outBase + effD * 0.5;
  if (!isJuliette) {
    // Cantilevered concrete slab + subtle fascia drip edge
    f.box(width, 0.20, effD, u, yDeck, outCenter, deckColor, 4);
    f.box(width + 0.06, 0.06, 0.08, u, yDeck + 0.06, outBase + effD, P.limestoneLight, 3);
  }
  const topY = yDeck + (isJuliette ? 0.08 : 0.10) + railH;
  const botY = yDeck + (isJuliette ? 0.12 : 0.16);
  const frontOut = outBase + effD - 0.04;
  // Front top & bottom rails
  f.box(width, 0.055, 0.055, u, topY, frontOut, railColor, 2);
  f.box(width, 0.045, 0.045, u, botY, frontOut, railColor, 2);
  // Side return rails (only for cantilevered walk-out balconies)
  if (!isJuliette) {
    for (const side of [-1, 1]) {
      const su = u + side * (width * 0.5 - 0.03);
      f.box(0.055, 0.055, effD, su, topY, outCenter, railColor, 2);
      f.box(0.045, 0.045, effD, su, botY, outCenter, railColor, 2);
      // Corner post
      f.box(0.065, railH + 0.06, 0.065, su, (topY + botY) * 0.5, frontOut, railColor, 2);
    }
  }
  // Vertical pickets along front
  const count = Math.max(5, Math.round(width / 0.28));
  for (let i = 0; i <= count; i++) {
    const pu = u - width * 0.5 + (i / count) * width;
    f.box(0.032, railH, 0.032, pu, (topY + botY) * 0.5, frontOut, railColor, 2);
  }
}

// Reusable circular oculus/porthole window with limestone ring & cross mullions
function addOculusWindow(f, u, y, out, radius, ringColor, mullionColor) {
  f.ringSolid(radius, radius + 0.16, 0.14, u, y, out + 0.04, ringColor, 3, true, 12);
  f.cyl(radius, radius, 0.05, u, y, out + 0.02, P.glassWarmA, 5, 12, Math.PI * 0.5, 0, 0);
  f.box(radius * 1.9, 0.055, 0.08, u, y, out + 0.05, mullionColor, 2);
  f.box(0.055, radius * 1.9, 0.08, u, y, out + 0.05, mullionColor, 2);
}

// Reusable rectangular punched window with sill, lintel & mullions
function addWindow(f, u, y, out, w, h, frameColor, sillColor, warm = false, archTop = false) {
  f.box(w + 0.16, h + 0.14, 0.08, u, y, out + 0.02, frameColor, 2);
  f.quad(w, h, u, y, out + 0.068, warm ? P.glassWarmA : P.glassCool, warm ? 5 : 6);
  // Center vertical & mid horizontal muntins
  f.box(0.055, h, 0.05, u, y, out + 0.075, frameColor, 2);
  f.box(w, 0.055, 0.05, u, y + h * 0.06, out + 0.075, frameColor, 2);
  // Limestone sill & lintel
  f.box(w + 0.28, 0.14, 0.22, u, y - h * 0.5 - 0.07, out + 0.08, sillColor, 3);
  if (!archTop) {
    f.box(w + 0.26, 0.18, 0.18, u, y + h * 0.5 + 0.09, out + 0.06, sillColor, 3);
  } else {
    const r = w * 0.5;
    const ySpring = y + h * 0.5;
    f.archSolid(r, 0.06, u, ySpring, out + 0.04, warm ? P.glassWarmB : P.glassCool, warm ? 5 : 6, 8);
    f.ringSolid(r, r + 0.22, 0.14, u, ySpring, out + 0.06, sillColor, 3, false, 8);
    // Keystone at crown of arch
    f.box(0.24, 0.34, 0.20, u, ySpring + r + 0.12, out + 0.08, P.limestoneLight, 3);
    // Radial mullions inside arch
    f.box(0.05, r, 0.06, u, ySpring + r * 0.5, out + 0.075, frameColor, 2);
  }
}

// Reusable sloped fabric awning
function addSlopedAwning(f, u, yTop, outWall, width, drop, proj, color, darkColor) {
  const slopeLen = Math.hypot(proj, drop);
  const tilt = Math.atan2(drop, proj);
  // Angled awning top cloth
  f.box(width, 0.06, slopeLen, u, yTop - drop * 0.5, outWall + proj * 0.5, color, 0, tilt);
  // Vertical front valance flap
  f.box(width, 0.24, 0.05, u, yTop - drop - 0.11, outWall + proj, darkColor, 0);
  // Side triangular cheek skirts (compact boxes)
  for (const side of [-1, 1]) {
    f.box(0.05, drop * 0.72, proj * 0.85, u + side * (width * 0.5 - 0.025), yTop - drop * 0.55, outWall + proj * 0.44, darkColor, 0);
  }
}

// Reusable raised masonry sidewalk planter with shrubs
function addRaisedPlanter(f, u, yGround, outCenter, length, depth, wallColor, capColor, shrubCount = 4) {
  const h = 0.52;
  f.box(length, h + 0.42, depth, u, yGround + (h - 0.42) * 0.5, outCenter, wallColor, 1);
  f.box(length + 0.10, 0.09, depth + 0.10, u, yGround + h + 0.03, outCenter, capColor, 3);
  f.box(length - 0.18, 0.06, depth - 0.18, u, yGround + h - 0.02, outCenter, P.mulch, 0);
  for (let i = 0; i < shrubCount; i++) {
    const su = u - length * 0.36 + (shrubCount > 1 ? (i / (shrubCount - 1)) * length * 0.72 : 0);
    f.shrub(0.42, 0.38, 0.36, su, yGround + h + 0.26, outCenter, i % 2 === 0 ? P.shrubA : P.shrubB);
  }
}

// Reusable black inverted-U bike rack
function addBikeRack(f, u, yGround, out, loops = 4) {
  const pitch = 0.62;
  const totalW = (loops - 1) * pitch + 0.5;
  f.box(totalW, 0.04, 0.54, u, yGround + 0.02, out, P.blackMetal, 2);
  for (let i = 0; i < loops; i++) {
    const lu = u - ((loops - 1) * 0.5) * pitch + i * pitch;
    f.box(0.045, 0.76, 0.045, lu, yGround + 0.40, out - 0.22, P.blackMetal, 2);
    f.box(0.045, 0.76, 0.045, lu, yGround + 0.40, out + 0.22, P.blackMetal, 2);
    f.box(0.045, 0.045, 0.48, lu, yGround + 0.78, out, P.blackMetal, 2);
  }
}

// ============================================================================
// 1. EINSTEIN BROS. BAGELS / 201-205 NORTHWESTERN AVE (OSM 71497505)
// ============================================================================
function buildEinsteinBuilding(m, glow, signQuads, b, localGround) {
  const ring = b.ring;
  const xMin = b.box[0], xMax = b.box[2], zMin = b.box[1], zMax = b.box[3];
  const cx = (xMin + xMax) * 0.5;
  const cz = (zMin + zMax) * 0.5;
  const spanZ = zMax - zMin; // ~35.2 m
  const spanX = xMax - xMin; // ~17.1 m
  const eaveY = 11.15;
  const ridgeY = 14.80;

  // Ground-to-eave solid masonry mass on exact OSM footprint (skirting -1.6m below terrain)
  m.extrudeRing(ring, -1.6, 1.6 + eaveY, P.einsteinBrick, 1);

  // Main N-S side-gabled charcoal shingle roof spanning the full building length
  m.gableSolid(spanX + 0.65, ridgeY - eaveY, spanZ + 0.45, cx, eaveY, cz, P.charcoalRoof, 0, 0);
  // Crisp ridge cap along N-S main roof
  m.box(0.32, 0.20, spanZ + 0.55, cx, ridgeY + 0.04, cz, P.charcoalRoofDark, 2);

  // East wall frame aligned to Northwestern Ave (x = xMax, z = cz, +u = North, +out = East)
  const f = makeEastWallFrame(m, glow, signQuads, xMax, cz, Math.PI * 0.5);
  const gyAt = (u, out = 0.8) => {
    const [wx, wz] = f.toWorld(u, out);
    return localGround(wx, wz);
  };

  // Continuous Indiana limestone plinth/water table, 1st-floor belt course, limestone dentil cornice & forest-green fascia
  f.box(spanZ + 0.20, 0.24, 0.28, 0, 3.88, 0.10, P.limestone, 3);
  f.box(spanZ + 0.22, 0.22, 0.26, 0, 7.42, 0.09, P.limestoneShade, 3);
  f.box(spanZ + 0.34, 0.28, 0.36, 0, eaveY - 0.16, 0.14, P.limestoneLight, 3);
  f.box(spanZ + 0.44, 0.26, 0.46, 0, eaveY + 0.10, 0.18, P.forestGreen, 2);
  // Subtle limestone dentil blocks beneath forest-green cornice
  for (let du = -16.4; du <= 16.4; du += 0.96) {
    f.box(0.24, 0.14, 0.18, du, eaveY - 0.36, 0.14, P.limestoneLight, 3);
  }

  // Forest-green vertical downspouts separating bays
  for (const du of [-13.2, -5.2, 5.2, 13.2]) {
    f.box(0.11, eaveY, 0.12, du, eaveY * 0.5, 0.14, P.forestGreen, 2);
  }

  // --- TWO PROJECTING FRONT-FACING BRICK GABLE WINGS (South u = -9.15, North u = +9.15, width = 7.9m) ---
  for (const side of [-1, 1]) {
    const wu = side * 9.15;
    const wWidth = 7.90;
    const proj = 0.65;
    // Slightly projecting 3-story red-brick wing mass
    f.box(wWidth, eaveY + 1.5, proj, wu, (eaveY - 1.5) * 0.5, proj * 0.5, P.einsteinBrick, 1);
    // Limestone corner quoin piers framing wing edges
    for (const edge of [-1, 1]) {
      f.box(0.46, eaveY + 0.2, 0.18, wu + edge * (wWidth * 0.5 - 0.22), eaveY * 0.5, proj + 0.05, P.limestone, 3);
    }
    // Front-facing triangular red-brick gable rising into the main roof
    f.gableSolid(wWidth - 0.16, 3.42, proj + 4.8, wu, eaveY, proj - 2.35, P.einsteinBrick, 1);
    // Charcoal shingle roof recessed 0.16m behind brick gable face so red brick triangle & rake trim read crisply
    f.gableSolid(wWidth + 0.52, 3.68, proj + 4.7, wu, eaveY + 0.08, proj - 2.52, P.charcoalRoof, 0);
    // Crisp forest-green & limestone raking gable trim along front eaves
    const gSlope = Math.hypot(wWidth * 0.52, 3.55);
    const gAng = Math.atan2(3.55, wWidth * 0.52);
    f.box(gSlope, 0.18, 0.28, wu - wWidth * 0.26, eaveY + 1.80, proj + 0.08, P.forestGreen, 2, 0, 0, gAng);
    f.box(gSlope, 0.18, 0.28, wu + wWidth * 0.26, eaveY + 1.80, proj + 0.08, P.forestGreen, 2, 0, 0, -gAng);
    // Gable peak limestone accent medallion/vent
    f.ringSolid(0.36, 0.52, 0.14, wu, eaveY + 1.38, proj + 0.12, P.limestoneLight, 3, true, 10);
    f.cyl(0.36, 0.36, 0.06, wu, eaveY + 1.38, proj + 0.10, P.forestGreenDark, 2, 10, Math.PI * 0.5, 0, 0);

    // 3rd Floor: Large arched multi-pane window + cantilevered concrete balcony w/ forest-green picket railing
    addWindow(f, wu, 8.92, proj, 2.35, 1.95, P.forestGreen, P.limestoneLight, side > 0, true);
    addCantileveredBalcony(f, wu, 7.62, proj, 3.45, 1.15, P.forestGreen);
    // Flanking narrow windows on wing
    for (const fl of [-2.55, 2.55]) {
      addWindow(f, wu + fl, 9.10, proj, 0.96, 1.68, P.forestGreen, P.limestone, false, false);
      addWindow(f, wu + fl, 5.58, proj, 0.96, 1.68, P.forestGreen, P.limestone, fl > 0, false);
    }

    // 2nd Floor: Sliding glass door + cantilevered balcony w/ forest-green railing
    addWindow(f, wu, 5.52, proj, 2.35, 2.25, P.forestGreen, P.limestoneLight, true, false);
    addCantileveredBalcony(f, wu, 4.18, proj, 3.45, 1.15, P.forestGreen);

    // 1st Floor: EINSTEIN BROS BAGELS dark green/charcoal fascia sign over 4 tall forest-green storefront windows
    const gy = gyAt(wu);
    f.box(wWidth - 0.16, 0.72, 0.20, wu, gy + 3.48, proj + 0.08, P.forestGreenDark, 2);
    f.sign(wWidth - 0.55, 0.62, wu, gy + 3.48, proj + 0.195, [0.02, 0.78, 0.98, 0.97]);
    // Ground-floor base knee-wall + 4 tall vertical storefront windows w/ forest-green mullions
    f.box(wWidth - 0.3, 0.85, 0.22, wu, gy + 0.30, proj + 0.05, P.limestone, 3);
    for (let k = 0; k < 4; k++) {
      const gu = wu - 2.62 + k * 1.75;
      f.box(1.48, 2.28, 0.10, gu, gy + 1.88, proj + 0.04, P.forestGreen, 2);
      f.quad(1.32, 2.12, gu, gy + 1.88, proj + 0.10, k % 2 === 0 ? P.glassWarmB : P.glassShop, 5);
      f.glowQuad(1.18, 0.14, gu, gy + 2.74, proj + 0.11, P.glowSoft);
    }
    // Raised brick/stone planting bed in front of each projecting wing (verified: no outdoor dining patio)
    addRaisedPlanter(f, wu, gy, proj + 0.85, 6.4, 1.05, P.einsteinBrickDeep, P.limestoneLight, 5);
  }

  // --- RECESSED CENTER BAY (u = -3.4..+3.4) ---
  // Three prominent barrel-vaulted (arched-top) dark-brown louvered dormers centered on the charcoal roof
  for (const du of [-2.45, 0, 2.45]) {
    f.box(1.56, 1.38, 2.10, du, eaveY + 0.90, -1.15, P.dormerBrown, 0);
    f.archSolid(0.84, 2.22, du, eaveY + 1.56, -1.12, P.charcoalRoofDark, 2, 8);
    // Dark louvered arched window face
    f.quad(1.18, 1.15, du, eaveY + 0.92, -0.07, P.forestGreenDark, 2);
    f.archSolid(0.59, 0.06, du, eaveY + 1.48, -0.08, P.forestGreenDark, 2, 6);
    for (let sl = 0; sl < 5; sl++) {
      f.box(1.14, 0.05, 0.06, du, eaveY + 0.50 + sl * 0.22, -0.04, P.dormerBrown, 0);
    }
  }
  // 2nd & 3rd Floor double-wide cantilevered balconies spanning paired sliding glass doors + flanking windows
  for (const [by, wy, warm] of [[4.18, 5.52, true], [7.62, 9.02, false]]) {
    addWindow(f, -1.30, wy, 0.02, 1.82, 2.16, P.forestGreen, P.limestoneLight, warm, false);
    addWindow(f, 1.30, wy, 0.02, 1.82, 2.16, P.forestGreen, P.limestoneLight, !warm, false);
    addCantileveredBalcony(f, 0, by, 0.02, 5.45, 1.12, P.forestGreen);
  }
  // Center bay ground-floor: 6 tall storefront windows shaded by TWO golden-yellow/mustard sloped fabric awnings
  const gyCenter = gyAt(0);
  f.box(6.4, 0.82, 0.22, 0, gyCenter + 0.28, 0.08, P.limestone, 3);
  for (let k = 0; k < 6; k++) {
    const gu = -2.62 + k * 1.05;
    f.box(0.96, 2.28, 0.10, gu, gyCenter + 1.86, 0.05, P.forestGreen, 2);
    f.quad(0.84, 2.12, gu, gyCenter + 1.86, 0.11, k % 2 === 0 ? P.glassWarmA : P.glassShop, 5);
    f.glowQuad(0.76, 0.14, gu, gyCenter + 2.74, 0.12, P.glowWarm);
  }
  addSlopedAwning(f, -1.68, gyCenter + 3.42, 0.10, 3.02, 0.72, 1.12, P.mustardAwning, P.mustardShadow);
  addSlopedAwning(f, 1.68, gyCenter + 3.42, 0.10, 3.02, 0.72, 1.12, P.mustardAwning, P.mustardShadow);
  addRaisedPlanter(f, 0, gyCenter, 0.88, 5.4, 0.96, P.einsteinBrickDeep, P.limestoneLight, 4);

  // --- TWO RECESSED VESTIBULE ENTRANCES (u = -4.25 & u = +4.25, "201-203" & "201-205") ---
  for (const vu of [-4.25, 4.25]) {
    const gy = gyAt(vu);
    // Double forest-green glass entry doors + transom
    f.box(1.96, 2.92, 0.14, vu, gy + 1.54, 0.05, P.forestGreenDark, 2);
    f.quad(0.84, 2.12, vu - 0.45, gy + 1.18, 0.13, P.glassWarmB, 5);
    f.quad(0.84, 2.12, vu + 0.45, gy + 1.18, 0.13, P.glassWarmB, 5);
    f.quad(1.76, 0.56, vu, gy + 2.66, 0.13, P.glassWarmA, 5);
    f.glowBox(0.32, 0.05, 0.24, vu, gy + 3.12, 0.95, P.glowWarm);
    // Hipped dark-shingle porch canopy supported on twin forest-green square posts
    f.box(2.35, 0.20, 1.72, vu, gy + 3.22, 0.88, P.forestGreen, 2);
    f.gableSolid(2.45, 0.78, 1.78, vu, gy + 3.32, 0.88, P.charcoalRoof, 0);
    for (const ps of [-1, 1]) {
      f.box(0.14, 3.18, 0.14, vu + ps * 1.04, gy + 1.59, 1.62, P.forestGreen, 2);
      f.box(0.24, 0.28, 0.24, vu + ps * 1.04, gy + 0.14, 1.62, P.limestone, 3);
    }
  }

  // --- TWO FLANKING 3-STORY STAIR BAYS (South u = -15.35, North u = +15.35) ---
  for (const side of [-1, 1]) {
    const su = side * 15.35;
    const gy = gyAt(su);
    // Two stacked circular oculus/porthole windows (2nd & 3rd floors)
    addOculusWindow(f, su, 5.58, 0.02, 0.58, P.limestoneLight, P.forestGreen);
    addOculusWindow(f, su, 9.02, 0.02, 0.58, P.limestoneLight, P.forestGreen);
    // Concrete entry steps + forest-green metal railings + recessed apartment door + sloped shingle canopy
    for (let s = 0; s < 3; s++) {
      f.box(2.2, 0.20 + s * 0.16, 0.42, su, gy + (s * 0.16) * 0.5, 1.55 - s * 0.38, P.concrete, 4);
    }
    f.box(2.2, 0.62, 0.85, su, gy + 0.26, 0.44, P.concrete, 4);
    for (const rs of [-1, 1]) {
      f.box(0.05, 0.92, 0.05, su + rs * 1.02, gy + 0.68, 1.62, P.forestGreen, 2);
      f.box(0.05, 0.05, 1.48, su + rs * 1.02, gy + 1.12, 0.92, P.forestGreen, 2);
    }
    f.box(1.56, 2.52, 0.12, su, gy + 1.82, 0.04, P.forestGreenDark, 2);
    f.quad(1.36, 2.28, su, gy + 1.82, 0.11, P.glassWarmA, 5);
    // Sloped charcoal shingle entry canopy
    f.box(2.45, 0.16, 1.45, su, gy + 3.24, 0.74, P.forestGreen, 2);
    f.box(2.50, 0.10, 1.55, su, gy + 3.48, 0.74, P.charcoalRoof, 0, 0.34);
    f.glowBox(0.32, 0.05, 0.22, su, gy + 3.12, 0.75, P.glowWarm);
    // Small green "Evergreen 201 / 205" apartment plaque beside south & north stair doors
    f.sign(1.18, 0.44, su - side * 1.25, gy + 2.38, 0.12, [0.56, 0.04, 0.96, 0.24]);
  }

  // Dress North & South side elevations cleanly with punched windows so oblique angles look finished
  for (const endZ of [zMin, zMax]) {
    const dir = endZ === zMin ? -1 : 1;
    const ny = dir < 0 ? Math.PI : 0;
    for (const wx of [xMin + 3.4, xMin + 8.4, xMin + 13.4]) {
      for (const wy of [2.1, 5.58, 9.02]) {
        m.box(1.42, 1.82, 0.10, wx, wy, endZ + dir * 0.03, P.forestGreen, 2, ny);
        m.quad(1.26, 1.66, wx, wy, endZ + dir * 0.09, P.glassCool, 6, ny);
        m.box(1.54, 0.14, 0.18, wx, wy - 0.95, endZ + dir * 0.07, P.limestone, 3, ny);
      }
    }
  }
}

// ============================================================================
// 2. MANGO MANGO DESSERT / GLOBAL VILLAGE APTS — 135-139 NORTHWESTERN (71497489)
// ============================================================================
function buildMangoGlobalBuilding(m, glow, signQuads, b, localGround) {
  const ring = b.ring;
  const xMin = b.box[0], xMax = b.box[2], zMin = b.box[1], zMax = b.box[3];
  const cx = (xMin + xMax) * 0.5;
  const cz = (zMin + zMax) * 0.5; // ~419.35
  const spanZ = zMax - zMin; // ~27.7 m
  const spanX = xMax - xMin; // ~19.6 m
  const eaveY = 10.95;
  const ridgeY = 14.55;

  // Main 3-story mottled red-brown brick mass on exact 14-vertex OSM ring
  m.extrudeRing(ring, -1.6, 1.6 + eaveY, P.mangoBrick, 1);

  // Taupe/gray-brown asphalt-shingle main side-gabled roof (N-S ridge)
  m.gableSolid(spanX + 0.55, ridgeY - eaveY, spanZ - 3.6, cx - 0.35, eaveY, cz, P.taupeRoof, 0, 0);
  m.box(0.30, 0.18, spanZ - 3.4, cx - 0.35, ridgeY + 0.04, cz, P.taupeRoofDark, 2);

  // East wall frame aligned to Northwestern Ave (x = 482.2, z = cz = 419.35, +u = North, +out = East)
  const f = makeEastWallFrame(m, glow, signQuads, 482.2, cz, Math.PI * 0.5);
  const gyAt = (u, out = 0.8) => {
    const [wx, wz] = f.toWorld(u, out);
    return localGround(wx, wz);
  };

  // Continuous cast-stone 1st-floor belt course & eaves trim along central 23.0m facade
  f.box(23.2, 0.26, 0.34, 0, 3.85, 0.36, P.castStone, 3);
  f.box(23.4, 0.24, 0.36, 0, eaveY - 0.10, 0.36, P.castStoneLight, 3);

  // White vertical downspouts aligned to masonry bay piers (clear of Mango Mango sign)
  for (const du of [-11.3, -3.1, 4.1, 11.3]) {
    f.box(0.10, eaveY, 0.10, du, eaveY * 0.5, 0.46, P.whiteTrim, 2);
  }

  // --- THREE FRONT-FACING BRICK GABLES WITH CAST-STONE COPING ---
  // South gable (u = -9.5, w = 4.2m), Wide Center Double-Arch Gable (u = +0.5, w = 7.4m), North gable (u = +9.1, w = 4.2m)
  const gables = [
    { u: -9.5, w: 4.35, h: 3.15, out: 0.32, isWide: false },
    { u: 0.5, w: 7.40, h: 3.55, out: 0.12, isWide: true },
    { u: 9.1, w: 4.35, h: 3.15, out: 0.48, isWide: false },
  ];
  for (const g of gables) {
    // Brick gable face + cast-stone raking parapet coping
    f.gableSolid(g.w, g.h, 4.6, g.u, eaveY, g.out - 2.25, P.mangoBrickWarm, 1);
    f.gableSolid(g.w + 0.28, g.h + 0.16, 4.3, g.u, eaveY + 0.06, g.out - 2.45, P.taupeRoof, 0);
    // Crisp light-gray cast-stone front gable coping
    const slope = Math.hypot(g.w * 0.52, g.h);
    const ang = Math.atan2(g.h, g.w * 0.52);
    f.box(slope, 0.18, 0.26, g.u - g.w * 0.26, eaveY + g.h * 0.52, g.out + 0.06, P.castStoneLight, 3, 0, 0, ang);
    f.box(slope, 0.18, 0.26, g.u + g.w * 0.26, eaveY + g.h * 0.52, g.out + 0.06, P.castStoneLight, 3, 0, 0, -ang);

    if (g.isWide) {
      // Wide center gable: TWO 3rd-floor arched double-glass bays + cantilevered concrete balconies w/ black picket rails
      for (const sub of [-1.75, 1.75]) {
        addWindow(f, g.u + sub, 8.88, g.out, 2.12, 1.98, P.blackMetal, P.castStoneLight, sub > 0, true);
        addWindow(f, g.u + sub, 5.48, g.out, 2.12, 2.22, P.blackMetal, P.castStone, true, false);
        addCantileveredBalcony(f, g.u + sub, 4.18, g.out, 2.28, 0.24, P.blackMetal, P.castStone, true);
      }
      addCantileveredBalcony(f, g.u, 7.58, g.out, 6.25, 1.12, P.blackMetal, P.castStone, false);
    } else {
      // South & North gables: 3rd-floor arched double glass bay + cantilevered concrete balcony; 2nd-floor Juliette rail
      addWindow(f, g.u, 8.88, g.out, 2.25, 1.98, P.blackMetal, P.castStoneLight, g.u > 0, true);
      addCantileveredBalcony(f, g.u, 7.58, g.out, 3.05, 1.08, P.blackMetal, P.castStone, false);
      addWindow(f, g.u, 5.48, g.out, 2.25, 2.22, P.blackMetal, P.castStone, g.u < 0, false);
      addCantileveredBalcony(f, g.u, 4.18, g.out, 2.42, 0.24, P.blackMetal, P.castStone, true);
    }
  }

  // Small arched-window gable dormer tucked between center and north gables (u = +5.4)
  f.box(1.52, 1.28, 2.2, 5.45, eaveY + 0.72, -0.95, P.mangoBrickWarm, 1);
  f.gableSolid(1.78, 0.85, 2.4, 5.45, eaveY + 1.36, -0.95, P.taupeRoofDark, 0);
  addWindow(f, 5.45, eaveY + 0.65, 0.14, 0.92, 0.92, P.blackMetal, P.castStoneLight, true, true);

  // Recessed bays between gables (u = -5.2 and u = +5.45): paired flat-headed windows on floors 2 & 3
  for (const ru of [-5.25, 5.45]) {
    for (const [wy, warm] of [[5.48, ru < 0], [8.96, ru > 0]]) {
      addWindow(f, ru, wy, 0.02, 1.88, 1.84, P.blackMetal, P.castStone, warm, false);
    }
  }

  // --- GROUND FLOOR: CONTINUOUS MANGO MANGO DESSERT STOREFRONT (139 Northwestern Ave) ---
  const gyMain = gyAt(0);
  // Limestone piers dividing ground-floor bays
  for (const pu of [-11.3, -6.9, -3.1, 0.5, 4.1, 7.2, 11.3]) {
    f.box(0.56, 3.85, 0.44, pu, gyMain + 1.92, 0.22, P.castStone, 3);
  }
  // South Mango Mango bay (u = -10.9..-3.3): recessed entry door on far left + tall taupe-mullioned windows
  // + white script "Mango Mango Dessert" sign + 3 copper-orange gooseneck sconce lamps!
  f.box(1.38, 2.75, 0.14, -10.1, gyMain + 1.42, 0.28, P.blackMetal, 2);
  f.quad(1.16, 2.48, -10.1, gyMain + 1.38, 0.36, P.glassWarmB, 5);
  for (const wu of [-8.3, -5.0]) {
    f.box(2.52, 2.62, 0.12, wu, gyMain + 1.72, 0.24, P.taupeMullion, 2);
    f.quad(2.32, 2.42, wu, gyMain + 1.72, 0.31, P.glassWarmA, 5);
    f.glowQuad(2.15, 0.16, wu, gyMain + 2.74, 0.32, P.glowWarm);
    f.box(2.60, 0.44, 0.22, wu, gyMain + 0.20, 0.26, P.castStone, 3);
  }
  // White script "Mango Mango Dessert" storefront sign band above south bay
  f.sign(5.2, 0.72, -7.2, gyMain + 3.36, 0.46, [0.02, 0.54, 0.98, 0.74]);
  // Three copper-orange gooseneck/cone sconce lamps illuminating Mango Mango sign
  for (const su of [-9.1, -7.2, -5.3]) {
    f.box(0.06, 0.06, 0.48, su, gyMain + 3.86, 0.58, P.blackMetal, 2);
    f.cyl(0.08, 0.22, 0.18, su, gyMain + 3.74, 0.80, P.copperSconce, 2, 8);
    f.glowBox(0.14, 0.06, 0.14, su, gyMain + 3.63, 0.80, P.glowCopper);
  }

  // Center & North bays (u = -2.8..+10.9): continuous taupe-mullioned windows + secondary door "139" on north-right
  for (const [wu, ww, bOut] of [[-1.3, 2.85, 0.22], [2.3, 2.85, 0.22], [5.65, 2.45, 0.24], [8.65, 2.05, 0.52]]) {
    f.box(ww, 2.62, 0.12, wu, gyMain + 1.72, bOut, P.taupeMullion, 2);
    f.quad(ww - 0.18, 2.42, wu, gyMain + 1.72, bOut + 0.07, wu > 4 ? P.glassWarmB : P.glassShop, 5);
    f.glowQuad(ww - 0.34, 0.15, wu, gyMain + 2.74, bOut + 0.08, P.glowSoft);
    f.box(ww + 0.08, 0.44, 0.22, wu, gyMain + 0.20, bOut + 0.02, P.castStone, 3);
  }
  // Secondary glass door "139" at north-right bay (u = +10.35, flush with projecting north wing wall at x=482.7)
  f.box(1.18, 2.68, 0.14, 10.35, gyMain + 1.38, 0.52, P.taupeMullion, 2);
  f.quad(0.98, 2.44, 10.35, gyMain + 1.38, 0.60, P.glassWarmB, 5);
  f.glowQuad(0.86, 0.14, 10.35, gyMain + 2.52, 0.61, P.glowSoft);

  // --- SYMMETRIC SOUTH & NORTH RECESSED "GLOBAL VILLAGE" STAIRWELL CONNECTORS ---
  for (const side of [-1, 1]) {
    const cu = side * 12.65;
    const gy = gyAt(cu);
    // Tan CMU/stone lower recessed connector + red-brick 2nd-story wall w/ circular oculus window
    f.box(2.35, 3.8, 0.36, cu, gy + 1.9, -1.25, P.cmuTan, 3);
    f.box(2.35, 4.4, 0.36, cu, gy + 6.0, -1.25, P.mangoBrick, 1);
    addOculusWindow(f, cu, gy + 6.1, -1.04, 0.56, P.castStoneLight, P.blackMetal);
    // Concrete entry steps + metal handrails ascending to glass apartment door
    for (let s = 0; s < 4; s++) {
      f.box(1.95, 0.18 + s * 0.15, 0.38, cu, gy + (s * 0.15) * 0.5, 0.22 - s * 0.34, P.concrete, 4);
    }
    for (const rs of [-1, 1]) {
      f.box(0.045, 0.88, 0.045, cu + rs * 0.92, gy + 0.58, 0.26, P.blackMetal, 2);
      f.box(0.045, 0.045, 1.35, cu + rs * 0.92, gy + 1.02, -0.40, P.blackMetal, 2);
    }
    f.box(1.48, 2.38, 0.12, cu, gy + 1.85, -1.04, P.blackMetal, 2);
    f.quad(1.28, 2.18, cu, gy + 1.85, -0.96, P.glassWarmA, 5);
    // Maroon/terracotta arched fabric awning reading "GLOBAL VILLAGE" / "GLOBAL VILLAGE APTS"
    f.archSolid(1.06, 1.35, cu, gy + 2.98, -0.35, P.maroonAwning, 0, 8);
    f.box(2.12, 0.28, 1.38, cu, gy + 2.86, -0.35, P.maroonAwningDark, 0);
    f.sign(1.98, 0.36, cu, gy + 3.04, 0.36, side < 0 ? [0.02, 0.34, 0.37, 0.50] : [0.39, 0.34, 0.73, 0.50]);
    f.glowBox(0.28, 0.05, 0.20, cu, gy + 2.72, -0.35, P.glowWarm);
  }

  // Low beige/tan stone retaining planter walls w/ boxwood shrubs + black U-loop bike rack near south end
  addRaisedPlanter(f, -6.2, gyMain, 1.08, 4.6, 0.96, P.cmuTan, P.castStoneLight, 4);
  addRaisedPlanter(f, 2.6, gyMain, 1.08, 6.8, 0.96, P.cmuTan, P.castStoneLight, 6);
  addBikeRack(f, -10.0, gyMain, 1.38, 4);

  // Dress North & South side elevations cleanly
  for (const endZ of [zMin, zMax]) {
    const dir = endZ === zMin ? -1 : 1;
    const ny = dir < 0 ? Math.PI : 0;
    for (const wx of [xMin + 3.5, xMin + 8.5, xMin + 13.5]) {
      for (const wy of [5.48, 8.96]) {
        m.box(1.36, 1.72, 0.10, wx, wy, endZ + dir * 0.03, P.blackMetal, 2, ny);
        m.quad(1.22, 1.56, wx, wy, endZ + dir * 0.09, P.glassCool, 6, ny);
        m.box(1.48, 0.14, 0.16, wx, wy - 0.90, endZ + dir * 0.07, P.castStone, 3, ny);
      }
    }
  }
}

// ============================================================================
// 3. HENNI'S HAIR SHOP — 121 NORTHWESTERN AVE (OSM 116427257)
// ============================================================================
function buildHennisBuilding(m, glow, signQuads, b, localGround) {
  const xMin = b.box[0], xMax = b.box[2], zMin = b.box[1], zMax = b.box[3];
  const cx = (xMin + xMax) * 0.5;
  const cz = (zMin + zMax) * 0.5;
  const spanX = xMax - xMin; // ~11.8 m
  const spanZ = zMax - zMin; // ~6.6 m
  const firstTop = 3.45;
  const eaveY = 6.45;
  const ridgeY = 8.75;

  // 1st Floor: Light gray/taupe brick box
  m.box(spanX, firstTop + 1.6, spanZ, cx, (firstTop - 1.6) * 0.5, cz, P.taupeBrick, 1);
  // 2nd Floor: Horizontal cream/beige/tan siding loft
  m.box(spanX + 0.08, eaveY - firstTop, spanZ + 0.08, cx, (firstTop + eaveY) * 0.5, cz, P.creamSiding, 0);
  // Front-facing pitched gable roof (E-W ridge, light gray/tan asphalt shingles recessed slightly behind front cream gable wall)
  m.gableSolid(spanZ + 0.55, ridgeY - eaveY + 0.10, spanX + 0.18, cx - 0.12, eaveY, cz, P.lightShingle, 0, Math.PI * 0.5);
  // Cream gable wall front & back triangles flush with 2nd-floor siding
  m.gableSolid(spanZ + 0.08, ridgeY - eaveY - 0.04, spanX + 0.08, cx, eaveY, cz, P.creamSiding, 0, Math.PI * 0.5);

  const f = makeEastWallFrame(m, glow, signQuads, xMax, cz, Math.PI * 0.5);
  const gy = localGround(xMax + 0.4, cz);

  // Cream rake trim on front gable + small white circular louver vent in gable peak
  const gSlope = Math.hypot(spanZ * 0.54, ridgeY - eaveY);
  const gAng = Math.atan2(ridgeY - eaveY, spanZ * 0.54);
  f.box(gSlope, 0.16, 0.24, -spanZ * 0.27, eaveY + (ridgeY - eaveY) * 0.52, 0.18, P.creamTrim, 0, 0, 0, gAng);
  f.box(gSlope, 0.16, 0.24, spanZ * 0.27, eaveY + (ridgeY - eaveY) * 0.52, 0.18, P.creamTrim, 0, 0, 0, -gAng);
  f.ringSolid(0.24, 0.34, 0.10, 0, eaveY + 1.15, 0.08, P.whiteTrim, 0, true, 10);
  f.cyl(0.24, 0.24, 0.06, 0, eaveY + 1.15, 0.05, P.taupeBrickDeep, 0, 10, Math.PI * 0.5, 0, 0);

  // 2nd Floor: Two wide triple Palladian-style arched windows (white trim) + under-window AC units
  for (const wu of [-1.62, 1.62]) {
    // Side sashes
    for (const sd of [-0.74, 0.74]) {
      f.box(0.56, 1.38, 0.08, wu + sd, 4.90, 0.06, P.whiteTrim, 0);
      f.quad(0.44, 1.24, wu + sd, 4.90, 0.11, P.glassCool, 6);
    }
    // Center taller arched sunburst sash
    f.box(0.86, 1.48, 0.08, wu, 4.94, 0.06, P.whiteTrim, 0);
    f.quad(0.74, 1.34, wu, 4.94, 0.11, P.glassWarmA, 5);
    f.archSolid(0.37, 0.05, wu, 5.60, 0.09, P.glassWarmB, 5, 7);
    f.ringSolid(0.37, 0.48, 0.10, wu, 5.60, 0.09, P.whiteTrim, 0, false, 7);
    // Window-unit AC mounted directly beneath each Palladian window
    f.box(0.62, 0.40, 0.44, wu, 4.02, 0.24, P.acGray, 2);
    f.box(0.54, 0.28, 0.04, wu, 4.02, 0.46, P.blackMetal, 2);
  }
  // Small tan projecting vertical sign box between the two 2nd-floor windows
  f.box(0.38, 1.15, 0.24, 0, 5.05, 0.16, P.creamTrim, 0);

  // 1st Floor: Taupe brick piers framing black-mullioned display window + slightly right-of-center glass door
  f.box(0.62, firstTop, 0.20, -2.96, gy + firstTop * 0.5, 0.08, P.taupeBrickDeep, 1);
  f.box(0.62, firstTop, 0.20, 2.96, gy + firstTop * 0.5, 0.08, P.taupeBrickDeep, 1);
  // Display window on left + glass door on right
  f.box(3.38, 2.48, 0.12, -0.92, gy + 1.56, 0.06, P.blackMetal, 2);
  f.quad(3.20, 2.30, -0.92, gy + 1.56, 0.13, P.glassWarmB, 5);
  f.glowQuad(2.95, 0.15, -0.92, gy + 2.52, 0.14, P.glowWarm);
  f.box(3.42, 0.38, 0.18, -0.92, gy + 0.18, 0.08, P.taupeBrick, 1);
  f.box(1.22, 2.58, 0.14, 1.58, gy + 1.32, 0.06, P.blackMetal, 2);
  f.quad(1.04, 2.38, 1.58, gy + 1.32, 0.14, P.glassWarmA, 5);

  // Full-width flat black fascia awning reading "121 Northwestern · henni's hairshop"
  f.box(spanZ + 0.16, 0.62, 1.12, 0, gy + 3.22, 0.60, P.blackMetal, 2);
  f.sign(spanZ - 0.10, 0.52, 0, gy + 3.22, 1.18, [0.02, 0.04, 0.52, 0.24]);
  f.glowBox(spanZ - 0.6, 0.04, 0.18, 0, gy + 2.89, 0.62, P.glowSoft);

  // Vertical red/black/white "the color" banner on north brick pier (u = +2.96)
  f.sign(0.50, 1.45, 2.96, gy + 1.65, 0.20, [0.76, 0.26, 0.96, 0.52]);

  // Cream "henni's" projecting blade sign on south side wall (facing W Columbia St)
  m.box(1.38, 0.58, 0.14, xMax - 1.55, 4.75, zMax + 0.12, P.creamTrim, 0);
  signQuads.push({
    w: 1.28,
    h: 0.48,
    x: xMax - 1.55,
    y: 4.75,
    z: zMax + 0.20,
    ry: 0,
    uvRect: [0.54, 0.26, 0.74, 0.34],
  });
}

// ============================================================================
// SINGLE PACKED 512x512 SIGNAGE ATLAS (1 Draw Call Total!)
// Layout (Canvas y=0 top -> V=1, y=512 bottom -> V=0):
//   y =  15..112 (v = 0.78..0.97): EINSTEIN BROS BAGELS (dark green fascia, white sans)
//   y = 133..235 (v = 0.54..0.74): Mango Mango Dessert (white script + gold badge on warm dark header)
//   y = 256..338 (v = 0.34..0.50): Left: GLOBAL VILLAGE | Right: GLOBAL VILLAGE APTS (maroon awning)
//   y = 338..378 (v = 0.26..0.34): Right-mid: cream "henni's" blade | Far-right: "the color" vertical banner
//   y = 389..491 (v = 0.04..0.24): Left: 121 Northwestern · henni's hairshop | Right: Evergreen 201-205
// ============================================================================
function createPackedSignAtlas(signQuads) {
  if (!signQuads.length || typeof document === 'undefined') return null;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1b1f24';
  ctx.fillRect(0, 0, size, size);

  // 1. EINSTEIN BROS BAGELS (y = 15..112)
  ctx.fillStyle = '#183426';
  ctx.fillRect(8, 14, 496, 100);
  ctx.strokeStyle = '#d4b872';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 20, 484, 88);
  ctx.fillStyle = '#f8f5ec';
  ctx.font = '800 40px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EINSTEIN BROS BAGELS', 256, 65, 464);

  // 2. Mango Mango Dessert (y = 133..235)
  ctx.fillStyle = '#472a20';
  ctx.fillRect(8, 132, 496, 104);
  // Gold square emblem on left
  ctx.fillStyle = '#f2c144';
  ctx.fillRect(28, 150, 68, 68);
  ctx.fillStyle = '#472a20';
  ctx.font = '800 32px Georgia, serif';
  ctx.fillText('MM', 62, 186);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 700 42px Georgia, "Times New Roman", serif';
  ctx.fillText('Mango Mango Dessert', 292, 186, 370);

  // 3. GLOBAL VILLAGE & GLOBAL VILLAGE APTS (y = 254..338, clear of "the color" banner on right)
  ctx.fillStyle = '#6c2524';
  ctx.fillRect(8, 254, 182, 84);
  ctx.fillRect(196, 254, 182, 84);
  ctx.fillStyle = '#faf5ea';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('GLOBAL VILLAGE', 99, 297, 170);
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('GLOBAL VILLAGE APTS', 287, 297, 170);

  // 4. Henni's south blade sign (x = 274..380, y = 342..382)
  ctx.fillStyle = '#eee5d5';
  ctx.fillRect(274, 342, 106, 40);
  ctx.fillStyle = '#46372c';
  ctx.font = 'italic 700 24px Georgia, serif';
  ctx.fillText("henni's", 327, 363, 94);

  // 5. "the color" vertical pier banner (x = 388..492, y = 244..380)
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(388, 244, 104, 136);
  ctx.fillStyle = '#c42b2b';
  ctx.fillRect(394, 250, 92, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('THE', 440, 272);
  ctx.fillStyle = '#f5f2ea';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('COLOR', 440, 326);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#d8b66c';
  ctx.fillText('SALON', 440, 358);

  // 6. Henni's Hairshop full black fascia awning (x = 8..268, y = 388..492)
  ctx.fillStyle = '#14161a';
  ctx.fillRect(8, 388, 260, 104);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText("121 NW · henni's hairshop", 138, 430, 246);
  ctx.fillStyle = '#e0d9cc';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('743-3121 · hennishairshop.com', 138, 468, 242);

  // 7. Evergreen 201-205 small green apartment plaque (x = 286..494, y = 388..492)
  ctx.fillStyle = '#1d3d2c';
  ctx.fillRect(284, 388, 212, 104);
  ctx.strokeStyle = '#d5c7a2';
  ctx.lineWidth = 4;
  ctx.strokeRect(292, 396, 196, 88);
  ctx.fillStyle = '#f7f3e8';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillText('Evergreen', 390, 428, 180);
  ctx.fillStyle = '#d8be84';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('201–205 NW AVE', 390, 464, 180);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;

  const geos = [];
  for (const q of signQuads) {
    const [u0, v0, u1, v1] = q.uvRect;
    const plane = new T.PlaneGeometry(q.w, q.h);
    const uv = plane.attributes.uv;
    uv.setXY(0, u0, v1);
    uv.setXY(1, u1, v1);
    uv.setXY(2, u0, v0);
    uv.setXY(3, u1, v0);
    const g = plane.index ? plane.toNonIndexed() : plane;
    if (g !== plane) plane.dispose();
    if (q.ry) g.rotateY(q.ry);
    g.translate(q.x, q.y, q.z);
    geos.push(g);
  }

  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: '#ffffff',
    emissiveIntensity: 0.14,
    roughness: 0.55,
    metalness: 0.05,
  });
  const mesh = new T.Mesh(merged, mat);
  mesh.name = 'Northwestern Ave Chauncey Signage Atlas';
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, geo: merged, mat, tex };
}

export function buildChaunceyNorthwestern(scene, world, material) {
  if (!scene || !world?.buildings) {
    return { update() {}, dispose() {} };
  }

  const lookup = new Map(world.buildings.map((item) => [item.id, item]));
  const einstein = lookup.get(EINSTEIN_BLDG_ID);
  const mango = lookup.get(MANGO_GLOBAL_BLDG_ID);
  const hennis = lookup.get(HENNIS_BLDG_ID);
  if (!einstein && !mango && !hennis) {
    return { update() {}, dispose() {} };
  }

  const refY = einstein?.y ?? mango?.y ?? hennis?.y ?? 0;
  const localGround = (wx, wz) => (world.ground ? world.ground(wx, wz) + 0.28 - refY : 0);

  const group = new T.Group();
  group.name = 'Chauncey Northwestern Ave (Einstein Bros / Mango Mango / Hennis)';
  group.position.set(0, refY, 0);

  const m = makeBatch();
  const glow = makeGlowBatch();
  const signQuads = [];

  if (einstein) buildEinsteinBuilding(m, glow, signQuads, einstein, localGround);
  if (mango) buildMangoGlobalBuilding(m, glow, signQuads, mango, localGround);
  if (hennis) buildHennisBuilding(m, glow, signQuads, hennis, localGround);

  const disposables = [];
  const mainMesh = m.build(material, 'Chauncey Northwestern Architecture');
  if (mainMesh) {
    group.add(mainMesh);
    disposables.push(mainMesh.geometry);
  }

  const glowBuilt = glow.build('Chauncey Northwestern Glow');
  if (glowBuilt) {
    group.add(glowBuilt.mesh);
    disposables.push(glowBuilt.geo, glowBuilt.mat);
  }

  const signBuilt = createPackedSignAtlas(signQuads);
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
      // Distance culling: center (475, 405) is ~295m from 210 W Wood St (485, 700), occluded by Chauncey towers
      const maxDist = tier === 0 ? 190 : tier === 1 ? 250 : 400;
      const dx = cameraOrEvening.position.x - 475;
      const dz = cameraOrEvening.position.z - 405;
      group.visible = dx * dx + dz * dz < maxDist * maxDist;
    }
    const ev =
      typeof evening === 'number'
        ? evening
        : typeof cameraOrEvening === 'number'
          ? cameraOrEvening
          : (world.evening?.value ?? 0);
    if (Math.abs(ev - lastEvening) < 0.012) return;
    lastEvening = ev;
    const dusk = T.MathUtils.smoothstep(ev, 0.18, 0.72);
    if (glowBuilt) glowBuilt.mat.emissiveIntensity = 0.18 + dusk * 1.65;
    if (signBuilt) signBuilt.mat.emissiveIntensity = 0.12 + dusk * 0.72;
  }

  update(world.evening?.value ?? 0);

  function dispose() {
    scene.remove(group);
    for (const d of disposables) d.dispose();
    disposables.length = 0;
  }

  return { update, dispose };
}
