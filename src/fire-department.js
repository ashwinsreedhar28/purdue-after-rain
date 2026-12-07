import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRouter } from './routing.js';

// ============================================================================
// PURDUE UNIVERSITY FIRE DEPARTMENT — ENGINE 1501, FIREFIGHTERS & APARTMENT
// FIRE ALARM SYSTEM
//
// - Engine 1501: gloss fire-engine red Pierce Enforcer pumper with Old Gold
//   striping, chrome bumper & pump panel, roof extension ladder, spinning
//   wheels, strobing red/white emergency lightbars, and spatialized two-tone
//   fire siren / airhorn (pre-baked AudioBuffer, zero createOscillator()).
// - 4 Purdue Firefighters ("fireppl") in reflective turnout gear, helmets, and
//   SCBA packs: stationed on the DeMent Fire Station east apron between calls,
//   board Engine 1501 on dispatch, deploy at Campus Edge / Rise / VERVE to
//   inspect the lobby & reassure the evacuated crowd, then board Engine 1501
//   and drive back to DeMent Fire Station.
// - Random daily apartment fire alarm (Campus Edge on Pierce, Rise on Chauncey,
//   or VERVE West Lafayette) at a random daytime/evening hour: spawns a huge
//   32-student evacuated crowd outside the building with flashing red entrance
//   alarm strobes, cycling overhead fire-alarm speech bubbles, interactive
//   crowd & firefighter dialogue, and fire-alarm dialogue overrides for all
//   nearby walking pedestrians.
// - Budget-conscious: all meshes aggressively distance-culled so distant
//   viewpoints add 0 draw calls and 0 triangles.
// ============================================================================

const STATION_PARK = [-854.5, 120.2];
const STATION_YAW = 0.0; // Nose aimed dead south straight out onto 3rd St
const APRON_WAYPOINTS_OUT = [
  [-854.5, 120.2],
  [-854.5, 127.8],
  [-853.6, 132.9],
];
const APRON_WAYPOINTS_IN = [
  [-853.6, 132.9],
  [-854.5, 127.8],
  [-854.5, 120.2],
];

const DISPATCH_SPEED = 12.8; // ~28.6 mph responding with lights & sirens
const RETURN_SPEED = 10.4; // ~23.3 mph returning to DeMent Station
const ON_SCENE_DURATION = 72; // seconds on scene before all-clear & boarding
const BOARDING_STATION_DURATION = 4.2;
const BOARDING_SCENE_DURATION = 5.2;
const CROWD_COUNT = 44;
const BUBBLE_COUNT = 5;
const HEAR_RANGE = 175;

const _dummy = new T.Object3D();
const _hiddenMat = new T.Matrix4()
  .makeTranslation(0, -500, 0)
  .scale(new T.Vector3(0.001, 0.001, 0.001));
const _tmpColor = new T.Color();
const _speakerPos = new T.Vector3();

// Verified Chauncey apartment alarm sites (clear of building footprints & travel lanes)
const ALARM_TARGETS = {
  campusEdge: {
    key: 'campusEdge',
    name: 'Campus Edge on Pierce',
    shortName: 'Campus Edge',
    street: 'Pierce St',
    roadTarget: [391.4, 687.4],
    lobbyDoor: [399.3, 687.0],
    strobePos: [399.5, 687.0],
    crowdCenter: [396.4, 687.0],
    crowdRadius: 34,
    // Sidewalk strip along west side of Campus Edge (x=394.1..398.8, z=666..708), gap at z=684.2..689.8
    crowdZone: { xMin: 394.1, xMax: 398.8, zMin: 666.0, zMax: 708.0, gapAxis: 'z', gapMin: 684.2, gapMax: 689.8 },
    ffSpots: [
      [397.8, 686.2, Math.PI * 0.5],
      [397.6, 688.2, Math.PI * 0.42],
      [395.2, 683.0, -Math.PI * 0.15],
      [395.2, 691.2, Math.PI * 0.85],
    ],
    bubbleLines: [
      'WHO BURNT POPCORN AT CAMPUS EDGE AGAIN?!',
      'Bro I ran out of Campus Edge in slides',
      'Fire truck just pulled up on Pierce!',
      'My laptop & charger are still upstairs...',
      '3rd Campus Edge alarm this semester',
      'Wait is there actual smoke on floor 4?',
    ],
  },
  rise: {
    key: 'rise',
    name: 'Rise on Chauncey',
    shortName: 'Rise',
    street: 'W. State St',
    roadTarget: [595.4, 599.2],
    lobbyDoor: [596.0, 616.8],
    strobePos: [596.0, 617.1],
    crowdCenter: [596.0, 611.0],
    crowdRadius: 36,
    // Wide north plaza/sidewalk along State St in front of Rise (x=572..620, z=605.8..615.2), gap at x=593.0..599.0
    crowdZone: { xMin: 572.5, xMax: 620.0, zMin: 605.8, zMax: 615.2, gapAxis: 'x', gapMin: 593.0, gapMax: 599.0 },
    ffSpots: [
      [595.1, 615.4, 0.05],
      [597.2, 615.2, -0.08],
      [592.0, 608.8, -Math.PI * 0.4],
      [600.2, 608.8, Math.PI * 0.4],
    ],
    bubbleLines: [
      'Rise fire alarm going off AGAIN?!',
      'No way I walked down 12 flights at Rise...',
      'Engine 1501 is right on State St!',
      'Someone forgot water in their Easy Mac',
      'Why does Rise evacuate every week?',
      'Left my jacket in my room, freezing out here',
    ],
  },
  verve: {
    key: 'verve',
    name: 'VERVE West Lafayette',
    shortName: 'VERVE',
    street: 'S. Chauncey Ave',
    roadTarget: [542.6, 729.4],
    lobbyDoor: [552.2, 729.0],
    strobePos: [552.5, 729.0],
    crowdCenter: [549.0, 729.0],
    crowdRadius: 36,
    // West sidewalk/plaza along S Chauncey Ave outside VERVE (x=548.2..551.8, z=707..751), gap at z=725.8..732.2
    crowdZone: { xMin: 548.2, xMax: 551.8, zMin: 707.0, zMax: 751.0, gapAxis: 'z', gapMin: 725.8, gapMax: 732.2 },
    ffSpots: [
      [550.8, 728.0, Math.PI * 0.5],
      [550.7, 730.2, Math.PI * 0.45],
      [547.8, 724.8, -Math.PI * 0.15],
      [547.8, 733.4, Math.PI * 0.85],
    ],
    bubbleLines: [
      'VERVE fire alarm at this hour?!',
      'WHO SET OFF THE ALARM AT VERVE AGAIN',
      'Purdue Fire Dept just rolled up!',
      'Half the building is out in hoodies & slides',
      'Please tell me it is just burnt toast...',
      'Not me standing on Chauncey with no keys',
    ],
  },
};

const TARGET_KEYS = Object.keys(ALARM_TARGETS);

