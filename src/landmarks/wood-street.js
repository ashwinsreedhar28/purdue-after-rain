import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// Historic pre-2025 West Wood Street student apartment cluster (210–222 W Wood St)
// directly across from Tommy Johnston Neighborhood Park, verified against pre-demolition
// high-resolution aerial imagery: six distinct four-sided hipped-roof brick & lap-siding
// pavilions arranged in a stair-stepped 3 / 2 / 1 cluster wrapping the L-shaped parking lot.
const buildingsSpec = [
  // 222 W Wood St ("Westwood Apartments") — 3 stacked 3-story warm brick hipped-roof pavilions
  {
    id: -3101,
    name: '222 W Wood Street (Westwood)',
    label: '222 W WOOD',
    sublabel: 'WESTWOOD APTS',
    left: 445.2, right: 461.2, north: 692.5, south: 708.4,
    floors: 3, eaves: 8.75, rise: 2.75,
    lowerColor: '#8d5342', upperColor: '#965a48', trim: '#dfd7c7',
    roof: '#857560', roofRidge: '#6d5f4d', railing: '#2a3036', deck: '#7d7367',
    style: 'westwood', streetFacing: true, walkKind: 'vsplit',
  },
  {
    id: -3104,
    name: '222 W Wood Street (Westwood Middle)',
    label: '222 W WOOD',
    sublabel: 'WESTWOOD APTS',
    left: 447.0, right: 461.0, north: 673.2, south: 691.5,
    floors: 3, eaves: 8.65, rise: 2.65,
    lowerColor: '#8d5342', upperColor: '#965a48', trim: '#dfd7c7',
    roof: '#857560', roofRidge: '#6d5f4d', railing: '#2a3036', deck: '#7d7367',
    style: 'westwood', streetFacing: false, walkKind: 'none',
  },
  {
    id: -3105,
    name: '222 W Wood Street (Westwood North)',
    label: '222 W WOOD',
    sublabel: 'WESTWOOD APTS',
    left: 444.8, right: 461.2, north: 653.8, south: 669.5,
    floors: 3, eaves: 8.65, rise: 2.65,
    lowerColor: '#8a5140', upperColor: '#945947', trim: '#dfd7c7',
    roof: '#84745f', roofRidge: '#6b5d4b', railing: '#2a3036', deck: '#7d7367',
    style: 'westwood', streetFacing: false, walkKind: 'none',
  },
  // 216 W Wood St — 2 stacked 3-story brick-and-siding pavilions with dark brown hipped roofs
  {
    id: -3102,
    name: '216 W Wood Street',
    label: '216 W WOOD',
    sublabel: 'WOOD STREET APTS',
    left: 464.6, right: 479.4, north: 693.6, south: 708.4,
    floors: 3, eaves: 8.35, rise: 2.65,
    lowerColor: '#8a5948', upperColor: '#c3b69f', trim: '#e4ddd0',
    roof: '#574a40', roofRidge: '#463b33', railing: '#2d3338', deck: '#7a7165',
    style: 'hybrid', streetFacing: true, walkKind: 'curved',
  },
  {
    id: -3106,
    name: '216 W Wood Street (North)',
    label: '216 W WOOD',
    sublabel: 'WOOD STREET APTS',
    left: 464.6, right: 479.4, north: 680.2, south: 693.0,
    floors: 3, eaves: 8.25, rise: 2.55,
    lowerColor: '#8a5948', upperColor: '#c3b69f', trim: '#e4ddd0',
    roof: '#574a40', roofRidge: '#463b33', railing: '#2d3338', deck: '#7a7165',
    style: 'hybrid', streetFacing: false, walkKind: 'none',
  },
  // 210 W Wood St — 2-story hipped-roof pavilion with projecting SW hipped entry wing
  {
    id: -3103,
    name: '210 W Wood Street (Marathon)',
    label: '210 W WOOD',
    sublabel: 'MARATHON APTS',
    left: 482.8, right: 497.4, north: 684.6, south: 702.6,
    floors: 2, eaves: 6.65, rise: 2.55,
    lowerColor: '#91634e', upperColor: '#b3a38c', trim: '#e0d8c8',
    roof: '#675c51', roofRidge: '#524940', railing: '#2c3237', deck: '#82786c',
    style: 'marathon', streetFacing: true, walkKind: 'diag',
    swWing: { left: 483.0, right: 491.4, north: 702.5, south: 708.8, eaves: 4.85, rise: 1.75 },
  },
];

