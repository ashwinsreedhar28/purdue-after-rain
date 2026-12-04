import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkMaterial } from '../facades.js';

export const WALC_ID = 508846031;
export const WALC_HEIGHT = 19.8;

const brick = '#955c4d';
const stone = '#cfc1ab';
const shadowStone = '#7f786e';
const bronze = '#4a4541';
const blackSteel = '#323235';
const eaveHeight = 14.1;
const glazing = ['#647d8a', '#4f6b7b', '#7c9099', '#5f7887'];
const warmGlazing = '#d9a154';
const warmReading = '#dfa85b';
const roofTiles = ['#aa563e', '#93523f', '#b45f45', '#9e503d'];

function batch(evening) {
  const parts = [];
  function add(source, tint) {
    const geo = source.index ? source.toNonIndexed() : source;
    if (geo !== source) source.dispose();
    geo.deleteAttribute('uv');
    const c = new T.Color(tint);
    const rgb = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3));
    parts.push(geo);
  }
  function box(w, h, d, x, y, z, tint, rotation = 0) {
    add(new T.BoxGeometry(w, h, d).rotateY(rotation).translate(x, y, z), tint);
  }
  function walls(ring, y, height, tint) {
    const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)));
    add(new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2).translate(0, y, 0), tint);
  }
  function face(vertices, tint) {
    const positions = [];
    for (let i = 1; i < vertices.length - 1; i++) {
      positions.push(...vertices[0], ...vertices[i], ...vertices[i + 1]);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    add(geo, tint);
  }
  function finish() {
    const geometry = mergeGeometries(parts);
    parts.forEach(part => part.dispose());
    const mesh = new T.Mesh(geometry, landmarkMaterial(evening));
    mesh.name = 'Wilmeth Active Learning Center';
    return mesh;
  }
  return { box, walls, face, finish };
}

function hip(m, x0, x1, z0, z1, eaves, ridge, hipRun) {
  const middle = (z0 + z1) / 2;
  const west = [x0 + hipRun, ridge, middle];
  const east = [x1 - hipRun, ridge, middle];
  const nw = [x0, eaves, z0], ne = [x1, eaves, z0];
  const sw = [x0, eaves, z1], se = [x1, eaves, z1];
  m.face([nw, west, east, ne], roofTiles[0]);
  m.face([sw, se, east, west], roofTiles[2]);
  m.face([nw, sw, west], roofTiles[1]);
  m.face([ne, east, se], roofTiles[3]);
  m.box(x1 - x0, .23, z1 - z0, (x0 + x1) / 2, eaves - .12, middle, blackSteel);
  // Crisp terracotta ridge cap along hipped roofline
  if (x1 - x0 - hipRun * 2 > 1) {
    m.box(x1 - x0 - hipRun * 2 + .2, .22, .34, (x0 + x1) / 2, ridge + .04, middle, '#7f3f30');
  }
}

function facade(m, a, b, base, center) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  const ux = dx / length, uz = dz / length;
  let nx = -uz, nz = ux;
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
  if ((mx - center[0]) * nx + (mz - center[1]) * nz < 0) {
    nx = -nx;
    nz = -nz;
  }
  const angle = Math.atan2(-uz, ux);
  function panel(u, y, w, h, color, out = .14, depth = .10) {
    m.box(w, h, depth, a[0] + ux * u + nx * out, base + y, a[1] + uz * u + nz * out, color, angle);
  }
  return { length, panel };
}

function windows(panel, u, y, w, h, color, options = {}) {
  const { transom = false, thirds = false, sill = true, frame = bronze, out = .16 } = options;
  panel(u, y, w + .20, h + .19, frame, out, .13);
  panel(u, y, w, h, color, out + .08, .06);
  const dividers = thirds ? [-w / 6, w / 6] : [0];
  for (const divider of dividers) panel(u + divider, y, .075, h, frame, out + .13, .055);
  if (transom) {
    panel(u, y + h * .25, w, .080, frame, out + .13, .055);
    panel(u, y + h * .40, w, .050, frame, out + .13, .055);
  }
  if (sill) panel(u, y - h / 2 - .075, w + .29, .115, stone, out + .10, .22);
}