const FIREFIGHTER_ROSTER = [
  {
    name: 'Capt. Miller',
    role: 'Purdue Fire Dept · Captain, Engine 1501',
    helmetColor: '#c92a24', // Captain red helmet
    stationPos: [-858.8, 117.4],
    stationYaw: 0.25,
    stationLine:
      'Quiet shift so far over at DeMent Station. Give it a little while though, somebody always burns Easy Mac over at Campus Edge, Rise, or VERVE.',
    stationReply:
      'We keep Engine 1501 prepped right here on the Third St apron. 45 seconds from bell to rolling out the bay.',
    sceneLine: (t) =>
      `Alarm tripped on the 4th floor of ${t.name}. Crew is checking the stairwell and lobby panel now — looks like burnt microwave popcorn, no open flame.`,
    sceneReply: (t) =>
      `Hang tight on the ${t.street} sidewalk for just a minute. Once we clear the smoke sensor we will reset the panel and let everyone back inside.`,
    leaveLine: (t) =>
      `Panel is reset and ${t.shortName} is all clear! Stowing gear on Engine 1501 and heading back to DeMent Station.`,
    leaveReply: () => 'Stay safe out here, Boilers — and please add water to your cup noodles.',
  },
  {
    name: 'FF Elena Morales',
    role: 'Purdue Fire Dept · Engine 1501',
    helmetColor: '#e4b828', // Classic yellow helmet
    stationPos: [-858.4, 121.2],
    stationYaw: 0.45,
    stationLine:
      'Just wrapped up hose checks and SCBA tank inspections on Engine 1501. Everything is pressurized and ready to roll.',
    stationReply:
      'Between the campus labs and the Chauncey apartment towers, Third St stays pretty lively for us.',
    sceneLine: (t) =>
      `Whole building evacuated fast — half of ${t.shortName} came running out in Purdue hoodies and shower slides.`,
    sceneReply: () =>
      'Good call taking every alarm seriously though. We verify every floor with a thermal camera before calling all-clear.',
    leaveLine: (t) =>
      `Thermal scan came back clean across ${t.shortName}. Climbing back in the cab to head west to DeMent Station.`,
    leaveReply: () => 'Catch you around campus — Boiler Up!',
  },
  {
    name: 'FF Marcus Brooks',
    role: 'Purdue Fire Dept · Engineer, Engine 1501',
    helmetColor: '#e4b828',
    stationPos: [-850.2, 117.4],
    stationYaw: -0.25,
    stationLine:
      'Engine 1501 is a Pierce pumper — handles the tight turns down State St and Chauncey like a dream when traffic pulls aside.',
    stationReply:
      'If you ever hear our two-tone siren rolling east down Third St, odds are it is Rise, Campus Edge, or VERVE.',
    sceneLine: (t) =>
      `Got Engine 1501 staged cleanly along ${t.street} with clear hydrant access. Checking the lobby annunciator panel for ${t.shortName} now.`,
    sceneReply: () => 'False alarms keep us sharp, at least. Nobody hurt and zero fire damage.',
    leaveLine: () =>
      'Air brakes released and ladders locked. Driving Engine 1501 back down State and Third St to DeMent Station.',
    leaveReply: () => 'Give us room at the intersection — see you back by CoRec!',
  },
  {
    name: 'FF Samira Patel',
    role: 'Purdue Fire Dept · Engine 1501',
    helmetColor: '#e4b828',
    stationPos: [-850.5, 121.2],
    stationYaw: -0.45,
    stationLine:
      'Welcome to Clayton W. DeMent Fire Station! Purdue is one of the few universities in the country with its own full-time career fire department.',
    stationReply:
      'We cover campus housing, academic labs, Purdue Airport, and back up West Lafayette Fire whenever Chauncey alarms drop.',
    sceneLine: (t) =>
      `Keeping the fire lane open along ${t.street} so folks can stand safely clear of ${t.shortName} while we ventilate the hallway.`,
    sceneReply: () =>
      'Captain is about to sound the all-clear — just finishing our final walk-through.',
    leaveLine: (t) =>
      `All clear inside ${t.name}! Heading back to DeMent Station until the next dorm toaster incident.`,
    leaveReply: () => 'Have a good one — Boiler Up!',
  },
];

const CROWD_NAMES = [
  'Maya', 'Jordan', 'Toby', 'Priya', 'Caleb', 'Hannah', 'Devon', 'Chloe',
  'Ethan', 'Nadia', 'Liam', 'Sophia', 'Aiden', 'Zoe', 'Kieran', 'Bella',
  'Rohan', 'Grace', 'Lucas', 'Mina', 'Owen', 'Ava', 'Gabe', 'Tessa',
];
const CROWD_MAJORS = [
  'Mechanical Engineering', 'Computer Science', 'Aerospace Engineering',
  'Nursing', 'Industrial Management', 'Electrical Engineering',
  'Pharmacy', 'Data Science', 'Civil Engineering', 'Finance',
];

function paintGeo(geometry, hex) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  const count = g.attributes.position.count;
  _tmpColor.set(hex);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) _tmpColor.toArray(colors, i * 3);
  g.setAttribute('color', new T.BufferAttribute(colors, 3));
  return g;
}

function createSignPlateTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#9d1816';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#dfb858';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = '#fff9ee';
  ctx.font = '800 21px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PURDUE FIRE DEPT.', 128, 22);
  ctx.fillStyle = '#f0cf78';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('ENGINE 1501', 128, 46);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawSpeechBubble(canvas, text) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Rounded dark translucent speech bubble with warm fire-alert border
  const r = 14;
  const bx = 6, by = 6, bw = w - 12, bh = h - 20;
  ctx.fillStyle = 'rgba(20, 18, 22, 0.90)';
  ctx.strokeStyle = '#ff6b4a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(bx + r, by);
  ctx.lineTo(bx + bw - r, by);
  ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
  ctx.lineTo(bx + bw, by + bh - r);
  ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
  ctx.lineTo(w * 0.5 + 10, by + bh);
  ctx.lineTo(w * 0.5, h - 2);
  ctx.lineTo(w * 0.5 - 10, by + bh);
  ctx.lineTo(bx + r, by + bh);
  ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
  ctx.lineTo(bx, by + r);
  ctx.quadraticCurveTo(bx, by, bx + r, by);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff5ea';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w * 0.5, by + bh * 0.52, bw - 20);
}

