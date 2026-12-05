import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRouter } from './routing.js';

const vehicleMaterial = new T.MeshLambertMaterial({ vertexColors: true });
const instancedPaintMaterial = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
const windshieldMaterial = new T.MeshLambertMaterial({ color: '#5c7a86', transparent: true, opacity: .60, depthWrite: false });
const lampGlowMaterial = new T.MeshBasicMaterial({ vertexColors: true });
const policeBeaconMat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
const constructionBeaconMat = new T.MeshBasicMaterial({ color: '#ffaa18' });

// Shared procedural nighttime headlight beam + lens flare + taillight asphalt spill texture (1 draw call for all cars)
function createHeadlightBeamTexture() {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, size, size);

  // Region A (y: 0..168 -> UV v: 0.344..1.0): Twin soft warm-white low-beam road projection cones
  // Near bumper is at bottom of this region (y=164, v=0.36); far beam tip fades smoothly toward y=6 (v=0.98)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size, 168);
  ctx.clip();
  const beamOrigins = [size * 0.37, size * 0.63];
  for (let i = 0; i < beamOrigins.length; i++) {
    const ox = beamOrigins[i];
    const dir = i === 0 ? -1 : 1;
    // Soft outer flood cone
    ctx.save();
    ctx.translate(ox, 164);
    ctx.rotate(dir * 0.085);
    ctx.scale(0.56, 1.0);
    const g1 = ctx.createRadialGradient(0, -14, 4, 0, -64, 152);
    g1.addColorStop(0.0, 'rgba(255, 248, 224, 0.72)');
    g1.addColorStop(0.24, 'rgba(255, 242, 206, 0.44)');
    g1.addColorStop(0.58, 'rgba(255, 232, 184, 0.16)');
    g1.addColorStop(0.86, 'rgba(255, 224, 166, 0.03)');
    g1.addColorStop(1.0, 'rgba(255, 220, 155, 0.0)');
    ctx.fillStyle = g1;
    ctx.fillRect(-165, -170, 330, 178);
    ctx.restore();

    // Hot focused low-beam core
    ctx.save();
    ctx.translate(ox, 162);
    ctx.rotate(dir * 0.04);
    ctx.scale(0.30, 1.0);
    const g2 = ctx.createRadialGradient(0, -8, 2, 0, -42, 108);
    g2.addColorStop(0.0, 'rgba(255, 253, 244, 0.85)');
    g2.addColorStop(0.35, 'rgba(255, 248, 224, 0.42)');
    g2.addColorStop(0.75, 'rgba(255, 236, 194, 0.08)');
    g2.addColorStop(1.0, 'rgba(255, 232, 185, 0.0)');
    ctx.fillStyle = g2;
    ctx.fillRect(-120, -135, 240, 145);
    ctx.restore();
  }
  // Smooth bottom bumper fade so the near edge never clips harshly
  const nearMask = ctx.createLinearGradient(0, 156, 0, 168);
  nearMask.addColorStop(0, 'rgba(0,0,0,0)');
  nearMask.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = nearMask;
  ctx.fillRect(0, 156, size, 12);
  ctx.restore();

  // Region B (x: 0..128, y: 170..256 -> UV u: 0..0.5, v: 0..0.336): Warm-white headlight lens bloom halo
  const fx = 64, fy = 213;
  const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, 40);
  fg.addColorStop(0.0, 'rgba(255, 255, 250, 1.0)');
  fg.addColorStop(0.26, 'rgba(255, 248, 224, 0.72)');
  fg.addColorStop(0.58, 'rgba(255, 234, 185, 0.22)');
  fg.addColorStop(1.0, 'rgba(255, 224, 165, 0.0)');
  ctx.fillStyle = fg;
  ctx.fillRect(16, 170, 96, 86);

  // Region C (x: 128..256, y: 170..256 -> UV u: 0.5..1.0, v: 0..0.336): Soft red taillight road glow
  const rx = 192, ry = 213;
  const rg = ctx.createRadialGradient(rx, ry, 2, rx, ry, 42);
  rg.addColorStop(0.0, 'rgba(255, 62, 46, 0.58)');
  rg.addColorStop(0.42, 'rgba(235, 36, 28, 0.24)');
  rg.addColorStop(1.0, 'rgba(200, 20, 18, 0.0)');
  ctx.fillStyle = rg;
  ctx.fillRect(140, 170, 108, 86);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

let sharedHeadlightBeamMat = null;
function getSharedHeadlightBeamMat() {
  if (sharedHeadlightBeamMat) return sharedHeadlightBeamMat;
  sharedHeadlightBeamMat = new T.MeshBasicMaterial({
    map: createHeadlightBeamTexture(),
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return sharedHeadlightBeamMat;
}

// Single shared headlight road-beam + lens flare + taillight-spill geometry (relative to front bumper z=0)
let sharedHeadlightBeamGeo = null;
function getSharedHeadlightBeamGeo() {
  if (sharedHeadlightBeamGeo) return sharedHeadlightBeamGeo;
  const pos = [];
  const uv = [];
  const pushQuad = (p0, p1, p2, p3, u0, v0, u1, v1) => {
    pos.push(
      p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
      p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2],
    );
    uv.push(
      u0, v0, u1, v0, u1, v1,
      u0, v0, u1, v1, u0, v1,
    );
  };

  // 1. Primary road-hugging twin low-beam projection (starts cleanly at front bumper z=0.05 -> 12.6m ahead)
  // Local y=0.07 -> world ground + 0.38 (cleanly above road paint 0.321, zero Z-fighting)
  pushQuad(
    [-2.55, 0.07, 0.02], [2.55, 0.07, 0.02], [2.55, 0.08, 12.6], [-2.55, 0.08, 12.6],
    0.02, 0.355, 0.98, 0.99,
  );

  // 2. Subtle angled upper beam sheen (catches air/rain haze from headlights down toward the road)
  pushQuad(
    [-1.45, 0.66, 0.08], [1.45, 0.66, 0.08], [2.35, 0.14, 7.2], [-2.35, 0.14, 7.2],
    0.06, 0.36, 0.94, 0.96,
  );

  // 3. Twin glowing headlight lens bloom halos (visible from oncoming & 3/4 angles)
  for (const side of [-1, 1]) {
    const hx = side * 0.59;
    const hy = 0.72;
    const hw = 0.44;
    const hh = 0.34;
    // Front-facing halo right outside each headlamp lens
    pushQuad(
      [hx - hw, hy - hh, 0.09], [hx + hw, hy - hh, 0.09],
      [hx + hw, hy + hh, 0.09], [hx - hw, hy + hh, 0.09],
      0.06, 0.02, 0.44, 0.32,
    );
    // Outward 40-degree angled cross-halo so halos remain luminous from side/3/4 angles
    const ax = Math.cos(side * 0.68) * hw * 0.78;
    const az = Math.sin(side * 0.68) * hw * 0.78;
    pushQuad(
      [hx - ax, hy - hh * 0.88, 0.16 - az], [hx + ax, hy - hh * 0.88, 0.16 + az],
      [hx + ax, hy + hh * 0.88, 0.16 + az], [hx - ax, hy + hh * 0.88, 0.16 - az],
      0.06, 0.02, 0.44, 0.32,
    );
  }

  // 4. Soft red taillight road reflection behind the rear bumper
  pushQuad(
    [-1.55, 0.065, -7.2], [1.55, 0.065, -7.2], [1.55, 0.065, -4.45], [-1.55, 0.065, -4.45],
    0.55, 0.02, 0.95, 0.32,
  );

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  sharedHeadlightBeamGeo = geo;
  return sharedHeadlightBeamGeo;
}

const colors = [
  '#7e747a', '#a84e3d', '#c5c9be', '#476b7e', '#b6975d', '#344755', '#5e6b5c',
  '#d8d6cf', '#2f343a', '#8c3b36', '#3d5870', '#9a8c76', '#4a554a', '#b86f44',
  '#e4e2dc', '#1f252b', '#7b2f35', '#2c4a66', '#8d969e', '#c9b382', '#3b4a42',
];
const carPaintPalette = colors.map(c => new T.Color(c));
const pickupPaintPalette = [
  '#e6e5df', '#263340', '#8d2f2c', '#3c454d', '#b8bcc2', '#384c3e',
  '#22272d', '#8c6943', '#395572', '#d2cdc1', '#6e2c32', '#525b61',
].map(c => new T.Color(c));
const riderJackets = ['#b69458', '#7d525a', '#55727e', '#4f5d52', '#9d6a4c'];
const helmetColors = ['#262b30', '#c7a259', '#d8d3c8', '#7e484a', '#395264'];
const scooterTintPalette = [
  '#d2b26e', '#9a6870', '#7ca0b2', '#758c78', '#c48f6b', '#a8b0b8',
].map(c => new T.Color(c));
const riderTintPalette = [
  '#ead6a4', '#d89aa4', '#9bc2d8', '#9fc4a3', '#e0b18c', '#c6ccd6', '#e6be82', '#b8a8d4',
].map(c => new T.Color(c));

const _dummy = new T.Object3D();
const _initColor = new T.Color(0xffffff);

function prep(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function paint(geometry, color) {
  const g = prep(geometry);
  const c = new T.Color(color);
  const data = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < data.length; i += 3) c.toArray(data, i);
  g.setAttribute('color', new T.BufferAttribute(data, 3));
  return g;
}

function mergeAndDispose(parts) {
  const merged = mergeGeometries(parts);
  for (let i = 0; i < parts.length; i++) parts[i].dispose();
  return merged;
}

// Single shared scooter LED geometry so player/peer scooter disposal never leaks GPU buffers
const scooterLampGeometry = (() => {
  const parts = [
    // Bright front stem white LED headlight
    paint(new T.BoxGeometry(.095, .072, .05).translate(0, .96, .43), '#fff7dc'),
    // Rear deck ruby taillight strip
    paint(new T.BoxGeometry(.16, .048, .04).translate(0, .23, -.52), '#ff463c'),
  ];
  return mergeAndDispose(parts);
})();

function vehicleMesh(scooter, index, rider = true) {
  const parts = [];
  const glassParts = [];
  const lampParts = [];
  const finish = colors[index % colors.length];

  function add(geometry, color) {
    parts.push(paint(geometry, color));
  }
  function box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    add(g, color);
  }
  function lamp(w, h, d, x, y, z, color) {
    lampParts.push(paint(new T.BoxGeometry(w, h, d).translate(x, y, z), color));
  }
  function wheel(x, y, z, r, w, hub = true) {
    add(new T.CylinderGeometry(r, r, w, 10).rotateZ(Math.PI / 2).translate(x, y, z), '#1a2023');
    if (hub) {
      add(new T.CylinderGeometry(r * .56, r * .56, w + .018, 6).rotateZ(Math.PI / 2).translate(x, y, z), '#b6bdc2');
    }
  }

  if (scooter) {
    // Sleek scooter deck with dark grip tape & metallic trim
    box(.25, .075, .98, 0, .20, 0, finish);
    box(.21, .022, .86, 0, .248, -.01, '#23282c');
    box(.27, .045, .16, 0, .21, -.45, '#1e2428');
    // Front & rear fenders + hubbed wheels
    box(.12, .055, .24, 0, .24, -.47, '#272e33', -.28);
    box(.11, .05, .22, 0, .25, .49, '#272e33', .22);
    for (const z of [-.47, .50]) wheel(0, .135, z, .132, .085, true);
    // Angled steering stem & fork
    box(.052, .86, .054, 0, .61, .41, '#b5bab4', -.17);
    box(.078, .12, .085, 0, .99, .36, '#262d32', -.17);
    // Ergonomic handlebars with rubber grips
    box(.42, .042, .055, 0, 1.03, .35, '#2b3238');
    for (const side of [-1, 1]) {
      box(.11, .052, .062, side * .185, 1.03, .35, '#171b1e');
    }
    if (rider) {
      const jacket = riderJackets[index % riderJackets.length];
      const hat = helmetColors[index % helmetColors.length];
      // Rider torso + hoodie collar + backpack with gold trim
      box(.30, .48, .21, 0, 1.24, -.07, jacket, .10);
      box(.21, .07, .20, 0, 1.49, -.05, jacket);
      box(.24, .30, .13, 0, 1.27, -.23, '#282e32', .10);
      box(.18, .025, .02, 0, 1.30, -.30, '#d4b782');
      // Rider head + knit beanie / commuter helmet
      add(new T.IcosahedronGeometry(.115, 1).translate(0, 1.60, -.02), '#b3896e');
      add(new T.SphereGeometry(.124, 9, 6, 0, Math.PI * 2, 0, Math.PI * .58).translate(0, 1.62, -.02), hat);
      box(.16, .024, .11, 0, 1.66, .08, '#1e2328', .12);
      // Legs, sneakers & arms gripping the handlebars
      for (const x of [-.088, .088]) {
        box(.102, .63, .102, x, .63, -.09, '#2e3740');
        box(.115, .065, .21, x, .29, -.04, '#24292e');
        box(.12, .024, .22, x, .25, -.04, '#e9e4d8');
        add(new T.BoxGeometry(.074, .074, .44).rotateX(.34).translate(x * 1.65, 1.15, .17), jacket);
      }
    }
    const mesh = new T.Mesh(mergeAndDispose(parts), vehicleMaterial);
    mesh.add(new T.Mesh(scooterLampGeometry, lampGlowMaterial));
    return mesh;
  }

  // Stylized-cartoon car with 3 body profiles (sedan, hatchback, crossover/cruiser)
  const style = index % 3;
  const length = 4.18 + style * .24;
  const half = length / 2;
  const cabinZ = style === 1 ? -.30 : style === 2 ? -.19 : -.22;
  const cabinLen = style === 1 ? length * .54 : style === 2 ? length * .54 : length * .47;
  const roofY = style === 2 ? 1.40 : style === 1 ? 1.35 : 1.32;

  // Lower dark rocker skirt & bumpers
  box(1.78, .22, length * .98, 0, .35, 0, '#242b30');
  box(1.74, .17, .12, 0, .43, half - .01, '#20262b');
  box(1.74, .17, .12, 0, .43, -half + .01, '#20262b');
  // Main painted body beltline
  box(1.82, .44, length * .95, 0, .66, -.02, finish);
  // Tapered front hood & grille nose
  box(1.68, .16, length * .31, 0, .86, half - length * .19, finish, .07);
  box(1.62, .26, .16, 0, .62, half - .04, finish, .10);
  box(.84, .18, .06, 0, .59, half + .03, '#1e2428');
  box(.34, .11, .04, 0, .46, half + .045, '#e8e4d8');
  box(.34, .11, .04, 0, .49, -half - .035, '#e8e4d8');
  if (style === 0) {
    box(1.66, .14, length * .20, 0, .86, -half + length * .13, finish, -.06);
  }
  // Sculpted roof cap (aligned at y≈1.43 for style===2 so police lightbar sits flush!)
  box(1.44, .11, cabinLen * .82, 0, roofY, cabinZ - .04, finish);
  if (style === 2) {
    for (const x of [-.66, .66]) box(.05, .045, cabinLen * .74, x, roofY + .065, cabinZ - .04, '#2a3238');
  }

  // A, B, and C cabin pillars
  const frontGlassZ = cabinZ + cabinLen * .48;
  const backGlassZ = cabinZ - cabinLen * .48;
  for (const x of [-.73, .73]) {
    box(.085, .52, .09, x, 1.11, frontGlassZ - .06, finish, -.34);
    box(.085, .50, .10, x, 1.11, cabinZ + .02, '#22282d');
    box(.095, .50, .16, x, 1.11, backGlassZ + .08, finish, style === 1 ? .22 : .30);
    box(.16, .09, .10, x * 1.24, .91, frontGlassZ - .14, finish);
  }

  // Stylized driver silhouette & seatback inside cabin
  add(new T.IcosahedronGeometry(.115, 1).translate(-.39, 1.17, cabinZ + .34), '#ae8871');
  box(.28, .22, .18, -.39, .98, cabinZ + .34, '#323c44');
  box(1.46, .34, .16, 0, .99, cabinZ - .18, '#394246');

  // Wheel arches, tires & metallic silver hubcaps
  for (const x of [-.86, .86]) {
    for (const z of [-length * .31, length * .31]) {
      box(.12, .16, .74, x * .98, .58, z, '#22282d');
      wheel(x, .30, z, .30, .20, true);
    }
  }

  // Wrap-around tinted windshield, side windows & rear glass
  glassParts.push(
    prep(new T.BoxGeometry(1.50, .44, cabinLen * .88).translate(0, 1.11, cabinZ)),
    prep(new T.BoxGeometry(1.44, .47, .06).rotateX(-.36).translate(0, 1.11, frontGlassZ - .03)),
    prep(new T.BoxGeometry(1.42, .45, .06).rotateX(style === 1 ? .22 : .32).translate(0, 1.11, backGlassZ + .05)),
  );

  // Glowing warm headlights & ruby taillights
  for (const x of [-.59, .59]) {
    lamp(.36, .14, .05, x, .67, half + .01, '#fff3cf');
    lamp(.12, .12, .05, x * 1.26, .66, half - .02, '#ffb648');
    lamp(.38, .13, .05, x, .70, -half - .005, '#ff433a');
  }
  lamp(.36, .045, .04, 0, roofY - .06, backGlassZ - .01, '#ff4a40');

  const bodyMesh = new T.Mesh(mergeAndDispose(parts), vehicleMaterial);
  const glassMesh = new T.Mesh(mergeAndDispose(glassParts), windshieldMaterial);
  const glowMesh = new T.Mesh(mergeAndDispose(lampParts), lampGlowMaterial);

  const car = new T.Group();
  car.add(bodyMesh, glassMesh, glowMesh);
  return car;
}