export const woodStreetIds = buildingsSpec.map(spec => spec.id);
export const woodStreetHeights = Object.fromEntries(
  buildingsSpec.map(spec => [spec.id, +(spec.eaves + spec.rise).toFixed(2)])
);
export const woodStreetLandmark = [
  '210 W Wood Street',
  '222 W Wood Street (Westwood)',
  474,
  696,
  [474.0, 722.0, 0.06],
  '210–222 W. Wood St. · West Wood Apartments',
  [474.0, 715.0],
  [474.0, 696.0],
];

const glassDark = '#3c4c55';
const glassMid = '#4f646e';
const glassWarmA = '#dfa95e';
const glassWarmB = '#ecc47e';
const sash = '#e4ddd0';
const frameDark = '#2a3035';
const foundation = '#7a756c';
const concrete = '#a8a49b';
const concreteRear = '#b4b0a6';
const doorWood = '#5c3c2c';
const shutterColor = '#343c42';
const hedgeDark = '#3a4e36';
const hedgeLight = '#4c6244';
const gutterDark = '#4a4e52';
const acMetal = '#93999e';

export function addWoodStreetFootprints(data) {
  for (const spec of buildingsSpec) {
    if (data.buildings.some(([id]) => id === spec.id)) continue;
    const south = spec.swWing ? spec.swWing.south : spec.south;
    const ring = [
      [Math.round(spec.left * 10), Math.round(spec.north * 10)],
      [Math.round(spec.right * 10), Math.round(spec.north * 10)],
      [Math.round(spec.right * 10), Math.round(spec.south * 10)],
      ...(spec.swWing
        ? [
            [Math.round(spec.swWing.right * 10), Math.round(spec.south * 10)],
            [Math.round(spec.swWing.right * 10), Math.round(south * 10)],
            [Math.round(spec.left * 10), Math.round(south * 10)],
          ]
        : [[Math.round(spec.left * 10), Math.round(spec.south * 10)]]),
    ];
    data.buildings.push([spec.id, spec.name, 'apartments', spec.eaves + spec.rise, ring, [], 'hipped']);
  }
}