function brickWing(edge, readingRoom) {
  const { panel, length } = edge;
  panel(length / 2, .58, length, 1.19, shadowStone, .055, .11);
  panel(length / 2, 4.61, length, .18, stone, .10, .19);
  panel(length / 2, 13.65, length, .16, stone, .10, .16);
  panel(length / 2, 14.07, length, .26, blackSteel, .22, .42);
  if (length < 4.5) return;
  const columns = Math.max(1, Math.round((length - .85) / 4.7));
  const spacing = length / columns, width = Math.min(2.30, spacing * .62);
  for (let column = 0; column < columns; column++) {
    const u = spacing * (column + .5);
    const glass = glazing[column % glazing.length];
    const options = { frame: stone, thirds: true, transom: true };
    windows(panel, u, 2.55, width, 2.71, column % 3 === 1 ? warmGlazing : glass, options);
    if (readingRoom && column > 2 && column < columns - 3) {
      windows(panel, u, 9.23, width, 7.14, warmReading, options);
    } else {
      windows(panel, u, 7.07, width, 2.08, (column * 3) % 5 === 0 ? warmGlazing : glass, options);
      windows(panel, u, 11.13, width, 2.13, (column * 3 + 2) % 5 === 0 ? warmGlazing : glazing[(column + 2) % glazing.length], options);
    }
    panel(u, 13.94, .15, .33, blackSteel, .65, 1.17);
  }
}

function entrance(edge, kind) {
  const { panel, length } = edge;
  const west = kind === 'west';
  panel(length / 2, 9.46, length, 9.28, stone, .12, .19);
  panel(length / 2, 4.89, length, 1.01, stone, .25, .32);
  panel(length / 2, .39, length, .74, shadowStone, .13, .25);
  panel(length / 2, 13.99, length + .18, .38, blackSteel, .43, .75);
  panel(length / 2, 13.68, length + .08, .22, stone, .26, .34);
  const bays = west ? 7 : 5;
  const step = length / bays;
  for (let i = 0; i < bays; i++) {
    const u = step * (i + .5);
    const glass = i % 2 === 1 ? warmReading : glazing[(i + 1) % glazing.length];
    const windowWidth = step - 1.10;
    windows(panel, u, 9.47, windowWidth, 7.06, glass, { transom: true, thirds: true, out: .29 });
    panel(u, 9.49, windowWidth + .25, .18, bronze, .43, .19);
    panel(u, 7.22, windowWidth + .14, .10, bronze, .42, .12);
    panel(u, 11.72, windowWidth + .14, .10, bronze, .42, .12);
    panel(u, 3.97, windowWidth + .38, .16, '#395559', .86, 1.27);
    windows(panel, u, 2.13, windowWidth + .36, 3.52, i % 3 === 1 ? warmReading : warmGlazing, { frame: blackSteel, thirds: true, sill: false, out: .16 });
    if (i % 2 === 0) {
      panel(u, 1.80, .075, 2.90, bronze, .39, .08);
      panel(u, 1.22, .26, .045, stone, .43, .11);
    }
    if (i > 0) {
      panel(i * step, 2.13, .51, 4.21, stone, .44, .75);
      panel(i * step, .28, .76, .51, shadowStone, .51, .90);
      panel(i * step, 12.98, .20, 1.41, blackSteel, .48, .52);
      panel(i * step, 13.94, .18, .22, blackSteel, .85, 1.64);
    }
  }
}

function inscription(scene, edge, y) {
  // This geometry is paired with a generated label, so it needs no image asset.
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 70px sans-serif';
  ctx.shadowColor = 'rgba(255,248,236,0.45)';
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#2d2622';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('THOMAS S. AND HARVEY D. WILMETH ACTIVE LEARNING CENTER', 1024, 52, 2000);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(new T.PlaneGeometry(26.8, 1.26),
    new T.MeshBasicMaterial({ map, transparent: true, alphaTest: .20 }));
  mesh.rotation.y = -Math.PI / 2;
  mesh.position.set(Math.min(edge[0][0], edge[1][0]) - .46, y + 4.92, (edge[0][1] + edge[1][1]) / 2);
  mesh.name = 'WALC west entrance inscription';
  scene.add(mesh);
}