// Single shared normalized headlight + taillight geometry scaled per vehicle style in 1 draw call total
let sharedVehicleLampGeo = null;
function getSharedVehicleLampGeo() {
  if (sharedVehicleLampGeo) return sharedVehicleLampGeo;
  const parts = [];
  for (const x of [-.59, .59]) {
    parts.push(
      paint(new T.BoxGeometry(.36, .15, .042).translate(x, 0, 1.0), '#fffdf2'),
      paint(new T.BoxGeometry(.12, .12, .038).translate(x * 1.26, -.01, .985), '#ffbe55'),
      paint(new T.BoxGeometry(.38, .135, .04).translate(x, .03, -1.0), '#ff453b'),
    );
  }
  sharedVehicleLampGeo = mergeAndDispose(parts);
  return sharedVehicleLampGeo;
}

// Lean GPU-instanced vehicle geometry builders across 7 campus & city profiles:
// 0 = sedan, 1 = hatchback, 2 = SUV, 3 = pickup truck,
// 4 = PUPD / West Lafayette PD patrol cruiser (with animated alternating red/blue lightbars),
// 5 = commercial box / delivery truck, 6 = construction dump truck (with gravel load & amber roof strobe).
let instancedCarGeos = null;
function getInstancedCarGeos() {
  if (instancedCarGeos) return instancedCarGeos;

  function addPart(list, geo, color) {
    list.push(paint(geo, color));
  }
  function box(list, w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    addPart(list, g, color);
  }
  function wheel(list, x, y, z, r, w, rimColor = '#b6bdc2') {
    addPart(list, new T.CylinderGeometry(r, r, w, 8).rotateZ(Math.PI / 2).translate(x, y, z), '#1a2023');
    addPart(list, new T.CylinderGeometry(r * .56, r * .56, w + .018, 6).rotateZ(Math.PI / 2).translate(x, y, z), rimColor);
  }

  // Styles 0..2: Passenger sedan, hatchback, SUV
  const passenger = [0, 1, 2].map(style => {
    const paintParts = [];
    const trimParts = [];

    const length = 4.18 + style * .24;
    const half = length / 2;
    const cabinZ = style === 1 ? -.30 : style === 2 ? -.19 : -.22;
    const cabinLen = style === 1 ? length * .54 : style === 2 ? length * .54 : length * .47;
    const roofY = style === 2 ? 1.40 : style === 1 ? 1.35 : 1.32;
    const frontGlassZ = cabinZ + cabinLen * .48;
    const backGlassZ = cabinZ - cabinLen * .48;

    // Painted body panels (white/light-gray vertex colors modulated by per-instance car color)
    box(paintParts, 1.82, .44, length * .95, 0, .66, -.02, '#ffffff');
    box(paintParts, 1.68, .16, length * .31, 0, .86, half - length * .19, '#f6f6f6', .07);
    box(paintParts, 1.62, .26, .16, 0, .62, half - .04, '#efefef', .10);
    if (style === 0) {
      box(paintParts, 1.66, .14, length * .20, 0, .86, -half + length * .13, '#f3f3f3', -.06);
    }
    box(paintParts, 1.44, .11, cabinLen * .82, 0, roofY, cabinZ - .04, '#fcfcfc');
    for (const x of [-.73, .73]) {
      box(paintParts, .085, .52, .09, x, 1.11, frontGlassZ - .06, '#ececec', -.34);
      box(paintParts, .095, .50, .16, x, 1.11, backGlassZ + .08, '#ececec', style === 1 ? .22 : .30);
      box(paintParts, .16, .09, .10, x * 1.24, .91, frontGlassZ - .14, '#e5e5e5');
    }

    // Dark bumpers, grille, license plates, pillars, tinted automotive glass & wheels
    box(trimParts, 1.78, .22, length * .98, 0, .35, 0, '#242b30');
    box(trimParts, 1.74, .17, .12, 0, .43, half - .01, '#20262b');
    box(trimParts, 1.74, .17, .12, 0, .43, -half + .01, '#20262b');
    box(trimParts, .84, .18, .06, 0, .59, half + .03, '#1e2428');
    box(trimParts, .34, .11, .04, 0, .46, half + .045, '#e8e4d8');
    box(trimParts, .34, .11, .04, 0, .49, -half - .035, '#e8e4d8');
    if (style === 2) {
      for (const x of [-.66, .66]) box(trimParts, .05, .045, cabinLen * .74, x, roofY + .065, cabinZ - .04, '#2a3238');
    }
    for (const x of [-.73, .73]) {
      box(trimParts, .085, .50, .10, x, 1.11, cabinZ + .02, '#22282d');
    }
    // Sleek dark tinted windows baked cleanly into trimGeo (saves 3 alpha-blended draw calls)
    box(trimParts, 1.50, .44, cabinLen * .88, 0, 1.11, cabinZ, '#314957');
    box(trimParts, 1.44, .47, .07, 0, 1.11, frontGlassZ - .03, '#415f70', -.36);
    box(trimParts, 1.42, .45, .07, 0, 1.11, backGlassZ + .05, '#385261', style === 1 ? .22 : .32);
    for (const x of [-.86, .86]) {
      for (const z of [-length * .31, length * .31]) {
        box(trimParts, .12, .16, .74, x * .98, .58, z, '#22282d');
        wheel(trimParts, x, .30, z, .30, .20);
      }
    }

    return {
      paintGeo: mergeAndDispose(paintParts),
      trimGeo: mergeAndDispose(trimParts),
      glassGeo: null,
      lamp: { sx: 1.0, y: .67, sz: half + .01 },
    };
  });

  // Style 3: Crew-Cab Pickup Truck (F-150 / Silverado silhouette with open lined bed & aluminum toolbox)
  const pickup = (() => {
    const paintParts = [];
    const trimParts = [];
    const length = 5.10;
    const half = length / 2;

    // Painted hood, cab lower doors, roof & open rear bed outer panels
    box(paintParts, 1.90, .52, 1.44, 0, .86, 1.76, '#f6f6f6');          // tall square front hood
    box(paintParts, 1.88, .50, 1.48, 0, .82, .34, '#ffffff');           // crew cab lower body
    box(paintParts, 1.56, .12, 1.38, 0, 1.64, .30, '#fcfcfc');          // cab roof
    for (const x of [-.78, .78]) {
      box(paintParts, .09, .58, .10, x, 1.34, .98, '#ececec', -.24);    // A-pillar
      box(paintParts, .11, .56, .14, x, 1.34, -.34, '#ececec');         // rear C-pillar
      box(paintParts, .18, .11, .11, x * 1.28, 1.14, .88, '#e2e2e2');   // side mirrors
      box(paintParts, .14, .56, 2.08, x * 1.12, .88, -1.44, '#f8f8f8'); // pickup bed side walls
    }
    box(paintParts, 1.88, .56, .12, 0, .88, -2.44, '#f2f2f2');          // rear tailgate

    // Chassis, bumpers, chrome grille, spray-in dark bed liner, silver truck toolbox, tinted cab glass & wheels
    box(trimParts, 1.82, .24, length * .94, 0, .44, 0, '#22282d');
    box(trimParts, 1.94, .18, .15, 0, .50, half - .02, '#a7afb6');      // chrome/steel front bumper
    box(trimParts, 1.94, .18, .14, 0, .50, -half + .02, '#2a3036');     // rear step bumper
    box(trimParts, 1.04, .34, .08, 0, .86, half - .02, '#1d2226');      // bold truck grille
    box(trimParts, 1.00, .06, .09, 0, .92, half - .01, '#c4cbd1');      // chrome grille bars
    box(trimParts, 1.00, .06, .09, 0, .79, half - .01, '#c4cbd1');
    box(trimParts, .34, .11, .04, 0, .51, half + .06, '#e8e4d8');
    box(trimParts, .34, .11, .04, 0, .53, -half - .05, '#e8e4d8');
    // Bed liner floor + rail caps + diamond-plate aluminum toolbox behind cab
    box(trimParts, 1.66, .10, 2.00, 0, .64, -1.44, '#24292e');
    for (const x of [-.87, .87]) {
      box(trimParts, .15, .05, 2.08, x, 1.18, -1.44, '#20262b');        // black bed rail caps
      box(trimParts, .14, .06, 1.56, x * 1.14, .38, .32, '#23292e');    // side running boards
      box(trimParts, .08, .54, .10, x * .88, 1.34, .32, '#22282d');     // B-pillars
    }
    box(trimParts, 1.62, .36, .48, 0, .86, -.70, '#b9c1c8');            // aluminum bed toolbox
    box(trimParts, 1.64, .05, .50, 0, 1.05, -.70, '#cfd6dc');           // toolbox lid
    // Sleek dark tinted cab windows baked cleanly into trimGeo (zero extra alpha pass)
    box(trimParts, 1.62, .50, 1.24, 0, 1.34, .32, '#2f4552');
    box(trimParts, 1.56, .54, .07, 0, 1.34, .99, '#3d5866', -.24);
    box(trimParts, 1.52, .48, .07, 0, 1.34, -.36, '#334b59');
    // Larger truck tires & wheel wells (bottom flush at y = 0)
    for (const x of [-.92, .92]) {
      for (const z of [-1.62, 1.62]) {
        box(trimParts, .14, .18, .86, x * .98, .72, z, '#20252a');
        wheel(trimParts, x, .36, z, .36, .24, '#c2c8ce');
      }
    }

    return {
      paintGeo: mergeAndDispose(paintParts),
      trimGeo: mergeAndDispose(trimParts),
      glassGeo: null,
      lamp: { sx: 1.14, y: .86, sz: half + .01 },
    };
  })();

  // Style 4: Patrolling Police Cruiser (PUPD / West Lafayette PD Black-White-Gold Interceptor Utility)
  const police = (() => {
    const bodyParts = [];
    const beaconParts = [];
    const length = 4.72;
    const half = length / 2;
    const cabinZ = -.20;
    const cabinLen = 2.54;
    const roofY = 1.46;
    const frontGlassZ = cabinZ + cabinLen * .48;
    const backGlassZ = cabinZ - cabinLen * .48;

    // Two-tone Police Interceptor SUV body: gloss black nose/rear + crisp white center doors & roof
    box(bodyParts, 1.88, .48, 1.36, 0, .70, 1.62, '#1d2229');           // black front fenders/nose
    box(bodyParts, 1.72, .16, 1.32, 0, .92, 1.54, '#212730', .05);      // black hood
    box(bodyParts, 1.88, .48, 1.88, 0, .70, .02, '#eef1f4');            // white patrol doors
    box(bodyParts, 1.88, .48, 1.36, 0, .70, -1.58, '#1d2229');          // black rear quarters
    box(bodyParts, 1.52, .12, cabinLen * .84, 0, roofY, cabinZ - .04, '#eef1f4'); // white roof
    // Iconic Purdue Old Gold & Navy patrol stripe + shield emblem on both sides
    for (const side of [-1, 1]) {
      box(bodyParts, .028, .12, 3.86, side * .948, .72, -.02, '#cfb991'); // Purdue Gold stripe
      box(bodyParts, .028, .05, 3.86, side * .950, .63, -.02, '#202c3d'); // Navy trim line
      box(bodyParts, .030, .18, .22, side * .952, .74, .44, '#d9bf78');   // gold door shield badge
      box(bodyParts, .09, .54, .10, side * .76, 1.17, frontGlassZ - .06, '#1f252c', -.32);
      box(bodyParts, .09, .52, .10, side * .76, 1.17, cabinZ + .04, '#1d2229');
      box(bodyParts, .10, .52, .16, side * .76, 1.17, backGlassZ + .08, '#1f252c', .26);
      box(bodyParts, .17, .10, .10, side * .94, .96, frontGlassZ - .14, '#1d2229');
    }
    // Heavy black steel front push-bumper / bullbar + grille + plates
    box(bodyParts, 1.84, .24, length * .96, 0, .38, 0, '#1a1f24');
    box(bodyParts, 1.82, .18, .14, 0, .46, half - .01, '#1a1f24');
    box(bodyParts, 1.82, .18, .14, 0, .46, -half + .01, '#1a1f24');
    box(bodyParts, .92, .22, .08, 0, .68, half + .02, '#161b20');
    for (const x of [-.38, .38]) {
      box(bodyParts, .07, .44, .10, x, .66, half + .11, '#171c21');
    }
    box(bodyParts, .86, .06, .08, 0, .82, half + .12, '#171c21');
    box(bodyParts, .86, .06, .08, 0, .58, half + .12, '#171c21');
    box(bodyParts, .34, .11, .04, 0, .48, half + .07, '#e8e4d8');
    box(bodyParts, .34, .11, .04, 0, .52, -half - .05, '#e8e4d8');
    // Sleek roof lightbar base housing + rear radio whip antenna
    box(bodyParts, 1.14, .085, .24, 0, roofY + .095, .04, '#20262e');
    box(bodyParts, .026, .62, .026, -.44, roofY + .36, -.96, '#262d34');
    // Dark tinted cruiser interceptor windows baked cleanly into bodyGeo
    box(bodyParts, 1.56, .46, cabinLen * .88, 0, 1.17, cabinZ, '#283c48');
    box(bodyParts, 1.50, .49, .07, 0, 1.17, frontGlassZ - .03, '#385261', -.34);
    box(bodyParts, 1.48, .47, .07, 0, 1.17, backGlassZ + .05, '#2b404c', .26);
    // Interceptor steel wheels (dark steelies w/ bright center cap, flush at y = 0)
    for (const x of [-.88, .88]) {
      for (const z of [-1.48, 1.48]) {
        box(bodyParts, .12, .16, .78, x * .98, .63, z, '#1b2025');
        wheel(bodyParts, x, .33, z, .33, .22, '#2d343b');
        addPart(bodyParts, new T.CylinderGeometry(.09, .09, .248, 6).rotateZ(Math.PI / 2).translate(x, .33, z), '#cfd6dc');
      }
    }

    // Combined Red/Blue wig-wag lightbar + push-bar grille strobes (alternated via scale.x in 1 single draw call!)
    box(beaconParts, .48, .105, .20, -.30, roofY + .155, .04, '#ff3526');
    box(beaconParts, .17, .07, .055, .20, .82, half + .165, '#ff3526');
    box(beaconParts, .48, .105, .20, .30, roofY + .155, .04, '#2d8cff');
    box(beaconParts, .17, .07, .055, -.20, .82, half + .165, '#2d8cff');

    return {
      paintGeo: null,
      trimGeo: mergeAndDispose(bodyParts),
      glassGeo: null,
      extraGeos: [mergeAndDispose(beaconParts)],
      lamp: { sx: 1.05, y: .71, sz: half + .02 },
    };
  })();

  // Style 5: Commercial Box / Delivery Truck (campus logistics, freight & parcel van)
  const boxTruck = (() => {
    const bodyParts = [];
    const length = 6.10;
    const half = length / 2;

    // White medium-duty forward cab
    box(bodyParts, 1.96, .84, 1.56, 0, 1.02, 2.22, '#ecebe6');          // lower cab
    box(bodyParts, 1.90, .86, 1.44, 0, 1.84, 2.12, '#f2f1ec');          // upper cab & roof
    box(bodyParts, 1.98, .22, .18, 0, .54, half - .02, '#242a30');      // heavy steel front bumper
    box(bodyParts, 1.18, .38, .08, 0, .98, half - .02, '#1e242a');      // commercial front grille
    box(bodyParts, .34, .11, .04, 0, .55, half + .08, '#e8e4d8');
    // Tall commercial side mirrors
    for (const side of [-1, 1]) {
      box(bodyParts, .08, .34, .10, side * 1.14, 1.72, 2.52, '#20262c');
      box(bodyParts, .20, .04, .05, side * 1.04, 1.82, 2.52, '#262d34');
      box(bodyParts, .20, .04, .05, side * 1.04, 1.62, 2.52, '#262d34');
    }
    // Tall corrugated white cargo box (roof at y = 2.96m)
    box(bodyParts, 2.18, 2.08, 4.30, 0, 1.92, -.82, '#f2f1ec');
    box(bodyParts, 2.22, .09, 4.34, 0, 2.94, -.82, '#bcc3ca');          // aluminum roof rail
    box(bodyParts, 2.22, .11, 4.34, 0, .90, -.82, '#a7afb7');           // aluminum skirt rail
    for (const side of [-1, 1]) {
      box(bodyParts, .025, .24, 3.96, side * 1.10, 1.76, -.82, '#344f6e'); // navy fleet band
      box(bodyParts, .025, .08, 3.96, side * 1.10, 1.58, -.82, '#c89b44'); // gold trim line
    }
    // Rear roll-up cargo door panel + horizontal slats + rear ICC step bumper
    box(bodyParts, 1.92, 1.76, .06, 0, 1.88, -2.97, '#dfe2e6');
    for (let k = 0; k < 4; k++) {
      box(bodyParts, 1.88, .03, .08, 0, 1.24 + k * .42, -2.98, '#b4bac2');
    }
    box(bodyParts, 2.12, .18, .22, 0, .58, -2.96, '#23282e');           // rear step bumper
    box(bodyParts, 1.86, .06, .04, 0, .86, -3.00, '#d84538');           // DOT reflective safety strip
    // Amber cargo-box roof clearance markers
    for (const x of [-.86, -.42, 0, .42, .86]) {
      box(bodyParts, .11, .065, .05, x, 2.90, 1.34, '#f5a623');
    }
    // Chassis frame rails, aluminum side fuel tank & mudflaps
    box(bodyParts, 1.56, .28, 5.20, 0, .64, -.10, '#22272c');
    box(bodyParts, .36, .34, .92, .88, .66, .66, '#7a828a');
    for (const x of [-.98, .98]) {
      box(bodyParts, .28, .44, .05, x, .52, -2.28, '#1b2024');
    }
    // Heavy commercial wheels (front + wide dual rear tires, flush at y = 0)
    for (const x of [-.96, .96]) {
      wheel(bodyParts, x, .42, 2.12, .42, .25, '#bcc3ca');
      wheel(bodyParts, x, .42, -1.72, .42, .34, '#aeb6be');
    }
    // Tall commercial windshield & cab door windows baked cleanly into bodyGeo
    box(bodyParts, 1.74, .66, .07, 0, 1.82, 2.86, '#3d5866', -.12);
    box(bodyParts, 1.94, .60, .94, 0, 1.80, 2.16, '#2f4552');

    return {
      paintGeo: null,
      trimGeo: mergeAndDispose(bodyParts),
      glassGeo: null,
      lamp: { sx: 1.22, y: .84, sz: half },
    };
  })();

  // Style 6: Construction Dump Truck (Cat-yellow heavy cab, tandem rear axles, ribbed dump bed w/ gravel & amber roof strobe)
  const dumpTruck = (() => {
    const bodyParts = [];
    const strobeParts = [];
    const length = 6.16;
    const half = length / 2;

    // Caterpillar safety-yellow heavy conventional hood & cab
    box(bodyParts, 1.56, .94, 1.38, 0, 1.24, 2.24, '#dfa019');          // bold square front hood
    box(bodyParts, 2.08, .44, 1.06, 0, .96, 2.10, '#cf9114');           // wide heavy front fenders
    box(bodyParts, 1.94, 1.58, 1.16, 0, 1.66, 1.02, '#e2a31c');         // cab body (roof y = 2.45)
    box(bodyParts, 2.10, .26, .20, 0, .58, half - .02, '#1f2428');      // heavy black steel bumper
    box(bodyParts, 1.12, .64, .08, 0, 1.24, 2.94, '#1b2024');           // tall radiator grille
    for (const x of [-.34, -.12, .12, .34]) {
      box(bodyParts, .05, .56, .10, x, 1.24, 2.95, '#bfc6cc');          // chrome vertical grille bars
    }
    // Tall chrome vertical exhaust stack + big side mirrors + fuel tank
    addPart(bodyParts, new T.CylinderGeometry(.068, .068, 1.56, 7).translate(1.04, 2.18, .56), '#cfd6dc');
    box(bodyParts, .10, .34, .10, 1.12, 1.84, 1.38, '#20262b');
    box(bodyParts, .10, .34, .10, -1.12, 1.84, 1.38, '#20262b');
    box(bodyParts, .36, .34, .88, -.88, .66, .88, '#8a929a');
    box(bodyParts, 1.56, .28, 5.42, 0, .64, -.10, '#20252a');

    // Heavy charcoal-steel ribbed dump bed + cab-protector visor + heaped crushed gravel load!
    box(bodyParts, 2.18, 1.18, 3.52, 0, 1.64, -1.24, '#3a424a');
    box(bodyParts, 2.16, .12, .96, 0, 2.54, .88, '#363e46');            // cab-shield canopy over cab
    box(bodyParts, 2.18, .38, .12, 0, 2.38, .48, '#343c44');            // headboard wall
    for (const side of [-1, 1]) {
      for (const z of [-2.68, -1.96, -1.24, -.52, .20]) {
        box(bodyParts, .07, 1.14, .11, side * 1.11, 1.64, z, '#2b3238');
      }
      box(bodyParts, .08, .09, 3.56, side * 1.10, 2.24, -1.24, '#2b3238');
      box(bodyParts, .30, .44, .05, side * .98, .50, -2.86, '#1a1f23');
    }
    // Heaped dark gravel / aggregate mound rising out of the open dump bed
    box(bodyParts, 1.86, .34, 3.16, 0, 2.28, -1.26, '#6e665c');
    box(bodyParts, 1.40, .26, 2.46, 0, 2.48, -1.28, '#7a7267');
    box(bodyParts, .92, .16, 1.66, 0, 2.62, -1.30, '#857d71');
    // Rear safety-yellow hazard tailgate stripe & steel bumper
    box(bodyParts, 2.02, .16, .06, 0, 1.18, -3.02, '#e6b124');
    box(bodyParts, 1.98, .18, .18, 0, .62, -2.98, '#23282e');
    // Cab windows baked cleanly into bodyGeo
    box(bodyParts, 1.74, .56, .07, 0, 1.98, 1.61, '#3d5866', -.10);
    box(bodyParts, 1.98, .54, .82, 0, 1.98, 1.04, '#2f4552');

    // Heavy 3-axle construction tires (front + tandem dual rear axles, flush at y = 0)
    for (const x of [-.98, .98]) {
      wheel(bodyParts, x, .44, 2.02, .44, .28, '#9fa7ae');
      wheel(bodyParts, x, .44, -1.22, .44, .34, '#8d969e');
      wheel(bodyParts, x, .44, -2.24, .44, .34, '#8d969e');
    }

    // Pulsing amber construction strobe beacon atop cab-shield canopy
    addPart(strobeParts, new T.CylinderGeometry(.11, .13, .16, 7).translate(0, 2.68, .96), '#ffffff');

    return {
      paintGeo: null,
      trimGeo: mergeAndDispose(bodyParts),
      glassGeo: null,
      extraGeos: [mergeAndDispose(strobeParts)],
      lamp: { sx: 1.24, y: .92, sz: 2.98 },
    };
  })();

  instancedCarGeos = [...passenger, pickup, police, boxTruck, dumpTruck];
  return instancedCarGeos;
}

