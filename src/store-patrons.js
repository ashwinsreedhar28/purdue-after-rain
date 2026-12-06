import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { enhanceCharacterMaterial } from './character-lighting.js';
import { isStoreOpen, storeHoursFor } from './store-hours.js';

// Open-hours Store & Restaurant Patrons across Purdue & West Lafayette (all 3 layers):
//   Layer 1: Open-only backlit low-relief window patrons inside mapped storefront glass bays
//   Layer 2: Real 3D instanced seated diners at sidewalk bistro tables + doorway regulars
//   Layer 3: Real 3D patrons along bespoke glass-front landmarks (Target, Von's, McDonald's,
//            standalone dining, Rise/Hub Chauncey podiums, corner-entrance shops, etc.)
//
// Performance & memory guardrails:
// - 0 textures, 0 canvases, 0 audio oscillators, 0 per-frame allocations.
// - At most 3 global dynamically-compacted InstancedMeshes (windowMesh, seatedMesh, standingMesh).
// - Strictly culled by distance (Low 68m, Medium 88m, High 122m) so Spawn, Engineering Fountain,
//   PMU, and 210 W Wood St incur 0 draw calls and 0 triangles.
// - Strictly gated by real West Lafayette operating hours (isStoreOpen): 0 people when closed.

const MAX_WINDOW = 280;
const MAX_SEATED = 140;
const MAX_STANDING = 180;

// Collegiate wardrobe palette applied exclusively to torsos/sleeves via aTintMask = 1.0
const TOP_PALETTE = [
  '#c9a86a', // Purdue Old Gold
  '#23262c', // Boiler Black
  '#38495c', // Slate Navy
  '#7c353a', // Purdue Brick / Burgundy
  '#3a5443', // Forest Green
  '#9c988e', // Heather Gray
  '#d8d1c2', // Cream Sweatshirt
  '#5a6778', // Steel Blue
  '#8c5a3c', // Autumn Rust
  '#4e465c', // Plum / Charcoal
  '#6a7759', // Olive Jacket
  '#b5915b', // Warm Tan Flannel
  '#313a42', // Dark Denim
  '#a64642', // Crimson Hoodie
  '#4f6a74', // Teal Pullover
  '#c4beb2', // Oatmeal Knit
];

const WINDOW_PALETTE = [
  '#3e332a', '#2c2725', '#46372c', '#35312e', '#4c3c30', '#2f2c30',
];

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function makeRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Smooth time-of-day occupancy [0..1] for an open store/restaurant; 0 when closed.
export function storeOccupancy(kind, shop, hour) {
  const hours = shop?.hours || storeHoursFor(shop);
  if (!isStoreOpen(hours, hour)) return 0;
  const h = ((hour % 24) + 24) % 24;
  if (kind === 'cafe') {
    if (/Vienna/i.test(shop?.name || '') && (h >= 14.0 || h < 1.0)) return 1.0;
    if (h >= 7.2 && h <= 10.6) return 1.0;
    if (h >= 12.5 && h <= 16.8) return 0.85;
    return 0.58;
  }
  if (kind === 'pub') {
    if (h >= 20.5 || h < 2.5) return 1.0;
    if (h >= 17.0 && h < 20.5) return 0.85;
    return 0.52;
  }
  if (kind === 'pizza') {
    if ((h >= 11.2 && h <= 14.0) || (h >= 17.2 && h <= 20.8)) return 1.0;
    if (h >= 21.0 || h < 2.0) return 0.90;
    return 0.58;
  }
  if (kind === 'ice_cream') {
    if (h >= 14.0 && h <= 21.5) return 0.95;
    return 0.62;
  }
  if (kind === 'fast_casual' || kind === 'asian') {
    if ((h >= 11.2 && h <= 14.2) || (h >= 17.0 && h <= 20.5)) return 1.0;
    return 0.60;
  }
  // Retail, bookstores, pharmacy, salons, markets
  if (h >= 11.0 && h <= 17.5) return 0.92;
  return 0.58;
}

// Build non-indexed vertex-colored geometry with aTintMask attribute (1 = clothing tintable by instanceColor, 0 = fixed)
function mergeMaskedParts(partSpecs) {
  const geos = [];
  const tmpColor = new T.Color();
  for (let i = 0; i < partSpecs.length; i++) {
    const [raw, hex, mask] = partSpecs[i];
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (g !== raw) raw.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    const cols = new Float32Array(count * 3);
    const masks = new Float32Array(count);
    tmpColor.set(hex);
    for (let v = 0; v < count; v++) {
      tmpColor.toArray(cols, v * 3);
      masks[v] = mask;
    }
    g.setAttribute('color', new T.BufferAttribute(cols, 3));
    g.setAttribute('aTintMask', new T.BufferAttribute(masks, 1));
    geos.push(g);
  }
  const merged = mergeGeometries(geos, false);
  for (let i = 0; i < geos.length; i++) geos[i].dispose();
  return merged;
}