// True 4-sided hipped/pyramidal shingle roof with overhanging cream soffit eaves & ridge cap
function addHippedRoof(builder, cx, cz, width, depth, eaves, rise, roofColor, ridgeColor, trimColor) {
  const oh = 0.52;
  const hw = width * 0.5 + oh;
  const hd = depth * 0.5 + oh;

  // Wide cream soffit eave box + crisp fascia band + subtle rain gutter lip
  builder.box(width + oh * 2, 0.20, depth + oh * 2, cx, eaves - 0.08, cz, trimColor, 3);
  builder.box(width + oh * 2 + 0.08, 0.08, depth + oh * 2 + 0.08, cx, eaves - 0.14, cz, gutterDark, 0);

  // Ridge runs along the longer horizontal dimension (classic pyramidal/hipped geometry)
  const ridgeAlongZ = depth >= width;
  const ridgeHalf = Math.max(0.35, Math.abs(depth - width) * 0.42);
  const y0 = eaves + 0.02;
  const y1 = eaves + rise;

  const bl = [cx - hw, y0, cz + hd]; // SW
  const br = [cx + hw, y0, cz + hd]; // SE
  const tr = [cx + hw, y0, cz - hd]; // NE
  const tl = [cx - hw, y0, cz - hd]; // NW

  const rA = ridgeAlongZ ? [cx, y1, cz + ridgeHalf] : [cx - ridgeHalf, y1, cz];
  const rB = ridgeAlongZ ? [cx, y1, cz - ridgeHalf] : [cx + ridgeHalf, y1, cz];

  const pos = [];
  function tri(a, b, c) {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  }
  function quad(a, b, c, d) {
    tri(a, b, c);
    tri(a, c, d);
  }

  if (ridgeAlongZ) {
    // South triangle (bl -> br -> rA), North triangle (tr -> tl -> rB)
    tri(bl, br, rA);
    tri(tr, tl, rB);
    // East trapezoid (br -> tr -> rB -> rA), West trapezoid (tl -> bl -> rA -> rB)
    quad(br, tr, rB, rA);
    quad(tl, bl, rA, rB);
  } else {
    // West triangle (tl -> bl -> rA), East triangle (br -> tr -> rB)
    tri(tl, bl, rA);
    tri(br, tr, rB);
    // South trapezoid (bl -> br -> rB -> rA), North trapezoid (tr -> tl -> rA -> rB)
    quad(bl, br, rB, rA);
    quad(tr, tl, rA, rB);
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  builder.add(geo, roofColor, 2);

  // Subtle ridge cap & hip spine trim
  if (ridgeAlongZ) {
    builder.box(0.24, 0.14, ridgeHalf * 2 + 0.22, cx, y1 + 0.04, cz, ridgeColor, 2);
  } else {
    builder.box(ridgeHalf * 2 + 0.22, 0.14, 0.24, cx, y1 + 0.04, cz, ridgeColor, 2);
  }

  // Roof exhaust vents & brick chimney stack tucked cleanly near ridge
  builder.box(0.32, 0.42, 0.32, cx - 1.4, y1 - 0.35, cz - 1.1, gutterDark, 0);
  builder.box(0.40, 0.08, 0.40, cx - 1.4, y1 - 0.12, cz - 1.1, acMetal, 4);
}

function addWindow(builder, x, y, z, w, h, yaw, warm, trimColor, shutters = false) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const put = (bw, bh, bd, u, dy, out, color, finish = 0) => {
    builder.box(bw, bh, bd, x + u * c + out * s, y + dy, z - u * s + out * c, color, finish, yaw);
  };
  // Deep recessed shadow frame + crisp white window trim
  put(w + 0.20, h + 0.18, 0.10, 0, 0, 0.03, trimColor, 3);
  put(w + 0.08, h + 0.08, 0.08, 0, 0, 0.06, frameDark, 0);
  const isWarm = warm === glassWarmA || warm === glassWarmB;
  put(w - 0.02, h - 0.02, 0.04, 0, 0, 0.095, warm, isWarm ? 5 : 6);
  // Crisp double-hung sash mullions
  put(0.055, h, 0.04, 0, 0, 0.115, sash, 0);
  put(w, 0.06, 0.04, 0, 0.02, 0.115, sash, 0);
  // Protruding limestone/brick sill & subtle header lintel
  put(w + 0.30, 0.12, 0.22, 0, -h * 0.5 - 0.11, 0.09, trimColor, 3);
  put(w + 0.24, 0.10, 0.14, 0, h * 0.5 + 0.10, 0.06, '#6e4c3f', 1);
  if (shutters) {
    for (const side of [-1, 1]) {
      put(0.32, h + 0.04, 0.05, side * (w * 0.5 + 0.24), 0, 0.05, shutterColor, 0);
    }
  }
}

function addPatioDoor(builder, x, y, z, w, h, yaw, warm, trimColor) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const put = (bw, bh, bd, u, dy, out, color, finish = 0) => {
    builder.box(bw, bh, bd, x + u * c + out * s, y + dy, z - u * s + out * c, color, finish, yaw);
  };
  put(w + 0.18, h + 0.14, 0.10, 0, 0, 0.03, trimColor, 3);
  put(w + 0.06, h + 0.04, 0.07, 0, 0, 0.06, frameDark, 0);
  const isWarm = warm === glassWarmA || warm === glassWarmB;
  put(w - 0.04, h - 0.04, 0.04, 0, 0, 0.09, warm, isWarm ? 5 : 6);
  put(0.07, h, 0.05, 0, 0, 0.115, sash, 0);
}

function addBalcony(builder, x, y, z, w, d, yaw, deckColor, railColor) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const put = (bw, bh, bd, u, dy, out, color, finish = 0) => {
    builder.box(bw, bh, bd, x + u * c + out * s, y + dy, z - u * s + out * c, color, finish, yaw);
  };
  // Concrete/wood slab + subtle steel support brackets underneath
  put(w, 0.15, d, 0, 0, d * 0.5, deckColor, 4);
  for (const side of [-1, 1]) {
    put(0.10, 0.22, d * 0.85, side * (w * 0.42), -0.16, d * 0.42, railColor, 0);
  }
  // Top & mid horizontal rails + corner posts + picket balusters
  put(w, 0.065, 0.065, 0, 0.96, d - 0.04, railColor, 0);
  put(w, 0.045, 0.045, 0, 0.16, d - 0.04, railColor, 0);
  for (const side of [-1, 1]) {
    put(0.065, 0.065, d, side * (w * 0.5 - 0.04), 0.96, d * 0.5, railColor, 0);
    put(0.065, 0.98, 0.065, side * (w * 0.5 - 0.04), 0.49, d - 0.04, railColor, 0);
  }
  const posts = Math.max(3, Math.round(w / 0.72));
  for (let i = 1; i < posts; i++) {
    const u = -w * 0.5 + (i / posts) * w;
    put(0.036, 0.82, 0.036, u, 0.54, d - 0.04, railColor, 0);
  }
}