let instancedScooterBodyGeo = null;
function getInstancedScooterBodyGeo() {
  if (instancedScooterBodyGeo) return instancedScooterBodyGeo;
  const parts = [];
  function box(w, h, d, x, y, z, color, rx = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    g.translate(x, y, z);
    parts.push(paint(g, color));
  }
  box(.25, .075, .98, 0, .20, 0, '#d6cfc2');
  box(.21, .022, .86, 0, .248, -.01, '#23282c');
  box(.27, .045, .16, 0, .21, -.45, '#1e2428');
  for (const z of [-.47, .50]) {
    parts.push(paint(new T.CylinderGeometry(.132, .132, .085, 8).rotateZ(Math.PI / 2).translate(0, .135, z), '#1a2023'));
  }
  box(.052, .86, .054, 0, .61, .41, '#b5bab4', -.17);
  box(.42, .042, .055, 0, 1.03, .35, '#2b3238');
  // Stylized commuter rider (tinted subtly per scooter instance)
  box(.30, .48, .21, 0, 1.24, -.07, '#ece9e2', .10);
  box(.24, .30, .13, 0, 1.27, -.23, '#2d343a', .10);
  parts.push(paint(new T.IcosahedronGeometry(.115, 0).translate(0, 1.60, -.02), '#c49b7f'));
  parts.push(paint(new T.SphereGeometry(.124, 7, 5, 0, Math.PI * 2, 0, Math.PI * .58).translate(0, 1.62, -.02), '#333b43'));
  for (const x of [-.088, .088]) {
    box(.102, .63, .102, x, .63, -.09, '#313a44');
    box(.115, .075, .21, x, .28, -.04, '#24292e');
    parts.push(paint(new T.BoxGeometry(.074, .074, .44).rotateX(.34).translate(x * 1.65, 1.15, .17), '#ece9e2'));
  }
  instancedScooterBodyGeo = mergeAndDispose(parts);
  return instancedScooterBodyGeo;
}