// Layer 1: Grounded low-relief indoor restaurant/shop diner behind glass (~84 tris, depth 0.036m, anchored to sill)
function buildWindowPatronGeo() {
  return mergeMaskedParts([
    // Warm-lit head + hair cap
    [new T.BoxGeometry(0.21, 0.23, 0.034).translate(0, 0.72, 0), '#d9ad8a', 0],
    [new T.BoxGeometry(0.225, 0.095, 0.036).translate(0, 0.82, 0.002), '#2b2019', 0],
    // Neck
    [new T.BoxGeometry(0.085, 0.07, 0.028).translate(0, 0.59, 0), '#ce9f7d', 0],
    // Collegiate hoodie / sweater torso (tinted by vibrant TOP_PALETTE via instanceColor)
    [new T.BoxGeometry(0.42, 0.46, 0.036).translate(0, 0.33, 0), '#ffffff', 1],
    // Arms resting toward indoor counter/table
    [new T.BoxGeometry(0.10, 0.24, 0.032).rotateZ(-0.14).translate(-0.24, 0.28, 0.004), '#ffffff', 1],
    [new T.BoxGeometry(0.10, 0.24, 0.032).rotateZ(0.20).translate(0.24, 0.29, 0.005), '#ffffff', 1],
    // Ceramic ramen bowl / coffee cup on window counter ledge
    [new T.BoxGeometry(0.10, 0.08, 0.032).translate(0.12, 0.13, 0.008), '#f4ead6', 0],
    // Grounded dark-wood restaurant booth/counter apron extending cleanly down to the window sill (no floating torsos!)
    [new T.BoxGeometry(0.56, 0.055, 0.034).translate(0, 0.07, 0.006), '#5a3d29', 0],
    [new T.BoxGeometry(0.54, 0.28, 0.028).translate(0, -0.09, 0.002), '#2d2119', 0],
  ]);
}

// Layer 2/3: Real 3D seated Boilermaker student (~168 tris, grounded at chair base y = 0, facing +Z)
function buildSeatedPatronGeo() {
  return mergeMaskedParts([
    // Head & hair cap
    [new T.BoxGeometry(0.20, 0.22, 0.20).translate(0, 1.24, 0.02), '#d8ae8c', 0],
    [new T.BoxGeometry(0.215, 0.09, 0.215).translate(0, 1.33, 0.01), '#35271e', 0],
    [new T.BoxGeometry(0.08, 0.06, 0.08).translate(0, 1.11, 0.02), '#d2a684', 0],
    // Hoodie / jacket torso (aTintMask = 1 -> per-instance collegiate palette)
    [new T.BoxGeometry(0.38, 0.48, 0.22).translate(0, 0.85, -0.02), '#ffffff', 1],
    // Upper arms + forearms resting toward tabletop
    [new T.BoxGeometry(0.10, 0.26, 0.11).rotateX(-0.45).translate(-0.23, 0.88, 0.06), '#ffffff', 1],
    [new T.BoxGeometry(0.10, 0.26, 0.11).rotateX(-0.45).translate(0.23, 0.88, 0.06), '#ffffff', 1],
    [new T.BoxGeometry(0.085, 0.085, 0.24).translate(-0.18, 0.77, 0.22), '#ffffff', 1],
    [new T.BoxGeometry(0.085, 0.085, 0.24).translate(0.18, 0.77, 0.22), '#ffffff', 1],
    // Hands
    [new T.BoxGeometry(0.07, 0.06, 0.08).translate(-0.16, 0.77, 0.34), '#d8ae8c', 0],
    [new T.BoxGeometry(0.07, 0.06, 0.08).translate(0.16, 0.77, 0.34), '#d8ae8c', 0],
    // Pelvis & forward thighs resting on chair seat (y = 0.45)
    [new T.BoxGeometry(0.36, 0.14, 0.26).translate(0, 0.55, 0.03), '#343e4c', 0],
    [new T.BoxGeometry(0.14, 0.13, 0.36).translate(-0.10, 0.52, 0.22), '#343e4c', 0],
    [new T.BoxGeometry(0.14, 0.13, 0.36).translate(0.10, 0.52, 0.22), '#343e4c', 0],
    // Vertical calves & sneakers grounded at y = 0
    [new T.BoxGeometry(0.11, 0.40, 0.12).translate(-0.10, 0.26, 0.36), '#303946', 0],
    [new T.BoxGeometry(0.11, 0.40, 0.12).translate(0.10, 0.26, 0.36), '#303946', 0],
    [new T.BoxGeometry(0.11, 0.08, 0.21).translate(-0.10, 0.04, 0.40), '#d6d2c8', 0],
    [new T.BoxGeometry(0.11, 0.08, 0.21).translate(0.10, 0.04, 0.40), '#d6d2c8', 0],
  ]);
}