function paneColor(seed) {
  const m = ((seed * 17 + 5) % 11 + 11) % 11;
  if (m === 0 || m === 4 || m === 9) return glassWarmA;
  if (m === 7) return glassWarmB;
  return m % 2 ? glassDark : glassMid;
}

function buildApartment(scene, world, material, spec, index, signs) {
  const building = world.buildings.find(entry => entry.id === spec.id);
  if (!building) return;

  const width = spec.right - spec.left;
  const depth = spec.south - spec.north;
  const cx = (spec.left + spec.right) * 0.5 - building.x;
  const cz = (spec.north + spec.south) * 0.5 - building.z;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const floorH = (spec.eaves - 0.55) / spec.floors;
  const b = landmarkBuilder(scene, building, material);

  // Grounded concrete foundation plinth extending cleanly below slope grade
  const baseDrop = -1.35;
  b.box(width + 0.18, 1.85, depth + 0.18, cx, baseDrop + 0.925, cz, foundation, 4);

  if (spec.style === 'hybrid' || spec.style === 'marathon') {
    // Classic Purdue student walk-up: brick first floor + crisp horizontal lap siding upper floors
    const lowerH = floorH + 0.48;
    b.box(width, lowerH, depth, cx, 0.25 + lowerH * 0.5, cz, spec.lowerColor, 1);
    const upperH = spec.eaves - (0.25 + lowerH);
    b.box(width - 0.04, upperH, depth - 0.04, cx, 0.25 + lowerH + upperH * 0.5, cz, spec.upperColor, 4);
    // Limestone/cream water-table belt course between brick & siding
    b.box(width + 0.20, 0.18, depth + 0.20, cx, 0.25 + lowerH, cz, spec.trim, 3);
    // Subtle corner trim boards on the upper siding stories
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.box(0.24, upperH, 0.24, cx + sx * (halfW - 0.08), 0.25 + lowerH + upperH * 0.5, cz + sz * (halfD - 0.08), spec.trim, 3);
      }
    }
  } else {
    // Full warm Purdue red-brown brick 3-story Westwood pavilion with subtle horizontal brick courses
    b.box(width, spec.eaves - 0.25, depth, cx, 0.25 + (spec.eaves - 0.25) * 0.5, cz, spec.lowerColor, 1);
    // Cream stone foundation sill & mid-height belt line
    b.box(width + 0.16, 0.16, depth + 0.16, cx, 0.40, cz, spec.trim, 3);
    b.box(width + 0.12, 0.14, depth + 0.12, cx, 0.38 + floorH, cz, spec.trim, 3);
  }

  // Downspouts cleanly tucked at building corners
  for (const sx of [-1, 1]) {
    b.box(0.11, spec.eaves - 0.35, 0.11, cx + sx * (halfW + 0.06), spec.eaves * 0.5, cz + halfD + 0.04, gutterDark, 0);
  }

  // True 4-sided hipped shingle roof matching real pre-demolition aerial!
  addHippedRoof(b, cx, cz, width, depth, spec.eaves, spec.rise, spec.roof, spec.roofRidge, spec.trim);

  // Projecting SW hipped-roof front wing on 210 W Wood St (visible directly on ESRI ortho!)
  if (spec.swWing) {
    const wSpec = spec.swWing;
    const wW = wSpec.right - wSpec.left;
    const wD = wSpec.south - wSpec.north;
    const wCx = (wSpec.left + wSpec.right) * 0.5 - building.x;
    const wCz = (wSpec.north + wSpec.south) * 0.5 - building.z;
    b.box(wW + 0.14, 1.85, wD + 0.14, wCx, baseDrop + 0.925, wCz, foundation, 4);
    b.box(wW, wSpec.eaves - 0.25, wD, wCx, 0.25 + (wSpec.eaves - 0.25) * 0.5, wCz, spec.lowerColor, 1);
    b.box(wW + 0.16, 0.14, wD + 0.16, wCx, 0.40, wCz, spec.trim, 3);
    addHippedRoof(b, wCx, wCz, wW, wD, wSpec.eaves, wSpec.rise, spec.roof, spec.roofRidge, spec.trim);
    // Front windows on the SW wing facing W Wood St & Tommy Johnston Park
    addWindow(b, wCx - 2.0, 2.05, wCz + wD * 0.5, 1.55, 1.28, 0, paneColor(index * 19 + 3), spec.trim, true);
    addWindow(b, wCx + 1.9, 2.05, wCz + wD * 0.5, 1.55, 1.28, 0, paneColor(index * 19 + 7), spec.trim, true);
    addWindow(b, wCx - wW * 0.5, 2.05, wCz, 1.55, 1.28, -Math.PI / 2, paneColor(index * 19 + 11), spec.trim, false);
  }

  // South (W Wood St / courtyard) & North facades
  for (const [facingZ, yaw] of [[cz + halfD, 0], [cz - halfD, Math.PI]]) {
    const isFront = facingZ > cz;
    const isStreet = isFront && spec.streetFacing;
    const cols = [-width * 0.30, 0, width * 0.30];
    for (let floor = 0; floor < spec.floors; floor++) {
      const fy = 0.42 + (floor + 0.52) * floorH;
      for (let c = 0; c < cols.length; c++) {
        // Skip center ground-floor window on street entrances, and skip SW wing overlap on 210 W Wood
        if (isStreet && floor === 0 && c === 1 && !spec.swWing) continue;
        if (isFront && spec.swWing && floor < 2 && c === 0) continue;
        const isBalconyBay = isStreet && floor > 0 && c === 1 && spec.style !== 'marathon';
        if (isBalconyBay) {
          addPatioDoor(b, cx + cols[c], 0.38 + floor * floorH + 1.12, facingZ, 2.15, 2.08, yaw, paneColor(index * 31 + floor * 7 + c), spec.trim);
          addBalcony(b, cx + cols[c], 0.38 + floor * floorH, facingZ, 3.85, 1.22, yaw, spec.deck, spec.railing);
        } else {
          addWindow(
            b, cx + cols[c], fy, facingZ, 1.72, 1.32, yaw,
            paneColor(index * 31 + floor * 7 + c * 3 + (isFront ? 1 : 2)),
            spec.trim, isStreet && spec.style !== 'westwood'
          );
        }
      }
    }

    if (isStreet) {
      const entryX = spec.swWing ? cx + width * 0.25 : cx;
      const entryZ = spec.swWing ? facingZ : facingZ;
      const groundFront = world.ground(building.x + entryX, building.z + entryZ + 1.4) - building.y;
      const porchY = Math.max(groundFront + 0.32, 0.24);

      // Recessed brick/wood entry vestibule + warm glowing glass door & porch sconce
      b.box(2.55, 2.42, 0.18, entryX, porchY + 1.21, entryZ + 0.05, frameDark, 0);
      b.box(1.12, 2.18, 0.10, entryX - 0.56, porchY + 1.12, entryZ + 0.11, doorWood, 0);
      b.box(1.06, 2.18, 0.10, entryX + 0.56, porchY + 1.12, entryZ + 0.11, glassWarmA, 5);
      // Warm entry porch overhead light fixture
      b.box(0.32, 0.10, 0.32, entryX, porchY + 2.44, entryZ + 0.78, glassWarmB, 5);
      // Covered entry porch hood with neat posts & concrete stoop steps
      b.box(3.45, 0.22, 1.65, entryX, porchY + 2.58, entryZ + 0.80, spec.trim, 3);
      b.box(3.55, 0.12, 1.74, entryX, porchY + 2.72, entryZ + 0.80, spec.roof, 2);
      for (const sx of [-1.46, 1.46]) {
        b.box(0.14, 2.52, 0.14, entryX + sx, porchY + 1.28, entryZ + 1.46, spec.trim, 3);
      }
      b.box(3.35, 0.72, 2.15, entryX, porchY - 0.34, entryZ + 1.02, concrete, 4);

      // Front lawn foundation shrubs flanking the entrance stoop
      for (const sx of [-width * 0.34, width * 0.34]) {
        if (spec.swWing && sx < 0) continue;
        b.box(2.6, 0.72, 1.05, cx + sx, groundFront + 0.42, facingZ + 0.78, hedgeDark, 0);
        b.box(2.1, 0.52, 0.85, cx + sx + 0.15, groundFront + 0.58, facingZ + 0.85, hedgeLight, 0);
      }

      // Authentic concrete front walkways matching ESRI pre-demolition ortho!
      const swWalkZ = 712.8 - building.z;
      const walkY = groundFront + 0.26;
      if (spec.walkKind === 'vsplit') {
        // Iconic Y / V-branching twin walk at 222 W Wood St
        const startZ = entryZ + 2.05;
        const len = Math.max(1.2, swWalkZ - startZ);
        b.box(1.9, 0.16, len, entryX, walkY, startZ + len * 0.5, concrete, 4);
        b.box(1.15, 0.15, len * 0.95, entryX - 1.35, walkY, startZ + len * 0.52, concrete, 4, 0.28);
        b.box(1.15, 0.15, len * 0.95, entryX + 1.35, walkY, startZ + len * 0.52, concrete, 4, -0.28);
      } else if (spec.walkKind === 'curved') {
        const startZ = entryZ + 2.05;
        const len = Math.max(1.2, swWalkZ - startZ);
        b.box(1.65, 0.16, len * 1.08, entryX - 0.75, walkY, startZ + len * 0.52, concrete, 4, -0.24);
      } else if (spec.walkKind === 'diag') {
        const startZ = entryZ + 1.95;
        const len = Math.max(2.0, swWalkZ - startZ);
        const midY = world.ground(building.x + entryX + 0.45, building.z + startZ + len * 0.5) - building.y + 0.22;
        b.box(1.65, 0.32, len * 1.06, entryX + 0.45, midY - 0.06, startZ + len * 0.5, concrete, 4, 0.16);
      }

      // Clean tasteful address plaque mounted beside the entry hood
      signs.push({
        x: building.x + entryX,
        y: building.y + porchY + 2.60,
        z: building.z + entryZ + 1.66,
        w: 2.15,
        h: 0.36,
        label: spec.label,
        sublabel: spec.sublabel,
      });
    }
  }

  // East & West side facades facing the courtyards & parking lot
  const sideBays = Math.max(3, Math.round(depth / 4.2));
  for (const side of [-1, 1]) {
    const faceX = cx + side * halfW;
    const yaw = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    for (let floor = 0; floor < spec.floors; floor++) {
      const fy = 0.42 + (floor + 0.52) * floorH;
      for (let i = 0; i < sideBays; i++) {
        const dz = cz - halfD + ((i + 0.5) / sideBays) * depth;
        const hasBalc = floor > 0 && ((spec.style === 'westwood' && side > 0 && i === Math.floor(sideBays / 2)) ||
          (spec.style === 'hybrid' && side > 0 && floor === 1 && i === 1));
        if (hasBalc) {
          addPatioDoor(b, faceX, 0.38 + floor * floorH + 1.08, dz, 1.95, 2.02, yaw, paneColor(index * 47 + floor * 13 + i * 5), spec.trim);
          addBalcony(b, faceX, 0.38 + floor * floorH, dz, 3.15, 1.12, yaw, spec.deck, spec.railing);
        } else {
          addWindow(
            b, faceX, fy, dz, 1.58, 1.28, yaw,
            paneColor(index * 47 + floor * 13 + i * 5 + (side > 0 ? 3 : 0)),
            spec.trim, false
          );
        }
      }
    }
    // Realistic ground-level A/C condenser units tucked along courtyard walls
    if (side > 0) {
      const acGround = world.ground(building.x + faceX + 0.65, building.z + cz) - building.y;
      for (const dz of [-2.4, 2.4]) {
        b.box(0.68, 0.62, 0.68, faceX + 0.55, acGround + 0.45, cz + dz, acMetal, 4);
        b.box(0.54, 0.06, 0.54, faceX + 0.55, acGround + 0.78, cz + dz, frameDark, 0);
      }
    }
  }

  const mesh = b.finish(spec.name);
  mesh.traverse(node => {
    if (node.isMesh) {
      node.matrixAutoUpdate = false;
      node.updateMatrix();
    }
  });
  return mesh;
}