// ============================================================================
// FIRE TRUCK GEOMETRY (Engine 1501 — Pierce Enforcer Pumper)
// Local space: +Z is forward, +Y is up, center y=0 rests on pavement.
// ============================================================================
function buildFireTruck() {
  const root = new T.Group();
  root.name = 'Purdue Fire Dept Engine 1501';

  const parts = [];
  const box = (w, h, d, x, y, z, hex) => {
    parts.push(paintGeo(new T.BoxGeometry(w, h, d).translate(x, y, z), hex));
  };
  const cyl = (rt, rb, h, x, y, z, hex, seg = 8, rx = 0, rz = 0) => {
    const g = new T.CylinderGeometry(rt, rb, h, seg);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    parts.push(paintGeo(g.translate(x, y, z), hex));
  };

  const RED = '#c4211e';
  const RED_DARK = '#8f1614';
  const GOLD = '#e0b854';
  const WHITE = '#f0ece2';
  const CHROME = '#cdd4dc';
  const DARK = '#20242a';
  const GLASS = '#253844';
  const SHUTTER = '#b4bcc6';
  const HOSE_YELLOW = '#e0be3e';

  // Undercarriage chassis rails
  box(2.15, 0.34, 8.15, 0, 0.58, 0.0, DARK);
  // Heavy extended chrome front bumper + Q2B siren bell housing
  box(2.56, 0.42, 0.56, 0, 0.66, 4.18, CHROME);
  box(2.58, 0.10, 0.08, 0, 0.66, 4.46, GOLD);
  cyl(0.14, 0.14, 0.24, -0.58, 0.88, 4.22, CHROME, 10, Math.PI * 0.5);
  // Rear diamond-plate tailboard step
  box(2.44, 0.22, 0.52, 0, 0.62, -4.16, CHROME);

  // Forward Pierce custom cab (z = 1.45 .. 3.95)
  box(2.42, 1.98, 2.52, 0, 1.72, 2.70, RED);
  // Raised vista crew-cab roof section
  box(2.38, 0.38, 1.55, 0, 2.86, 2.25, WHITE);
  box(2.38, 0.16, 1.00, 0, 2.75, 3.45, WHITE);
  // Chrome front grille & radiator louvers
  box(1.56, 0.86, 0.10, 0, 1.24, 3.96, CHROME);
  for (let i = 0; i < 4; i++) {
    box(1.38, 0.06, 0.12, 0, 0.96 + i * 0.18, 3.98, DARK);
  }
  // Headlight pods + amber turn signals
  for (const sx of [-0.94, 0.94]) {
    box(0.36, 0.26, 0.10, sx, 1.12, 3.96, CHROME);
    box(0.28, 0.16, 0.12, sx, 1.12, 3.98, '#fff4cf');
  }
  // Split panoramic cab windshield & crew side windows
  box(2.14, 0.86, 0.08, 0, 2.18, 3.95, GLASS);
  box(0.08, 0.88, 0.10, 0, 2.18, 3.96, DARK); // center mullion
  for (const sx of [-1.22, 1.22]) {
    box(0.06, 0.78, 0.88, sx, 2.16, 3.30, GLASS);
    box(0.06, 0.78, 0.72, sx, 2.16, 2.12, GLASS);
    // Chrome side-view mirrors
    box(0.14, 0.42, 0.10, sx * 1.12, 2.08, 3.74, CHROME);
  }

  // Midship pump house panel (z = 0.25 .. 1.42)
  box(2.38, 1.88, 1.16, 0, 1.68, 0.84, SHUTTER);
  for (const sx of [-1.21, 1.21]) {
    box(0.06, 1.25, 0.94, sx, 1.72, 0.84, DARK);
    // Brass pressure gauges & discharge valves
    cyl(0.10, 0.10, 0.12, sx * 1.03, 1.46, 0.62, GOLD, 8, 0, Math.PI * 0.5);
    cyl(0.10, 0.10, 0.12, sx * 1.03, 1.46, 1.02, GOLD, 8, 0, Math.PI * 0.5);
    box(0.08, 0.14, 0.72, sx * 1.02, 2.08, 0.84, CHROME);
  }

  // Rear apparatus body (z = -3.95 .. 0.25)
  box(2.44, 1.98, 4.18, 0, 1.72, -1.86, RED);
  // Metallic roll-up equipment compartment doors along both flanks
  for (const sx of [-1.23, 1.23]) {
    box(0.05, 1.38, 1.18, sx, 1.48, -0.42, SHUTTER);
    box(0.05, 1.02, 1.12, sx, 1.86, -1.75, SHUTTER);
    box(0.05, 1.38, 1.18, sx, 1.48, -3.12, SHUTTER);
    // Reflective Purdue Old Gold + white body stripe along entire length
    box(0.06, 0.24, 7.65, sx * 1.01, 1.16, 0.02, GOLD);
    box(0.06, 0.09, 7.65, sx * 1.015, 1.34, 0.02, WHITE);
    box(0.06, 0.09, 7.65, sx * 1.015, 0.98, 0.02, WHITE);
  }
  // High-visibility rear safety chevron panel (red & gold)
  box(2.34, 1.65, 0.08, 0, 1.62, -3.96, RED_DARK);
  for (let i = 0; i < 4; i++) {
    box(2.14, 0.16, 0.10, 0, 1.02 + i * 0.38, -3.98, GOLD);
  }

  // Roof hose bed (folded yellow & red hoses) + silver extension ladder rack
  box(1.50, 0.28, 3.85, 0.18, 2.82, -1.86, HOSE_YELLOW);
  box(0.65, 0.30, 3.85, 0.56, 2.84, -1.86, RED_DARK);
  // Extension ladder rails on left roof rack
  for (const lx of [-0.92, -0.54]) {
    box(0.07, 0.14, 4.95, lx, 2.94, -1.35, CHROME);
  }
  for (let r = 0; r < 11; r++) {
    box(0.40, 0.05, 0.05, -0.73, 2.94, -3.55 + r * 0.44, CHROME);
  }
  // Roof chrome air horns & lightbar mounting frame
  cyl(0.07, 0.04, 0.58, -0.45, 2.92, 3.55, CHROME, 8, Math.PI * 0.5);
  cyl(0.07, 0.04, 0.58, 0.45, 2.92, 3.55, CHROME, 8, Math.PI * 0.5);
  box(1.88, 0.10, 0.28, 0, 3.06, 3.38, DARK);

  const bodyGeo = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  bodyGeo.computeBoundingSphere();
  const bodyMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.24,
  });
  const bodyMesh = new T.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // 6 wheels (front axle + dual-look rear axles) via 1 InstancedMesh
  const tireParts = [
    paintGeo(new T.CylinderGeometry(0.50, 0.50, 0.34, 14).rotateZ(Math.PI * 0.5), '#1b1d21'),
    paintGeo(new T.CylinderGeometry(0.28, 0.28, 0.36, 12).rotateZ(Math.PI * 0.5), CHROME),
    paintGeo(new T.BoxGeometry(0.38, 0.10, 0.46), '#8b949e'), // hub lug bar so spin is visibly crisp
  ];
  const wheelGeo = mergeGeometries(tireParts);
  tireParts.forEach((p) => p.dispose());
  const wheelMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    metalness: 0.32,
  });
  const wheelPositions = [
    [-1.16, 0.50, 2.68],
    [1.16, 0.50, 2.68],
    [-1.16, 0.50, -1.62],
    [1.16, 0.50, -1.62],
    [-1.16, 0.50, -2.72],
    [1.16, 0.50, -2.72],
  ];
  const wheels = new T.InstancedMesh(wheelGeo, wheelMat, wheelPositions.length);
  wheels.castShadow = false;
  wheels.receiveShadow = true;
  root.add(wheels);

  // Flashing emergency lightbars (2 tiny meshes: Red bank + White/Amber bank)
  const redLightParts = [
    new T.BoxGeometry(0.62, 0.18, 0.26).translate(-0.62, 3.16, 3.38),
    new T.BoxGeometry(0.62, 0.18, 0.26).translate(0.62, 3.16, 3.38),
    new T.BoxGeometry(0.24, 0.18, 0.14).translate(-0.98, 2.86, -3.96),
    new T.BoxGeometry(0.24, 0.18, 0.14).translate(0.98, 2.86, -3.96),
    new T.BoxGeometry(0.18, 0.14, 0.10).translate(-0.56, 1.56, 4.00),
    new T.BoxGeometry(0.18, 0.14, 0.10).translate(0.56, 1.56, 4.00),
  ];
  const redLightGeo = mergeGeometries(redLightParts);
  redLightParts.forEach((p) => p.dispose());
  const redLightMat = new T.MeshStandardMaterial({
    color: '#ff2418',
    emissive: '#ff2214',
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const redLights = new T.Mesh(redLightGeo, redLightMat);
  root.add(redLights);

  const whiteLightParts = [
    new T.BoxGeometry(0.54, 0.18, 0.26).translate(0.0, 3.16, 3.38),
    new T.BoxGeometry(0.24, 0.18, 0.14).translate(-0.68, 2.86, -3.96),
    new T.BoxGeometry(0.24, 0.18, 0.14).translate(0.68, 2.86, -3.96),
    new T.BoxGeometry(0.18, 0.14, 0.10).translate(-0.24, 1.56, 4.00),
    new T.BoxGeometry(0.18, 0.14, 0.10).translate(0.24, 1.56, 4.00),
  ];
  const whiteLightGeo = mergeGeometries(whiteLightParts);
  whiteLightParts.forEach((p) => p.dispose());
  const whiteLightMat = new T.MeshStandardMaterial({
    color: '#fff6d8',
    emissive: '#ffdf88',
    emissiveIntensity: 0.2,
    roughness: 0.2,
  });
  const whiteLights = new T.Mesh(whiteLightGeo, whiteLightMat);
  root.add(whiteLights);

  // Side decal plates ("PURDUE FIRE DEPT. ENGINE 1501") merged into 1 mesh
  const plateTex = createSignPlateTexture();
  let plateGeo = null;
  let plateMat = null;
  if (plateTex) {
    const leftPlate = new T.PlaneGeometry(2.15, 0.44);
    leftPlate.rotateY(-Math.PI * 0.5);
    leftPlate.translate(-1.268, 2.45, -1.78);
    const rightPlate = new T.PlaneGeometry(2.15, 0.44);
    rightPlate.rotateY(Math.PI * 0.5);
    rightPlate.translate(1.268, 2.45, -1.78);
    plateGeo = mergeGeometries([leftPlate, rightPlate]);
    leftPlate.dispose();
    rightPlate.dispose();
    plateMat = new T.MeshStandardMaterial({
      map: plateTex,
      roughness: 0.45,
      metalness: 0.1,
    });
    root.add(new T.Mesh(plateGeo, plateMat));
  }

  function setWheelSpin(angle) {
    for (let i = 0; i < wheelPositions.length; i++) {
      const [wx, wy, wz] = wheelPositions[i];
      _dummy.position.set(wx, wy, wz);
      _dummy.rotation.set(angle, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      wheels.setMatrixAt(i, _dummy.matrix);
    }
    wheels.instanceMatrix.needsUpdate = true;
  }
  setWheelSpin(0);

  function setFlashing(active, t, evening) {
    if (!active) {
      redLightMat.emissiveIntensity = 0.22 + evening * 0.45;
      whiteLightMat.emissiveIntensity = 0.08 + evening * 0.25;
      return;
    }
    const pulse = Math.sin(t * 17.5);
    const strobeA = pulse > 0 ? 1 : 0;
    const strobeB = pulse <= 0 ? 1 : 0;
    const boost = 1 + evening * 0.8;
    redLightMat.emissiveIntensity = (0.35 + strobeA * 2.95) * boost;
    whiteLightMat.emissiveIntensity = (0.25 + strobeB * 2.55) * boost;
  }

  function dispose() {
    bodyGeo.dispose();
    bodyMat.dispose();
    wheelGeo.dispose();
    wheelMat.dispose();
    redLightGeo.dispose();
    redLightMat.dispose();
    whiteLightGeo.dispose();
    whiteLightMat.dispose();
    plateGeo?.dispose();
    plateMat?.dispose();
    plateTex?.dispose();
  }

  return { root, setWheelSpin, setFlashing, dispose };
}

// ============================================================================
// FIREFIGHTERS ("fireppl"): 4 PUFD crew in turnout gear + helmets + SCBA
// Rendered via 3 tiny InstancedMeshes (bodies, helmets, legs) = 3 draw calls!
// ============================================================================
function buildFirefighters(scene) {
  const COAT = '#232831'; // Dark charcoal-navy turnout coat
  const REFLECT_YELLOW = '#dff02e'; // Hi-vis lime-yellow reflective trim
  const REFLECT_SILVER = '#dde5ec'; // Silver reflective center tape
  const SCBA_TANK = '#e0b82e'; // High-pressure yellow SCBA bottle
  const SKIN = '#d6a580';
  const GLOVE = '#1b1d22';

  const bodyParts = [
    // Turnout coat torso
    paintGeo(new T.BoxGeometry(0.46, 0.68, 0.28).translate(0, 1.06, 0), COAT),
    // Hi-vis reflective hem & chest stripes
    paintGeo(new T.BoxGeometry(0.48, 0.09, 0.30).translate(0, 0.82, 0), REFLECT_YELLOW),
    paintGeo(new T.BoxGeometry(0.49, 0.04, 0.31).translate(0, 0.82, 0), REFLECT_SILVER),
    paintGeo(new T.BoxGeometry(0.48, 0.09, 0.30).translate(0, 1.18, 0), REFLECT_YELLOW),
    paintGeo(new T.BoxGeometry(0.49, 0.04, 0.31).translate(0, 1.18, 0), REFLECT_SILVER),
    // Arms + reflective cuffs + fire gloves
    paintGeo(new T.BoxGeometry(0.14, 0.56, 0.16).translate(-0.30, 1.04, 0.02), COAT),
    paintGeo(new T.BoxGeometry(0.14, 0.56, 0.16).translate(0.30, 1.04, 0.02), COAT),
    paintGeo(new T.BoxGeometry(0.15, 0.07, 0.17).translate(-0.30, 0.84, 0.02), REFLECT_YELLOW),
    paintGeo(new T.BoxGeometry(0.15, 0.07, 0.17).translate(0.30, 0.84, 0.02), REFLECT_YELLOW),
    paintGeo(new T.BoxGeometry(0.12, 0.12, 0.14).translate(-0.30, 0.72, 0.04), GLOVE),
    paintGeo(new T.BoxGeometry(0.12, 0.12, 0.14).translate(0.30, 0.72, 0.04), GLOVE),
    // SCBA air cylinder & harness on back
    paintGeo(new T.CylinderGeometry(0.09, 0.09, 0.48, 8).translate(0, 1.09, -0.20), SCBA_TANK),
    paintGeo(new T.BoxGeometry(0.24, 0.44, 0.07).translate(0, 1.08, -0.15), '#181a1f'),
    // Neck & head
    paintGeo(new T.BoxGeometry(0.22, 0.24, 0.22).translate(0, 1.54, 0.01), SKIN),
  ];
  const bodyGeo = mergeGeometries(bodyParts);
  bodyParts.forEach((p) => p.dispose());
  const bodyMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, metalness: 0.08 });
  const bodyMesh = new T.InstancedMesh(bodyGeo, bodyMat, FIREFIGHTER_ROSTER.length);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.frustumCulled = false;

  // Classic American leather/composite fire helmet with elongated rear ducktail brim + gold front shield
  const helmetParts = [
    new T.BoxGeometry(0.28, 0.14, 0.30).translate(0, 1.71, 0.01), // dome
    new T.BoxGeometry(0.34, 0.05, 0.42).translate(0, 1.65, -0.05), // wide brim + rear ducktail
    new T.BoxGeometry(0.07, 0.11, 0.26).translate(0, 1.79, 0.0), // center comb ridge
  ];
  const helmetGeo = mergeGeometries(helmetParts);
  helmetParts.forEach((p) => p.dispose());
  const helmetMat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.32, metalness: 0.18 });
  const helmetMesh = new T.InstancedMesh(helmetGeo, helmetMat, FIREFIGHTER_ROSTER.length);
  helmetMesh.frustumCulled = false;
  for (let i = 0; i < FIREFIGHTER_ROSTER.length; i++) {
    _tmpColor.set(FIREFIGHTER_ROSTER[i].helmetColor);
    helmetMesh.setColorAt(i, _tmpColor);
  }
  helmetMesh.instanceColor.needsUpdate = true;

  // Turnout pants legs + reflective ankle band + heavy black fire boots (pivot at hip y = 0.72)
  const legParts = [
    paintGeo(new T.BoxGeometry(0.17, 0.50, 0.18).translate(0, -0.25, 0), COAT),
    paintGeo(new T.BoxGeometry(0.18, 0.08, 0.19).translate(0, -0.44, 0), REFLECT_YELLOW),
    paintGeo(new T.BoxGeometry(0.18, 0.24, 0.24).translate(0, -0.60, 0.03), '#14161a'),
  ];
  const legGeo = mergeGeometries(legParts);
  legParts.forEach((p) => p.dispose());
  const legMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.06 });
  const legMesh = new T.InstancedMesh(legGeo, legMat, FIREFIGHTER_ROSTER.length * 2);
  legMesh.frustumCulled = false;

  const group = new T.Group();
  group.name = 'Purdue Firefighters';
  group.add(bodyMesh, helmetMesh, legMesh);
  scene.add(group);

  const crew = FIREFIGHTER_ROSTER.map((spec) => ({
    spec,
    x: spec.stationPos[0],
    z: spec.stationPos[1],
    yaw: spec.stationYaw,
    visible: true,
    walkPhase: 0,
    speed: 0,
  }));

  function syncMatrices(world, time) {
    for (let i = 0; i < crew.length; i++) {
      const ff = crew[i];
      if (!ff.visible) {
        bodyMesh.setMatrixAt(i, _hiddenMat);
        helmetMesh.setMatrixAt(i, _hiddenMat);
        legMesh.setMatrixAt(i * 2, _hiddenMat);
        legMesh.setMatrixAt(i * 2 + 1, _hiddenMat);
        continue;
      }
      const gy = world.ground(ff.x, ff.z) + 0.28;
      const bob = ff.speed > 0.1 ? Math.abs(Math.sin(ff.walkPhase)) * 0.05 : Math.sin(time * 1.9 + i * 1.4) * 0.015;
      _dummy.position.set(ff.x, gy + bob, ff.z);
      _dummy.rotation.set(0, ff.yaw, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      bodyMesh.setMatrixAt(i, _dummy.matrix);
      helmetMesh.setMatrixAt(i, _dummy.matrix);

      const swing = ff.speed > 0.1 ? Math.sin(ff.walkPhase) * 0.45 : 0;
      const cs = Math.cos(ff.yaw);
      const sn = Math.sin(ff.yaw);
      for (let side = 0; side < 2; side++) {
        const lx = side === 0 ? -0.11 : 0.11;
        _dummy.position.set(ff.x + cs * lx, gy + 0.72 + bob, ff.z - sn * lx);
        _dummy.rotation.set(0, ff.yaw, 0);
        _dummy.rotateX(side === 0 ? swing : -swing);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        legMesh.setMatrixAt(i * 2 + side, _dummy.matrix);
      }
    }
    bodyMesh.instanceMatrix.needsUpdate = true;
    helmetMesh.instanceMatrix.needsUpdate = true;
    legMesh.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    scene.remove(group);
    bodyGeo.dispose();
    bodyMat.dispose();
    helmetGeo.dispose();
    helmetMat.dispose();
    legGeo.dispose();
    legMat.dispose();
  }

  return { group, crew, syncMatrices, dispose };
}