// Sit-down turquoise Veo Cosmo e-bike + seated Purdue commuter rider (fixed vivid turquoise via vehicleMaterial)
let instancedVeoRiderGeo = null;
function getInstancedVeoRiderGeo() {
  if (instancedVeoRiderGeo) return instancedVeoRiderGeo;
  const parts = [];
  const VEO_TEAL = '#20c8a4', VEO_DARK = '#1b2024', SEAT = '#202428', SKIN = '#c89e80', HOODIE = '#d4b46a', JEANS = '#2e3844', PACK = '#283038';
  function box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(paint(g, color));
  }
  function cyl(rt, rb, len, x, y, z, color, segs = 7, rx = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, len, segs);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(paint(g, color));
  }
  // Chunky Veo tires with signature turquoise rim rings
  for (const z of [-.50, .52]) {
    cyl(.20, .20, .09, 0, .20, z, VEO_DARK, 8, 0, Math.PI / 2);
    cyl(.125, .125, .10, 0, .20, z, VEO_TEAL, 8, 0, Math.PI / 2);
  }
  // Low step-through turquoise chassis, rear swingarm & angled steering fork
  box(.18, .08, .72, 0, .23, .02, VEO_TEAL);
  box(.16, .06, .34, 0, .38, -.32, VEO_TEAL, .48);
  box(.065, .74, .065, 0, .62, .44, VEO_TEAL, -.22);
  box(.50, .042, .055, 0, .98, .35, VEO_DARK);
  // Wide black cushioned moped seat + rear battery box + red reflector
  box(.24, .11, .46, 0, .74, -.18, SEAT);
  box(.19, .26, .24, 0, .53, -.26, VEO_DARK);
  box(.10, .045, .04, 0, .43, -.56, '#d93630');
  // Seated student rider leaning forward onto Veo handlebars
  box(.31, .46, .21, 0, 1.08, -.16, HOODIE, .22);
  box(.24, .30, .14, 0, 1.12, -.32, PACK, .22);
  parts.push(paint(new T.IcosahedronGeometry(.115, 0).translate(0, 1.43, -.06), SKIN));
  parts.push(paint(new T.SphereGeometry(.124, 7, 5, 0, Math.PI * 2, 0, Math.PI * .58).translate(0, 1.45, -.06), '#2f353d'));
  for (const x of [-.13, .13]) {
    box(.11, .36, .12, x, .66, .00, JEANS, -.85);
    box(.095, .36, .10, x, .42, .12, JEANS, .18);
    box(.11, .07, .20, x, .25, .14, '#24292e');
    box(.075, .075, .48, x * 1.45, 1.05, .12, HOODIE, .26);
  }
  instancedVeoRiderGeo = mergeAndDispose(parts);
  return instancedVeoRiderGeo;
}

// Commuter campus bicycle + pedaling student cyclist (tinted cleanly via riderTintPalette)
let instancedCyclistGeo = null;
function getInstancedCyclistGeo() {
  if (instancedCyclistGeo) return instancedCyclistGeo;
  const parts = [];
  const TIRE = '#1c2125', RIM = '#b5bec4', FRAME = '#e2dfd8', DARK = '#272d34', SKIN = '#c89f82', TORSO = '#f2efe8', JEANS = '#343f4c';
  function box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(paint(g, color));
  }
  function cyl(rt, rb, len, x, y, z, color, segs = 8, rx = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, len, segs);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(paint(g, color));
  }
  // Tall 700c road/hybrid wheels
  for (const z of [-.56, .58]) {
    cyl(.32, .32, .052, 0, .32, z, TIRE, 8, 0, Math.PI / 2);
    cyl(.23, .23, .058, 0, .32, z, RIM, 8, 0, Math.PI / 2);
  }
  // Classic diamond bike frame (top tube, down tube, seat tube, chainstays, front fork, handlebars)
  box(.042, .042, .64, 0, .74, .06, FRAME, -.08);
  box(.042, .042, .72, 0, .52, .12, FRAME, .56);
  box(.042, .56, .042, 0, .58, -.20, FRAME, -.22);
  box(.038, .038, .44, 0, .34, -.36, FRAME, .06);
  box(.045, .64, .045, 0, .62, .48, FRAME, -.24);
  box(.54, .038, .045, 0, .94, .39, DARK);
  box(.15, .055, .26, 0, .88, -.26, DARK);
  // Pedaling student cyclist leaning athletically forward with backpack
  box(.30, .48, .21, 0, 1.18, -.16, TORSO, .36);
  box(.24, .30, .14, 0, 1.25, -.31, '#2b323a', .36);
  parts.push(paint(new T.IcosahedronGeometry(.112, 0).translate(0, 1.52, .00), SKIN));
  parts.push(paint(new T.SphereGeometry(.124, 7, 5, 0, Math.PI * 2, 0, Math.PI * .58).translate(0, 1.54, .00), '#353e48'));
  // Left leg extended down to bottom pedal, right leg bent high on upstroke
  box(.10, .34, .11, -.11, .76, -.12, JEANS, -.32);
  box(.09, .36, .095, -.11, .46, -.04, JEANS, .16);
  box(.10, .32, .11, .11, .82, -.02, JEANS, -1.05);
  box(.09, .34, .095, .11, .58, .04, JEANS, .45);
  // Arms reaching forward to grips
  for (const x of [-.17, .17]) {
    box(.072, .072, .52, x, 1.11, .15, TORSO, .38);
  }
  instancedCyclistGeo = mergeAndDispose(parts);
  return instancedCyclistGeo;
}

// Campus skateboarder / longboarder in authentic sideways carving stance (tinted via riderTintPalette)
let instancedSkateboarderGeo = null;
function getInstancedSkateboarderGeo() {
  if (instancedSkateboarderGeo) return instancedSkateboarderGeo;
  const parts = [];
  const DECK = '#c89b62', GRIP = '#22262a', WHEEL = '#e2943a', DARK = '#282e35', SKIN = '#c69d7e', TORSO = '#f2efe8', PANTS = '#343c46';
  function box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(paint(g, color));
  }
  function cyl(rt, rb, len, x, y, z, color, segs = 6, rx = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, len, segs);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    parts.push(paint(g, color));
  }
  // Longboard / cruiser deck + black grip tape + twin trucks + 4 bright urethane wheels
  box(.24, .028, .96, 0, .105, 0, DECK);
  box(.21, .012, .88, 0, .122, 0, GRIP);
  for (const z of [-.32, .32]) {
    box(.20, .035, .04, 0, .075, z, '#9ea6ae');
    for (const x of [-.105, .105]) cyl(.042, .042, .038, x, .045, z, WHEEL, 6, 0, Math.PI / 2);
  }
  // Rider standing sideways (regular stance: torso rotated ~65 deg, head turned forward along +Z)
  box(.22, .48, .31, 0, 1.12, -.02, TORSO, 0, .38, -.08);
  box(.14, .30, .24, -.14, 1.16, -.10, '#2a3139', 0, .38, -.08);
  parts.push(paint(new T.IcosahedronGeometry(.115, 0).translate(0, 1.49, .02), SKIN));
  parts.push(paint(new T.SphereGeometry(.124, 7, 5, 0, Math.PI * 2, 0, Math.PI * .56).translate(0, 1.51, .02), '#2f353d'));
  // Bent athletic legs planted wide fore & aft on the board
  box(.11, .34, .11, .02, .72, .16, PANTS, -.22, 0, -.12);
  box(.10, .36, .10, .00, .38, .22, PANTS, .16, 0, .06);
  box(.19, .07, .11, .01, .165, .23, DARK, 0, .25);
  box(.11, .34, .11, -.02, .72, -.18, PANTS, .22, 0, .12);
  box(.10, .36, .10, .00, .38, -.24, PANTS, -.14, 0, -.06);
  box(.19, .07, .11, .00, .165, -.25, DARK, 0, -.18);
  // Arms out slightly for carving balance
  box(.075, .38, .075, .12, 1.08, .22, TORSO, -.38, 0, -.42);
  box(.075, .38, .075, -.14, 1.06, -.24, TORSO, .44, 0, .38);
  instancedSkateboarderGeo = mergeAndDispose(parts);
  return instancedSkateboarderGeo;
}

function makeInstancedMesh(geo, mat, capacity, useColor = false) {
  const mesh = new T.InstancedMesh(geo, mat, capacity);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;
  if (useColor) {
    mesh.setColorAt(0, _initColor);
    mesh.instanceColor.needsUpdate = true;
  }
  return mesh;
}

export function scooterModel() {
  return vehicleMesh(true, 4, false);
}

export function policeCarModel() {
  const model = vehicleMesh(false, 2);
  model.name = 'Police cruiser';
  const housing = new T.MeshLambertMaterial({ color: '#2b333d' });
  const base = new T.Mesh(new T.BoxGeometry(.91, .093, .25), housing);
  base.position.set(0, 1.48, -.19);
  model.add(base);
  const beacons = [0, 1].map(i => {
    const strip = new T.Mesh(new T.BoxGeometry(.36, .105, .21), new T.MeshBasicMaterial());
    strip.position.set((i - .5) * .47, 1.554, -.19);
    model.add(strip);
    return strip.material;
  });
  for (const direction of [-1, 1]) {
    const stripe = new T.Mesh(new T.BoxGeometry(.024, .22, 2.48), housing);
    stripe.position.set(direction * .915, .69, -.025);
    model.add(stripe);
  }
  const lights = t => {
    const left = Math.floor(t * 5) % 2 === 0;
    beacons[0].color.set(left ? '#ff4638' : '#582d2d');
    beacons[1].color.set(left ? '#2a3b68' : '#78b0ff');
  };
  return { model, lights };
}

function buildEdgeMeta(roads) {
  const map = new Map();
  for (let r = 0; r < roads.length; r++) {
    const [, , width, pts, , oneway = 0, lanes = 0] = roads[r];
    if (!pts || pts.length < 2) continue;
    const meta = { width: width || 8, oneway: oneway || 0, lanes: lanes || 0 };
    for (let i = 1; i < pts.length; i++) {
      const aKey = pts[i - 1][0] + ',' + pts[i - 1][1];
      const bKey = pts[i][0] + ',' + pts[i][1];
      if (!oneway || oneway > 0) map.set(aKey + '|' + bKey, meta);
      if (!oneway || oneway < 0) map.set(bKey + '|' + aKey, meta);
    }
  }
  return map;
}

function laneOffsetFor(seg, laneSlot, baseLane, scooter) {
  if (scooter) return baseLane;
  const w = seg.width || 8;
  if (seg.oneway) {
    const nLanes = seg.lanes > 0 ? seg.lanes : (w >= 9.6 ? 3 : w >= 6.4 ? 2 : 1);
    if (nLanes <= 1 || w < 5.8) return 0;
    const usable = Math.max(3.2, w - 0.9);
    if (nLanes === 2) {
      const half = Math.min(1.85, usable * 0.25);
      return (laneSlot % 2 === 0) ? -half : half;
    }
    const step = Math.min(2.55, usable / 3);
    const idx = laneSlot % 3;
    return idx === 0 ? -step : idx === 1 ? 0 : step;
  }
  // Two-way street: right-hand drive; split into inner/outer right lanes on 4+ lane undivided arterials
  if (seg.lanes >= 4 && w >= 9.4) {
    return (laneSlot % 2 === 0) ? 1.42 : Math.min(3.25, w * 0.34);
  }
  return Math.min(baseLane, Math.max(1.15, w * 0.23));
}

function loopFor(router, points, edgeMeta) {
  const ids = points.map(([x, z]) => router.near(x, z));
  const line = [];
  for (let i = 0; i < ids.length; i++) {
    const aId = ids[i], bId = ids[(i + 1) % ids.length];
    if (aId === bId) continue;
    const leg = router.route(aId, bId);
    if (leg.length < 2) return [];
    line.push(...leg.slice(0, -1));
  }
  let cum = 0;
  const segs = [];
  for (let i = 0; i < line.length; i++) {
    const a = line[i], b = line[(i + 1) % line.length];
    const mx = b[0] - a[0], mz = b[1] - a[1];
    const length = Math.hypot(mx, mz);
    if (length <= .05) continue;
    const meta = edgeMeta ? edgeMeta.get(a[0] + ',' + a[1] + '|' + b[0] + ',' + b[1]) : null;
    segs.push({
      a, b, length, dx: mx / length, dz: mz / length, startS: cum,
      width: meta ? meta.width : 8,
      oneway: meta ? meta.oneway : 0,
      lanes: meta ? meta.lanes : 0,
    });
    cum += length;
  }
  return segs;
}