// Build the light-concrete rear parking lot behind 216 & 210 W Wood St + low front retaining curb
function buildWoodStreetGrounds(scene, world, material) {
  const anchor = world.buildings.find(entry => entry.id === -3102);
  if (!anchor) return;
  const b = landmarkBuilder(scene, anchor, material);

  // Upper concrete rear parking lot (x = 463.5..498.5, z = 656.0..681.5) visible directly on wood_grid.jpg!
  const lotCx = 481.0 - anchor.x;
  const lotCz = 668.5 - anchor.z;
  const lotY = world.ground(481.0, 668.5) - anchor.y + 0.21;
  b.box(35.0, 0.14, 25.5, lotCx, lotY, lotCz, concreteRear, 4);

  // Subtle painted parking stall lines along the north & west edges of the rear concrete lot
  for (let x = 466.5; x <= 495.5; x += 2.75) {
    b.box(0.10, 0.02, 4.6, x - anchor.x, lotY + 0.08, 660.5 - anchor.z, '#e4e2da', 0);
  }

  // Narrow west resident driveway strip between Campus Edge (x=439) and 222 W Wood St (x=445)
  const driveY = world.ground(442.5, 682.0) - anchor.y + 0.21;
  b.box(4.8, 0.14, 54.0, 442.5 - anchor.x, driveY, 682.0 - anchor.z, '#52565c', 4);

  // Terrain-conformed low concrete curb segments along the W Wood St lawn frontage (z = 711.6)
  for (const [x0, x1] of [[445.0, 462.5], [463.5, 480.8], [481.8, 497.6]]) {
    const mx = (x0 + x1) * 0.5;
    const cy = world.ground(mx, 711.6) - anchor.y + 0.22;
    b.box(x1 - x0, 0.30, 0.26, mx - anchor.x, cy - 0.04, 711.6 - anchor.z, concrete, 4);
  }

  const mesh = b.finish('210-222 W Wood Street grounds');
  mesh.traverse(node => {
    if (node.isMesh) {
      node.matrixAutoUpdate = false;
      node.updateMatrix();
    }
  });
  return mesh;
}