// ============================================================================
// EVACUATED STUDENT CROWD (32 students outside Campus Edge / Rise / VERVE)
// + 4 floating speech-bubble Sprites + flashing red building alarm strobes
// ============================================================================
function buildEvacuatedCrowd(scene) {
  const group = new T.Group();
  group.name = 'Fire Alarm Evacuated Crowd';
  group.visible = false;

  // Hoodie/jacket torso + arms (colored per-instance via setColorAt)
  const jacketParts = [
    new T.BoxGeometry(0.40, 0.62, 0.24).translate(0, 1.06, 0),
    new T.BoxGeometry(0.12, 0.50, 0.14).translate(-0.26, 1.04, 0),
    new T.BoxGeometry(0.12, 0.50, 0.14).translate(0.26, 1.04, 0),
  ];
  const jacketGeo = mergeGeometries(jacketParts);
  jacketParts.forEach((p) => p.dispose());
  const jacketMat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78 });
  const jacketMesh = new T.InstancedMesh(jacketGeo, jacketMat, CROWD_COUNT);
  jacketMesh.frustumCulled = false;

  // Legs + shoes + head + hair (vertex-colored shared mesh, 1 draw call!)
  const detailParts = [
    paintGeo(new T.BoxGeometry(0.14, 0.64, 0.16).translate(-0.10, 0.42, 0), '#28303d'),
    paintGeo(new T.BoxGeometry(0.14, 0.64, 0.16).translate(0.10, 0.42, 0), '#28303d'),
    paintGeo(new T.BoxGeometry(0.15, 0.12, 0.22).translate(-0.10, 0.06, 0.03), '#e6e2d8'),
    paintGeo(new T.BoxGeometry(0.15, 0.12, 0.22).translate(0.10, 0.06, 0.03), '#e6e2d8'),
    paintGeo(new T.BoxGeometry(0.22, 0.23, 0.22).translate(0, 1.50, 0), '#d9ac8a'),
    paintGeo(new T.BoxGeometry(0.24, 0.10, 0.24).translate(0, 1.62, -0.01), '#2a211b'),
  ];
  const detailGeo = mergeGeometries(detailParts);
  detailParts.forEach((p) => p.dispose());
  const detailMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const detailMesh = new T.InstancedMesh(detailGeo, detailMat, CROWD_COUNT);
  detailMesh.frustumCulled = false;

  const jacketPalette = [
    '#dfd0ae', '#363b44', '#b43c4c', '#4b6e98', '#6e7884', '#e8dec8',
    '#447d6c', '#986c58', '#5c5076', '#d9ad4e', '#92a0b0', '#c45b42',
  ];
  for (let i = 0; i < CROWD_COUNT; i++) {
    _tmpColor.set(jacketPalette[i % jacketPalette.length]);
    jacketMesh.setColorAt(i, _tmpColor);
  }
  jacketMesh.instanceColor.needsUpdate = true;

  // Flashing red building fire-alarm strobe beacons flanking the entrance
  const strobeGeo = new T.BoxGeometry(0.26, 0.26, 0.18);
  const strobeMat = new T.MeshStandardMaterial({
    color: '#ff2818',
    emissive: '#ff1e10',
    emissiveIntensity: 3.0,
    roughness: 0.2,
  });
  const strobeL = new T.Mesh(strobeGeo, strobeMat);
  const strobeR = new T.Mesh(strobeGeo, strobeMat);

  group.add(jacketMesh, detailMesh, strobeL, strobeR);

  // 4 floating overhead speech-bubble Sprites above the evacuated crowd
  const bubbles = [];
  for (let i = 0; i < BUBBLE_COUNT; i++) {
    if (typeof document === 'undefined') break;
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 72;
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    const mat = new T.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    const sprite = new T.Sprite(mat);
    sprite.scale.set(4.3, 0.80, 1);
    sprite.visible = false;
    group.add(sprite);
    bubbles.push({ canvas, tex, mat, sprite, studentIndex: 0, text: '' });
  }

  scene.add(group);

  // Deterministic pseudo-random crowd placement inside the active apartment's sidewalk zone
  const members = Array.from({ length: CROWD_COUNT }, (_, i) => ({
    x: 0,
    z: 0,
    yaw: 0,
    scale: 0.92 + ((i * 37) % 17) * 0.01,
    phase: i * 0.93,
    name: CROWD_NAMES[i % CROWD_NAMES.length],
    major: CROWD_MAJORS[i % CROWD_MAJORS.length],
  }));

  function placeForTarget(target, world) {
    const z = target.crowdZone;
    const [tx, tz] = target.roadTarget;
    for (let i = 0; i < CROWD_COUNT; i++) {
      // Stratified Halton-like spread so crowd looks naturally clustered without overlapping
      const h1 = ((i * 0.6180339887) % 1);
      const h2 = ((i * 0.3819660113 + 0.17) % 1);
      let px = z.xMin + h1 * (z.xMax - z.xMin);
      let pz = z.zMin + h2 * (z.zMax - z.zMin);
      if (z.gapAxis === 'z' && pz > z.gapMin && pz < z.gapMax) {
        pz = i % 2 === 0 ? z.gapMin - 0.6 - (i % 5) * 0.45 : z.gapMax + 0.6 + (i % 5) * 0.45;
      } else if (z.gapAxis === 'x' && px > z.gapMin && px < z.gapMax) {
        px = i % 2 === 0 ? z.gapMin - 0.6 - (i % 5) * 0.45 : z.gapMax + 0.6 + (i % 5) * 0.45;
      }
      members[i].x = px;
      members[i].z = pz;
      // Face generally toward the fire truck / lobby with natural conversation angle
      const lookYaw = Math.atan2(tx - px, tz - pz);
      members[i].yaw = lookYaw + Math.sin(i * 2.1) * 0.65;
    }

    const [sx, sz] = target.strobePos;
    const sy = world.ground(sx, sz) + 3.65;
    if (target.crowdZone.gapAxis === 'z') {
      strobeL.position.set(sx, sy, sz - 2.3);
      strobeR.position.set(sx, sy, sz + 2.3);
    } else {
      strobeL.position.set(sx - 2.3, sy, sz);
      strobeR.position.set(sx + 2.3, sy, sz);
    }

    // Bind 5 well-spaced crowd speakers to the floating speech bubbles
    const picks = [3, 11, 20, 29, 38];
    for (let b = 0; b < bubbles.length; b++) {
      bubbles[b].studentIndex = picks[b % picks.length];
      const text = target.bubbleLines[b % target.bubbleLines.length];
      bubbles[b].text = text;
      drawSpeechBubble(bubbles[b].canvas, text);
      bubbles[b].tex.needsUpdate = true;
    }
  }

  let lastBubbleCycle = -1;

  function updateVisuals(target, world, time, truckX, truckZ, cameraPos, leaving, evening) {
    // Animate crowd weight shift & subtle head turn toward Engine 1501
    for (let i = 0; i < CROWD_COUNT; i++) {
      const m = members[i];
      const gy = world.ground(m.x, m.z) + 0.28;
      const sway = Math.sin(time * 1.65 + m.phase) * 0.035;
      const bob = Math.abs(Math.sin(time * 1.4 + m.phase)) * 0.025;
      const trackYaw = Math.atan2(truckX - m.x, truckZ - m.z);
      const yaw = m.yaw * 0.55 + trackYaw * 0.45 + sway;
      _dummy.position.set(m.x, gy + bob, m.z);
      _dummy.rotation.set(0, yaw, sway * 0.4);
      _dummy.scale.setScalar(m.scale);
      _dummy.updateMatrix();
      jacketMesh.setMatrixAt(i, _dummy.matrix);
      detailMesh.setMatrixAt(i, _dummy.matrix);
    }
    jacketMesh.instanceMatrix.needsUpdate = true;
    detailMesh.instanceMatrix.needsUpdate = true;

    // Building fire-alarm strobe beacons
    const alarmFlash = !leaving && Math.sin(time * 15.0) > 0;
    strobeMat.emissiveIntensity = alarmFlash ? 3.2 + evening * 1.6 : 0.18;

    // Cycle speech-bubble chatter every 6.5 seconds
    const cycle = Math.floor(time / 6.5);
    const showBubbles =
      cameraPos &&
      (cameraPos.x - target.crowdCenter[0]) ** 2 + (cameraPos.z - target.crowdCenter[1]) ** 2 < 82 * 82;
    for (let b = 0; b < bubbles.length; b++) {
      const bub = bubbles[b];
      if (!showBubbles) {
        bub.sprite.visible = false;
        continue;
      }
      if (cycle !== lastBubbleCycle) {
        const line = leaving
          ? b % 2 === 0
            ? 'All clear! Heading back inside'
            : 'Thank goodness, fire truck is leaving!'
          : target.bubbleLines[(cycle + b) % target.bubbleLines.length];
        if (bub.text !== line) {
          bub.text = line;
          drawSpeechBubble(bub.canvas, line);
          bub.tex.needsUpdate = true;
        }
      }
      const m = members[bub.studentIndex];
      const gy = world.ground(m.x, m.z) + 0.28;
      bub.sprite.position.set(m.x, gy + 2.65 + (b % 2) * 0.42 + Math.sin(time * 2.1 + b) * 0.06, m.z);
      bub.sprite.visible = true;
    }
    if (showBubbles) lastBubbleCycle = cycle;
  }

  function dispose() {
    scene.remove(group);
    jacketGeo.dispose();
    jacketMat.dispose();
    detailGeo.dispose();
    detailMat.dispose();
    strobeGeo.dispose();
    strobeMat.dispose();
    for (const b of bubbles) {
      b.mat.dispose();
      b.tex.dispose();
    }
  }

  return { group, members, placeForTarget, updateVisuals, dispose };
}