// Curated West Lafayette & Purdue traffic architecture (240 GPU-instanced vehicles + 22 scooters, 0 extra draw calls):
// - 102 dedicated Big-3 arterial spine vehicles guaranteeing heavy continuous flow on:
//     * North & South River Road (36 spine cars)
//     * Mitch Daniels Blvd / W & E State St (36 spine cars)
//     * Northwestern Ave NB & SB + Wiggins/Fowler couplet (30 spine cars)
// - 138 dynamic arterial-seeded off-flow vehicles (48 Northwestern, 46 State, 44 River Rd) that navigate
//   the strongly-connected directed OSM road graph in real time: ~78-82% hold the busy Big-3 corridors
//   while ~18-22% dynamically turn off at intersections onto Stadium, Grant, University, Chauncey, Wood,
//   Pierce, Harrison, Russell, Jischke, McCormick, Tapawingo & residential streets before merging back.
const carRouteSpecs = [
  // --- RIVER ROAD HEAVY ARTERIAL SPINE (36 dedicated cars + 44 dynamic seeded) ---
  {
    name: 'South & North River Rd Express',
    count: 22,
    baseSpeed: 13.6,
    speedSpread: 1.8,
    lane: 1.52,
    points: [
      [485, 1345], [660, 1084], [754, 833], [802, 728], [846, 640], [988, 326], [1059, 163], [1154, -128],
      [1048, 158], [978, 322], [910, 480], [806, 691], [792, 722], [648, 1072], [494, 1321],
    ],
  },
  {
    name: 'South River Rd High-Density Core',
    count: 14,
    baseSpeed: 12.8,
    speedSpread: 1.6,
    lane: 1.48,
    points: [
      [485, 1345], [660, 1084], [754, 833], [802, 728], [846, 640], [988, 326], [1059, 163],
      [1048, 158], [978, 322], [910, 480], [806, 691], [792, 722], [648, 1072], [622, 1143], [494, 1321],
    ],
  },

  // --- STATE STREET / MITCH DANIELS BLVD HEAVY ARTERIAL SPINE (36 dedicated cars + 46 dynamic seeded) ---
  {
    name: 'Mitch Daniels Blvd & State St Full Corridor',
    count: 22,
    baseSpeed: 10.8,
    speedSpread: 1.5,
    lane: 1.48,
    points: [
      [-1280, 481], [-720, 481], [-150, 499], [228, 509], [483, 523], [696, 664], [871, 765], [1096, 934],
      [943, 800], [792, 722], [677, 650], [389, 512], [-38, 501], [-620, 483],
    ],
  },
  {
    name: 'State St Campus & Chauncey Village Express',
    count: 14,
    baseSpeed: 10.0,
    speedSpread: 1.3,
    lane: 1.46,
    points: [
      [-720, 481], [-150, 499], [228, 509], [483, 523], [696, 664], [792, 722],
      [846, 640], [800, 520], [690, 519], [582, 518], [582, 585], [483, 523],
      [292, 511], [-38, 501], [-451, 489],
    ],
  },

  // --- NORTHWESTERN AVE HEAVY ARTERIAL SPINE (30 dedicated cars + 48 dynamic seeded) ---
  {
    name: 'Northwestern Ave NB/SB & Wiggins/Fowler Express',
    count: 16,
    baseSpeed: 11.4,
    speedSpread: 1.5,
    lane: 1.48,
    points: [
      [-117.6, -521.6], [-27.6, -307.0], [114.8, -129.8], [288.9, 73.6], [403.0, 204.7],
      [483.3, 523.0], [677, 650], [846, 640], [988, 326], [690, 173],
      [288.5, 61.0], [126.8, -134.1], [-13.9, -306.7],
    ],
  },
  {
    name: 'Northwestern Ave / Stadium / Grant Core',
    count: 14,
    baseSpeed: 10.4,
    speedSpread: 1.4,
    lane: 1.48,
    points: [
      [-117.6, -521.6], [-27.6, -307.0], [114.8, -129.8], [288.9, 73.6], [298, 515],
      [199, 507], [290, 173], [288.5, 61.0], [126.8, -134.1], [-13.9, -306.7],
    ],
  },
];

const DYNAMIC_VEH_TYPES = new Set([
  'primary', 'secondary', 'tertiary', 'residential', 'unclassified',
  'living_street', 'trunk', 'primary_link', 'secondary_link', 'tertiary_link', 'trunk_link',
]);
const BIG3_ARTERIAL_RE = /northwestern|wiggins|fowler|state street|mitch daniels|river road/i;
const FEEDER_ROAD_RE = /stadium|grant|university|russell|jischke|salisbury|harrison|williams|mccormick|tapawingo|chauncey|wood street|pierce|columbia|south street|brown street|lindberg|macarthur|airport|nimitz|cherry|us 231/i;

function classifyRoadTier(type, name) {
  if (BIG3_ARTERIAL_RE.test(name || '')) return 3;
  if (FEEDER_ROAD_RE.test(name || '') || type === 'primary' || type === 'secondary' || type === 'tertiary' || type === 'trunk' || type === 'primary_link' || type === 'secondary_link' || type === 'trunk_link') {
    return 2;
  }
  return 1;
}

function cornerSpeedFor(aEdge, bEdge, scooter = false) {
  const dot = aEdge.dx * bEdge.dx + aEdge.dz * bEdge.dz;
  if (scooter) return dot > 0.72 ? 5.6 : 3.2;
  if (dot > 0.96) return 18.0;
  if (dot > 0.84) return 8.2;
  if (dot > 0.52) return 5.8;
  return 4.4;
}

// Precompute strongly-connected directed road graph for dynamic arterial + off-flow branching (0 per-frame allocs).
function buildDynamicTrafficGraph(roads, traffic) {
  const nodes = [];
  const ids = new Map();
  const rawEdges = [];

  function nodeId(pt) {
    const key = pt[0] + ',' + pt[1];
    let id = ids.get(key);
    if (id === undefined) {
      id = nodes.length;
      ids.set(key, id);
      nodes.push({ pt, out: [], rev: [] });
    }
    return id;
  }

  for (let r = 0; r < roads.length; r++) {
    const [type, name, width, pts, , oneway = 0, lanes = 0] = roads[r];
    if (!DYNAMIC_VEH_TYPES.has(type) || !pts || pts.length < 2) continue;
    const roadName = name || '';
    const tier = classifyRoadTier(type, roadName);
    const w = width || 8;
    const ow = oneway || 0;
    const ln = lanes || 0;
    for (let i = 1; i < pts.length; i++) {
      const pA = pts[i - 1], pB = pts[i];
      const a = nodeId(pA), b = nodeId(pB);
      if (a === b) continue;
      const mx = pB[0] - pA[0], mz = pB[1] - pA[1];
      const length = Math.hypot(mx, mz);
      if (length <= 0.08) continue;
      const dx = mx / length, dz = mz / length;
      if (ow >= 0) {
        const e = {
          id: rawEdges.length, from: a, to: b, a: pA, b: pB, length, dx, dz,
          width: w, oneway: ow, lanes: ln, tier, name: roadName,
          rule: null, outEdges: [],
        };
        rawEdges.push(e);
        nodes[a].out.push(e);
        nodes[b].rev.push(e);
      }
      if (ow <= 0) {
        const e = {
          id: rawEdges.length, from: b, to: a, a: pB, b: pA, length, dx: -dx, dz: -dz,
          width: w, oneway: ow, lanes: ln, tier, name: roadName,
          rule: null, outEdges: [],
        };
        rawEdges.push(e);
        nodes[b].out.push(e);
        nodes[a].rev.push(e);
      }
    }
  }

  // Strongly-connected core anchored near State St & Grant St (298, 515) so no car ever enters a dead end
  let hub = 0, bestD = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.out.length < 2 || n.rev.length < 2) continue;
    const dd = (n.pt[0] - 298) ** 2 + (n.pt[1] - 515) ** 2;
    if (dd < bestD) { bestD = dd; hub = i; }
  }
  const fwd = new Uint8Array(nodes.length);
  const bwd = new Uint8Array(nodes.length);
  const q1 = [hub]; fwd[hub] = 1;
  for (let i = 0; i < q1.length; i++) {
    const out = nodes[q1[i]].out;
    for (let j = 0; j < out.length; j++) {
      const nx = out[j].to;
      if (!fwd[nx]) { fwd[nx] = 1; q1.push(nx); }
    }
  }
  const q2 = [hub]; bwd[hub] = 1;
  for (let i = 0; i < q2.length; i++) {
    const rev = nodes[q2[i]].rev;
    for (let j = 0; j < rev.length; j++) {
      const pv = rev[j].from;
      if (!bwd[pv]) { bwd[pv] = 1; q2.push(pv); }
    }
  }

  const strong = new Uint8Array(nodes.length);
  for (let i = 0; i < nodes.length; i++) {
    if (fwd[i] && bwd[i]) strong[i] = 1;
  }

  // Keep only edges strictly inside the strongly-connected core and precompute traffic rules + legal outgoing choices
  const edges = [];
  const nodeOut = Array.from({ length: nodes.length }, () => []);
  const nodeRevStrong = Array.from({ length: nodes.length }, () => []);
  const big3Seeds = { nw: [], state: [], river: [] };

  for (let i = 0; i < rawEdges.length; i++) {
    const e = rawEdges[i];
    if (!strong[e.from] || !strong[e.to]) continue;
    e.rule = traffic.ruleFor(e.b[0], e.b[1], e.dx, e.dz);
    edges.push(e);
    nodeOut[e.from].push(e);
    nodeRevStrong[e.to].push(e);
    if (e.tier === 3 && e.length >= 6.0) {
      if (/northwestern|wiggins|fowler/i.test(e.name)) big3Seeds.nw.push(e);
      else if (/state street|mitch daniels/i.test(e.name)) big3Seeds.state.push(e);
      else if (/river road/i.test(e.name)) big3Seeds.river.push(e);
    }
  }

  // BFS backward hop distance from Big-3 arterial nodes so off-flow side-street traffic smoothly rejoins main streets
  const distToBig3 = new Int16Array(nodes.length).fill(999);
  const bq = [];
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    if (e.tier === 3) {
      if (distToBig3[e.from] !== 0) { distToBig3[e.from] = 0; bq.push(e.from); }
      if (distToBig3[e.to] !== 0) { distToBig3[e.to] = 0; bq.push(e.to); }
    }
  }
  for (let i = 0; i < bq.length; i++) {
    const cur = bq[i];
    const nextD = distToBig3[cur] + 1;
    const rev = nodeRevStrong[cur];
    for (let j = 0; j < rev.length; j++) {
      const pv = rev[j].from;
      if (distToBig3[pv] > nextD) {
        distToBig3[pv] = nextD;
        bq.push(pv);
      }
    }
  }

  // Pre-filter outgoing edges per edge (forbid immediate U-turns unless it's the sole legal exit)
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    const cand = nodeOut[e.to];
    const forward = [];
    for (let j = 0; j < cand.length; j++) {
      const nx = cand[j];
      if (nx.to === e.from) continue; // never immediately reverse back along same segment
      const dot = e.dx * nx.dx + e.dz * nx.dz;
      if (dot > -0.55) forward.push(nx);
    }
    e.outEdges = forward.length ? forward : cand;
  }

  return { edges, distToBig3, big3Seeds };
}

function pickNextDynamicEdge(cur, agent, distToBig3) {
  const outs = cur.outEdges;
  if (!outs || !outs.length) return cur;
  if (outs.length === 1) {
    if (outs[0].tier === 3) agent.offSteps = 0;
    else agent.offSteps++;
    return outs[0];
  }

  const style = agent.style;
  const heavyTruck = style === 5 || style === 6;
  const police = style === 4;
  const curDist = distToBig3[cur.to];
  const wantReturn = cur.tier < 3 && agent.offSteps >= (police ? 22 : 12);

  let totalW = 0;
  for (let i = 0; i < outs.length; i++) {
    const nx = outs[i];
    const dot = cur.dx * nx.dx + cur.dz * nx.dz;
    const straight = dot > 0.72;
    const gentle = dot > 0.25;
    let w = 0.25;

    if (cur.tier === 3) {
      // On Northwestern / State / River Rd: ~78-82% hold the busy arterial, ~18-22% peel off onto side feeders!
      if (nx.tier === 3) {
        if (straight) w = heavyTruck ? 18.0 : (police ? 6.0 : 9.8);
        else if (gentle) w = heavyTruck ? 9.0 : 5.2;
        else w = 3.8; // arterial-to-arterial turns (e.g. Northwestern <-> Wiggins/Fowler, State <-> River Rd)
      } else if (nx.tier === 2) {
        if (heavyTruck) w = nx.width >= 7.0 ? 1.15 : 0.25;
        else if (police) w = 3.8;
        else w = 2.35;
      } else {
        // Tier 1 local residential side street
        if (heavyTruck) w = 0.03;
        else if (police) w = 1.25;
        else w = 0.42;
      }
    } else {
      // Currently on off-flow feeder or residential road: flow naturally, then smoothly merge back into Big 3
      if (nx.tier === 3) {
        w = wantReturn ? 18.0 : (police ? 5.2 : 8.5);
      } else if (nx.tier === 2) {
        w = straight ? 4.8 : (gentle ? 2.4 : 1.5);
        if (heavyTruck && nx.width < 7.0) w *= 0.25;
      } else {
        w = heavyTruck ? 0.05 : (straight ? 1.8 : 0.75);
        if (police) w *= 1.5;
      }
      // Homing bias back toward Northwestern / State / River Rd once off-flow excursion matures
      const nxDist = distToBig3[nx.to];
      if (wantReturn) {
        if (nxDist < curDist) w *= 3.4;
        else if (nxDist > curDist) w *= 0.35;
      } else if (nxDist < curDist && nx.tier >= cur.tier) {
        w *= 1.35;
      }
    }

    // Keep cars inside the populated campus/city core (discourage straying to distant rural boundary stubs)
    if (nx.b[0] < -1300 || nx.b[0] > 1420 || nx.b[1] < -920 || nx.b[1] > 1340) {
      w *= 0.08;
    }

    totalW += w;
    _dynWeights[i] = w;
  }

  // Fast deterministic LCG PRNG (zero Math.random global state / zero allocations)
  agent.rng = (Math.imul(agent.rng, 1664525) + 1013904223) >>> 0;
  let pick = (agent.rng / 4294967296) * totalW;
  let chosen = outs[outs.length - 1];
  for (let i = 0; i < outs.length; i++) {
    pick -= _dynWeights[i];
    if (pick <= 0) { chosen = outs[i]; break; }
  }
  if (chosen.tier === 3) agent.offSteps = 0;
  else agent.offSteps++;
  return chosen;
}
const _dynWeights = new Float32Array(32);

// 10 Purdue micromobility routes (74 moving riders: e-scooters, turquoise Veos, cyclists, skateboarders/longboarders)
// kindPool selects which rider types appear (0=e-scooter, 1=Veo e-bike, 2=bicyclist, 3=skateboarder/longboarder)
const scooterRouteSpecs = [
  // 1. Engineering Mall <-> Bell Tower <-> Centennial Mall <-> PMU <-> State St
  { count: 9, kindPool: [0, 1, 2, 3], points: [[-5, 13], [6, 150], [201, 428], [402, 529], [258, 407]] },
  // 2. 3rd St Mall <-> Krach <-> CoRec <-> Shreve <-> Earhart <-> Windsor dorm corridor
  { count: 10, kindPool: [2, 3, 1, 0, 2, 3], points: [[-885, 205], [-616, 220], [-471, 98], [-106, -20], [-512, -120]] },
  // 3. Memorial Mall <-> Stewart <-> Hicks <-> University Hall <-> Wetherill <-> WALC
  { count: 8, kindPool: [3, 2, 1, 0], points: [[-95, 360], [-10, 445], [140, 440], [105, 265], [-25, 150]] },
  // 4. Northwestern Ave <-> MSEE <-> Wang Hall <-> Armstrong <-> Physics <-> Stadium Ave
  { count: 8, kindPool: [1, 2, 0, 3], points: [[210, 40], [260, -80], [85, -260], [-145, -275], [-60, -90]] },
  // 5. Dudley & Lambertus <-> Potter <-> WALC <-> Grant St <-> PMU engineering loop
  { count: 7, kindPool: [1, 3, 2, 0], points: [[155, 175], [275, 195], [290, 390], [160, 310], [85, 130]] },
  // 6. Lawson <-> Armory <-> Chaney-Hale <-> Hall of Data Science <-> Heine Pharmacy
  { count: 7, kindPool: [2, 1, 3, 0], points: [[-245, 105], [-170, 55], [-110, -25], [-160, -145], [-245, -55]] },
  // 7. Cary Quad <-> Mackey <-> Ross-Ade <-> Tarkington <-> Wiley <-> Owen <-> Ford
  { count: 8, kindPool: [2, 1, 3, 0], points: [[-355, -340], [-255, -455], [-435, -420], [-595, -245], [-470, -205]] },
  // 8. Meredith <-> Hillenbrand <-> McCutcheon <-> Harrison west dorms & 3rd St
  { count: 6, kindPool: [2, 1, 3, 0], points: [[-740, 145], [-860, 290], [-720, 405], [-560, 285], [-620, 150]] },
  // 9. Chauncey State St <-> Harry's <-> Target <-> Pierce <-> Northwestern
  { count: 6, kindPool: [0, 1, 2, 3], points: [[398, 520], [505, 515], [588, 512], [600, 585], [495, 545]] },
  // 10. Chauncey south / Wood St / VERVE / River Rd loop (compact 2-kind mix keeps 210 W Wood St draw calls lean)
  { count: 5, kindPool: [0, 2], points: [[390, 611], [534, 723], [695, 650], [851, 620], [490, 527]] },
];