// Layer 2/3: Real 3D standing Boilermaker customer (~176 tris, grounded at y = 0, facing +Z)
function buildStandingPatronGeo() {
  return mergeMaskedParts([
    // Head & hair cap
    [new T.BoxGeometry(0.20, 0.22, 0.20).translate(0, 1.56, 0), '#d4a988', 0],
    [new T.BoxGeometry(0.215, 0.09, 0.215).translate(0, 1.65, -0.01), '#2f241d', 0],
    [new T.BoxGeometry(0.08, 0.06, 0.08).translate(0, 1.43, 0), '#ce9f7e', 0],
    // Torso / hoodie / jacket (aTintMask = 1)
    [new T.BoxGeometry(0.39, 0.54, 0.22).translate(0, 1.14, 0), '#ffffff', 1],
    // Left arm relaxed, right arm slightly bent holding a coffee cup/bag
    [new T.BoxGeometry(0.10, 0.46, 0.10).rotateZ(0.06).translate(-0.25, 1.13, 0.01), '#ffffff', 1],
    [new T.BoxGeometry(0.10, 0.28, 0.10).rotateX(-0.25).translate(0.25, 1.22, 0.04), '#ffffff', 1],
    [new T.BoxGeometry(0.09, 0.22, 0.09).rotateX(-1.05).translate(0.23, 1.06, 0.16), '#ffffff', 1],
    // Hands
    [new T.BoxGeometry(0.07, 0.08, 0.07).translate(-0.26, 0.87, 0.01), '#d4a988', 0],
    [new T.BoxGeometry(0.07, 0.07, 0.07).translate(0.22, 1.03, 0.27), '#d4a988', 0],
    // Subtle takeaway cup / coffee cup
    [new T.BoxGeometry(0.065, 0.11, 0.065).translate(0.22, 1.08, 0.29), '#e8e0cf', 0],
    // Jeans / pants legs
    [new T.BoxGeometry(0.15, 0.78, 0.16).translate(-0.10, 0.47, 0.01), '#35404e', 0],
    [new T.BoxGeometry(0.15, 0.78, 0.16).translate(0.10, 0.47, -0.02), '#35404e', 0],
    // Sneakers grounded at y = 0
    [new T.BoxGeometry(0.12, 0.09, 0.23).translate(-0.10, 0.045, 0.05), '#d8d4ca', 0],
    [new T.BoxGeometry(0.12, 0.09, 0.23).translate(0.10, 0.045, 0.01), '#282c32', 0],
  ]);
}

// Patch a MeshLambertMaterial so instanceColor modulates ONLY vertices with aTintMask == 1.0
function makeMaskedCharacterMaterial(opts = {}, useCharLighting = true) {
  const mat = new T.MeshLambertMaterial({
    color: '#ffffff',
    vertexColors: true,
    ...opts,
  });
  const prevCompile = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aTintMask;'
      )
      .replace(
        '#include <color_vertex>',
        `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
          vColor = vec4( 1.0 );
        #endif
        #ifdef USE_COLOR_ALPHA
          vColor *= color;
        #elif defined( USE_COLOR )
          vColor.rgb *= color;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb *= mix( vec3( 1.0 ), instanceColor.rgb, aTintMask );
        #endif`
      );
  };
  mat.customProgramCacheKey = () => (useCharLighting ? 'store-patron-masked-lit' : 'store-patron-masked-win');
  if (useCharLighting) enhanceCharacterMaterial(mat);
  return mat;
}

// Exclusion zones already densely populated by dedicated modules (chauncey-patios.js, frieda-parker.js)
function inExistingPatioOrInterior(x, z) {
  // Noodles & Co south patio (chauncey-patios.js)
  if (x >= 594.8 && x <= 607.2 && z >= 507.0 && z <= 512.5) return true;
  // Vienna Espresso Bar courtyard & front sidewalk patio (chauncey-patios.js)
  if (x >= 517.2 && x <= 534.5 && z >= 497.5 && z <= 510.2) return true;
  // Frieda Parker Hall 1st-floor Chick-fil-A & Jersey Mike's (frieda-parker.js)
  if (x >= -532 && x <= -476 && z >= 10 && z <= 42) return true;
  return false;
}

// Check if a night-bar queue (bar-lines.js) owns this venue during late-night hours (19:30–03:30)
function isBarQueueTime(name, hour) {
  const h = ((hour % 24) + 24) % 24;
  if (!(h >= 19.3 || h < 3.5)) return false;
  return /Harry|Brother|Where Else|Neon Cactus/i.test(name || '');
}