// ============================================================================
// PRE-BAKED TWO-TONE FIRE SIREN AUDIO (zero createOscillator calls)
// ============================================================================
function createSirenAudio() {
  let ctx = null;
  let sirenBuffer = null;
  let activeSource = null;
  let gainNode = null;
  let pannerNode = null;

  function ensureContext() {
    if (ctx || typeof window === 'undefined') return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      gainNode = ctx.createGain();
      gainNode.gain.value = 0;
      if (ctx.createStereoPanner) {
        pannerNode = ctx.createStereoPanner();
        gainNode.connect(pannerNode);
        pannerNode.connect(ctx.destination);
      } else {
        gainNode.connect(ctx.destination);
      }
      // Bake a smooth 2.4-second classic American wail/yelp fire siren loop into an AudioBuffer
      const sr = ctx.sampleRate;
      const dur = 2.4;
      const len = Math.floor(sr * dur);
      sirenBuffer = ctx.createBuffer(1, len, sr);
      const data = sirenBuffer.getChannelData(0);
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const u = i / len;
        // Smooth wail sweep between 640 Hz and 1180 Hz
        const freq = 910 - 270 * Math.cos(u * Math.PI * 2);
        phase += (2 * Math.PI * freq) / sr;
        const sample =
          Math.sin(phase) * 0.55 +
          Math.sin(phase * 2) * 0.16 +
          Math.sin(phase * 3) * 0.06;
        data[i] = sample * 0.35;
      }
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function unlock() {
    const c = ensureContext();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  function silence() {
    if (gainNode && ctx) {
      try {
        gainNode.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
      } catch {}
    }
  }

  function update(active, truckX, truckZ, listenerPos, listenerYaw, soundEnabled, indoors) {
    if (!active || !soundEnabled || indoors || !listenerPos) {
      silence();
      return;
    }
    const dx = truckX - listenerPos.x;
    const dz = truckZ - listenerPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > HEAR_RANGE) {
      silence();
      return;
    }
    const c = ensureContext();
    if (!c || c.state !== 'running' || !sirenBuffer || !gainNode) return;
    if (!activeSource) {
      try {
        const src = c.createBufferSource();
        src.buffer = sirenBuffer;
        src.loop = true;
        src.connect(gainNode);
        src.start();
        activeSource = src;
      } catch {
        return;
      }
    }
    const atten = Math.max(0, 1 - dist / HEAR_RANGE);
    const vol = atten * atten * 0.16;
    gainNode.gain.setTargetAtTime(vol, c.currentTime, 0.08);
    if (pannerNode && dist > 0.5) {
      const rightX = Math.cos(listenerYaw);
      const rightZ = -Math.sin(listenerYaw);
      const pan = T.MathUtils.clamp((dx * rightX + dz * rightZ) / dist, -0.85, 0.85);
      pannerNode.pan.setTargetAtTime(pan, c.currentTime, 0.08);
    }
  }

  function dispose() {
    try {
      activeSource?.stop();
    } catch {}
    activeSource = null;
    try {
      ctx?.close();
    } catch {}
    ctx = null;
  }

  return { unlock, silence, update, dispose };
}