function vehicleBudget(tier) {
  if (tier === 0 || tier === 'Low') return { rangeSq: 220 * 220, riderRangeSq: 115 * 115, maxCars: 42, maxScooters: 22 };
  if (tier === 2 || tier === 'High') return { rangeSq: 400 * 400, riderRangeSq: 265 * 265, maxCars: 112, maxScooters: 58 };
  return { rangeSq: 310 * 310, riderRangeSq: 162 * 162, maxCars: 72, maxScooters: 38 };
}

export function streetLife(scene, world, traffic) {
  const edgeMeta = buildEdgeMeta(world.roads);
  const dynamicGraph = buildDynamicTrafficGraph(world.roads, traffic);
  const carRouter = makeRouter(world.roads, true);
  const rideable = world.roads.filter(([type, , , , walk]) => walk !== false && !['trunk', 'primary_link', 'trunk_link', 'motorway', 'steps'].includes(type));
  const scooterRouter = makeRouter(rideable, false, true);

  const agents = [];
  const carAgents = [];
  const scooterAgents = [];
  const STYLE_COUNT = 7;
  const styleCounts = new Array(STYLE_COUNT).fill(0);
  // Balanced 24-slot Purdue / West Lafayette traffic mix (zero adjacent special vehicles):
  // 62.5% passenger cars (0=sedan, 1=hatchback, 2=SUV), 12.5% pickups (3),
  // 8.3% patrolling PUPD/WLPD cruisers (4), 8.3% commercial delivery box trucks (5), 8.3% construction dump trucks (6).
  const FLEET_PATTERN = [
    0, 3, 1, 4, 2, 0, 5, 1,
    2, 3, 0, 6, 1, 2, 0, 4,
    3, 1, 5, 2, 0, 1, 6, 2,
  ];
  const STYLE_HALF_LEN = [2.25, 2.25, 2.28, 2.60, 2.42, 3.14, 3.16];

  function spawnGroup(specs, router, scooter) {
    specs.forEach((spec, routeIndex) => {
      const path = loopFor(router, spec.points, scooter ? null : edgeMeta);
      if (!path.length) return;
      const total = path[path.length - 1].startS + path[path.length - 1].length;
      const stops = path.map(edge => traffic.ruleFor(...edge.b, edge.dx, edge.dz));
      // Precompute corner speed limits from turn angle between consecutive segments
      const cornerSpeeds = path.map((edge, idx) => {
        const next = path[(idx + 1) % path.length];
        const dot = edge.dx * next.dx + edge.dz * next.dz;
        if (scooter) return dot > 0.72 ? 5.6 : 3.2;
        if (dot > 0.96) return 18.0;
        if (dot > 0.84) return 8.2;
        if (dot > 0.52) return 5.8;
        return 4.4;
      });
      const loopAgents = [];
      const count = spec.count;
      const spacing = total / count;

      for (let i = 0; i < count; i++) {
        // Strictly ordered along loop so agent k's leader is always loopAgents[(k + 1) % count]
        const jitter = i === 0 ? 0 : (((i * 37 + routeIndex * 19) % 11) - 5) * Math.min(.04 * spacing, 2.2);
        let s = ((i * spacing + routeIndex * 7.3 + jitter) % total + total) % total;
        let index = 0;
        let offset = s;
        while (index < path.length - 1 && offset >= path[index].length) {
          offset -= path[index].length;
          index++;
        }
        const kindPool = scooter ? (spec.kindPool || [0, 1, 2, 3]) : null;
        const style = scooter
          ? kindPool[(i + routeIndex) % kindPool.length]
          : FLEET_PATTERN[(i + routeIndex * 7) % FLEET_PATTERN.length];
        const heavyTruck = !scooter && (style === 5 || style === 6);
        const rawTopSpeed = scooter
          ? (style === 2
              ? 5.0 + ((i + routeIndex) % 4) * .48 // cyclists: brisk ~18–23 km/h
              : style === 3
                ? 3.8 + ((i + routeIndex) % 4) * .36 // skateboarders/longboarders: cruising ~14–18 km/h
                : 4.5 + ((i + routeIndex) % 4) * .42) // e-scooters & Veo sit-down e-bikes
          : spec.baseSpeed + (((i * 5 + routeIndex * 3) % 5) - 2) * (spec.speedSpread * .28);
        const topSpeed = heavyTruck ? rawTopSpeed * 0.86 : (style === 4 ? rawTopSpeed * 1.03 : rawTopSpeed);
        const paletteLen = scooter
          ? (style >= 2 ? riderTintPalette.length : scooterTintPalette.length)
          : (style === 3 ? pickupPaintPalette.length : carPaintPalette.length);
        const colorIdx = (routeIndex * 11 + i * 3) % paletteLen;
        const halfLen = scooter ? 0.55 : STYLE_HALF_LEN[style];
        const seg = path[index];
        const lane = scooter ? .76 : (spec.lane ?? 1.46);
        const laneSlot = (i + routeIndex) % 6;
        const curLane = laneOffsetFor(seg, laneSlot, lane, scooter);
        const x = seg.a[0] + seg.dx * offset - seg.dz * curLane;
        const z = seg.a[1] + seg.dz * offset + seg.dx * curLane;
        const heading = Math.atan2(seg.dx, seg.dz);

        const agent = {
          id: agents.length,
          path,
          stops,
          cornerSpeeds,
          total,
          loopAgents,
          loopPos: i,
          index,
          offset,
          s,
          topSpeed,
          maxAccel: scooter ? 2.8 : (heavyTruck ? 1.95 : 2.7 + ((i + routeIndex) % 4) * 0.22),
          speed: topSpeed * .85,
          prevSpeed: topSpeed * .85,
          wait: 0,
          launchDelay: 0,
          launchArmed: false,
          yieldStall: 0,
          yieldRelease: 0,
          jamTimer: 0,
          jamEscape: 0,
          playerHold: 0,
          held: -1,
          heldRule: null,
          dynamic: false,
          offSteps: 0,
          rng: 0,
          scooter,
          halfLen,
          lane,
          laneSlot,
          curLane,
          style,
          colorIdx,
          x,
          y: world.ground(x, z) + .31,
          z,
          heading,
          fwdX: Math.sin(heading),
          fwdZ: Math.cos(heading),
          pitch: 0,
          roll: 0,
          distSq: Infinity,
        };
        loopAgents.push(agent);
        agents.push(agent);
        if (scooter) {
          scooterAgents.push(agent);
        } else {
          carAgents.push(agent);
          styleCounts[style]++;
        }
      }
    });
  }

  function spawnDynamicOffFlowCars() {
    const { edges, distToBig3, big3Seeds } = dynamicGraph;
    if (!edges.length) return;
    // Seed 138 dynamic cars directly across the Big 3 arterials (Northwestern 48, State 46, River Rd 44)
    // and pre-warm each car 0..14 turns so some are already naturally flowing off onto side streets at boot!
    const seedBatches = [
      { list: big3Seeds.nw.length ? big3Seeds.nw : edges, count: 48, baseSpeed: 11.4, seedOffset: 101 },
      { list: big3Seeds.state.length ? big3Seeds.state : edges, count: 46, baseSpeed: 10.6, seedOffset: 211 },
      { list: big3Seeds.river.length ? big3Seeds.river : edges, count: 44, baseSpeed: 12.6, seedOffset: 307 },
    ];
    const RING_LEN = 6;
    const emptyLoop = [];

    for (let bIdx = 0; bIdx < seedBatches.length; bIdx++) {
      const batch = seedBatches[bIdx];
      const list = batch.list;
      for (let i = 0; i < batch.count; i++) {
        const style = FLEET_PATTERN[(i + bIdx * 5 + 3) % FLEET_PATTERN.length];
        const heavyTruck = style === 5 || style === 6;
        const rawTopSpeed = batch.baseSpeed + (((i * 5 + bIdx * 3) % 5) - 2) * 0.42;
        const topSpeed = heavyTruck ? rawTopSpeed * 0.86 : (style === 4 ? rawTopSpeed * 1.03 : rawTopSpeed);
        const paletteLen = style === 3 ? pickupPaintPalette.length : carPaintPalette.length;
        const colorIdx = (bIdx * 13 + i * 7) % paletteLen;
        const halfLen = STYLE_HALF_LEN[style];
        const lane = 1.48;
        const laneSlot = (i + bIdx * 2) % 6;

        // Start cleanly distributed along the Big-3 seed corridor
        let cur = list[Math.floor((i / batch.count) * list.length) % list.length];
        const agent = {
          id: agents.length,
          path: new Array(RING_LEN),
          stops: new Array(RING_LEN),
          cornerSpeeds: new Array(RING_LEN),
          total: 0,
          loopAgents: emptyLoop,
          loopPos: 0,
          index: 0,
          offset: 0,
          s: 0,
          topSpeed,
          maxAccel: heavyTruck ? 1.95 : 2.7 + ((i + bIdx) % 4) * 0.22,
          speed: topSpeed * 0.82,
          prevSpeed: topSpeed * 0.82,
          wait: 0,
          launchDelay: 0,
          launchArmed: false,
          yieldStall: 0,
          yieldRelease: 0,
          jamTimer: 0,
          jamEscape: 0,
          playerHold: 0,
          held: -1,
          heldRule: null,
          dynamic: true,
          offSteps: 0,
          rng: (((i + 1) * 2654435761) ^ ((bIdx + 1) * 1597334677) ^ batch.seedOffset) >>> 0,
          scooter: false,
          halfLen,
          lane,
          laneSlot,
          curLane: 0,
          style,
          colorIdx,
          x: 0,
          y: 0,
          z: 0,
          heading: 0,
          fwdX: 0,
          fwdZ: 1,
          pitch: 0,
          roll: 0,
          distSq: Infinity,
        };

        // Pre-warm a staggered mix of 0..41 graph steps so campus starts right at steady-state Big-3 + feeder off-flow!
        const warmupSteps = (i % 5 === 0) ? 0 : (8 + ((i * 11 + bIdx * 7) % 34));
        for (let w = 0; w < warmupSteps; w++) {
          cur = pickNextDynamicEdge(cur, agent, distToBig3);
        }

        // Fill the 6-slot rolling look-ahead queue (zero future allocations)
        let e = cur;
        for (let k = 0; k < RING_LEN; k++) {
          agent.path[k] = e;
          agent.stops[k] = e.rule;
          if (k > 0) {
            agent.cornerSpeeds[k - 1] = cornerSpeedFor(agent.path[k - 1], e, false);
          }
          e = pickNextDynamicEdge(e, agent, distToBig3);
        }
        agent.cornerSpeeds[RING_LEN - 1] = cornerSpeedFor(agent.path[RING_LEN - 1], e, false);

        const seg = agent.path[0];
        const offset = ((i * 19 + bIdx * 11) % 10) * 0.08 * seg.length;
        const curLane = laneOffsetFor(seg, laneSlot, lane, false);
        const x = seg.a[0] + seg.dx * offset - seg.dz * curLane;
        const z = seg.a[1] + seg.dz * offset + seg.dx * curLane;
        const heading = Math.atan2(seg.dx, seg.dz);

        agent.offset = offset;
        agent.curLane = curLane;
        agent.x = x;
        agent.y = world.ground(x, z) + .31;
        agent.z = z;
        agent.heading = heading;
        agent.fwdX = Math.sin(heading);
        agent.fwdZ = Math.cos(heading);

        agents.push(agent);
        carAgents.push(agent);
        styleCounts[style]++;
      }
    }
  }

  spawnGroup(carRouteSpecs, carRouter, false);
  spawnDynamicOffFlowCars();
  spawnGroup(scooterRouteSpecs, scooterRouter, true);

  // Build GPU-instanced meshes across all 7 vehicle profiles + 1 shared headlight/taillight mesh + scooters
  const carGeos = getInstancedCarGeos();
  const extraMatsByStyle = {
    4: [policeBeaconMat],
    6: [constructionBeaconMat],
  };
  const carBatches = carGeos.map((g, style) => {
    const cap = Math.max(1, styleCounts[style]);
    const paintMesh = g.paintGeo ? makeInstancedMesh(g.paintGeo, instancedPaintMaterial, cap, true) : null;
    const trimMesh = makeInstancedMesh(g.trimGeo, vehicleMaterial, cap, false);
    const glassMesh = g.glassGeo ? makeInstancedMesh(g.glassGeo, windshieldMaterial, cap, false) : null;
    const extraMats = extraMatsByStyle[style] || [];
    const extraMeshes = (g.extraGeos || []).map((eg, idx) => makeInstancedMesh(eg, extraMats[idx], cap, false));
    if (paintMesh) scene.add(paintMesh);
    scene.add(trimMesh);
    if (glassMesh) scene.add(glassMesh);
    for (let k = 0; k < extraMeshes.length; k++) scene.add(extraMeshes[k]);
    return {
      paintMesh,
      trimMesh,
      glassMesh,
      extraMeshes,
      lamp: g.lamp,
      mirrorExtra: style === 4,
      palette: style === 3 ? pickupPaintPalette : carPaintPalette,
      count: 0,
    };
  });
  const sharedLampMesh = makeInstancedMesh(getSharedVehicleLampGeo(), lampGlowMaterial, Math.max(1, carAgents.length), false);
  const sharedHeadlightBeamMesh = makeInstancedMesh(getSharedHeadlightBeamGeo(), getSharedHeadlightBeamMat(), Math.max(1, carAgents.length), false);
  sharedHeadlightBeamMesh.renderOrder = 3;
  scene.add(sharedLampMesh, sharedHeadlightBeamMesh);

  const scooterCap = Math.max(1, scooterAgents.length);
  const scooterBodyMesh = makeInstancedMesh(getInstancedScooterBodyGeo(), instancedPaintMaterial, scooterCap, true);
  const veoRiderMesh = makeInstancedMesh(getInstancedVeoRiderGeo(), vehicleMaterial, scooterCap, false);
  const cyclistMesh = makeInstancedMesh(getInstancedCyclistGeo(), instancedPaintMaterial, scooterCap, true);
  const skateboarderMesh = makeInstancedMesh(getInstancedSkateboarderGeo(), instancedPaintMaterial, scooterCap, true);
  const scooterLampMesh = makeInstancedMesh(scooterLampGeometry, lampGlowMaterial, scooterCap, false);
  scene.add(scooterBodyMesh, veoRiderMesh, cyclistMesh, skateboarderMesh, scooterLampMesh);

  // Pre-allocated index arrays & zero-alloc 2D spatial hash grid for cross-route car physics
  const visibleCarIdx = new Int32Array(Math.max(1, carAgents.length));
  const visibleCarDist = new Float32Array(Math.max(1, carAgents.length));
  const GRID_BUCKETS = 1024;
  const GRID_MASK = GRID_BUCKETS - 1;
  const GRID_CELL = 16;
  const gridHead = new Int32Array(GRID_BUCKETS);
  const gridStamp = new Int32Array(GRID_BUCKETS);
  const carNext = new Int32Array(Math.max(1, carAgents.length));
  let frameStamp = 0;

  function hashCell(cx, cz) {
    return ((cx * 73856093) ^ (cz * 19349663)) & GRID_MASK;
  }

  function update(dt, seconds, player, evening = .5, tier = 1) {
    const stepDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0, 0), .1);
    const glow = T.MathUtils.clamp(evening, 0, 1);
    lampGlowMaterial.color.setScalar(.72 + glow * .85);
    const beamStrength = T.MathUtils.smoothstep(glow, 0.14, 0.56);
    const beamMat = getSharedHeadlightBeamMat();
    beamMat.opacity = beamStrength * 0.86;
    const beamsOn = beamStrength > 0.01;
    // Live alternating red/blue lightbars on patrolling police cruisers + pulsing amber strobe on dump trucks
    const policePhase = Math.floor(seconds * 5.2) % 2 === 0;
    const beaconBoost = .92 + glow * .26;
    policeBeaconMat.color.setScalar(beaconBoost);
    const amberPulse = Math.sin(seconds * 7.5) > 0.05;
    if (amberPulse) {
      constructionBeaconMat.color.setRGB(1.0 * beaconBoost, .68 * beaconBoost, .10 * beaconBoost);
    } else {
      constructionBeaconMat.color.setRGB(.42, .26, .06);
    }

    const budget = vehicleBudget(tier);
    const maxDistSq = budget.rangeSq;
    const px = player.x, pz = player.z;

    // Populate zero-allocation spatial hash grid with all moving cars for cross-route following & intersection yielding
    frameStamp = (frameStamp + 1) & 0x7fffffff;
    if (frameStamp === 0) {
      gridStamp.fill(0);
      frameStamp = 1;
    }
    for (let i = 0; i < carAgents.length; i++) {
      const c = carAgents[i];
      const cx = Math.floor(c.x / GRID_CELL);
      const cz = Math.floor(c.z / GRID_CELL);
      const bucket = hashCell(cx, cz);
      if (gridStamp[bucket] !== frameStamp) {
        gridStamp[bucket] = frameStamp;
        gridHead[bucket] = -1;
      }
      carNext[i] = gridHead[bucket];
      gridHead[bucket] = i;
    }

    // Pass 1: Simulate all moving vehicles with real IDM car-following, cross-route collision avoidance,
    // corner speed limits, traffic-signal obedience, pedestrian yielding, and 3D hill/suspension dynamics
    let nearCarCount = 0;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      let segment = a.path[a.index];
      const left = segment.length - a.offset;
      // Look ahead across up to 5 segments (38m) so short OSM sub-segments before intersections
      // never blind cars to an upcoming red light / stop sign or clamp stopLine into the crosswalk!
      let rule = null;
      let ruleIdx = -1;
      let distToRule = Infinity;
      let scanDist = left;
      for (let step = 0; step < 5; step++) {
        const idx = (a.index + step) % a.path.length;
        const r = a.stops[idx];
        if (r) {
          rule = r;
          ruleIdx = idx;
          distToRule = scanDist;
          break;
        }
        if (scanDist > 38) break;
        scanDist += a.path[(a.index + step + 1) % a.path.length].length;
      }

      const shouldHold = rule?.kind === 'stop' && (a.dynamic ? a.heldRule !== rule : a.held !== ruleIdx);
      const red = rule?.kind === 'traffic_signals' && !traffic.green(rule, seconds);
      // Offset stopLine by each vehicle's real front-bumper half-length so long box & dump trucks stop cleanly behind crosswalks.
      const halfLen = a.halfLen;
      const stopLine = rule
        ? (a.scooter ? Math.max(2.0, (rule.stopBack ?? 2.4) - 1.2) : (rule.stopBack ?? 2.4) + halfLen)
        : 1.5;

      // Speed limit adapts smoothly to road tier (fast on Northwestern / State / River Rd, calmer on campus feeders & residential side roads)
      const segTier = segment.tier || 3;
      let goal = a.scooter ? a.topSpeed : (segTier === 1 ? Math.min(a.topSpeed, 7.6) : segTier === 2 ? Math.min(a.topSpeed, 9.8) : a.topSpeed);
      let hardBrake = false;

      // 1a. Corner speed limiting before upcoming bends/intersections
      const cSpeed = a.cornerSpeeds[a.index];
      if (cSpeed < goal && left < 18) {
        const turnGoal = Math.sqrt(Math.max(0, cSpeed * cSpeed + 2 * 2.5 * Math.max(0, left - 1.5)));
        if (turnGoal < goal) goal = turnGoal;
      }

      // 1b. Traffic signal & stop-sign progressive braking (only if not already past the stop bar into the intersection!)
      const beforeStopBar = distToRule >= stopLine - 1.4;
      const stopping = beforeStopBar && distToRule < stopLine + 24 && (shouldHold || red);
      if (stopping) {
        const stopGoal = Math.sqrt(2 * 3.0 * Math.max(0, distToRule - stopLine));
        if (stopGoal < goal) goal = stopGoal;
      }

      // 1c. Same-loop car-following headway (length-aware IDM time-headway + minimum standstill bumper gap)
      const loopList = a.loopAgents;
      let maxFollowAdvance = Infinity;
      if (loopList.length > 1) {
        const leader = loopList[(a.loopPos + 1) % loopList.length];
        let gap = leader.s - a.s;
        if (gap <= 0) gap += a.total;
        const minGap = a.scooter ? 3.2 : (a.halfLen + leader.halfLen + 2.5);
        const desiredGap = minGap + a.speed * (a.scooter ? 0.35 : 0.62);
        if (gap < desiredGap + 14.0) {
          const netGap = Math.max(0, gap - minGap);
          const followSpeed = Math.min(a.topSpeed, Math.sqrt(2 * 3.2 * netGap) + Math.min(leader.speed, a.topSpeed) * 0.25 * Math.min(1, netGap / 6));
          if (followSpeed < goal) goal = followSpeed;
          if (gap < minGap + 1.8) hardBrake = true;
        }
        maxFollowAdvance = Math.max(0, gap - (minGap - 0.8));
      }

      // 1d. Cross-route vehicle-to-vehicle collision avoidance & intersection yielding via spatial hash
      let crossYielding = false;
      let blockedByStoppedCar = false;
      if (a.yieldRelease > 0) a.yieldRelease = Math.max(0, a.yieldRelease - stepDt);
      if (a.jamEscape > 0) a.jamEscape = Math.max(0, a.jamEscape - stepDt);
      if (!a.scooter && a.jamEscape <= 0) {
        const fx = a.fwdX, fz = a.fwdZ;
        const cx = Math.floor(a.x / GRID_CELL);
        const cz = Math.floor(a.z / GRID_CELL);
        for (let ox = -1; ox <= 1; ox++) {
          for (let oz = -1; oz <= 1; oz++) {
            const bucket = hashCell(cx + ox, cz + oz);
            if (gridStamp[bucket] !== frameStamp) continue;
            for (let idx = gridHead[bucket]; idx !== -1; idx = carNext[idx]) {
              const other = carAgents[idx];
              if (other === a) continue;
              const rx = other.x - a.x;
              const rz = other.z - a.z;
              const d2 = rx * rx + rz * rz;
              if (d2 > 490 || d2 < 1e-4) continue;
              const fwd = rx * fx + rz * fz;
              if (fwd <= 1.2 || fwd > 22.0) continue;
              const lat = Math.abs(rx * fz - rz * fx);
              const align = fx * other.fwdX + fz * other.fwdZ;
              if (align > 0.68 && lat < 1.68) {
                // Another vehicle ahead in the same lane (possibly on a different overlapping route!)
                const pairHalf = a.halfLen + other.halfLen;
                const minGap = pairHalf + 2.3;
                const netGap = Math.max(0, fwd - minGap);
                const followSpeed = Math.sqrt(2 * 3.4 * netGap) + Math.min(other.speed, a.topSpeed) * 0.30 * Math.min(1, netGap / 5.0);
                if (followSpeed < goal) {
                  goal = followSpeed;
                  if (other.speed < 0.7 && followSpeed < 1.0) blockedByStoppedCar = true;
                }
                if (fwd < minGap + 1.6) hardBrake = true;
                const capAdv = Math.max(0, fwd - (pairHalf + 1.1));
                if (capAdv < maxFollowAdvance) maxFollowAdvance = capAdv;
              } else if (align > -0.55 && align <= 0.68 && fwd > 2.0 && fwd < 11.8 && lat < 3.2) {
                // Cross-traffic conflict inside an intersection: yield cleanly with deterministic tie-break & latched release
                const otherCloser = (other.speed > 1.8 && fwd > 3.5) || (other.id < a.id);
                if (otherCloser && a.yieldRelease <= 0) {
                  crossYielding = true;
                  const yieldGoal = Math.sqrt(2 * 3.8 * Math.max(0, fwd - (a.halfLen + 2.2)));
                  if (yieldGoal < goal) {
                    goal = yieldGoal;
                    if (other.speed < 0.7 && yieldGoal < 1.0) blockedByStoppedCar = true;
                  }
                  if (fwd < a.halfLen + 3.6) hardBrake = true;
                }
              }
            }
          }
        }
      }
      if (crossYielding && a.speed < 0.8) {
        a.yieldStall += stepDt;
        if (a.yieldStall >= 2.1) {
          a.yieldRelease = 3.2;
          a.yieldStall = 0;
        }
      } else {
        a.yieldStall = Math.max(0, a.yieldStall - stepDt * 1.5);
      }

      // 1e. Pedestrian / player yielding (brake politely, then slowly creep past if player camps in the lane >3.5s)
      let playerBlocking = false;
      const pdx = px - a.x;
      const pdz = pz - a.z;
      const pDistSq = pdx * pdx + pdz * pdz;
      if (pDistSq < 256) {
        const pfwd = pdx * a.fwdX + pdz * a.fwdZ;
        const plat = Math.abs(pdx * a.fwdZ - pdz * a.fwdX);
        const pLatLim = a.scooter ? 1.0 : (a.style >= 5 ? 1.55 : 1.35);
        const pStop = a.scooter ? 2.2 : a.halfLen + 1.55;
        if (pfwd > 1.2 && pfwd < 14.0 && plat < pLatLim) {
          playerBlocking = true;
          a.playerHold += stepDt;
          if (a.playerHold < 3.5) {
            const pGoal = Math.sqrt(2 * 4.2 * Math.max(0, pfwd - pStop));
            if (pGoal < goal) goal = pGoal;
            if (pfwd < pStop + 1.2) hardBrake = true;
          } else {
            if (goal > 3.2) goal = 3.2;
          }
        }
      }
      if (!playerBlocking) a.playerHold = Math.max(0, a.playerHold - stepDt * 2.0);

      // 1f. Anti-gridlock breaker: if wedged behind another stopped car (not at a red light/stop sign/player),
      // stagger-release one lead vehicle to clear the box and keep intersections flowing smoothly.
      if (!a.scooter && !stopping && !playerBlocking && a.wait <= 0 && blockedByStoppedCar && a.speed < 0.5) {
        a.jamTimer += stepDt;
        const releaseThreshold = 3.2 + (a.id % 5) * 0.55;
        if (a.jamTimer >= releaseThreshold) {
          a.jamEscape = 3.0;
          a.jamTimer = 0;
        }
      } else {
        a.jamTimer = Math.max(0, a.jamTimer - stepDt * 2.0);
      }

      if (shouldHold && distToRule < stopLine + 1.2 && distToRule >= stopLine - 1.6 && a.speed < 1.25) {
        a.wait = 1.25;
        a.held = ruleIdx;
        a.heldRule = rule;
      }
      a.wait = Math.max(0, a.wait - stepDt);

      // Subtle launch reaction stagger when pulling away from a full stop (arm ONLY while stopped with goal<=0.5 so it never re-arms during acceleration!)
      if (a.speed < 0.35 && (goal <= 0.5 || a.wait > 0)) {
        a.launchArmed = true;
        a.launchDelay = 0.12 + ((a.id * 7) % 5) * 0.05;
      } else if (a.launchArmed && goal > 1.0 && a.wait <= 0) {
        a.launchDelay = Math.max(0, a.launchDelay - stepDt);
        if (a.launchDelay <= 0) a.launchArmed = false;
      }

      const targetSpeed = (a.wait > 0 || (a.launchArmed && a.launchDelay > 0)) ? 0 : goal;
      a.prevSpeed = a.speed;
      if (targetSpeed < a.speed) {
        const decelRate = hardBrake ? 8.5 : 4.6;
        a.speed = Math.max(targetSpeed, a.speed - decelRate * stepDt);
      } else {
        a.speed = Math.min(targetSpeed, a.speed + a.maxAccel * stepDt);
      }

      let advance = a.wait > 0 ? 0 : a.speed * stepDt;
      if (red && stopping) advance = Math.min(advance, Math.max(0, distToRule - stopLine));
      if (advance > maxFollowAdvance) advance = maxFollowAdvance;

      a.offset += advance;
      while (a.offset >= segment.length) {
        a.offset -= segment.length;
        const finishedIdx = a.index;
        const pathLen = a.path.length;
        a.index = (a.index + 1) % pathLen;
        if (finishedIdx === a.held) a.held = -1;
        if (a.dynamic) {
          if (a.stops[finishedIdx] === a.heldRule) a.heldRule = null;
          // Refill just-finished ring-buffer slot at the tail with the next dynamic intersection choice (0 allocs)
          const tailIdx = (finishedIdx + pathLen - 1) % pathLen;
          const tailEdge = a.path[tailIdx];
          const nextEdge = pickNextDynamicEdge(tailEdge, a, dynamicGraph.distToBig3);
          a.path[finishedIdx] = nextEdge;
          a.stops[finishedIdx] = nextEdge.rule;
          a.cornerSpeeds[tailIdx] = cornerSpeedFor(tailEdge, nextEdge, false);
          a.cornerSpeeds[finishedIdx] = 18.0;
        }
        segment = a.path[a.index];
      }
      if (!a.dynamic) a.s = segment.startS + a.offset;

      const desiredLane = laneOffsetFor(segment, a.laneSlot, a.lane, a.scooter);
      a.curLane += (desiredLane - a.curLane) * (stepDt > 0 ? Math.min(1, stepDt * 3.8) : 1);
      const x = segment.a[0] + segment.dx * a.offset - segment.dz * a.curLane;
      const z = segment.a[1] + segment.dz * a.offset + segment.dx * a.curLane;
      a.x = x;
      a.z = z;

      const dxp = x - px, dzp = z - pz;
      const distSq = dxp * dxp + dzp * dzp;
      a.distSq = distSq;

      if (distSq < maxDistSq) {
        a.y = world.ground(x, z) + .31;
        // Look-ahead continuous steering for natural smooth corner arcs (zero snappy jumps)
        let lIdx = a.index;
        let lOff = a.offset + (a.scooter ? 2.2 : 3.4);
        while (lOff > a.path[lIdx].length) {
          lOff -= a.path[lIdx].length;
          lIdx = (lIdx + 1) % a.path.length;
        }
        const lSeg = a.path[lIdx];
        const lLane = lSeg === segment ? a.curLane : laneOffsetFor(lSeg, a.laneSlot, a.lane, a.scooter);
        const lx = lSeg.a[0] + lSeg.dx * lOff - lSeg.dz * lLane;
        const lz = lSeg.a[1] + lSeg.dz * lOff + lSeg.dx * lLane;
        const targetHeading = Math.hypot(lx - x, lz - z) > 0.2 ? Math.atan2(lx - x, lz - z) : Math.atan2(segment.dx, segment.dz);
        const hDiff = Math.atan2(Math.sin(targetHeading - a.heading), Math.cos(targetHeading - a.heading));
        const maxYawStep = (1.1 + a.speed * 0.30) * stepDt;
        const yawDelta = stepDt > 0 ? T.MathUtils.clamp(hDiff * Math.min(1, stepDt * 7.5), -maxYawStep, maxYawStep) : hDiff;
        a.heading += yawDelta;
        a.fwdX = Math.sin(a.heading);
        a.fwdZ = Math.cos(a.heading);

        // Real hill-grade pitch (front vs rear wheels) + suspension brake dive / accel squat + cornering body roll
        const wheelHalf = a.scooter ? 0.55 : a.halfLen * 0.65;
        const yFront = world.ground(x + a.fwdX * wheelHalf, z + a.fwdZ * wheelHalf);
        const yRear = world.ground(x - a.fwdX * wheelHalf, z - a.fwdZ * wheelHalf);
        const accel = stepDt > 1e-4 ? (a.speed - a.prevSpeed) / stepDt : 0;
        const yawRate = stepDt > 1e-4 ? yawDelta / stepDt : 0;
        const gradePitch = -Math.atan2(yFront - yRear, wheelHalf * 2);
        const targetPitch = T.MathUtils.clamp(gradePitch - accel * (a.scooter ? 0.004 : 0.0085), -0.24, 0.24);
        const targetRoll = T.MathUtils.clamp(-yawRate * a.speed * (a.scooter ? 0.022 : 0.0075), a.scooter ? -0.18 : -0.07, a.scooter ? 0.18 : 0.07);
        const smooth = stepDt > 0 ? Math.min(1, stepDt * 9.0) : 1;
        a.pitch += (targetPitch - a.pitch) * smooth;
        a.roll += (targetRoll - a.roll) * smooth;
      } else {
        a.heading = Math.atan2(segment.dx, segment.dz);
        a.fwdX = segment.dx;
        a.fwdZ = segment.dz;
      }
    }

    // Pass 2: Select up to budget.maxCars nearest in-range cars (zero-alloc max-heap)
    const maxCars = budget.maxCars;
    for (let i = 0; i < carAgents.length; i++) {
      const d = carAgents[i].distSq;
      if (d >= maxDistSq) continue;
      if (nearCarCount < maxCars) {
        let k = nearCarCount++;
        while (k > 0) {
          const parent = (k - 1) >> 1;
          if (visibleCarDist[parent] >= d) break;
          visibleCarIdx[k] = visibleCarIdx[parent];
          visibleCarDist[k] = visibleCarDist[parent];
          k = parent;
        }
        visibleCarIdx[k] = i;
        visibleCarDist[k] = d;
      } else if (d < visibleCarDist[0]) {
        let k = 0;
        while (true) {
          let largest = k;
          const l = k * 2 + 1, r = l + 1;
          if (l < maxCars && visibleCarDist[l] > d) largest = l;
          if (r < maxCars && visibleCarDist[r] > (largest === k ? d : visibleCarDist[largest])) largest = r;
          if (largest === k) break;
          visibleCarIdx[k] = visibleCarIdx[largest];
          visibleCarDist[k] = visibleCarDist[largest];
          k = largest;
        }
        visibleCarIdx[k] = i;
        visibleCarDist[k] = d;
      }
    }

    // Write vehicle instanced matrices & paint colors across all 7 profiles + 1 shared lamp batch
    for (let b = 0; b < STYLE_COUNT; b++) carBatches[b].count = 0;
    const policeMirrorX = policePhase ? 1 : -1;
    for (let i = 0; i < nearCarCount; i++) {
      const a = carAgents[visibleCarIdx[i]];
      const batch = carBatches[a.style];
      const slot = batch.count++;
      _dummy.position.set(a.x, a.y, a.z);
      _dummy.rotation.set(a.pitch, a.heading, a.roll, 'YXZ');
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      if (batch.paintMesh) {
        batch.paintMesh.setMatrixAt(slot, _dummy.matrix);
        batch.paintMesh.setColorAt(slot, batch.palette[a.colorIdx]);
      }
      batch.trimMesh.setMatrixAt(slot, _dummy.matrix);
      if (batch.glassMesh) batch.glassMesh.setMatrixAt(slot, _dummy.matrix);
      if (batch.extraMeshes.length) {
        if (batch.mirrorExtra && policeMirrorX < 0) {
          _dummy.scale.set(-1, 1, 1);
          _dummy.updateMatrix();
        }
        for (let k = 0; k < batch.extraMeshes.length; k++) {
          batch.extraMeshes[k].setMatrixAt(slot, _dummy.matrix);
        }
      }
      // Shared headlight + taillight strip scaled cleanly to each vehicle's exact width, height & length
      const lm = batch.lamp;
      _dummy.position.set(a.x, a.y, a.z);
      _dummy.rotation.set(a.pitch, a.heading, a.roll, 'YXZ');
      _dummy.translateY(lm.y);
      _dummy.scale.set(lm.sx, 1, lm.sz);
      _dummy.updateMatrix();
      sharedLampMesh.setMatrixAt(i, _dummy.matrix);
      // Nighttime projected headlight beams + lens flares + rear taillight asphalt glow
      if (beamsOn) {
        _dummy.position.set(a.x, a.y, a.z);
        _dummy.rotation.set(a.pitch, a.heading, a.roll, 'YXZ');
        _dummy.translateZ(lm.sz);
        _dummy.scale.set(lm.sx, 1, 1);
        _dummy.updateMatrix();
        sharedHeadlightBeamMesh.setMatrixAt(i, _dummy.matrix);
      }
    }
    const hasCars = nearCarCount > 0;
    sharedLampMesh.count = nearCarCount;
    sharedLampMesh.visible = hasCars;
    if (hasCars) sharedLampMesh.instanceMatrix.needsUpdate = true;
    sharedHeadlightBeamMesh.count = beamsOn ? nearCarCount : 0;
    sharedHeadlightBeamMesh.visible = hasCars && beamsOn;
    if (hasCars && beamsOn) sharedHeadlightBeamMesh.instanceMatrix.needsUpdate = true;

    for (let b = 0; b < STYLE_COUNT; b++) {
      const batch = carBatches[b];
      const has = batch.count > 0;
      if (batch.paintMesh) {
        batch.paintMesh.count = batch.count;
        batch.paintMesh.visible = has;
        if (has) {
          batch.paintMesh.instanceMatrix.needsUpdate = true;
          batch.paintMesh.instanceColor.needsUpdate = true;
        }
      }
      batch.trimMesh.count = batch.count;
      batch.trimMesh.visible = has;
      if (has) batch.trimMesh.instanceMatrix.needsUpdate = true;
      if (batch.glassMesh) {
        batch.glassMesh.count = batch.count;
        batch.glassMesh.visible = has;
        if (has) batch.glassMesh.instanceMatrix.needsUpdate = true;
      }
      for (let k = 0; k < batch.extraMeshes.length; k++) {
        const em = batch.extraMeshes[k];
        em.count = batch.count;
        em.visible = has;
        if (has) em.instanceMatrix.needsUpdate = true;
      }
    }

    // Write micromobility instanced matrices (0=e-scooter, 1=turquoise Veo, 2=bicyclist, 3=skateboarder/longboarder)
    let scCount = 0, veoCount = 0, bikeCount = 0, skateCount = 0, lampCount = 0;
    const maxScooters = budget.maxScooters;
    const riderDistSq = budget.riderRangeSq;
    const showRiderLamps = glow > 0.12;
    let totalRiders = 0;
    for (let i = 0; i < scooterAgents.length && totalRiders < maxScooters; i++) {
      const a = scooterAgents[i];
      if (a.distSq >= riderDistSq) continue;
      totalRiders++;
      let yOff = 0, rollOff = 0, yawOff = 0;
      if (a.speed > 0.6) {
        if (a.style === 2) {
          // Subtle rhythmic cycling cadence bob & side-to-side pedal sway
          const ph = seconds * 7.4 + a.id * 1.9;
          yOff = Math.abs(Math.sin(ph)) * 0.024;
          rollOff = Math.sin(ph) * 0.036;
        } else if (a.style === 3) {
          // Smooth longboard/skateboard carving weave + subtle push bob
          const ph = seconds * 2.5 + a.id * 1.7;
          rollOff = Math.sin(ph) * 0.092;
          yawOff = Math.cos(ph) * 0.055;
          yOff = Math.max(0, Math.sin(ph * 2)) * 0.018;
        }
      }
      _dummy.position.set(a.x, a.y + yOff, a.z);
      _dummy.rotation.set(a.pitch, a.heading + yawOff, a.roll + rollOff, 'YXZ');
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      if (a.style === 1) {
        veoRiderMesh.setMatrixAt(veoCount++, _dummy.matrix);
        if (showRiderLamps) scooterLampMesh.setMatrixAt(lampCount++, _dummy.matrix);
      } else if (a.style === 2) {
        cyclistMesh.setMatrixAt(bikeCount, _dummy.matrix);
        cyclistMesh.setColorAt(bikeCount, riderTintPalette[a.colorIdx]);
        bikeCount++;
      } else if (a.style === 3) {
        skateboarderMesh.setMatrixAt(skateCount, _dummy.matrix);
        skateboarderMesh.setColorAt(skateCount, riderTintPalette[a.colorIdx]);
        skateCount++;
      } else {
        scooterBodyMesh.setMatrixAt(scCount, _dummy.matrix);
        scooterBodyMesh.setColorAt(scCount, scooterTintPalette[a.colorIdx]);
        scCount++;
        if (showRiderLamps) scooterLampMesh.setMatrixAt(lampCount++, _dummy.matrix);
      }
    }
    scooterBodyMesh.count = scCount;
    scooterBodyMesh.visible = scCount > 0;
    if (scCount > 0) {
      scooterBodyMesh.instanceMatrix.needsUpdate = true;
      scooterBodyMesh.instanceColor.needsUpdate = true;
    }
    veoRiderMesh.count = veoCount;
    veoRiderMesh.visible = veoCount > 0;
    if (veoCount > 0) veoRiderMesh.instanceMatrix.needsUpdate = true;
    cyclistMesh.count = bikeCount;
    cyclistMesh.visible = bikeCount > 0;
    if (bikeCount > 0) {
      cyclistMesh.instanceMatrix.needsUpdate = true;
      cyclistMesh.instanceColor.needsUpdate = true;
    }
    skateboarderMesh.count = skateCount;
    skateboarderMesh.visible = skateCount > 0;
    if (skateCount > 0) {
      skateboarderMesh.instanceMatrix.needsUpdate = true;
      skateboarderMesh.instanceColor.needsUpdate = true;
    }
    scooterLampMesh.count = lampCount;
    scooterLampMesh.visible = lampCount > 0;
    if (lampCount > 0) scooterLampMesh.instanceMatrix.needsUpdate = true;
  }

  const poses = () => agents.map(a => [a.x, a.z]);
  return {
    update,
    poses,
    stats: { cars: carAgents.length, scooters: scooterAgents.length },
  };
}
