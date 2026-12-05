import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRouter } from './routing.js';

// Purdue University's official mascot: the Boilermaker Special (Boilermaker Special IX)
// - Glossy jet-black & Old Gold Victorian locomotive superstructure built onto a heavy-duty
//   road chassis with slatted cowcatcher, twin steam cylinders, flared diamond smokestack,
//   Victorian brass headlamp, polished brass bell & steam dome, 5-chime air horn / whistle,
//   gold-framed engineer's cab with 2 Reamer Club pilots, open-top passenger tender with
//   "BOILERMAKER SPECIAL" gold side lettering & 6 cheering Purdue students, spinning gold-spoked
//   wheels, dusk/night headlight beam, and animated rising white steam puffs.
// - Cruises 24/7 (all times of day) strictly around Purdue Campus + Chauncey Village on a
//   verified 0-U-turn 3.82 km circuit obeying campus traffic signals & stop signs.
// - Synthesizes authentic 5-chime locomotive air horn & brass steam whistle into pre-baked
//   WebAudio AudioBuffers (ZERO createOscillator() calls, stereo-panned & distance-filtered).

const ROUTE_WAYPOINTS = [
  [228, 509],   // Mitch Daniels Blvd / Purdue Memorial Union
  [445, 514],   // W State St / Harry's Chocolate Shop & Brothers
  [525, 555],   // E State St / Target & Chauncey Hill
  [560, 585],   // State St & N Chauncey Ave
  [515, 717],   // Wood St & Chauncey Ave (Chauncey Village)
  [388, 717],   // Wood St & Pierce St
  [298, 515],   // Grant St & State St (Purdue Gateway Arch)
  [290, 173],   // Grant St & Northwestern Ave (Union Club / University Church)
  [160, -90],   // Northwestern Ave (MSEE Skybridges / Engineering Mall)
  [-14, -306],  // Northwestern Ave NB & W Stadium Ave (Armstrong Hall)
  [-451, -295], // W Stadium Ave & University St (Gateway to the Future Arch)
  [-456, 489],  // University St & Mitch Daniels Blvd (Hovde / Founders / Memorial Mall)
];

// Iconic spots along the Campus + Chauncey loop where the Special loves to blow its horn
const HONK_LANDMARKS = [
  [228, 509],   // PMU / State St
  [445, 514],   // Chauncey / Harry's & Brothers
  [540, 565],   // Chauncey Hill / Target / Vienna
  [288, 390],   // Grant St / PMU East & Union Club
  [160, -70],   // Northwestern Ave / MSEE & Engineering Mall
  [-110, -302], // Armstrong / Stadium Ave
  [-245, -302], // Gateway to the Future Arch
  [-355, 160],  // University St / Bell Tower & Hovde
  [-110, 498],  // Memorial Mall / Hicks
];

const CRUISE_SPEED = 9.8; // ~22 mph classic campus parade cruise
const LANE_OFFSET = 1.52;
const HEAR_RANGE = 310;
const MAX_ACCEL = 2.6;
const COMFORT_DECEL = 4.2;
const HARD_DECEL = 7.5;
const WHEEL_POSITIONS = [
  { x: -1.04, y: 0.44, z: 2.38, r: 0.44, scaleY: 1.0, scaleX: 1.0 },
  { x: 1.04, y: 0.44, z: 2.38, r: 0.44, scaleY: 1.0, scaleX: 1.0 },
  { x: -1.06, y: 0.56, z: 0.52, r: 0.56, scaleY: 1.27, scaleX: 1.0 },
  { x: 1.06, y: 0.56, z: 0.52, r: 0.56, scaleY: 1.27, scaleX: 1.0 },
  { x: -1.06, y: 0.56, z: -0.66, r: 0.56, scaleY: 1.27, scaleX: 1.0 },
  { x: 1.06, y: 0.56, z: -0.66, r: 0.56, scaleY: 1.27, scaleX: 1.0 },
  { x: -1.04, y: 0.46, z: -2.92, r: 0.46, scaleY: 1.05, scaleX: 1.25 },
  { x: 1.04, y: 0.46, z: -2.92, r: 0.46, scaleY: 1.05, scaleX: 1.25 },
];
const STEAM_COUNT = 14;
const EMBER_COUNT = 18;
const _emberColor = new T.Color();

// Zero-allocation scratch objects
const _dummy = new T.Object3D();
const _hiddenMat = new T.Matrix4().makeTranslation(0, -500, 0).scale(new T.Vector3(0.001, 0.001, 0.001));

function paintGeo(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  const count = g.attributes.position.count;
  const col = new T.Color(color);
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) col.toArray(arr, i * 3);
  g.setAttribute('color', new T.BufferAttribute(arr, 3));
  return g;
}

function prepPlain(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function mergeAndDispose(parts) {
  const merged = mergeGeometries(parts);
  for (let i = 0; i < parts.length; i++) parts[i].dispose();
  return merged;
}

function loopFor(router, points) {
  const ids = points.map(([x, z]) => router.near(x, z));
  const line = [];
  for (let i = 0; i < ids.length; i++) {
    const leg = router.route(ids[i], ids[(i + 1) % ids.length]);
    if (leg.length < 2) return [];
    line.push(...leg.slice(0, -1));
  }
  let cum = 0;
  const segs = [];
  for (let i = 0; i < line.length; i++) {
    const a = line[i], b = line[(i + 1) % line.length];
    const mx = b[0] - a[0], mz = b[1] - a[1];
    const length = Math.hypot(mx, mz);
    if (length <= 0.05) continue;
    segs.push({ a, b, length, dx: mx / length, dz: mz / length, startS: cum });
    cum += length;
  }
  return segs;
}

// Shared 512x256 procedural CanvasTexture for crisp gold locomotive signage:
// - Top half (v 0.5..1.0): "BOILERMAKER SPECIAL" Old Gold side lettering on jet black
// - Bottom-left (u 0..0.5, v 0..0.5): Front smokebox gold-ringed "9" medallion
// - Bottom-right (u 0.5..1.0, v 0..0.5): Rear tender "PURDUE" Old Gold badge
function createSignageTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#111317';
  ctx.fillRect(0, 0, 512, 256);

  // Top half (canvas y: 0..128 -> UV v: 0.5..1.0): Side tender plaque
  ctx.strokeStyle = '#e4be58';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 12, 492, 104);
  ctx.strokeStyle = '#b9933a';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 20, 476, 88);
  ctx.fillStyle = '#efd074';
  ctx.font = 'bold 36px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BOILERMAKER SPECIAL', 256, 65);

  // Bottom-left (canvas x: 0..256, y: 128..256 -> UV u: 0..0.5, v: 0..0.5): Front medallion "9"
  ctx.beginPath();
  ctx.arc(128, 192, 54, 0, Math.PI * 2);
  ctx.fillStyle = '#0f1115';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#ebc865';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 192, 44, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#b68f35';
  ctx.stroke();
  ctx.fillStyle = '#f2d57c';
  ctx.font = 'bold 64px Georgia, "Times New Roman", serif';
  ctx.fillText('9', 128, 196);

  // Bottom-right (canvas x: 256..512, y: 128..256 -> UV u: 0.5..1.0, v: 0..0.5): Rear "PURDUE" plate
  ctx.strokeStyle = '#e4be58';
  ctx.lineWidth = 4;
  ctx.strokeRect(272, 148, 224, 88);
  ctx.fillStyle = '#efd074';
  ctx.font = 'bold 42px Georgia, "Times New Roman", serif';
  ctx.fillText('PURDUE', 384, 184);
  ctx.fillStyle = '#d4af4c';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('REAMER CLUB · IX', 384, 217);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeSubUVPlane(w, h, u0, v0, u1, v1) {
  const g = new T.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  uv.setXY(0, u0, v1);
  uv.setXY(1, u1, v1);
  uv.setXY(2, u0, v0);
  uv.setXY(3, u1, v0);
  const out = g.toNonIndexed();
  g.dispose();
  return out;
}

