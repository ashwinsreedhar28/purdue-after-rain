import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// Historic pre-2025 low-rise student apartment trio on the north side of West Wood Street
// between Campus Edge (Pierce St) and the S Chauncey Ave parking lot (210-222 W Wood St).
const buildingsSpec = [
  {
    id: -3101,
    name: '222 W Wood Street (Westwood)',
    label: '222 W WOOD',
    sublabel: 'WESTWOOD APTS',
    left: 446.5, right: 460.5, north: 673.0, south: 708.0,
    floors: 3, eaves: 8.7, rise: 2.2,
    lowerColor: '#865446', upperColor: '#8c5a4b', trim: '#b7aa97',
    roof: '#3f4347', railing: '#2c3237', deck: '#776d62',
    style: 'brick3',
  },
  {
    id: -3102,
    name: '216 W Wood Street',
    label: '216 W WOOD',
    sublabel: 'WOOD STREET APTS',
    left: 465.0, right: 479.0, north: 676.0, south: 708.5,
    floors: 3, eaves: 7.8, rise: 2.0,
    lowerColor: '#8b6050', upperColor: '#b5a690', trim: '#cfc4b2',
    roof: '#494c4f', railing: '#31373b', deck: '#7d7367',
    style: 'hybrid',
  },
  {
    id: -3103,
    name: '210 W Wood Street (Marathon)',
    label: '210 W WOOD',
    sublabel: 'MARATHON APTS',
    left: 483.5, right: 497.0, north: 679.0, south: 709.0,
    floors: 2, eaves: 6.3, rise: 2.0,
    lowerColor: '#967058', upperColor: '#9f7b62', trim: '#4b3b33',
    roof: '#4d4642', railing: '#2d3338', deck: '#80766a',
    style: 'walkway2',
  },
];

export const woodStreetIds = buildingsSpec.map(spec => spec.id);
export const woodStreetHeights = Object.fromEntries(
  buildingsSpec.map(spec => [spec.id, +(spec.eaves + spec.rise).toFixed(2)])
);
export const woodStreetLandmark = [
  '210 W Wood Street',
  '210 W Wood Street',
  472,
  694,
  [472, 719, 0.06],
  '210–222 W. Wood St.',
  [472, 714],
  [472, 694],
];

const glassDark = '#415058';
const glassMid = '#51636c';
const glassWarmA = '#d9a45c';
const glassWarmB = '#e4bc78';
const sash = '#c4baa7';
const frameDark = '#2d3338';
const foundation = '#787269';
const concrete = '#98948b';
const doorWood = '#5a3d30';

export function addWoodStreetFootprints(data) {
  for (const spec of buildingsSpec) {
    if (data.buildings.some(([id]) => id === spec.id)) continue;
    const ring = [
      [Math.round(spec.left * 10), Math.round(spec.north * 10)],
      [Math.round(spec.right * 10), Math.round(spec.north * 10)],
      [Math.round(spec.right * 10), Math.round(spec.south * 10)],
      [Math.round(spec.left * 10), Math.round(spec.south * 10)],
    ];
    data.buildings.push([spec.id, spec.name, 'apartments', spec.eaves + spec.rise, ring, [], 'gabled']);
  }
}

function addGabledRoof(builder, width, depth, eaves, rise, roofColor, gableColor, trimColor, finishWall) {
  const halfW = width / 2;
  const gableShape = new T.Shape([
    new T.Vector2(-halfW, 0),
    new T.Vector2(halfW, 0),
    new T.Vector2(0, rise),
  ]);
  const gableGeo = new T.ExtrudeGeometry(gableShape, { depth, bevelEnabled: false })
    .translate(0, eaves, -depth / 2);
  builder.add(gableGeo, gableColor, finishWall);

  const overhangX = 0.42;
  const overhangZ = 0.36;
  const run = halfW + overhangX;
  const slopeLen = Math.hypot(run, rise);
  const tilt = Math.atan2(rise, run);
  const midY = eaves + rise * 0.5 + 0.09;
  for (const side of [-1, 1]) {
    const plane = new T.BoxGeometry(slopeLen, 0.16, depth + overhangZ * 2)
      .rotateZ(-side * tilt)
      .translate(side * (run * 0.5), midY - side * 0, 0);
    builder.add(plane, roofColor, 2);
  }
  builder.box(0.20, 0.18, depth + overhangZ * 2 + 0.06, 0, eaves + rise + 0.16, 0, trimColor, 2);
  // Subtle roof vents / chimney stacks along the ridge.
  for (const dz of [-depth * 0.28, depth * 0.22]) {
    builder.box(0.55, 0.65, 0.55, -0.75, eaves + rise - 0.05, dz, '#6e5247', 1);
    builder.box(0.66, 0.10, 0.66, -0.75, eaves + rise + 0.30, dz, trimColor, 3);
  }
}