// ============================================================================
// POLYLINE ROUTE HELPER
// ============================================================================
function buildPolyline(points) {
  const pts = [];
  for (const p of points) {
    if (pts.length && Math.hypot(p[0] - pts[pts.length - 1][0], p[1] - pts[pts.length - 1][1]) < 0.35) {
      continue;
    }
    pts.push([p[0], p[1]]);
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = cum[cum.length - 1] || 1;
  return { pts, cum, total };
}

function samplePolyline(poly, s) {
  const clamped = T.MathUtils.clamp(s, 0, poly.total);
  const { pts, cum } = poly;
  let idx = 0;
  while (idx < cum.length - 2 && cum[idx + 1] < clamped) idx++;
  const segLen = Math.max(0.001, cum[idx + 1] - cum[idx]);
  const t = T.MathUtils.clamp((clamped - cum[idx]) / segLen, 0, 1);
  const ax = pts[idx][0], az = pts[idx][1];
  const bx = pts[idx + 1][0], bz = pts[idx + 1][1];
  return {
    x: ax + (bx - ax) * t,
    z: az + (bz - az) * t,
    yaw: Math.atan2(bx - ax, bz - az),
  };
}

function moveToward(cur, tx, tz, speed, dt) {
  const dx = tx - cur.x;
  const dz = tz - cur.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.08) {
    cur.x = tx;
    cur.z = tz;
    cur.speed = 0;
    return true;
  }
  const step = Math.min(dist, speed * dt);
  cur.x += (dx / dist) * step;
  cur.z += (dz / dist) * step;
  cur.yaw = Math.atan2(dx, dz);
  cur.speed = speed;
  cur.walkPhase += dt * 7.5;
  return step >= dist - 0.02;
}