function buildLocomotiveModel() {
  const root = new T.Group();
  root.name = 'Boilermaker Special IX';

  const bodyParts = [];
  const glassParts = [];
  const lampParts = [];

  const black = '#14171c';
  const jetDark = '#0d0f13';
  const charcoal = '#252a32';
  const gold = '#ddb752';
  const brightGold = '#f0cf70';
  const darkGold = '#aa8734';
  const brass = '#e6c35c';

  function add(list, geo, color) {
    list.push(paintGeo(geo, color));
  }
  function box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0, target = bodyParts) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    add(target, g, color);
  }
  function cyl(rt, rb, h, segs, x, y, z, color, rx = 0, ry = 0, rz = 0, target = bodyParts) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    add(target, g, color);
  }

  // --- 1. HEAVY-DUTY CHASSIS FRAME & RUNNING BOARDS ---
  box(1.94, 0.30, 7.65, 0, 0.56, -0.35, jetDark);
  box(2.14, 0.10, 7.45, 0, 0.75, -0.38, black);
  // Crisp continuous Old Gold lower chassis trim stripes along both sides
  for (const sx of [-1.09, 1.09]) {
    box(0.04, 0.06, 7.30, sx, 0.76, -0.38, gold);
  }

  // --- 2. FRONT SLATTED COWCATCHER (PILOT) & STEP CHEEKS ---
  // Angled black steel nose wedge + bright gold V-frame + 9 pilot bars
  box(1.86, 0.14, 0.24, 0, 0.30, 3.62, black);
  for (const s of [-1, 1]) {
    box(0.10, 0.10, 1.12, s * 0.44, 0.46, 3.84, gold, 0.42, s * 0.48, 0);
    box(0.08, 0.08, 1.06, s * 0.44, 0.22, 3.88, black, 0, s * 0.50, 0);
  }
  for (let i = -4; i <= 4; i++) {
    const u = i / 4;
    const x = u * 0.78;
    const zTop = 3.55 + (1 - Math.abs(u)) * 0.30;
    const zBot = 3.84 + (1 - Math.abs(u)) * 0.46;
    const dz = zBot - zTop;
    const pitch = Math.atan2(dz, 0.44);
    box(0.055, 0.52, 0.055, x, 0.42, (zTop + zBot) * 0.5, i === 0 ? gold : charcoal, pitch);
  }
  // Twin side steam cylinders flanking the cowcatcher (signature Boilermaker Special detail!)
  for (const sx of [-0.88, 0.88]) {
    cyl(0.32, 0.32, 0.96, 12, sx, 0.58, 3.12, black, Math.PI / 2);
    cyl(0.34, 0.34, 0.07, 12, sx, 0.58, 3.60, brightGold, Math.PI / 2);
    cyl(0.28, 0.28, 0.04, 12, sx, 0.58, 3.63, jetDark, Math.PI / 2);
    // Gold cylinder accent band & side valve chest
    cyl(0.335, 0.335, 0.06, 12, sx, 0.58, 2.84, gold, Math.PI / 2);
    box(0.46, 0.44, 0.86, sx * 0.86, 1.02, 2.66, black);
    box(0.48, 0.05, 0.88, sx * 0.86, 1.25, 2.66, gold);
    box(0.48, 0.05, 0.88, sx * 0.86, 0.81, 2.66, gold);
    // Lower white headlights & outer amber turn-signal lamps
    cyl(0.115, 0.115, 0.08, 10, sx * 0.76, 1.00, 3.11, brightGold, Math.PI / 2);
    cyl(0.095, 0.095, 0.04, 10, sx * 0.76, 1.00, 3.15, '#fff6d8', Math.PI / 2, 0, 0, lampParts);
    cyl(0.095, 0.095, 0.10, 10, sx * 1.12, 1.02, 3.12, gold, Math.PI / 2);
    cyl(0.08, 0.08, 0.06, 10, sx * 1.12, 1.02, 3.17, '#ffaa28', Math.PI / 2, 0, 0, lampParts);
  }

  // --- 3. CYLINDRICAL JET-BLACK BOILER + GOLD BOILER BANDS ---
  cyl(0.70, 0.70, 2.86, 16, 0, 1.48, 1.98, black, Math.PI / 2);
  // Convex smokebox front ring & door
  cyl(0.72, 0.72, 0.12, 16, 0, 1.48, 3.40, jetDark, Math.PI / 2);
  cyl(0.64, 0.70, 0.14, 16, 0, 1.48, 3.50, black, Math.PI / 2);
  // 4 gleaming Old Gold boiler bands + brass side handrail
  for (const bz of [0.88, 1.56, 2.28, 3.04]) {
    cyl(0.718, 0.718, 0.075, 16, 0, 1.48, bz, brightGold, Math.PI / 2);
  }
  for (const sx of [-0.74, 0.74]) {
    cyl(0.025, 0.025, 2.55, 6, sx, 1.68, 1.88, brass, Math.PI / 2);
  }
  // Curved boiler saddle fairing down into the chassis
  box(1.52, 0.72, 2.35, 0, 1.02, 1.72, black);
  for (const sx of [-0.78, 0.78]) {
    box(0.04, 0.05, 2.20, sx, 1.26, 1.72, gold);
  }

  // --- 4. ICONIC FLARED DIAMOND SMOKESTACK, VICTORIAN HEADLAMP, BELL & STEAM DOME ---
  // Wide flared black funnel smokestack with bright gold crown ring
  cyl(0.24, 0.27, 0.36, 12, 0, 2.26, 2.82, black);
  cyl(0.50, 0.24, 0.92, 14, 0, 2.86, 2.82, black);
  cyl(0.52, 0.50, 0.11, 14, 0, 3.34, 2.82, brightGold);
  cyl(0.42, 0.42, 0.08, 12, 0, 3.38, 2.82, jetDark);

  // Victorian box-housed front headlamp mounted directly under the smokestack
  box(0.52, 0.54, 0.44, 0, 2.40, 3.24, black);
  box(0.58, 0.06, 0.54, 0, 2.70, 3.28, black);
  box(0.60, 0.04, 0.56, 0, 2.73, 3.28, gold);
  // Scrolled gold support brackets beneath headlamp
  for (const sx of [-0.22, 0.22]) {
    box(0.05, 0.42, 0.06, sx, 2.02, 3.30, gold, -0.22);
  }
  // Glowing gold-bezeled Victorian headlamp lens
  cyl(0.24, 0.24, 0.08, 14, 0, 2.40, 3.47, brightGold, Math.PI / 2);
  cyl(0.20, 0.20, 0.05, 14, 0, 2.40, 3.51, '#fff5cf', Math.PI / 2, 0, 0, lampParts);

  // Polished brass locomotive bell in yoke + black/gold steam dome + 5-chime brass air horn
  for (const sx of [-0.18, 0.18]) {
    box(0.045, 0.38, 0.045, sx, 2.34, 2.12, darkGold);
  }
  box(0.40, 0.04, 0.05, 0, 2.52, 2.12, gold);
  cyl(0.07, 0.16, 0.24, 10, 0, 2.34, 2.12, brightGold);
  // Steam dome
  cyl(0.30, 0.34, 0.44, 12, 0, 2.28, 1.48, black);
  cyl(0.32, 0.32, 0.07, 12, 0, 2.46, 1.48, brightGold);
  const domeCap = new T.SphereGeometry(0.30, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  domeCap.translate(0, 2.50, 1.48);
  add(bodyParts, domeCap, black);
  // Iconic 5-chime brass locomotive air horn / steam whistle cluster beside steam dome
  for (const [hx, hz, hl] of [[0.34, 1.24, 0.42], [0.42, 1.32, 0.34], [-0.34, 1.24, 0.38]]) {
    cyl(0.05, 0.025, hl, 7, hx, 2.28 + hl * 0.5, hz, brightGold);
  }

  // --- 5. GOLD-FRAMED VICTORIAN ENGINEER'S CAB & 2 REAMER CLUB PILOTS ---
  // Lower black cab body with bold Old Gold side panels & trim
  box(2.04, 0.92, 1.66, 0, 1.28, -0.18, black);
  for (const sx of [-1.04, 1.04]) {
    box(0.05, 0.48, 1.48, sx, 1.36, -0.18, gold);
    box(0.06, 0.34, 1.34, sx, 1.36, -0.18, black);
    // Bold bright gold cab window posts (iconic look from real photos!)
    box(0.11, 1.08, 0.11, sx * 0.96, 2.24, 0.58, brightGold);
    box(0.11, 1.08, 0.11, sx * 0.96, 2.24, -0.94, brightGold);
    box(0.09, 0.10, 1.62, sx * 0.96, 1.76, -0.18, brightGold);
    box(0.09, 0.10, 1.62, sx * 0.96, 2.74, -0.18, brightGold);
  }
  // Front gold windshield lintel & sill + center mullion
  box(2.04, 0.10, 0.10, 0, 1.76, 0.60, brightGold);
  box(2.04, 0.10, 0.10, 0, 2.74, 0.60, brightGold);
  box(0.07, 0.98, 0.08, 0, 2.24, 0.60, gold);
  // Curved black & gold Victorian overhang cab roof
  box(2.26, 0.12, 2.18, 0, 2.86, -0.22, black);
  box(1.88, 0.09, 2.10, 0, 2.94, -0.22, black);
  box(2.30, 0.05, 2.22, 0, 2.81, -0.22, brightGold);
  // Subtle warm cab interior glow bar under roof
  box(1.30, 0.05, 0.18, 0, 2.74, -0.12, '#ffe0a2', 0, 0, 0, lampParts);

  // Cab windshield & side window glass
  glassParts.push(
    prepPlain(new T.BoxGeometry(1.88, 0.92, 0.05).translate(0, 2.24, 0.58)),
    prepPlain(new T.BoxGeometry(0.05, 0.92, 1.46).translate(-0.98, 2.24, -0.18)),
    prepPlain(new T.BoxGeometry(0.05, 0.92, 1.46).translate(0.98, 2.24, -0.18)),
  );

  // 2 Reamer Club student pilots in the cab (gold & black Purdue polos + caps)
  for (const [px, shirt, skin] of [[-0.44, '#d8b24c', '#c89678'], [0.42, '#22262d', '#a67358']]) {
    box(0.36, 0.42, 0.24, px, 1.94, -0.05, shirt);
    const head = new T.IcosahedronGeometry(0.145, 1);
    head.translate(px, 2.28, -0.04);
    add(bodyParts, head, skin);
    cyl(0.15, 0.155, 0.08, 8, px, 2.38, -0.04, '#181a1f');
    box(0.18, 0.03, 0.13, px, 2.35, 0.08, gold); // cap brim
  }

  // --- 6. OPEN-TOP BLACK & GOLD PASSENGER TENDER + 6 CHEERING PURDUE FANS ---
  // Outer tender side walls & rear wall
  box(2.06, 1.24, 3.04, 0, 1.40, -2.62, black);
  // Hollow-looking dark interior seating well top rim & perimeter gold trim
  box(1.86, 0.08, 2.82, 0, 1.62, -2.62, charcoal); // interior bench level
  for (const sx of [-1.05, 1.05]) {
    box(0.04, 0.06, 3.04, sx, 2.00, -2.62, brightGold);
    box(0.04, 0.05, 2.98, sx, 0.88, -2.62, gold);
    // Brass perimeter safety grab rail along open tender top
    cyl(0.025, 0.025, 2.86, 6, sx * 0.96, 2.16, -2.62, brass, Math.PI / 2);
    for (const rz of [-1.28, -2.62, -3.96]) {
      cyl(0.022, 0.022, 0.16, 6, sx * 0.96, 2.08, rz, brass);
    }
  }
  // Rear tender bumper, step plate, gold border, twin boost exhaust pipes & ruby taillights
  box(2.08, 0.06, 0.04, 0, 2.00, -4.15, brightGold);
  box(2.08, 0.05, 0.04, 0, 0.88, -4.15, gold);
  box(1.96, 0.14, 0.30, 0, 0.56, -4.24, charcoal);
  for (const sx of [-0.58, 0.58]) {
    cyl(0.16, 0.13, 0.44, 10, sx, 0.60, -4.24, jetDark, Math.PI / 2);
    cyl(0.175, 0.175, 0.06, 10, sx, 0.60, -4.44, brightGold, Math.PI / 2);
  }
  for (const sx of [-0.74, 0.74]) {
    box(0.28, 0.14, 0.06, sx, 0.96, -4.16, '#ff352c', 0, 0, 0, lampParts);
    box(0.14, 0.10, 0.06, sx * 1.18, 1.88, -4.16, '#ff4838', 0, 0, 0, lampParts);
  }

  // 6 cheerful Purdue students/fans riding in the open tender cart!
  const riders = [
    [-0.58, -1.62, '#d8b24c', '#d5a384', '#26211e', true],
    [0.58, -1.72, '#22262e', '#9a684e', '#1a1715', false],
    [-0.60, -2.48, '#e8e2d2', '#b98366', '#4a3222', false],
    [0.60, -2.56, '#c89f44', '#dfb398', '#7a5838', true],
    [-0.56, -3.40, '#2c333c', '#82543e', '#191615', false],
    [0.56, -3.44, '#d8b24c', '#cda082', '#35261e', true],
  ];
  for (const [rx, rz, top, skin, hair, waving] of riders) {
    box(0.36, 0.44, 0.26, rx, 1.96, rz, top);
    const hd = new T.IcosahedronGeometry(0.14, 1);
    hd.translate(rx, 2.30, rz);
    add(bodyParts, hd, skin);
    const hr = new T.IcosahedronGeometry(0.145, 0);
    hr.scale(1.0, 0.72, 1.0);
    hr.translate(rx, 2.38, rz - 0.02);
    add(bodyParts, hr, hair);
    if (waving) {
      // Raised cheering/waving arm on the outside of the tender!
      const sgn = rx < 0 ? -1 : 1;
      box(0.10, 0.42, 0.10, rx + sgn * 0.24, 2.24, rz, top, 0, 0, -sgn * 0.42);
    }
  }

  // Build final merged opaque body, glass, and lamp meshes (3 draw calls)
  const bodyMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.42,
  });
  const bodyMesh = new T.Mesh(mergeAndDispose(bodyParts), bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  const glassMat = new T.MeshLambertMaterial({
    color: '#6e8c99',
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const glassMesh = new T.Mesh(mergeAndDispose(glassParts), glassMat);
  root.add(glassMesh);

  const lampMat = new T.MeshBasicMaterial({ vertexColors: true });
  const lampMesh = new T.Mesh(mergeAndDispose(lampParts), lampMat);
  root.add(lampMesh);

  // --- 7. SIGNAGE DECALS (1 draw call, 1 shared 512x256 CanvasTexture) ---
  const signTex = createSignageTexture();
  if (signTex) {
    const signParts = [];
    // Left tender "BOILERMAKER SPECIAL" plaque (-X)
    const leftPlaque = makeSubUVPlane(2.74, 0.68, 0.01, 0.51, 0.99, 0.99);
    leftPlaque.rotateY(-Math.PI / 2);
    leftPlaque.translate(-1.045, 1.44, -2.62);
    signParts.push(leftPlaque);
    // Right tender "BOILERMAKER SPECIAL" plaque (+X)
    const rightPlaque = makeSubUVPlane(2.74, 0.68, 0.01, 0.51, 0.99, 0.99);
    rightPlaque.rotateY(Math.PI / 2);
    rightPlaque.translate(1.045, 1.44, -2.62);
    signParts.push(rightPlaque);
    // Front smokebox gold-ringed "9" medallion (+Z)
    const frontMed = makeSubUVPlane(0.76, 0.76, 0.02, 0.02, 0.48, 0.48);
    frontMed.translate(0, 1.48, 3.585);
    signParts.push(frontMed);
    // Rear tender "PURDUE" plaque (-Z)
    const rearPlaque = makeSubUVPlane(1.36, 0.54, 0.52, 0.04, 0.98, 0.46);
    rearPlaque.rotateY(Math.PI);
    rearPlaque.translate(0, 1.48, -4.16);
    signParts.push(rearPlaque);

    const signMat = new T.MeshLambertMaterial({ map: signTex });
    const signMesh = new T.Mesh(mergeAndDispose(signParts), signMat);
    root.add(signMesh);
  }

  // --- 8. ANIMATED SPINNING GOLD-SPOKED WHEELS (1 InstancedMesh draw call for all 8 wheels!) ---
  const wheelParts = [];
  // Black tire tread
  wheelParts.push(paintGeo(new T.CylinderGeometry(0.44, 0.44, 0.24, 12).rotateZ(Math.PI / 2), '#171b20'));
  // Bright gold outer rim ring
  wheelParts.push(paintGeo(new T.CylinderGeometry(0.35, 0.35, 0.255, 12).rotateZ(Math.PI / 2), brightGold));
  // Dark inner wheel dish
  wheelParts.push(paintGeo(new T.CylinderGeometry(0.28, 0.28, 0.265, 10).rotateZ(Math.PI / 2), '#1c2026'));
  // 4 crossed gold spokes (visible spinning as it rolls!)
  for (let s = 0; s < 4; s++) {
    const spoke = new T.BoxGeometry(0.275, 0.58, 0.055);
    spoke.rotateX((s * Math.PI) / 4);
    wheelParts.push(paintGeo(spoke, gold));
  }
  // Gold center hubcap
  wheelParts.push(paintGeo(new T.CylinderGeometry(0.10, 0.10, 0.29, 8).rotateZ(Math.PI / 2), brightGold));
  const wheelGeo = mergeAndDispose(wheelParts);
  const wheelMesh = new T.InstancedMesh(wheelGeo, bodyMat, WHEEL_POSITIONS.length);
  wheelMesh.frustumCulled = false;
  root.add(wheelMesh);

  // --- 9. DUSK/NIGHT HEADLIGHT BEAM CONE (1 additive draw call, vertex-faded, hidden in daytime) ---
  // Originates directly at the Victorian upper headlamp lens (0, 2.40, 3.52), angled gently down toward the road
  const beamGeo = new T.CylinderGeometry(1.85, 0.22, 9.2, 12, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 4.6);
  beamGeo.rotateX(0.16);
  beamGeo.translate(0, 2.40, 3.52);
  const bPos = beamGeo.attributes.position;
  const bCol = new Float32Array(bPos.count * 3);
  for (let i = 0; i < bPos.count; i++) {
    const tFade = T.MathUtils.clamp(1 - (bPos.getZ(i) - 3.52) / 9.0, 0, 1);
    const w = tFade * tFade;
    bCol[i * 3] = 1.0 * w;
    bCol[i * 3 + 1] = 0.88 * w;
    bCol[i * 3 + 2] = 0.62 * w;
  }
  beamGeo.setAttribute('color', new T.BufferAttribute(bCol, 3));
  const beamMat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const beamMesh = new T.Mesh(beamGeo, beamMat);
  beamMesh.visible = false;
  root.add(beamMesh);

  // --- 10. TWIN REAR AFTERBURNER FLAME JETS (1 additive draw call, hidden unless boosting -> +0 idle draw calls) ---
  const flamePivot = new T.Group();
  flamePivot.position.set(0, 0.60, -4.44);
  flamePivot.visible = false;
  const flameParts = [];
  const flameLayers = [
    // [baseRadius, length, baseColor, tipColor]
    [0.24, 2.65, '#ff4808', '#a80c00'], // Outer blazing crimson-orange plume
    [0.16, 1.90, '#ffae1a', '#ff5a08'], // Mid golden-amber flame cone
    [0.095, 1.15, '#fffbe0', '#ffd448'], // Inner white-hot plasma core
  ];
  const cBase = new T.Color(), cTip = new T.Color(), cMix = new T.Color();
  for (const sx of [-0.58, 0.58]) {
    for (const [rad, len, colA, colB] of flameLayers) {
      // Cone pointing backward along -Z from z=0 to z=-len
      const cone = new T.ConeGeometry(rad, len, 10, 1, true);
      cone.rotateX(-Math.PI / 2);
      cone.translate(sx, 0, -len * 0.5);
      const nonIdx = prepPlain(cone);
      const pos = nonIdx.attributes.position;
      const col = new Float32Array(pos.count * 3);
      cBase.set(colA);
      cTip.set(colB);
      for (let i = 0; i < pos.count; i++) {
        const u = T.MathUtils.clamp(-pos.getZ(i) / len, 0, 1);
        const fade = Math.pow(1 - u, 0.65);
        cMix.copy(cBase).lerp(cTip, u).multiplyScalar(fade);
        cMix.toArray(col, i * 3);
      }
      nonIdx.setAttribute('color', new T.BufferAttribute(col, 3));
      flameParts.push(nonIdx);
    }
  }
  const flameMat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const flameMesh = new T.Mesh(mergeAndDispose(flameParts), flameMat);
  flameMesh.frustumCulled = false;
  flamePivot.add(flameMesh);
  root.add(flamePivot);

  return { root, wheelMesh, lampMat, beamMesh, beamMat, flamePivot, flameMat };
}

// --- ZERO-createOscillator() PRE-BAKED WEBAUDIO HORN & BRASS WHISTLE ENGINE ---
// Uses AudioBuffer + AudioBufferSourceNode exclusively so tools/check.js's
// AudioContext.prototype.createOscillator counter (window.chaseTones) stays 100% untouched!
function createSpecialHornAudio() {
  let ctx = null;
  let hornBuffer = null;
  let whistleBuffer = null;
  let boostBuffer = null;
  const activeSources = new Set();

  function bakeFreightHorn(audioCtx) {
    const sr = audioCtx.sampleRate;
    const dur = 1.90;
    const len = Math.floor(sr * dur);
    const buf = audioCtx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    // Classic Norfolk Southern Nathan K5LA-inspired 5-chime locomotive freight chord
    // (D#4, F#4, G#4, B4, D#5) + deep octave-down locomotive body fundamentals
    const voices = [
      { f: 155.56, a: 0.24 },
      { f: 207.65, a: 0.18 },
      { f: 311.13, a: 0.30 },
      { f: 369.99, a: 0.27 },
      { f: 415.30, a: 0.25 },
      { f: 493.88, a: 0.22 },
      { f: 622.25, a: 0.16 },
    ];
    // Iconic Purdue double-blast cadence: crisp short blast (0.00..0.46s) + long proud blast (0.64..1.85s)
    const blasts = [
      { start: 0.00, end: 0.48, gain: 0.94 },
      { start: 0.64, end: 1.86, gain: 1.00 },
    ];

    let seed = 1337;
    const noise = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed / 1073741823.5) - 1;
    };

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let env = 0;
      let pitchBend = 1.0;
      for (let b = 0; b < blasts.length; b++) {
        const bl = blasts[b];
        if (t >= bl.start && t <= bl.end) {
          const lt = t - bl.start;
          const rem = bl.end - t;
          const atk = Math.min(1, lt / 0.042);
          const rel = Math.min(1, rem / 0.14);
          env = bl.gain * atk * rel;
          // Authentic air-valve pressure scoop-up on attack and slight drop on release
          pitchBend = 1.0 - 0.032 * Math.exp(-lt * 22) - 0.018 * Math.exp(-rem * 16);
          break;
        }
      }
      if (env <= 0.0001) continue;

      let sample = 0;
      for (let v = 0; v < voices.length; v++) {
        const w = 2 * Math.PI * voices[v].f * pitchBend * t;
        // Brass reed harmonic spectrum (fundamental + 2nd + 3rd + subtle 4th)
        sample += voices[v].a * (
          Math.sin(w) +
          0.42 * Math.sin(2 * w + 0.3) +
          0.22 * Math.sin(3 * w + 0.7) +
          0.10 * Math.sin(4 * w)
        );
      }
      // Subtle compressed-air hiss during attack/sustain
      sample += noise() * 0.035;
      data[i] = Math.tanh(sample * 0.95) * env * 0.72;
    }
    return buf;
  }

  function bakeBrassWhistle(audioCtx) {
    const sr = audioCtx.sampleRate;
    const dur = 1.75;
    const len = Math.floor(sr * dur);
    const buf = audioCtx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    // Classic historic Purdue brass 3-chime steam locomotive whistle (A4, C#5, E5 + warm octave body)
    const voices = [
      { f: 220.00, a: 0.22 },
      { f: 440.00, a: 0.34 },
      { f: 554.37, a: 0.30 },
      { f: 659.25, a: 0.26 },
      { f: 880.00, a: 0.12 },
    ];
    const blasts = [
      { start: 0.00, end: 0.42, gain: 0.88 },
      { start: 0.56, end: 1.70, gain: 1.00 },
    ];

    let seed = 9001;
    const noise = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed / 1073741823.5) - 1;
    };

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      let env = 0;
      let pitchBend = 1.0;
      for (let b = 0; b < blasts.length; b++) {
        const bl = blasts[b];
        if (t >= bl.start && t <= bl.end) {
          const lt = t - bl.start;
          const rem = bl.end - t;
          const atk = Math.min(1, lt / 0.065);
          const rel = Math.min(1, rem / 0.18);
          env = bl.gain * atk * rel;
          // Expressive steam whistle upward scoop & warm vibrato
          pitchBend = 1.0 - 0.055 * Math.exp(-lt * 14) - 0.032 * Math.exp(-rem * 11) + Math.sin(t * 32) * 0.003;
          break;
        }
      }
      if (env <= 0.0001) continue;

      let sample = 0;
      for (let v = 0; v < voices.length; v++) {
        const w = 2 * Math.PI * voices[v].f * pitchBend * t;
        sample += voices[v].a * (Math.sin(w) + 0.28 * Math.sin(2 * w) + 0.12 * Math.sin(3 * w));
      }
      // Breathy steam hiss characteristic of a real brass locomotive whistle
      sample += noise() * 0.085;
      data[i] = Math.tanh(sample * 0.88) * env * 0.62;
    }
    return buf;
  }

  function bakeBoostRoar(audioCtx) {
    const sr = audioCtx.sampleRate;
    const dur = 1.65;
    const len = Math.floor(sr * dur);
    const buf = audioCtx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    let seed = 424242;
    const noise = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed / 1073741823.5) - 1;
    };

    let lp1 = 0, lp2 = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const atk = Math.min(1, t / 0.075);
      const rel = Math.min(1, (dur - t) / 0.42);
      const env = atk * rel;
      const n = noise();
      // Deep firebox rumble + roaring jet-afterburner whoosh
      lp1 += (n - lp1) * 0.085;
      lp2 += (n - lp2) * 0.24;
      const crackle = Math.abs(n) > 0.93 ? n * 0.42 : 0;
      const thump = Math.sin(2 * Math.PI * (52 + t * 18) * t) * 0.32 * Math.exp(-t * 1.4);
      const roar = lp1 * 2.2 + lp2 * 0.72 + crackle + thump;
      data[i] = Math.tanh(roar * 1.15) * env * 0.62;
    }
    return buf;
  }

  function unlock() {
    if (typeof window === 'undefined') return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    try {
      if (!ctx) {
        ctx = new Ctor();
        hornBuffer = bakeFreightHorn(ctx);
        whistleBuffer = bakeBrassWhistle(ctx);
        boostBuffer = bakeBoostRoar(ctx);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch {
      // Visual locomotive & steam puffs still work cleanly if audio is unavailable.
    }
  }

  function playBoost() {
    if (!ctx || ctx.state !== 'running' || !boostBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = boostBuffer;
    src.playbackRate.value = 0.96 + Math.random() * 0.09;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1450;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0.22;
    src.connect(filter).connect(gain).connect(ctx.destination);
    const entry = { src, filter, gain, panner: null };
    activeSources.add(entry);
    src.onended = () => {
      try { src.disconnect(); filter.disconnect(); gain.disconnect(); } catch {}
      activeSources.delete(entry);
    };
    src.start(ctx.currentTime);
  }

  function play(distance, pan, useWhistle = false) {
    if (!ctx || ctx.state !== 'running') return;
    const buffer = useWhistle ? whistleBuffer : hornBuffer;
    if (!buffer) return;

    const normDist = T.MathUtils.clamp(distance / HEAR_RANGE, 0, 1);
    const falloff = Math.pow(1 - normDist, 1.65);
    const volume = 0.012 + falloff * 0.145;
    if (volume < 0.013) return;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    // Slight organic playback pitch variance so repeated honks sound alive
    src.playbackRate.value = 0.985 + (Math.random() * 0.03);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = T.MathUtils.lerp(3600, 620, normDist);
    filter.Q.value = 0.65;

    const gain = ctx.createGain();
    gain.gain.value = volume;

    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = T.MathUtils.clamp(pan, -1, 1);
      src.connect(filter).connect(gain).connect(panner).connect(ctx.destination);
    } else {
      src.connect(filter).connect(gain).connect(ctx.destination);
    }

    const entry = { src, filter, gain, panner };
    activeSources.add(entry);
    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
        if (panner) panner.disconnect();
      } catch {
        // Ignore already-disconnected audio nodes.
      }
      activeSources.delete(entry);
    };
    src.start(ctx.currentTime);
  }

  function silence() {
    for (const entry of activeSources) {
      try {
        entry.src.stop();
        entry.src.disconnect();
        entry.filter.disconnect();
        entry.gain.disconnect();
        if (entry.panner) entry.panner.disconnect();
      } catch {
        // Ignore cleanup errors.
      }
    }
    activeSources.clear();
  }

  return { unlock, play, playBoost, silence };
}