function addWindow(builder, x, y, z, w, h, yaw, warm, trimColor) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const put = (bw, bh, bd, u, dy, out, color, finish = 0) => {
    builder.box(bw, bh, bd, x + u * c + out * s, y + dy, z - u * s + out * c, color, finish, yaw);
  };
  put(w + 0.18, h + 0.16, 0.10, 0, 0, 0.03, frameDark, 0);
  const isWarm = warm === glassWarmA || warm === glassWarmB;
  put(w, h, 0.045, 0, 0, 0.075, warm, isWarm ? 5 : 6);
  put(0.05, h, 0.04, 0, 0, 0.10, sash, 0);
  put(w, 0.05, 0.04, 0, -0.06, 0.10, sash, 0);
  put(w + 0.28, 0.11, 0.20, 0, -h * 0.5 - 0.10, 0.08, trimColor, 3);
}

function addBalcony(builder, x, y, z, w, d, yaw, deckColor, railColor) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const put = (bw, bh, bd, u, dy, out, color, finish = 0) => {
    builder.box(bw, bh, bd, x + u * c + out * s, y + dy, z - u * s + out * c, color, finish, yaw);
  };
  put(w, 0.14, d, 0, 0, d * 0.5, deckColor, 4);
  put(w, 0.07, 0.07, 0, 0.96, d - 0.04, railColor, 0);
  put(w, 0.05, 0.05, 0, 0.50, d - 0.04, railColor, 0);
  for (const side of [-1, 1]) {
    put(0.07, 0.07, d, side * (w * 0.5 - 0.04), 0.96, d * 0.5, railColor, 0);
    put(0.07, 0.98, 0.07, side * (w * 0.5 - 0.04), 0.49, d - 0.04, railColor, 0);
  }
  const posts = Math.max(2, Math.round(w / 0.95));
  for (let i = 1; i < posts; i++) {
    const u = -w * 0.5 + (i / posts) * w;
    put(0.045, 0.92, 0.045, u, 0.48, d - 0.04, railColor, 0);
  }
}

function paneColor(seed) {
  const m = ((seed * 17 + 5) % 11 + 11) % 11;
  if (m === 0 || m === 4) return glassWarmA;
  if (m === 7) return glassWarmB;
  return m % 2 ? glassDark : glassMid;
}