// Explicit Layer 3 flagship glass-front landmark spots skipped by storefronts.js (`modeled` Set)
// Coordinates are verified against real storefront facades and checked with !buildingAt / !nearStreet.
const FLAGSHIP_FRONTS = [
  // Target (Chauncey, State St south-facing glazing & corner entrance)
  { name: 'Target', type: 'supermarket', kind: 'retail', x: 479.3, z: 503.6, nx: 0, nz: 1, width: 12.0, slots: 4 },
  // Von's Shops (W State St north-facing glass bays: Books, Records, Comics, Beads)
  { name: 'Von’s Shops', type: 'books', kind: 'retail', x: 425.0, z: 521.4, nx: 0, nz: -1, width: 10.5, slots: 4 },
  // McDonald's · State Street (south-facing glazing near entry)
  { name: "McDonald's", type: 'fast_food', kind: 'fast_casual', x: 759.5, z: 651.2, nx: -0.35, nz: -0.94, width: 7.5, slots: 3 },
  // McDonald's · Stadium Avenue (north-facing glazing near entry)
  { name: "McDonald's", type: 'fast_food', kind: 'fast_casual', x: 56.5, z: -283.5, nx: 0.30, nz: -0.95, width: 7.5, slots: 3 },
  // Harry's Chocolate Shop (daytime/happy-hour sidewalk regulars; yields to bar-lines.js after 19:30)
  { name: 'Harry’s Chocolate Shop', type: 'bar', kind: 'pub', x: 401.2, z: 518.6, nx: 0, nz: -1, width: 6.0, slots: 2 },
  // Brother's Bar & Grill (afternoon/early-evening patrons; yields to bar-lines.js after 19:30)
  { name: "Brother's", type: 'bar', kind: 'pub', x: 457.2, z: 503.4, nx: 0, nz: 1, width: 5.5, slots: 2 },
  // Where Else? Bar (early-evening patrons; yields to bar-lines.js after 19:30)
  { name: 'Where Else', type: 'bar', kind: 'pub', x: 448.3, z: 503.4, nx: 0, nz: 1, width: 4.6, slots: 2 },
  // Neon Cactus (Levee entrance patrons during early open; yields to bar-lines.js)
  { name: 'Neon Cactus', type: 'bar', kind: 'pub', x: 1126.5, z: 589.5, nx: -0.6, nz: 0.8, width: 6.0, slots: 2 },
];