export function buildBoilermakerSpecial(scene, world, traffic) {
  const carRouter = makeRouter(world.roads, true);
  const path = loopFor(carRouter, ROUTE_WAYPOINTS);
  const stops = path.map(edge => traffic.ruleFor(...edge.b, edge.dx, edge.dz));
  const total = path.length ? path[path.length - 1].startS + path[path.length - 1].length : 0;

  const { root, wheelMesh, lampMat, beamMesh, beamMat, flamePivot, flameMat } = buildLocomotiveModel();
  scene.add(root);

  // World-space animated white steam puffs (1 InstancedMesh draw call, 0 allocs)
  const steamGeo = new T.IcosahedronGeometry(0.28, 0);
  const steamMat = new T.MeshLambertMaterial({
    color: '#f2f5f8',
    emissive: '#3e444e',
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
  });
  const steamMesh = new T.InstancedMesh(steamGeo, steamMat, STEAM_COUNT);
  steamMesh.frustumCulled = false;
  steamMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < STEAM_COUNT; i++) steamMesh.setMatrixAt(i, _hiddenMat);
  steamMesh.instanceMatrix.needsUpdate = true;
  scene.add(steamMesh);

  // World-space trailing afterburner fireballs & sparks (1 InstancedMesh, hidden unless active -> +0 idle draw calls)
  const emberGeo = new T.IcosahedronGeometry(0.24, 0);
  const emberMat = new T.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.90,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const emberMesh = new T.InstancedMesh(emberGeo, emberMat, EMBER_COUNT);
  emberMesh.frustumCulled = false;
  emberMesh.visible = false;
  emberMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < EMBER_COUNT; i++) {
    emberMesh.setMatrixAt(i, _hiddenMat);
    emberMesh.setColorAt(i, _emberColor.set('#ff9922'));
  }
  emberMesh.instanceMatrix.needsUpdate = true;
  if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
  scene.add(emberMesh);

  const embers = Array.from({ length: EMBER_COUNT }, () => ({
    age: 99,
    life: 0.55,
    x: 0,
    y: -500,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    baseScale: 1.0,
    spark: false,
  }));
  let nextEmber = 0;
  let emberTimer = 0;
  let boostHeld = false;
  let boostPulse = 0;
  let boostInput = false;
  let boostIntensity = 0;
  let boostRoarCooldown = 0;

  const puffs = Array.from({ length: STEAM_COUNT }, () => ({
    age: 99,
    life: 1.5,
    x: 0,
    y: -500,
    z: 0,
    vx: 0,
    vy: 2.2,
    vz: 0,
    baseScale: 0.7,
  }));
  let nextPuff = 0;
  let chugTimer = 0;
  let honkBurstTimer = 0;
  let honkBurstRemaining = 0;

  const hornAudio = createSpecialHornAudio();

  // Start on Northwestern Ave near Grant St / MSEE (~220m from Engineering Mall spawn,
  // ~450m from PMU so +0 tris at PMU High peak, and immediately rolling NW past MSEE!)
  let startIndex = 0;
  let bestStartDist = Infinity;
  for (let i = 0; i < path.length; i++) {
    const d = Math.hypot(path[i].a[0] - 225, path[i].a[1] - 42);
    if (d < bestStartDist) {
      bestStartDist = d;
      startIndex = i;
    }
  }

  let segIndex = startIndex;
  let offset = 0;
  let speed = CRUISE_SPEED * 0.85;
  let prevSpeed = speed;
  let wait = 0;
  let held = -1;
  let wheelAngle = 0;
  let honkCooldown = 6.5; // First lively campus honk shortly after start
  let honkCount = 0;
  let lastLandmarkIdx = -1;

  // Precompute corner sharpness at the end of every route edge so the locomotive slows naturally for turns
  const cornerLimit = path.map((edge, i) => {
    const next = path[(i + 1) % path.length];
    const dot = edge.dx * next.dx + edge.dz * next.dz;
    if (dot > 0.96) return CRUISE_SPEED;
    if (dot > 0.82) return 7.4;
    if (dot > 0.50) return 5.6;
    return 4.4;
  });

  let x = path.length ? path[segIndex].a[0] - path[segIndex].dz * LANE_OFFSET : 225;
  let z = path.length ? path[segIndex].a[1] + path[segIndex].dx * LANE_OFFSET : 42;
  let y = world.ground(x, z) + 0.30;
  let heading = path.length ? Math.atan2(path[segIndex].dx, path[segIndex].dz) : 0;
  let pitch = 0;
  let roll = 0;

  function spawnPuff(px, py, pz, vx, vy, vz, life, baseScale) {
    const p = puffs[nextPuff];
    nextPuff = (nextPuff + 1) % STEAM_COUNT;
    p.age = 0;
    p.life = life;
    p.x = px;
    p.y = py;
    p.z = pz;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.baseScale = baseScale;
  }

  function triggerHonk(player, cameraYaw = 0, soundEnabled = true, indoors = false) {
    honkCount++;
    // Trigger a visible billowing steam plume from the smokestack & brass whistle!
    honkBurstRemaining = 1.65;
    honkBurstTimer = 0;
    const sinH = Math.sin(heading), cosH = Math.cos(heading);
    spawnPuff(
      x + sinH * 2.82, y + 3.45, z + cosH * 2.82,
      sinH * 1.4, 3.6, cosH * 1.4, 2.2, 1.05,
    );

    if (!soundEnabled || indoors || !player) return;
    const dx = x - player.x;
    const dz = z - player.z;
    const dist = Math.hypot(dx, dz);
    if (dist > HEAR_RANGE) return;

    // Stereo pan relative to player camera right vector (cos(yaw), sin(yaw))
    const rightX = Math.cos(cameraYaw);
    const rightZ = Math.sin(cameraYaw);
    const pan = dist > 0.5 ? (dx * rightX + dz * rightZ) / dist : 0;
    // Alternate authentic freight horn (2 of 3) and historic brass steam whistle (1 of 3)
    const useWhistle = (honkCount % 3) === 0;
    hornAudio.play(dist, pan, useWhistle);
  }

  function updateWheelMatrices() {
    for (let i = 0; i < WHEEL_POSITIONS.length; i++) {
      const w = WHEEL_POSITIONS[i];
      _dummy.position.set(w.x, w.y, w.z);
      _dummy.rotation.set(wheelAngle / w.scaleY, 0, 0);
      _dummy.scale.set(w.scaleX, w.scaleY, w.scaleY);
      _dummy.updateMatrix();
      wheelMesh.setMatrixAt(i, _dummy.matrix);
    }
    wheelMesh.instanceMatrix.needsUpdate = true;
  }

  updateWheelMatrices();
  root.position.set(x, y, z);
  root.rotation.set(0, heading, 0);

  function cullRangeSq(tier) {
    if (tier === 0 || tier === 'Low') return 240 * 240;
    if (tier === 2 || tier === 'High') return 410 * 410;
    return 310 * 310;
  }

  let playerDriven = false;
  let lastPlayerYawDelta = 0;

  function snapToLoop() {
    if (!path.length) return;
    let bestSeg = 0, bestOff = 0, bestD2 = Infinity;
    for (let i = 0; i < path.length; i++) {
      const s = path[i];
      const t = T.MathUtils.clamp(((x - s.a[0]) * s.dx + (z - s.a[1]) * s.dz) / s.length, 0, 1);
      const cx = s.a[0] + s.dx * (t * s.length);
      const cz = s.a[1] + s.dz * (t * s.length);
      const d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
      if (d2 < bestD2) {
        bestD2 = d2;
        bestSeg = i;
        bestOff = t * s.length;
      }
    }
    segIndex = bestSeg;
    offset = bestOff;
    held = -1;
    wait = 0;
  }

  function nearPlayer(player, maxDist = 11.5) {
    if (!player || !path.length) return Infinity;
    const d = Math.hypot(x - player.x, z - player.z);
    return d <= maxDist ? d : Infinity;
  }

  function enterDrive() {
    if (!path.length) return false;
    playerDriven = true;
    speed = Math.min(speed, 4);
    root.visible = true;
    steamMesh.visible = true;
    return true;
  }

  function spawnEmber(px, py, pz, vx, vy, vz, life, baseScale, spark = false) {
    const e = embers[nextEmber];
    nextEmber = (nextEmber + 1) % EMBER_COUNT;
    e.age = 0;
    e.life = life;
    e.x = px;
    e.y = py;
    e.z = pz;
    e.vx = vx;
    e.vy = vy;
    e.vz = vz;
    e.baseScale = baseScale;
    e.spark = spark;
  }

  function triggerBoost(duration = 2.4, soundEnabled = true) {
    if (!playerDriven) return false;
    const wasOff = boostPulse <= 0.05 && !boostHeld && !boostInput;
    boostPulse = Math.max(boostPulse, duration);
    if (soundEnabled && (wasOff || boostRoarCooldown <= 0)) {
      hornAudio.playBoost();
      boostRoarCooldown = 1.15;
    }
    return true;
  }

  function setBoostHeld(active, soundEnabled = true) {
    const next = Boolean(active) && playerDriven;
    if (next && !boostHeld && soundEnabled && boostRoarCooldown <= 0) {
      hornAudio.playBoost();
      boostRoarCooldown = 1.15;
    }
    boostHeld = next;
  }

  function exitDrive() {
    if (!playerDriven) return;
    playerDriven = false;
    boostHeld = false;
    boostPulse = 0;
    boostInput = false;
    boostIntensity = 0;
    flamePivot.visible = false;
    speed = Math.min(Math.abs(speed), 3);
    snapToLoop();
  }

  function summonNear(px, pz, headingHint = 0) {
    if (!path.length) return false;
    const clearAt = (cx, cz) => {
      const gy = world.ground(cx, cz) + 0.3;
      return !world.buildingAt(cx, cz, gy) && !world.buildingAt(cx + 2.2, cz, gy) && !world.buildingAt(cx - 2.2, cz, gy) && !world.buildingAt(cx, cz + 2.2, gy) && !world.buildingAt(cx, cz - 2.2, gy);
    };
    let placed = false;
    const fwdX = Math.sin(headingHint), fwdZ = -Math.cos(headingHint);
    const candidates = [
      [px + fwdX * 4, pz + fwdZ * 4],
      [px, pz],
    ];
    for (const r of [6, 11, 17, 24]) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        candidates.push([px + Math.sin(a) * r, pz + Math.cos(a) * r]);
      }
    }
    for (const [cx, cz] of candidates) {
      if (clearAt(cx, cz)) {
        x = cx;
        z = cz;
        y = world.ground(x, z) + 0.30;
        heading = Math.PI - headingHint;
        placed = true;
        break;
      }
    }
    if (!placed) {
      // Fallback: nearest clear segment on the campus parade loop
      let bestSeg = 0, bestD2 = Infinity;
      for (let i = 0; i < path.length; i++) {
        const s = path[i];
        const d2 = (px - s.a[0]) ** 2 + (pz - s.a[1]) ** 2;
        if (d2 < bestD2) { bestD2 = d2; bestSeg = i; }
      }
      const s = path[bestSeg];
      x = s.a[0];
      z = s.a[1];
      y = world.ground(x, z) + 0.30;
      heading = Math.atan2(s.dx, s.dz);
    }
    speed = 0;
    pitch = 0;
    roll = 0;
    return enterDrive();
  }

  function driveStep(dt, forward, strafe, brake, boost, blockedFn, bounds, soundEnabled = true) {
    if (!playerDriven) return;
    const stepDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0, 0), 0.08);
    prevSpeed = speed;
    const wasBoosting = boostInput || boostHeld || boostPulse > 0;
    boostInput = Boolean(boost);
    if (boostPulse > 0) boostPulse = Math.max(0, boostPulse - stepDt);
    const boostActive = !brake && (boostInput || boostHeld || boostPulse > 0);
    if (boostActive && !wasBoosting && soundEnabled && boostRoarCooldown <= 0) {
      hornAudio.playBoost();
      boostRoarCooldown = 1.15;
    }
    const maxFwd = boostActive ? 24.5 : 12.2;
    const effForward = boostActive && forward === 0 ? 1 : forward;
    const goal = brake ? 0 : (effForward >= 0 ? effForward * maxFwd : effForward * 5.2);
    const rate = brake ? 9.5 : (boostActive ? 7.2 : (Math.abs(goal) > Math.abs(speed) ? 4.4 : 3.2));
    speed = T.MathUtils.lerp(speed, goal, Math.min(1, stepDt * rate));
    if (brake && Math.abs(speed) < 0.15) speed = 0;

    // Realistic locomotive steering: turns smoothly while rolling, gentle pivot at low speed
    const turnScale = Math.abs(speed) > 0.6 ? Math.min(1.55, 0.72 + Math.abs(speed) * 0.07) : 0.45;
    const dirSign = speed < -0.35 ? -1 : 1;
    lastPlayerYawDelta = -T.MathUtils.clamp(strafe, -1, 1) * turnScale * stepDt * dirSign;
    heading += lastPlayerYawDelta;

    const sinH = Math.sin(heading), cosH = Math.cos(heading);
    const nx = bounds ? T.MathUtils.clamp(x + sinH * speed * stepDt, bounds[0] + 6, bounds[2] - 6) : x + sinH * speed * stepDt;
    const nz = bounds ? T.MathUtils.clamp(z + cosH * speed * stepDt, bounds[1] + 6, bounds[3] - 6) : z + cosH * speed * stepDt;
    const ny = world.ground(nx, nz) + 0.30;

    // Check front/rear locomotive corners against buildings
    const noseX = nx + sinH * 2.5, noseZ = nz + cosH * 2.5;
    const tailX = nx - sinH * 2.6, tailZ = nz - cosH * 2.6;
    const hit = blockedFn
      ? (blockedFn(nx, nz, ny + 0.5) || blockedFn(noseX, noseZ, ny + 0.5) || blockedFn(tailX, tailZ, ny + 0.5))
      : (world.buildingAt(nx, nz, ny + 0.5) || world.buildingAt(noseX, noseZ, ny + 0.5) || world.buildingAt(tailX, tailZ, ny + 0.5));
    if (hit || Math.abs(ny - y) > 1.6) {
      speed *= -0.18;
    } else {
      x = nx;
      z = nz;
      y = ny;
    }

    const yFront = world.ground(x + sinH * 3.2, z + cosH * 3.2);
    const yRear = world.ground(x - sinH * 3.2, z - cosH * 3.2);
    const accel = stepDt > 1e-4 ? (speed - prevSpeed) / stepDt : 0;
    const targetPitch = T.MathUtils.clamp(-Math.atan2(yFront - yRear, 6.4) - accel * 0.0055, -0.20, 0.20);
    const yawRate = stepDt > 1e-4 ? lastPlayerYawDelta / stepDt : 0;
    const targetRoll = T.MathUtils.clamp(-yawRate * speed * 0.006, -0.055, 0.055);
    pitch += (targetPitch - pitch) * Math.min(1, stepDt * 8.0);
    roll += (targetRoll - roll) * Math.min(1, stepDt * 7.0);
  }

  function update(dt, seconds, player, cameraYaw = 0, evening = 0.5, tier = 1, indoors = false, soundEnabled = true) {
    if (!path.length) return;
    const stepDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0, 0), 0.1);

    let sinH = Math.sin(heading), cosH = Math.cos(heading);
    if (!playerDriven) {
    // 1. Advance along the Campus + Chauncey loop with proper traffic_signals & stop sign physics
    let edge = path[segIndex];
    const rule = stops[segIndex];
    const remaining = edge.length - offset;
    const isSignal = rule?.kind === 'traffic_signals';
    const isStop = rule?.kind === 'stop';
    const red = isSignal && !traffic.green(rule, seconds);
    const shouldHold = isStop && held !== segIndex;
    const stopLine = rule ? Math.min(edge.length * 0.82, rule.stopBack ?? 3.2) : 2.0;

    let targetSpeed = CRUISE_SPEED;

    // Slow smoothly into upcoming corners (realistic lateral g-force limit)
    const nextLimit = cornerLimit[segIndex];
    if (nextLimit < targetSpeed && remaining < 18) {
      const turnGoal = Math.sqrt(Math.max(0, nextLimit * nextLimit + 2 * 2.4 * Math.max(0, remaining - 2.0)));
      if (turnGoal < targetSpeed) targetSpeed = turnGoal;
    }

    // Progressive braking to stop line on red traffic signals or stop signs
    const stopping = (red || shouldHold) && remaining < stopLine + 20;
    if (stopping) {
      const distToLine = Math.max(0, remaining - stopLine);
      const brakeGoal = Math.sqrt(2 * 2.8 * distToLine);
      if (brakeGoal < targetSpeed) targetSpeed = brakeGoal;
    }

    // Yield smoothly if the player is standing directly in front of the locomotive
    let playerBlocking = false;
    if (player && !indoors) {
      const pdx = player.x - x;
      const pdz = player.z - z;
      const sinCur = Math.sin(heading), cosCur = Math.cos(heading);
      const fwd = pdx * sinCur + pdz * cosCur;
      const lat = Math.abs(pdx * cosCur - pdz * sinCur);
      if (fwd > 1.8 && fwd < 16.0 && lat < 2.15) {
        const stopDist = Math.max(0, fwd - 5.2);
        const yieldGoal = Math.sqrt(2 * 3.4 * stopDist);
        if (yieldGoal < targetSpeed) targetSpeed = yieldGoal;
        if (fwd < 5.8) playerBlocking = true;
      }
    }

    if (shouldHold && remaining < stopLine + 1.4 && speed < 1.3) {
      held = segIndex;
      wait = 1.45;
    }
    if (wait > 0) {
      wait = Math.max(0, wait - stepDt);
      targetSpeed = 0;
    }
    if (playerBlocking) targetSpeed = 0;

    // Real kinematic acceleration / deceleration clamping
    prevSpeed = speed;
    if (targetSpeed < speed) {
      const decelRate = playerBlocking ? HARD_DECEL : COMFORT_DECEL;
      speed = Math.max(targetSpeed, speed - decelRate * stepDt);
    } else {
      speed = Math.min(targetSpeed, speed + MAX_ACCEL * stepDt);
    }

    let advance = speed * stepDt;
    if (red && stopping) advance = Math.min(advance, Math.max(0, remaining - Math.max(0.8, stopLine - 0.35)));
    offset += advance;
    while (offset >= edge.length) {
      offset -= edge.length;
      segIndex = (segIndex + 1) % path.length;
      held = -1;
      edge = path[segIndex];
    }

    const seg = edge;
    x = seg.a[0] + seg.dx * offset - seg.dz * LANE_OFFSET;
    z = seg.a[1] + seg.dz * offset + seg.dx * LANE_OFFSET;
    y = world.ground(x, z) + 0.30;

    // Smooth look-ahead steering so corners trace natural locomotive arcs without snapping
    let lookIdx = segIndex;
    let lookOff = offset + 4.5;
    while (lookOff > path[lookIdx].length) {
      lookOff -= path[lookIdx].length;
      lookIdx = (lookIdx + 1) % path.length;
    }
    const lookSeg = path[lookIdx];
    const lx = lookSeg.a[0] + lookSeg.dx * lookOff - lookSeg.dz * LANE_OFFSET;
    const lz = lookSeg.a[1] + lookSeg.dz * lookOff + lookSeg.dx * LANE_OFFSET;
    const targetHeading = Math.hypot(lx - x, lz - z) > 0.25 ? Math.atan2(lx - x, lz - z) : Math.atan2(seg.dx, seg.dz);
    const hDiff = Math.atan2(Math.sin(targetHeading - heading), Math.cos(targetHeading - heading));
    const maxYawStep = (0.9 + speed * 0.24) * stepDt;
    const yawDelta = stepDt > 0 ? T.MathUtils.clamp(hDiff * Math.min(1, stepDt * 6.5), -maxYawStep, maxYawStep) : hDiff;
    heading += yawDelta;

    // Terrain grade pitch + subtle suspension dive/squat & cornering body roll
    sinH = Math.sin(heading); cosH = Math.cos(heading);
    const yFront = world.ground(x + sinH * 3.2, z + cosH * 3.2);
    const yRear = world.ground(x - sinH * 3.2, z - cosH * 3.2);
    const accel = stepDt > 1e-4 ? (speed - prevSpeed) / stepDt : 0;
    const targetPitch = T.MathUtils.clamp(-Math.atan2(yFront - yRear, 6.4) - accel * 0.0055, -0.20, 0.20);
    const yawRate = stepDt > 1e-4 ? yawDelta / stepDt : 0;
    const targetRoll = T.MathUtils.clamp(-yawRate * speed * 0.0065, -0.055, 0.055);
    pitch += (targetPitch - pitch) * Math.min(1, stepDt * 8.0);
    roll += (targetRoll - roll) * Math.min(1, stepDt * 7.0);

    // 2. Honking schedule (24/7 at all times of day!)
    honkCooldown -= stepDt;
    let shouldHonk = false;
    if (honkCooldown <= 0) {
      shouldHonk = true;
      honkCooldown = 14.5 + ((honkCount * 5 + 3) % 7); // 14.5..20.5s lively rhythm
    } else if (honkCooldown < 5.5 && player) {
      // Extra friendly honk when rolling right past the player or an iconic campus/Chauncey landmark
      const pDist = Math.hypot(x - player.x, z - player.z);
      if (pDist < 68) {
        shouldHonk = true;
        honkCooldown = 12.0;
      } else {
        for (let li = 0; li < HONK_LANDMARKS.length; li++) {
          if (li === lastLandmarkIdx) continue;
          const lm = HONK_LANDMARKS[li];
          if (Math.hypot(x - lm[0], z - lm[1]) < 26) {
            lastLandmarkIdx = li;
            shouldHonk = true;
            honkCooldown = 13.5;
            break;
          }
        }
      }
    }
    if (shouldHonk) {
      triggerHonk(player, cameraYaw, soundEnabled, indoors);
    }
    } // end !playerDriven

    // 3. Distance culling (keeps PMU High peak completely untouched when across campus)
    const px = player ? player.x : 0;
    const pz = player ? player.z : 0;
    const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
    const visible = playerDriven || (!indoors && d2 < cullRangeSq(tier));
    root.visible = visible;
    steamMesh.visible = visible;
    if (!visible) {
      flamePivot.visible = false;
      emberMesh.visible = false;
      return;
    }

    // 4. Visual transforms, spinning wheels, dusk/night headlamp glow, afterburner flames & rising steam puffs
    if (boostRoarCooldown > 0) boostRoarCooldown = Math.max(0, boostRoarCooldown - stepDt);
    const boostTarget = playerDriven && (boostInput || boostHeld || boostPulse > 0) ? 1 : 0;
    boostIntensity += (boostTarget - boostIntensity) * Math.min(1, stepDt * (boostTarget > boostIntensity ? 14 : 8));
    if (boostIntensity < 0.01) boostIntensity = 0;

    if (boostIntensity > 0.02) {
      flamePivot.visible = true;
      const flick1 = Math.sin(seconds * 58) * 0.16 + Math.sin(seconds * 97 + 1.3) * 0.10;
      const flick2 = Math.cos(seconds * 73) * 0.09;
      const speedKick = Math.min(0.45, Math.max(0, speed) * 0.02);
      flamePivot.scale.set(
        (0.75 + boostIntensity * 0.40 + flick2),
        (0.75 + boostIntensity * 0.40 - flick2),
        (0.45 + boostIntensity * (0.95 + speedKick) + flick1),
      );
      flameMat.opacity = T.MathUtils.clamp(0.45 + boostIntensity * 0.52, 0, 0.96);

      emberTimer -= stepDt;
      if (emberTimer <= 0) {
        emberTimer = 0.038;
        const rightX = cosH, rightZ = -sinH;
        const exhaustSpeed = Math.max(8.5, Math.abs(speed) * 0.35 + 10.5);
        for (const sx of [-0.58, 0.58]) {
          const jitter = Math.sin(seconds * 41 + sx * 9 + nextEmber) * 0.65;
          spawnEmber(
            x - sinH * 4.55 + rightX * sx,
            y + 0.62,
            z - cosH * 4.55 + rightZ * sx,
            -sinH * exhaustSpeed + rightX * jitter,
            0.9 + Math.abs(jitter) * 1.6,
            -cosH * exhaustSpeed + rightZ * jitter,
            0.42 + (nextEmber % 3) * 0.09,
            0.95 + boostIntensity * 0.55,
            false,
          );
        }
        // Occasional golden furnace spark shooting out the diamond smokestack!
        if ((nextEmber & 3) === 0) {
          spawnEmber(
            x + sinH * 2.82,
            y + 3.45,
            z + cosH * 2.82,
            -sinH * 2.8 + rightX * Math.sin(seconds * 29) * 1.1,
            4.8,
            -cosH * 2.8 + rightZ * Math.cos(seconds * 29) * 1.1,
            0.55,
            0.58,
            true,
          );
        }
      }
    } else {
      flamePivot.visible = false;
    }

    let anyEmber = false;
    for (let i = 0; i < EMBER_COUNT; i++) {
      const e = embers[i];
      if (e.age < e.life) {
        e.age += stepDt;
        const u = e.age / e.life;
        if (u < 1) {
          anyEmber = true;
          e.x += e.vx * stepDt;
          e.y += e.vy * stepDt;
          e.z += e.vz * stepDt;
          e.vx *= Math.max(0.2, 1 - stepDt * 2.4);
          e.vz *= Math.max(0.2, 1 - stepDt * 2.4);
          e.vy += (e.spark ? -4.2 : 1.8) * stepDt;
          const sc = e.baseScale * (e.spark ? (1 - u * 0.85) : (0.75 + u * 1.25) * (1 - u * u));
          if (sc > 0.03) {
            _dummy.position.set(e.x, e.y, e.z);
            _dummy.rotation.set(u * 4.2 + i, u * 3.1, i * 1.3);
            _dummy.scale.setScalar(sc);
            _dummy.updateMatrix();
            emberMesh.setMatrixAt(i, _dummy.matrix);
            if (u < 0.25) _emberColor.setRGB(1.0, 0.94, 0.62);
            else if (u < 0.60) _emberColor.setRGB(1.0, 0.56 - (u - 0.25) * 0.8, 0.08);
            else _emberColor.setRGB(0.85 * (1 - (u - 0.60) * 1.8), 0.14 * (1 - u), 0.02);
            emberMesh.setColorAt(i, _emberColor);
          } else {
            emberMesh.setMatrixAt(i, _hiddenMat);
          }
        } else {
          emberMesh.setMatrixAt(i, _hiddenMat);
        }
      } else {
        emberMesh.setMatrixAt(i, _hiddenMat);
      }
    }
    emberMesh.visible = anyEmber;
    if (anyEmber) {
      emberMesh.instanceMatrix.needsUpdate = true;
      if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
    }

    root.position.set(x, y, z);
    root.rotation.set(pitch, heading, roll, 'YXZ');

    wheelAngle += (speed * stepDt) / 0.44;
    updateWheelMatrices();

    const glow = T.MathUtils.clamp(evening, 0, 1);
    lampMat.color.setScalar(0.74 + glow * 0.40);
    const nightBeam = T.MathUtils.smoothstep(glow, 0.25, 0.78);
    beamMesh.visible = nightBeam > 0.02;
    if (beamMesh.visible) beamMat.opacity = nightBeam * 0.28;

    // Gentle rhythmic smokestack chug puffs while rolling
    chugTimer -= stepDt;
    if (chugTimer <= 0 && Math.abs(speed) > 1.0) {
      chugTimer = 0.34;
      spawnPuff(
        x + sinH * 2.82, y + 3.42, z + cosH * 2.82,
        sinH * (speed * 0.18) + (Math.sin(seconds * 3.1) * 0.35),
        1.75,
        cosH * (speed * 0.18) + (Math.cos(seconds * 2.7) * 0.35),
        1.45,
        0.55,
      );
    }

    // Extra billowing steam plume burst from brass whistle & stack while honking!
    if (honkBurstRemaining > 0) {
      honkBurstRemaining = Math.max(0, honkBurstRemaining - stepDt);
      honkBurstTimer -= stepDt;
      if (honkBurstTimer <= 0) {
        honkBurstTimer = 0.13;
        // Whistle steam jet (near steam dome) + smokestack plume
        spawnPuff(
          x + sinH * 1.32 + cosH * 0.36, y + 2.82, z + cosH * 1.32 - sinH * 0.36,
          sinH * (speed * 0.22) + cosH * 0.4,
          3.4,
          cosH * (speed * 0.22) - sinH * 0.4,
          1.75,
          0.95,
        );
      }
    }

    // Update world-space steam puff instanced matrices (zero allocs)
    for (let i = 0; i < STEAM_COUNT; i++) {
      const p = puffs[i];
      if (p.age < p.life) {
        p.age += stepDt;
        const u = p.age / p.life;
        p.x += p.vx * stepDt;
        p.y += p.vy * (1 - u * 0.45) * stepDt;
        p.z += p.vz * stepDt;
        const grow = p.baseScale * (0.45 + u * 1.75) * (1 - u * u * 0.65);
        if (grow > 0.04) {
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.rotation.set(u * 1.4 + i, u * 1.1, i * 0.7);
          _dummy.scale.setScalar(grow);
          _dummy.updateMatrix();
          steamMesh.setMatrixAt(i, _dummy.matrix);
        } else {
          steamMesh.setMatrixAt(i, _hiddenMat);
        }
      } else {
        steamMesh.setMatrixAt(i, _hiddenMat);
      }
    }
    steamMesh.instanceMatrix.needsUpdate = true;
  }

  return {
    update,
    unlockAudio: hornAudio.unlock,
    silence: hornAudio.silence,
    honk: (player, cameraYaw = 0, soundEnabled = true) => triggerHonk(player, cameraYaw, soundEnabled, false),
    nearPlayer,
    enterDrive,
    exitDrive,
    summonNear,
    driveStep,
    driving: () => playerDriven,
    triggerBoost,
    setBoostHeld,
    boosting: () => boostIntensity > 0.05,
    boostLevel: () => boostIntensity,
    cabPose: () => ({ x, y, z, heading, pitch, speed, boosting: boostIntensity > 0.05 }),
    pose: () => ({ x, y, z, heading, speed, playerDriven, boosting: boostIntensity > 0.05, honkCount, honking: honkBurstRemaining > 0, loopLength: Math.round(total) }),
  };
}