// ============================================================================
// MAIN EXPORT
// ============================================================================
export function buildFireDepartment(scene, world) {
  const truck = buildFireTruck();
  scene.add(truck.root);

  const firefighters = buildFirefighters(scene);
  const crowd = buildEvacuatedCrowd(scene);
  const siren = createSirenAudio();

  // Precompute verified drivable road routes from DeMent Station apron to all 3 apartments & back
  const router = world?.roads?.length ? makeRouter(world.roads, true) : null;
  const apronNode = router ? router.near(-853.6, 132.9) : -1;
  const routes = {};
  for (const key of TARGET_KEYS) {
    const t = ALARM_TARGETS[key];
    let outPts = null;
    let backPts = null;
    if (router && apronNode >= 0) {
      const tgtNode = router.near(t.roadTarget[0], t.roadTarget[1]);
      if (tgtNode >= 0) {
        const roadOut = router.route(apronNode, tgtNode);
        const roadBack = router.route(tgtNode, apronNode);
        if (roadOut?.length >= 2) outPts = [...APRON_WAYPOINTS_OUT, ...roadOut];
        if (roadBack?.length >= 2) backPts = [...roadBack, ...APRON_WAYPOINTS_IN];
      }
    }
    if (!outPts) outPts = [...APRON_WAYPOINTS_OUT, t.roadTarget];
    if (!backPts) backPts = [t.roadTarget, ...APRON_WAYPOINTS_IN];
    routes[key] = {
      out: buildPolyline(outPts),
      back: buildPolyline(backPts),
    };
  }

  // State machine
  let phase = 'station'; // 'station' | 'boarding_station' | 'dispatch' | 'on_scene' | 'boarding_scene' | 'returning'
  let phaseTimer = 0;
  let routeDist = 0;
  let wheelAngle = 0;
  let truckX = STATION_PARK[0];
  let truckZ = STATION_PARK[1];
  let truckYaw = STATION_YAW;
  let activeTarget = null;
  let crowdPlacedFor = null;

  // Daily random schedule: picks 1 of Campus Edge / Rise / VERVE at a random daytime/evening hour (10.5..21.2)
  let scheduledTargetKey = TARGET_KEYS[Math.floor(Math.random() * TARGET_KEYS.length)];
  let scheduledHour = 10.5 + Math.random() * 10.7;
  let alarmFiredToday = false;
  let lastClock = null;

  function scheduleNextDay() {
    scheduledTargetKey = TARGET_KEYS[Math.floor(Math.random() * TARGET_KEYS.length)];
    scheduledHour = 10.5 + Math.random() * 10.7;
    alarmFiredToday = false;
  }

  function resetToStation() {
    phase = 'station';
    phaseTimer = 0;
    routeDist = 0;
    activeTarget = null;
    crowdPlacedFor = null;
    crowd.group.visible = false;
    truckX = STATION_PARK[0];
    truckZ = STATION_PARK[1];
    truckYaw = STATION_YAW;
    for (const ff of firefighters.crew) {
      ff.x = ff.spec.stationPos[0];
      ff.z = ff.spec.stationPos[1];
      ff.yaw = ff.spec.stationYaw;
      ff.visible = true;
      ff.speed = 0;
    }
  }

  function triggerAlarm(targetKey = null, startPhase = 'boarding_station') {
    const key =
      targetKey && ALARM_TARGETS[targetKey]
        ? targetKey
        : TARGET_KEYS[Math.floor(Math.random() * TARGET_KEYS.length)];
    if (startPhase === 'station') {
      resetToStation();
      return status();
    }
    activeTarget = ALARM_TARGETS[key];
    alarmFiredToday = true;
    crowd.placeForTarget(activeTarget, world);
    crowdPlacedFor = key;
    phaseTimer = 0;

    const r = routes[key];
    if (startPhase === 'on_scene') {
      phase = 'on_scene';
      routeDist = r.out.total;
      const end = samplePolyline(r.out, r.out.total);
      truckX = end.x;
      truckZ = end.z;
      truckYaw = end.yaw;
      crowd.group.visible = true;
      for (let i = 0; i < firefighters.crew.length; i++) {
        const ff = firefighters.crew[i];
        const spot = activeTarget.ffSpots[i];
        ff.x = spot[0];
        ff.z = spot[1];
        ff.yaw = spot[2];
        ff.visible = true;
        ff.speed = 0;
      }
    } else if (startPhase === 'returning') {
      phase = 'returning';
      routeDist = 0;
      const start = samplePolyline(r.back, 0);
      truckX = start.x;
      truckZ = start.z;
      truckYaw = start.yaw;
      crowd.group.visible = false;
      for (const ff of firefighters.crew) {
        ff.visible = false;
        ff.speed = 0;
      }
    } else if (startPhase === 'dispatch') {
      phase = 'dispatch';
      routeDist = 0;
      truckX = STATION_PARK[0];
      truckZ = STATION_PARK[1];
      truckYaw = STATION_YAW;
      crowd.group.visible = true;
      for (const ff of firefighters.crew) {
        ff.visible = false;
        ff.speed = 0;
      }
    } else {
      phase = 'boarding_station';
      routeDist = 0;
      truckX = STATION_PARK[0];
      truckZ = STATION_PARK[1];
      truckYaw = STATION_YAW;
      crowd.group.visible = true;
      for (const ff of firefighters.crew) {
        ff.x = ff.spec.stationPos[0];
        ff.z = ff.spec.stationPos[1];
        ff.visible = true;
        ff.speed = 0;
      }
    }
    return status();
  }

  function status() {
    return {
      phase,
      target: activeTarget?.key ?? null,
      targetName: activeTarget?.name ?? null,
      scheduledTarget: scheduledTargetKey,
      scheduledHour: +scheduledHour.toFixed(2),
      truckPos: [+truckX.toFixed(1), +truckZ.toFixed(1)],
      crowdVisible: crowd.group.visible,
    };
  }

  function isNearActiveFire(pos, radius = 60) {
    if (!pos || !activeTarget || phase === 'station' || phase === 'returning') return false;
    const dx = pos.x - activeTarget.crowdCenter[0];
    const dz = pos.z - activeTarget.crowdCenter[1];
    return dx * dx + dz * dz <= radius * radius;
  }

  function fireDialogue(pos) {
    if (!isNearActiveFire(pos, 65)) return null;
    const t = activeTarget;
    const idx = Math.floor(Math.abs(pos.x * 3.1 + pos.z * 1.7)) % 6;
    const lines = [
      {
        complaint: `Did you hear the alarm at ${t.name}? Half the building ran straight onto ${t.street} without even grabbing coats.`,
        reply: `Purdue Fire Engine 1501 showed up super fast though. Probably burnt popcorn again.`,
      },
      {
        complaint: `Bro ${t.shortName} has a fire alarm every other week! Everybody is standing outside watching the firefighters check the lobby.`,
        reply: `At least it does not look like an actual fire — just smoky hallways.`,
      },
      {
        complaint: `I walked past ${t.shortName} right as the red strobes started flashing and Engine 1501 pulled up from DeMent Station.`,
        reply: `Classic West Lafayette afternoon. Hope they clear the building soon.`,
      },
      {
        complaint: `Look at that huge crowd outside ${t.name}. Someone definitely forgot to add water to their microwave mac and cheese.`,
        reply: `Shoutout to Purdue Fire Dept for dealing with Chauncey apartment alarms all day.`,
      },
      {
        complaint: `My friend lives on the 6th floor of ${t.shortName} and had to take the stairs down in slides because of the fire alarm.`,
        reply: `The firefighters are resetting the panel right now, so they should be back inside shortly.`,
      },
      {
        complaint: `Whoa, fire truck lights all down ${t.street}! Everyone poured out of ${t.name} when the alarm went off.`,
        reply: `Sounds like Captain Miller is wrapping up the check and getting ready to head back to the station.`,
      },
    ];
    return lines[idx];
  }

  function nearbySpeaker(playerPos, maxDist = 4.8) {
    if (!playerPos) return null;
    let best = null;
    let bestD2 = maxDist * maxDist;

    // 1. Check the 4 firefighters first (interactive both at DeMent Fire Station & on scene!)
    for (let i = 0; i < firefighters.crew.length; i++) {
      const ff = firefighters.crew[i];
      if (!ff.visible) continue;
      const dx = playerPos.x - ff.x;
      const dz = playerPos.z - ff.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        const s = ff.spec;
        let complaint = s.stationLine;
        let reply = s.stationReply;
        if (activeTarget && (phase === 'on_scene' || phase === 'dispatch')) {
          complaint = s.sceneLine(activeTarget);
          reply = s.sceneReply(activeTarget);
        } else if (activeTarget && phase === 'boarding_scene') {
          complaint = s.leaveLine(activeTarget);
          reply = s.leaveReply(activeTarget);
        }
        _speakerPos.set(ff.x, world.ground(ff.x, ff.z) + 0.28, ff.z);
        best = {
          position: _speakerPos.clone(),
          profile: { name: s.name, major: { name: s.role }, complaint, reply },
          distance: Math.sqrt(d2),
        };
      }
    }

    // 2. Check the evacuated apartment crowd when an alarm is active
    if (activeTarget && crowd.group.visible && phase !== 'station' && phase !== 'returning') {
      const t = activeTarget;
      for (let i = 0; i < crowd.members.length; i++) {
        const m = crowd.members[i];
        const dx = playerPos.x - m.x;
        const dz = playerPos.z - m.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          const crowdLines = [
            `I was literally mid-lecture zoom when the ${t.shortName} fire alarm started screaming. Grabbed my phone and bolted down the stairs.`,
            `Third fire alarm at ${t.name} this month! Someone on the 4th floor definitely scorched microwave popcorn again.`,
            `Ran out of ${t.shortName} in shower slides and a hoodie. Thank goodness Purdue Fire Engine 1501 got here in two minutes.`,
            `The whole building emptied onto ${t.street}! Hopefully Captain Miller gives the all-clear before I freeze out here.`,
            `My laptop and keys are still sitting on my desk inside ${t.shortName}. At least everyone got out safe.`,
            `Watch the firefighters checking the ${t.shortName} lobby — they said it is just burnt food setting off the hallway detector.`,
          ];
          const crowdReplies = [
            `Yeah, looks like the crew is wrapping up and heading back to Engine 1501 soon.`,
            `Classic Chauncey apartment life. Boiler Up!`,
            `Appreciate Purdue Fire Dept coming out so fast from Third St.`,
          ];
          _speakerPos.set(m.x, world.ground(m.x, m.z) + 0.28, m.z);
          best = {
            position: _speakerPos.clone(),
            profile: {
              name: m.name,
              major: { name: `${m.major} · ${t.shortName} Resident` },
              complaint: crowdLines[i % crowdLines.length],
              reply: crowdReplies[i % crowdReplies.length],
            },
            distance: Math.sqrt(d2),
          };
        }
      }
    }

    return best;
  }

  function update(dt, runtime, clock, camera, playerPos, playerYaw, evening, tier, indoors, soundEnabled) {
    const stepDt = Math.min(Math.max(dt || 0, 0), 0.1);

    // Random daily fire alarm trigger when clock crosses the scheduled daytime/evening hour
    if (typeof clock === 'number' && Number.isFinite(clock)) {
      if (lastClock !== null && clock < lastClock - 12) {
        scheduleNextDay();
      }
      if (
        !alarmFiredToday &&
        phase === 'station' &&
        lastClock !== null &&
        stepDt > 0 &&
        clock >= scheduledHour &&
        clock <= scheduledHour + 0.35
      ) {
        triggerAlarm(scheduledTargetKey, 'boarding_station');
      }
      lastClock = clock;
    }

    // Advance state machine
    if (phase === 'boarding_station') {
      phaseTimer += stepDt;
      let allBoarded = true;
      for (const ff of firefighters.crew) {
        if (!ff.visible) continue;
        const done = moveToward(ff, truckX, truckZ + 1.8, 3.2, stepDt);
        if (done) ff.visible = false;
        else allBoarded = false;
      }
      if (allBoarded || phaseTimer >= BOARDING_STATION_DURATION) {
        for (const ff of firefighters.crew) ff.visible = false;
        phase = 'dispatch';
        phaseTimer = 0;
        routeDist = 0;
      }
    } else if (phase === 'dispatch' && activeTarget) {
      const poly = routes[activeTarget.key].out;
      const distStep = DISPATCH_SPEED * stepDt;
      routeDist += distStep;
      wheelAngle += distStep / 0.5;
      const sample = samplePolyline(poly, routeDist);
      truckX = sample.x;
      truckZ = sample.z;
      truckYaw = sample.yaw;
      if (routeDist >= poly.total - 0.1) {
        phase = 'on_scene';
        phaseTimer = 0;
        for (let i = 0; i < firefighters.crew.length; i++) {
          const ff = firefighters.crew[i];
          const side = i < 2 ? 1.55 : -1.55;
          ff.x = truckX + Math.cos(truckYaw) * side;
          ff.z = truckZ - Math.sin(truckYaw) * side;
          ff.visible = true;
          ff.speed = 0;
        }
      }
    } else if (phase === 'on_scene' && activeTarget) {
      phaseTimer += stepDt;
      for (let i = 0; i < firefighters.crew.length; i++) {
        const ff = firefighters.crew[i];
        const spot = activeTarget.ffSpots[i];
        const arrived = moveToward(ff, spot[0], spot[1], 2.4, stepDt);
        if (arrived) ff.yaw = spot[2];
      }
      if (phaseTimer >= ON_SCENE_DURATION) {
        phase = 'boarding_scene';
        phaseTimer = 0;
      }
    } else if (phase === 'boarding_scene' && activeTarget) {
      phaseTimer += stepDt;
      let allBoarded = true;
      for (const ff of firefighters.crew) {
        if (!ff.visible) continue;
        const done = moveToward(ff, truckX, truckZ, 2.8, stepDt);
        if (done) ff.visible = false;
        else allBoarded = false;
      }
      if (allBoarded || phaseTimer >= BOARDING_SCENE_DURATION) {
        for (const ff of firefighters.crew) ff.visible = false;
        phase = 'returning';
        phaseTimer = 0;
        routeDist = 0;
        crowd.group.visible = false;
      }
    } else if (phase === 'returning' && activeTarget) {
      const poly = routes[activeTarget.key].back;
      const distStep = RETURN_SPEED * stepDt;
      routeDist += distStep;
      wheelAngle += distStep / 0.5;
      const sample = samplePolyline(poly, routeDist);
      truckX = sample.x;
      truckZ = sample.z;
      truckYaw = sample.yaw;
      if (routeDist >= poly.total - 0.1) {
        resetToStation();
      }
    }

    // Distance-cull Engine 1501, Firefighters, and Evacuated Crowd so distant stops stay at 0 calls
    const cam = camera?.position ?? playerPos;
    const minDistSq = (ax, az) => {
      const dCam = cam ? (cam.x - ax) ** 2 + (cam.z - az) ** 2 : Infinity;
      const dPl = playerPos ? (playerPos.x - ax) ** 2 + (playerPos.z - az) ** 2 : Infinity;
      return Math.min(dCam, dPl);
    };
    const truckCull = tier === 0 ? 150 : tier === 1 ? 220 : 340;
    const ffCull = tier === 0 ? 95 : tier === 1 ? 130 : 190;
    const crowdCull = tier === 0 ? 105 : tier === 1 ? 145 : 220;

    const truckDistSq = minDistSq(truckX, truckZ);
    truck.root.visible = truckDistSq < truckCull * truckCull;
    if (truck.root.visible) {
      const ty = world.ground(truckX, truckZ) + 0.28;
      truck.root.position.set(truckX, ty, truckZ);
      truck.root.rotation.set(0, truckYaw, 0);
      truck.setWheelSpin(wheelAngle);
      truck.setFlashing(phase !== 'station', runtime, evening);
    }

    const anyFfVisible = firefighters.crew.some((ff) => ff.visible);
    const ffAnchorX = phase === 'on_scene' || phase === 'boarding_scene' ? (activeTarget?.crowdCenter[0] ?? truckX) : STATION_PARK[0];
    const ffAnchorZ = phase === 'on_scene' || phase === 'boarding_scene' ? (activeTarget?.crowdCenter[1] ?? truckZ) : STATION_PARK[1];
    const ffDistSq = minDistSq(ffAnchorX, ffAnchorZ);
    firefighters.group.visible = anyFfVisible && ffDistSq < ffCull * ffCull;
    if (firefighters.group.visible) {
      firefighters.syncMatrices(world, runtime);
    }

    const alarmHasCrowd =
      activeTarget &&
      (phase === 'boarding_station' || phase === 'dispatch' || phase === 'on_scene' || phase === 'boarding_scene');
    if (alarmHasCrowd) {
      if (crowdPlacedFor !== activeTarget.key) {
        crowd.placeForTarget(activeTarget, world);
        crowdPlacedFor = activeTarget.key;
      }
      const crowdDistSq = minDistSq(activeTarget.crowdCenter[0], activeTarget.crowdCenter[1]);
      crowd.group.visible = crowdDistSq < crowdCull * crowdCull;
      if (crowd.group.visible) {
        const bubbleRef =
          cam &&
          (cam.x - activeTarget.crowdCenter[0]) ** 2 + (cam.z - activeTarget.crowdCenter[1]) ** 2 <=
            (playerPos ? (playerPos.x - activeTarget.crowdCenter[0]) ** 2 + (playerPos.z - activeTarget.crowdCenter[1]) ** 2 : Infinity)
            ? cam
            : playerPos;
        crowd.updateVisuals(
          activeTarget,
          world,
          runtime,
          truckX,
          truckZ,
          bubbleRef,
          phase === 'boarding_scene',
          evening
        );
      }
    } else {
      crowd.group.visible = false;
    }

    // Spatialized two-tone fire siren only while Engine 1501 is actively rolling to an alarm
    siren.update(phase === 'dispatch', truckX, truckZ, playerPos, playerYaw, soundEnabled, indoors);
  }

  function dispose() {
    scene.remove(truck.root);
    truck.dispose();
    firefighters.dispose();
    crowd.dispose();
    siren.dispose();
  }

  // Place Engine 1501 & crew cleanly at DeMent Fire Station on startup
  resetToStation();

  return {
    update,
    triggerAlarm,
    status,
    nearbySpeaker,
    fireDialogue,
    isNearActiveFire,
    unlockAudio: siren.unlock,
    silence: siren.silence,
    dispose,
  };
}