function buildApartment(scene, world, material, spec, index, signs) {
  const building = world.buildings.find(entry => entry.id === spec.id);
  if (!building) return;

  const width = spec.right - spec.left;
  const depth = spec.south - spec.north;
  const halfW = width / 2;
  const halfD = depth / 2;
  const floorH = (spec.eaves - 0.55) / spec.floors;
  const b = landmarkBuilder(scene, building, material);

  // Grounded concrete plinth extending below grade to handle the east/south slope cleanly.
  const baseDrop = -1.25;
  b.box(width + 0.16, 1.75, depth + 0.16, 0, baseDrop + 0.875, 0, foundation, 4);

  if (spec.style === 'hybrid') {
    const lowerH = floorH + 0.45;
    b.box(width, lowerH, depth, 0, 0.25 + lowerH / 2, 0, spec.lowerColor, 1);
    const upperH = spec.eaves - (0.25 + lowerH);
    b.box(width - 0.04, upperH, depth - 0.04, 0, 0.25 + lowerH + upperH / 2, 0, spec.upperColor, 4);
    b.box(width + 0.18, 0.18, depth + 0.18, 0, 0.25 + lowerH, 0, spec.trim, 3);
  } else {
    b.box(width, spec.eaves - 0.25, depth, 0, 0.25 + (spec.eaves - 0.25) / 2, 0, spec.lowerColor, 1);
    b.box(width + 0.14, 0.16, depth + 0.14, 0, 0.35 + floorH, 0, spec.trim, 3);
  }

  // Eave fascia band & gabled shingle roof.
  b.box(width + 0.26, 0.22, depth + 0.26, 0, spec.eaves - 0.06, 0, spec.trim, 3);
  addGabledRoof(
    b, width, depth, spec.eaves, spec.rise,
    spec.roof, spec.style === 'hybrid' ? spec.upperColor : spec.lowerColor,
    spec.trim, spec.style === 'hybrid' ? 4 : 1
  );

  // South (W Wood St) & North (rear alley) facades.
  for (const [facingZ, yaw] of [[halfD, 0], [-halfD, Math.PI]]) {
    const isFront = facingZ > 0;
    const cols = [-width * 0.31, 0, width * 0.31];
    for (let floor = 0; floor < spec.floors; floor++) {
      const fy = 0.42 + (floor + 0.52) * floorH;
      for (let c = 0; c < cols.length; c++) {
        if (isFront && floor === 0 && c === 1) continue;
        addWindow(b, cols[c], fy, facingZ, 1.85, 1.32, yaw, paneColor(index * 31 + floor * 7 + c * 3 + (isFront ? 1 : 2)), spec.trim);
      }
      if (isFront && floor > 0 && spec.style !== 'walkway2') {
        addBalcony(b, 0, 0.38 + floor * floorH, facingZ, 4.1, 1.25, 0, spec.deck, spec.railing);
      }
    }
    if (isFront) {
      // Street-facing entrance doorway, canopy, and steps down to the sidewalk grade.
      const groundFront = world.ground(building.x, spec.south + 1.2) - building.y;
      const porchY = Math.max(groundFront + 0.34, 0.22);
      b.box(2.5, 2.38, 0.16, 0, porchY + 1.19, facingZ + 0.04, frameDark, 0);
      b.box(1.1, 2.15, 0.09, -0.58, porchY + 1.12, facingZ + 0.10, doorWood, 0);
      b.box(1.05, 2.15, 0.09, 0.58, porchY + 1.12, facingZ + 0.10, glassWarmA, 0);
      b.box(3.4, 0.18, 1.65, 0, porchY + 2.52, facingZ + 0.80, spec.trim, 3);
      for (const sx of [-1.45, 1.45]) {
        b.box(0.14, 2.50, 0.14, sx, porchY + 1.25, facingZ + 1.48, spec.railing, 0);
      }
      // Concrete stoop and front walk connecting toward the Wood St sidewalk.
      b.box(3.3, 0.55, 2.2, 0, porchY - 0.24, facingZ + 1.05, concrete, 4);
      const walkLen = Math.max(1.2, 712.4 - (spec.south + 2.0));
      b.box(2.1, 0.18, walkLen, 0, groundFront + 0.25, facingZ + 2.0 + walkLen * 0.5, concrete, 4);

      // Address plaque mounted cleanly above the front entry canopy.
      signs.push({
        x: building.x,
        y: building.y + porchY + 2.74,
        z: spec.south + 1.66,
        w: 2.55,
        h: 0.44,
        label: spec.label,
        sublabel: spec.sublabel,
      });
    }
  }

  // East & West long facades facing the courtyards / parking.
  const sideBays = Math.max(5, Math.round(depth / 4.4));
  for (const side of [-1, 1]) {
    const faceX = side * halfW;
    const yaw = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    for (let floor = 0; floor < spec.floors; floor++) {
      const fy = 0.42 + (floor + 0.52) * floorH;
      for (let i = 0; i < sideBays; i++) {
        const dz = -halfD + ((i + 0.5) / sideBays) * depth;
        addWindow(
          b, faceX, fy, dz, 1.65, 1.28, yaw,
          paneColor(index * 47 + floor * 13 + i * 5 + (side > 0 ? 3 : 0)),
          spec.trim
        );
        // Projecting balconies on alternating courtyard bays (classic 1980s Purdue student apts).
        if (spec.style === 'brick3' && floor > 0 && side > 0 && i % 2 === 1 && i < sideBays - 1) {
          addBalcony(b, faceX, 0.38 + floor * floorH, dz, 3.1, 1.10, yaw, spec.deck, spec.railing);
        }
        if (spec.style === 'hybrid' && floor === 1 && side < 0 && (i === 1 || i === sideBays - 2)) {
          addBalcony(b, faceX, 0.38 + floor * floorH, dz, 3.0, 1.05, yaw, spec.deck, spec.railing);
        }
      }
    }
    // Exterior 2nd-floor timber/steel walkway + stair landing on 210 W Wood St ("Marathon").
    if (spec.style === 'walkway2' && side < 0) {
      const deckY = 0.38 + floorH;
      addBalcony(b, faceX, deckY, 0, depth - 3.2, 1.35, yaw, spec.deck, spec.railing);
      for (let p = -halfD + 2.2; p <= halfD - 2.2; p += 4.6) {
        b.box(0.14, deckY + 1.2, 0.14, faceX - 1.24, (deckY - 0.8) * 0.5, p, spec.railing, 0);
      }
      // Exterior wooden/steel staircase near the south end of the courtyard walkway.
      for (let step = 0; step < 9; step++) {
        const t = step / 8;
        b.box(1.05, 0.10, 0.34, faceX - 0.72, 0.25 + t * (deckY - 0.25), halfD - 4.2 + t * 2.8, spec.deck, 4);
      }
    }
  }

  // Subtle dark asphalt rear parking pad connecting behind the building toward the north alley.
  const rearY = world.ground(building.x, spec.north - 5.5) - building.y;
  b.box(width + 3.2, 0.16, 10.5, 0, rearY + 0.24, -halfD - 5.6, '#464a50', 4);

  const mesh = b.finish(spec.name);
  mesh.traverse(node => {
    if (node.isMesh) {
      node.matrixAutoUpdate = false;
      node.updateMatrix();
    }
  });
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
  buildingsSpec.forEach((spec, index) => buildApartment(scene, world, material, spec, index, signs));
  buildSignAtlas(scene, signs);
}