function brickPlaza(scene, world) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#77716a';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#958077', '#8a7771', '#9c8a80', '#8d7c74', '#9a857a'];
  for (let row = 0; row < 16; row++) {
    for (let column = -1; column < 8; column++) {
      ctx.fillStyle = tones[((row * 17 + column + 9) * 7) % tones.length];
      ctx.fillRect(column * 32 + (row % 2) * 16, row * 16, 31, 15);
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;

  // Lay the paved terrace around the two mapped garden beds, stopping flush at
  // the east edge of the Centennial Mall bike path (road#2979, w=2.8m) so the
  // bike path renders continuously with zero overlap or gap.
  const bikeEast = z => z < 120.2
    ? T.MathUtils.lerp(-2.352, -2.300, (z - 109.5) / 10.7)
    : z < 150.7
      ? T.MathUtils.lerp(-2.300, -2.200, (z - 120.2) / 30.5)
      : T.MathUtils.lerp(-2.200, -2.161, (z - 150.7) / 5.1);
  const tiles = [[bikeEast, 16.3, 109.5, 155.8], [16.3, 22.1, 109.5, 122.8],
    [16.3, 22.1, 132.8, 137.8], [16.3, 22.1, 147.7, 155.8]];
  const coords = [], uv = [];
  function vertex(x, z) {
    coords.push(x, world.ground(x, z) + .292, z);
    uv.push(x / 2.56, z / 2.56);
  }
  for (const [x0Spec, x1, z0, z1] of tiles) {
    const xAt = (z, t) => T.MathUtils.lerp(typeof x0Spec === 'function' ? x0Spec(z) : x0Spec, x1, t);
    const xCount = Math.ceil((x1 - (typeof x0Spec === 'function' ? x0Spec(z0) : x0Spec)) / 3.5);
    const zCount = Math.ceil((z1 - z0) / 3.5);
    for (let iz = 0; iz < zCount; iz++) for (let ix = 0; ix < xCount; ix++) {
      const u0 = ix / xCount, u1 = (ix + 1) / xCount;
      const north = T.MathUtils.lerp(z0, z1, iz / zCount), south = T.MathUtils.lerp(z0, z1, (iz + 1) / zCount);
      const wn = xAt(north, u0), en = xAt(north, u1);
      const ws = xAt(south, u0), es = xAt(south, u1);
      vertex(wn, north); vertex(ws, south); vertex(es, south);
      vertex(wn, north); vertex(es, south); vertex(en, north);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ map }));
  mesh.name = 'WALC brick plaza';
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function plaza(m, world) {
  for (const z of [113.5, 124.2, 143.1, 153.9]) {
    const x = 11;
    const y = world.ground(x, z) + .288;
    m.box(1.7, .41, 3.45, x, y + .21, z, '#a99d8b');
    m.box(1.8, .12, 3.55, x, y + .46, z, '#c0b4a2');
    m.box(1.5, .04, 3.25, x, y + .53, z, '#77745d');
  }
}

export function buildWalc(scene, world) {
  const building = world.buildings.find(building => building.id === WALC_ID);
  if (!building) return;
  const { ring, x, y, z } = building;
  const base = Math.min(y, ...ring.map(([x, z]) => world.ground(x, z))) - .45;
  const model = batch(world.evening);
  model.walls(ring, base, y + eaveHeight - base, brick);

  // The two broad, hipped brick wings flank the recessed Bell Tower-facing front.
  hip(model, 17.4, 78.6, 88.8, 113.6, y + eaveHeight, y + WALC_HEIGHT, 14.1);
  hip(model, 17.8, 79.3, 149.6, 174.8, y + eaveHeight, y + WALC_HEIGHT, 13.5);
  hip(model, 21.1, 74.6, 109.8, 152.9, y + eaveHeight - .07, y + 18.65, 15.4);
  model.box(17.5, .65, 25.8, 48.2, y + 18.44, 131.1, '#555254');
  model.box(16.9, .14, 25.2, 48.2, y + 18.84, 131.1, '#676568');

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const edge = facade(model, a, b, y, [x, z]);
    const meanX = (a[0] + b[0]) / 2, meanZ = (a[1] + b[1]) / 2;
    if (meanX < 25 && meanZ > 120 && meanZ < 146 && edge.length > 28) {
      entrance(edge, 'west');
      inscription(scene, [a, b], y);
    } else if (meanX > 71 && meanZ > 126 && meanZ < 144 && edge.length > 20) {
      entrance(edge, 'east');
    } else {
      brickWing(edge, meanZ < 93 && edge.length > 35);
    }
  }
  brickPlaza(scene, world);
  plaza(model, world);
  scene.add(model.finish());
}