function buildSignAtlas(scene, signs) {
  if (!signs.length || typeof document === 'undefined') return;
  const row = 96;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = row * signs.length;
  const ctx = canvas.getContext('2d');
  const planes = signs.map((item, i) => {
    const y0 = i * row;
    ctx.fillStyle = '#252b31';
    ctx.fillRect(0, y0, 512, row);
    ctx.strokeStyle = '#d4b782';
    ctx.lineWidth = 4;
    ctx.strokeRect(5, y0 + 5, 502, row - 10);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f3e7cf';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(item.label, 256, y0 + 36);
    ctx.fillStyle = '#c8b082';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(item.sublabel, 256, y0 + 70);

    const plane = new T.PlaneGeometry(item.w, item.h).translate(item.x, item.y, item.z);
    const uv = plane.attributes.uv;
    for (let v = 0; v < uv.count; v++) {
      uv.setY(v, 1 - (i + (1 - uv.getY(v))) / signs.length);
    }
    return plane;
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    mergeGeometries(planes),
    new T.MeshBasicMaterial({ map })
  );
  mesh.name = '210-222 W Wood Street signage';
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  scene.add(mesh);
  for (const plane of planes) plane.dispose();
}

export function buildWoodStreet(scene, world, material) {
  const signs = [];
  const built = [];
  buildingsSpec.forEach((spec, index) => {
    const g = buildApartment(scene, world, material, spec, index, signs);
    if (g) built.push(g);
  });
  const grounds = buildWoodStreetGrounds(scene, world, material);
  if (grounds) built.push(grounds);

  // Merge all 6 Wood Street pavilions + grounds into 1 single draw call (-12 shadow+main calls)
  const parts = [];
  for (const g of built) {
    g.updateMatrixWorld(true);
    g.traverse(node => {
      if (!node.isMesh || !node.geometry) return;
      const cloned = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
      cloned.applyMatrix4(node.matrixWorld);
      parts.push(cloned);
      node.geometry.dispose();
    });
    scene.remove(g);
  }
  if (parts.length) {
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    const combined = new T.Mesh(merged, material);
    combined.name = '210-222 W Wood Street Apartments';
    combined.castShadow = true;
    combined.receiveShadow = true;
    combined.matrixAutoUpdate = false;
    combined.updateMatrix();
    scene.add(combined);
  }

  buildSignAtlas(scene, signs);
}