export function buildStorePatrons(scene, world, { storefrontWindows = [], bistroTables = [], bespokeFronts = [], nearStreet = () => false } = {}) {
  const windowSlots = [];
  const seatedSlots = [];
  const standingSlots = [];

  const colorObj = new T.Color();

  // ---- LAYER 1: Backlit Indoor Window Patrons inside EVERY mapped storefront ----
  for (let i = 0; i < storefrontWindows.length; i++) {
    const sw = storefrontWindows[i];
    const { x, z, nx, nz, sidewalkY, width, yaw, kind, shop } = sw;
    if (!shop || width < 2.4) continue;
    const rng = makeRand(hashSeed((shop.name || '') + ':win:' + i));
    const tx = nz, tz = -nx; // tangent along storefront wall
    const isEatery = kind !== 'retail';

    // 2 bays (left & right of center glass door) -> up to 4 vivid indoor diners during rush, 2+ off-peak
    const bayOffsets = width >= 4.2
      ? [-width * 0.34, -width * 0.19, width * 0.19, width * 0.34]
      : [-width * 0.27, width * 0.27];
    const ranks = bayOffsets.length === 4 ? [0.14, 0.46, 0.24, 0.68] : [0.14, 0.44];

    for (let b = 0; b < bayOffsets.length; b++) {
      const u = bayOffsets[b] + (rng() - 0.5) * 0.16;
      // Sit 0.312m out from building wall (0.022m proud of signPanel at 0.29m -> sleek glass-plane depth, 0 Z-fighting)
      const px = x + tx * u + nx * 0.312;
      const pz = z + tz * u + nz * 0.312;
      // Grounded cleanly to the lower glass sill (~sidewalkY + 0.44) so the counter apron meets the kickplate flush
      const py = sidewalkY + (isEatery ? 0.64 + rng() * 0.04 : 0.68 + rng() * 0.05);
      const scale = 0.92 + rng() * 0.14;
      const colHex = TOP_PALETTE[Math.floor(rng() * TOP_PALETTE.length)];
      colorObj.set(colHex);
      windowSlots.push({
        x: px,
        y: py,
        z: pz,
        yaw,
        scale,
        rank: ranks[b],
        phase: rng() * Math.PI * 2,
        kind,
        shop,
        r: colorObj.r,
        g: colorObj.g,
        b: colorObj.b,
      });
    }
  }

  // ---- LAYER 1B: Grounded Indoor Window Diners strictly inside Bespoke Floor-to-Ceiling Glass Bays ----
  const BESPOKE_WINDOW_DINERS = [
    // Strings Ramen SE corner glowing sidelights (strictly inside glass, never on solid brick piers!)
    { name: 'Strings', kind: 'asian', x: 569.50, z: 505.30, yaw: 0.825, offsets: [-1.22, 1.22], d: 0.18 },
    // Noodles & Company grand chamfered SW corner bay windows
    { name: 'Noodles & Company', kind: 'asian', x: 593.05, z: 504.80, yaw: -0.834, offsets: [-2.82, -2.38, 2.38, 2.82], d: 0.16 },
    // Greyhouse Coffee corner display windows (Northwestern & State St)
    { name: 'Greyhouse Coffee', kind: 'cafe', x: 500.08, z: 501.40, yaw: -1.608, offsets: [-0.82, 0.82], d: 0.16 },
    { name: 'Greyhouse Coffee', kind: 'cafe', x: 503.40, z: 504.46, yaw: -0.019, offsets: [-0.90, 0.90], d: 0.16 },
    // Mad Mushroom Pizza Pierce St display bay
    { name: 'Mad Mushroom Pizza', kind: 'pizza', x: 402.28, z: 496.80, yaw: -1.567, offsets: [-0.72, 0.72], d: 0.16 },
    // Potbelly Sandwich Shop Northwestern Ave sidelights
    { name: 'Potbelly', kind: 'fast_casual', x: 482.96, z: 448.80, yaw: 1.562, offsets: [-1.06, 1.06], d: 0.18 },
  ];
  for (let i = 0; i < BESPOKE_WINDOW_DINERS.length; i++) {
    const bw = BESPOKE_WINDOW_DINERS[i];
    const shopObj = { name: bw.name, type: 'restaurant', hours: storeHoursFor({ name: bw.name, type: 'restaurant' }) };
    const rng = makeRand(hashSeed(bw.name + ':bwin:' + i));
    const c = Math.cos(bw.yaw), s = Math.sin(bw.yaw);
    const baseY = world.ground(bw.x + s * 0.9, bw.z + c * 0.9) + 0.28;
    for (let j = 0; j < bw.offsets.length; j++) {
      const u = bw.offsets[j];
      const px = bw.x + c * u + s * bw.d;
      const pz = bw.z - s * u + c * bw.d;
      const py = baseY + 0.72 + rng() * 0.04;
      const colHex = TOP_PALETTE[Math.floor(rng() * TOP_PALETTE.length)];
      colorObj.set(colHex);
      windowSlots.push({
        x: px,
        y: py,
        z: pz,
        yaw: bw.yaw,
        scale: 0.96 + rng() * 0.14,
        rank: j % 2 === 0 ? 0.14 : 0.44,
        phase: rng() * Math.PI * 2,
        kind: bw.kind,
        shop: shopObj,
        r: colorObj.r,
        g: colorObj.g,
        b: colorObj.b,
      });
    }
  }

  // ---- LAYER 2A: Real 3D Seated Diners at Sidewalk Bistro Tables ----
  for (let i = 0; i < bistroTables.length; i++) {
    const t = bistroTables[i];
    const { x: tx, y: ty, z: tz, yaw: tableYaw, kind, shop } = t;
    if (!shop || inExistingPatioOrInterior(tx, tz)) continue;
    const rng = makeRand(hashSeed((shop.name || '') + ':tbl:' + i));
    const cosY = Math.cos(tableYaw), sinY = Math.sin(tableYaw);
    const sides = [-1, 1];
    const ranks = [0.12, 0.42]; // Pairs of friends eating together during open hours!
    for (let sIdx = 0; sIdx < sides.length; sIdx++) {
      const side = sides[sIdx];
      const px = tx + cosY * (side * 0.62);
      const pz = tz - sinY * (side * 0.62);
      if (inExistingPatioOrInterior(px, pz) || world.buildingAt(px, pz)) continue;
      const seatYaw = tableYaw + (side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5) + (rng() - 0.5) * 0.16;
      const scale = 0.92 + rng() * 0.13;
      colorObj.set(TOP_PALETTE[Math.floor(rng() * TOP_PALETTE.length)]);
      seatedSlots.push({
        x: px,
        y: ty,
        z: pz,
        yaw: seatYaw,
        scale,
        rank: ranks[sIdx],
        phase: rng() * Math.PI * 2,
        kind,
        shop,
        r: colorObj.r,
        g: colorObj.g,
        b: colorObj.b,
      });
    }
  }

  // Helper to place validated 3D standing customers outside a storefront or bespoke glass facade
  const placedStandingPts = [];
  function tryAddStanding(px, pz, faceYaw, kind, shop, rank, rng, skipQueueCheck = false) {
    if (inExistingPatioOrInterior(px, pz)) return false;
    if (world.buildingAt(px, pz) || nearStreet(px, pz, 0.90)) return false;
    // Keep clean spacing between standing patrons and bistro tables
    for (let k = 0; k < placedStandingPts.length; k++) {
      const o = placedStandingPts[k];
      const dx = o[0] - px, dz = o[1] - pz;
      if (dx * dx + dz * dz < 1.15 * 1.15) return false;
    }
    for (let k = 0; k < bistroTables.length; k++) {
      const bt = bistroTables[k];
      const dx = bt.x - px, dz = bt.z - pz;
      if (dx * dx + dz * dz < 1.35 * 1.35) return false;
    }
    const py = world.ground(px, pz) + 0.28;
    const scale = 0.92 + rng() * 0.14;
    colorObj.set(TOP_PALETTE[Math.floor(rng() * TOP_PALETTE.length)]);
    placedStandingPts.push([px, pz]);
    standingSlots.push({
      x: px,
      y: py,
      z: pz,
      yaw: faceYaw,
      scale,
      rank,
      phase: rng() * Math.PI * 2,
      kind,
      shop,
      skipQueueCheck,
      r: colorObj.r,
      g: colorObj.g,
      b: colorObj.b,
    });
    return true;
  }

  // ---- LAYER 2B: Real 3D Doorway / Window-Shopping Customers outside Standard Open Storefronts ----
  for (let i = 0; i < storefrontWindows.length; i++) {
    const sw = storefrontWindows[i];
    const { x, z, nx, nz, width, yaw, kind, shop } = sw;
    if (!shop) continue;
    const rng = makeRand(hashSeed((shop.name || '') + ':stand:' + i));
    const tx = nz, tz = -nx;
    // Place 1–2 casual patrons browsing the display window or chatting near the doorway
    const candidates = [
      { u: -Math.min(width * 0.30, 1.55), d: 0.95 + rng() * 0.25, rank: 0.32, lookIn: true },
      { u: Math.min(width * 0.28, 1.45), d: 1.05 + rng() * 0.25, rank: 0.72, lookIn: false },
    ];
    for (let c = 0; c < candidates.length; c++) {
      const cand = candidates[c];
      const px = x + tx * cand.u + nx * cand.d;
      const pz = z + tz * cand.u + nz * cand.d;
      // Either looking into the storefront display window or angled casually toward the street/companion
      const faceYaw = cand.lookIn
        ? yaw + Math.PI + (rng() - 0.5) * 0.55
        : yaw + (c === 0 ? 0.6 : -0.6) + (rng() - 0.5) * 0.45;
      tryAddStanding(px, pz, faceYaw, kind, shop, cand.rank, rng, false);
    }
  }

  // ---- LAYER 3: Bespoke Glass-Front Landmarks (Standalone Dining, Chauncey Podiums, Corner Entrances, Flagships) ----
  const seenBespokeNames = new Set();
  for (let i = 0; i < bespokeFronts.length; i++) {
    const bf = bespokeFronts[i];
    const { x, z, nx, nz, width, yaw, kind, shop } = bf;
    if (!shop) continue;
    if (shop.name === 'Chick-fil-A' || shop.name === "Jersey Mike's") continue; // Owned by frieda-parker.js
    const rng = makeRand(hashSeed((shop.name || '') + ':bespoke:' + i));
    seenBespokeNames.add(shop.name);
    const tx = nz, tz = -nx;
    const span = Math.max(width || 5.0, 4.5);
    const offsets = [-span * 0.42, -span * 0.18, span * 0.20, span * 0.44];
    const ranks = [0.22, 0.54, 0.38, 0.78];
    for (let j = 0; j < offsets.length; j++) {
      const u = offsets[j] + (rng() - 0.5) * 0.30;
      const d = 0.85 + rng() * 0.55;
      const px = x + tx * u + nx * d;
      const pz = z + tz * u + nz * d;
      const lookIn = j % 2 === 0;
      const faceYaw = lookIn
        ? yaw + Math.PI + (rng() - 0.5) * 0.5
        : yaw + (rng() - 0.5) * 1.1;
      tryAddStanding(px, pz, faceYaw, kind, shop, ranks[j], rng, false);
    }
  }

  // Flagship modeled spots (Target, Von's, McDonald's, daytime Harry's/Brothers/Where Else/Neon Cactus)
  for (let i = 0; i < FLAGSHIP_FRONTS.length; i++) {
    const fl = FLAGSHIP_FRONTS[i];
    if (seenBespokeNames.has(fl.name) && fl.name !== "McDonald's") continue;
    const shopObj = { name: fl.name, type: fl.type, hours: storeHoursFor({ name: fl.name, type: fl.type }) };
    const rng = makeRand(hashSeed(fl.name + ':flag:' + i));
    const nl = Math.hypot(fl.nx, fl.nz) || 1;
    const nx = fl.nx / nl, nz = fl.nz / nl;
    const tx = nz, tz = -nx;
    const yaw = Math.atan2(nx, nz);
    const count = fl.slots || 3;
    for (let j = 0; j < count; j++) {
      const frac = count === 1 ? 0 : (j / (count - 1) - 0.5);
      const u = frac * fl.width * 0.78 + (rng() - 0.5) * 0.4;
      // Try progressive outward offsets so we land cleanly on clear sidewalk outside the custom facade
      for (const d of [0.95, 1.55, 2.25]) {
        const px = fl.x + tx * u + nx * d;
        const pz = fl.z + tz * u + nz * d;
        const faceYaw = (j % 2 === 0)
          ? yaw + Math.PI + (rng() - 0.5) * 0.55
          : yaw + (rng() - 0.5) * 1.1;
        const rank = 0.24 + (j / Math.max(1, count)) * 0.58;
        if (tryAddStanding(px, pz, faceYaw, fl.kind, shopObj, rank, rng, false)) break;
      }
    }
  }

  // ---- Build the 3 global dynamically-compacted InstancedMeshes ----
  const group = new T.Group();
  group.name = 'Store & Restaurant Patrons';

  const windowGeo = buildWindowPatronGeo();
  const windowMat = makeMaskedCharacterMaterial({
    transparent: true,
    opacity: 0.90,
    depthWrite: true,
    emissive: new T.Color('#7a5732'),
    emissiveIntensity: 0.22,
  }, true);
  const windowMesh = new T.InstancedMesh(windowGeo, windowMat, MAX_WINDOW);
  windowMesh.count = 0;
  windowMesh.visible = false;
  windowMesh.frustumCulled = false;
  windowMesh.raycast = () => {};
  group.add(windowMesh);

  const seatedGeo = buildSeatedPatronGeo();
  const seatedMat = makeMaskedCharacterMaterial({}, true);
  const seatedMesh = new T.InstancedMesh(seatedGeo, seatedMat, MAX_SEATED);
  seatedMesh.count = 0;
  seatedMesh.visible = false;
  seatedMesh.frustumCulled = false;
  seatedMesh.castShadow = false;
  seatedMesh.receiveShadow = true;
  seatedMesh.raycast = () => {};
  group.add(seatedMesh);

  const standingGeo = buildStandingPatronGeo();
  const standingMat = makeMaskedCharacterMaterial({}, true);
  const standingMesh = new T.InstancedMesh(standingGeo, standingMat, MAX_STANDING);
  standingMesh.count = 0;
  standingMesh.visible = false;
  standingMesh.frustumCulled = false;
  standingMesh.castShadow = false;
  standingMesh.receiveShadow = true;
  standingMesh.raycast = () => {};
  group.add(standingMesh);

  scene.add(group);

  // Pre-allocated scratch objects (0 per-frame allocations)
  const dummy = new T.Object3D();
  const instCol = new T.Color();
  let lastX = Infinity;
  let lastZ = Infinity;
  let lastTier = -1;
  let lastHourBucket = -1;
  let lastActive = null;
  let lastAnimTime = -1;

  function update(x, z, active, tier = 1, hour = 13, evening = 0.2) {
    if (!active) {
      if (lastActive !== false) {
        lastActive = false;
        windowMesh.visible = false;
        seatedMesh.visible = false;
        standingMesh.visible = false;
        windowMesh.count = 0;
        seatedMesh.count = 0;
        standingMesh.count = 0;
      }
      return;
    }

    const dusk = Math.max(0, Math.min(1, (evening - 0.16) / 0.56));
    windowMat.emissiveIntensity = 0.18 + dusk * 0.34;

    const nowSec = typeof performance !== 'undefined' ? performance.now() * 0.001 : 0;
    const hourBucket = Math.floor((((hour % 24) + 24) % 24) * 4); // 15-minute buckets
    const moved = Math.abs(x - lastX) + Math.abs(z - lastZ) > 3.5;
    const animTick = (nowSec - lastAnimTime) > 0.18;
    const needRebuild = lastActive !== true || tier !== lastTier || hourBucket !== lastHourBucket || moved || animTick;
    if (!needRebuild) return;

    lastActive = true;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    lastHourBucket = hourBucket;
    lastAnimTime = nowSec;

    // Tight distance culling: 0 draw calls & 0 tris at Spawn, Engineering Fountain, PMU, and 210 W Wood St
    const range = tier === 0 ? 72 : tier === 1 ? 96 : 135;
    const rangeSq = range * range;

    // 1. Compact Layer 1 window patrons
    let wCount = 0;
    for (let i = 0; i < windowSlots.length && wCount < MAX_WINDOW; i++) {
      const s = windowSlots[i];
      const dx = s.x - x, dz = s.z - z;
      if (dx * dx + dz * dz > rangeSq) continue;
      const occ = storeOccupancy(s.kind, s.shop, hour);
      if (occ < s.rank) continue;
      const sway = Math.sin(nowSec * 1.15 + s.phase) * 0.032;
      const bob = Math.sin(nowSec * 1.6 + s.phase * 1.7) * 0.014;
      dummy.position.set(s.x, s.y + bob, s.z);
      dummy.rotation.set(0, s.yaw, sway);
      dummy.scale.set(s.scale, s.scale, 1);
      dummy.updateMatrix();
      windowMesh.setMatrixAt(wCount, dummy.matrix);
      instCol.setRGB(s.r, s.g, s.b);
      windowMesh.setColorAt(wCount, instCol);
      wCount++;
    }
    windowMesh.count = wCount;
    windowMesh.visible = wCount > 0;
    if (wCount > 0) {
      windowMesh.instanceMatrix.needsUpdate = true;
      if (windowMesh.instanceColor) windowMesh.instanceColor.needsUpdate = true;
    }

    // 2. Compact Layer 2 seated bistro diners
    let seCount = 0;
    for (let i = 0; i < seatedSlots.length && seCount < MAX_SEATED; i++) {
      const s = seatedSlots[i];
      const dx = s.x - x, dz = s.z - z;
      if (dx * dx + dz * dz > rangeSq) continue;
      const occ = storeOccupancy(s.kind, s.shop, hour);
      if (occ < s.rank) continue;
      const sway = Math.sin(nowSec * 1.05 + s.phase) * 0.04;
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.yaw + sway * 1.4, sway * 0.5);
      dummy.scale.set(s.scale, s.scale, s.scale);
      dummy.updateMatrix();
      seatedMesh.setMatrixAt(seCount, dummy.matrix);
      instCol.setRGB(s.r, s.g, s.b);
      seatedMesh.setColorAt(seCount, instCol);
      seCount++;
    }
    seatedMesh.count = seCount;
    seatedMesh.visible = seCount > 0;
    if (seCount > 0) {
      seatedMesh.instanceMatrix.needsUpdate = true;
      if (seatedMesh.instanceColor) seatedMesh.instanceColor.needsUpdate = true;
    }

    // 3. Compact Layer 2 + Layer 3 standing / browsing / flagship storefront patrons
    let stCount = 0;
    for (let i = 0; i < standingSlots.length && stCount < MAX_STANDING; i++) {
      const s = standingSlots[i];
      const dx = s.x - x, dz = s.z - z;
      if (dx * dx + dz * dz > rangeSq) continue;
      if (!s.skipQueueCheck && isBarQueueTime(s.shop?.name, hour)) continue;
      const occ = storeOccupancy(s.kind, s.shop, hour);
      if (occ < s.rank) continue;
      const sway = Math.sin(nowSec * 0.95 + s.phase) * 0.035;
      const turn = Math.sin(nowSec * 0.55 + s.phase * 1.3) * 0.14;
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.yaw + turn, sway);
      dummy.scale.set(s.scale, s.scale, s.scale);
      dummy.updateMatrix();
      standingMesh.setMatrixAt(stCount, dummy.matrix);
      instCol.setRGB(s.r, s.g, s.b);
      standingMesh.setColorAt(stCount, instCol);
      stCount++;
    }
    standingMesh.count = stCount;
    standingMesh.visible = stCount > 0;
    if (stCount > 0) {
      standingMesh.instanceMatrix.needsUpdate = true;
      if (standingMesh.instanceColor) standingMesh.instanceColor.needsUpdate = true;
    }
  }

  function stats() {
    return {
      slots: {
        window: windowSlots.length,
        seated: seatedSlots.length,
        standing: standingSlots.length,
      },
      active: {
        window: windowMesh.count,
        seated: seatedMesh.count,
        standing: standingMesh.count,
      },
    };
  }

  function dispose() {
    windowGeo.dispose();
    windowMat.dispose();
    seatedGeo.dispose();
    seatedMat.dispose();
    standingGeo.dispose();
    standingMat.dispose();
    scene.remove(group);
  }

  return { group, update, stats, dispose };
}
