import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { person } from '../people.js';
import { enhanceCharacterMaterial } from '../character-lighting.js';
import { isBarNightHour } from '../bar-crowds.js';

// West Wood Apartments / S Chauncey Ave parking lot football & beer-die hangout
// Football circle sits toward S Chauncey Ave on the east side of the open asphalt lot;
// Purdue beer-die table sits toward the 210 W Wood St building on the west side of the lot.
export const FOOTBALL_LOT_CENTER = [519.2, 692.2];
export const DIE_TABLE_CENTER = [504.4, 693.5];
export const HARRYS_MURAL_CENTER = [397.0, 533.2];
export const FOOTBALL_CLEAR_BOX = { minX: 501.0, maxX: 529.0, minZ: 676.0, maxZ: 709.0 };
const HARRYS_SIDEWALK_LIFT = 0.30;

// Nighttime (19:30–03:30) Harry's Chocolate Shop Pierce St line positions right under
// the Coca-Cola / "CHOCOLATE SHOP" painted brick mural (wall x = 398.25, z = 530.3..535.4;
// crowd barricade rail x ≈ 395.80 -> safe inside-chute lane x = 396.45..397.55).
// All 15 West Wood football + beer-die friends head here together at night (DJ HAY:EL goes to Where Else?).
const HARRYS_MURAL_SLOTS = {
  Xavier: {
    x: 396.52, z: 529.45, turn: -0.35,
    complaint: 'Whole West Wood crew made the walk over from 210 — line’s moving faster than usual tonight!',
    reply: 'DJ HAY:EL dipped over to Where Else? to spin, we’re grabbing a round at Harry’s first.',
  },
  Ashwin: {
    x: 397.45, z: 529.55, turn: 0.42,
    complaint: 'Left the football in the West Wood lot — nothing beats waiting under the Harry’s mural with the whole squad.',
    reply: 'Catch DJ HAY:EL upstairs at Where Else? after we get our popcorn and Baltimore Zoos!',
  },
  Mark: {
    x: 397.46, z: 530.55, turn: 0.50,
    complaint: 'Still riding high off that 10-1 die clinic with Kirby — first round at Harry’s is on Colin and Karthik.',
    reply: 'Look at the mural, we’re practically at the door already.',
  },
  Kirby: {
    x: 396.54, z: 530.65, turn: -0.48,
    complaint: 'From a 10-1 West Wood die blowout straight into the Harry’s line — elite Purdue night.',
    reply: 'Mark and I are undefeated on the day, now we just gotta clear the bouncer up front.',
  },
  Colin: {
    x: 397.42, z: 531.65, turn: 0.36,
    complaint: 'I owe Mark and Kirby a round after that 10-1 die loss, so naturally we’re posted right under the Chocolate Shop mural.',
    reply: 'Tomorrow afternoon we’re running it back at West Wood — no mercy.',
  },
  Karthik: {
    x: 396.52, z: 531.75, turn: -0.44,
    complaint: 'Iced my catching hand after West Wood die and walked straight over to Harry’s.',
    reply: 'At least the popcorn inside is free once we get past this line.',
  },
  Enzo: {
    x: 397.46, z: 532.75, turn: 0.32,
    complaint: 'Parked the spirals for the night — the whole West Wood lot migrated straight to Harry’s.',
    reply: 'Stand right under the Coca-Cola sign, this is the best spot in the line.',
  },
  Abhiram: {
    x: 396.54, z: 532.85, turn: -0.40,
    complaint: 'Every single person from West Wood football and die is in this line right now.',
    reply: 'Except DJ HAY:EL — he’s already up in the booth at Where Else?.',
  },
  Hayyan: {
    x: 397.42, z: 533.85, turn: 0.45,
    complaint: 'West Wood parking lot is a ghost town after 7:30 — everybody knows we’re under the Harry’s mural.',
    reply: 'Go ugly early, right?',
  },
  Samarth: {
    x: 396.52, z: 533.95, turn: -0.36,
    complaint: 'Tracking wait time per foot under the Chocolate Shop mural — estimate is 12 minutes to the front door.',
    reply: 'Worth it every single time.',
  },
  Rahul: {
    x: 397.45, z: 534.95, turn: 0.38,
    complaint: 'Swapped thermo and wet footballs for the Harry’s line — solid upgrade.',
    reply: 'Once we grab a round here we’re checking out DJ HAY:EL’s set at Where Else?.',
  },
  Shiv: {
    x: 396.54, z: 535.05, turn: -0.42,
    complaint: 'Good thing we got here before the line wrapped all the way down to Red Wok.',
    reply: 'Whole West Wood crew is accounted for — say hi to everyone!',
  },
  Ryan: {
    x: 397.42, z: 536.05, turn: 0.40,
    complaint: 'We cleared out the entire West Wood lot — both the football circle and the die table are right here.',
    reply: 'Still can’t believe Mark and Kirby won 10-1 earlier.',
  },
  Matt: {
    x: 396.52, z: 536.15, turn: -0.45,
    complaint: 'Official West Wood die ref reporting for duty in the Harry’s line.',
    reply: 'No height checks needed here, just waiting on the bouncer.',
  },
  Bobby: {
    x: 396.98, z: 537.10, turn: 0.14,
    complaint: 'Lost five bucks betting against Mark and Kirby at West Wood, now I’m waiting in line at Harry’s.',
    reply: 'Say what’s up to the rest of the West Wood crew right ahead of me under the mural!',
  },
};

export const woodStreetFootballLandmark = [
  'West Wood Football Lot',
  '210 W Wood Street (Marathon)',
  514.0,
  693.5,
  [514.0, 713.5, 0.05],
  'West Wood St. Parking Lot',
  [514.0, 709.0],
  [514.0, 693.5],
];

const CREW = [
  {
    name: 'Xavier',
    x: 511.8, z: 695.5,
    jacket: '#d4b782', skin: '#dcb494', style: 3,
    major: { name: 'Computer Engineering' },
    complaint: 'Nothing beats tossing a few spirals in the West Wood lot after lab.',
    reply: 'Jump in anytime — press F and call for the ball!',
    throwLines: ['Heads up!', 'Going long!', 'Right to you!'],
    catchLines: ['Laser!', 'Clean spiral!', 'Got it!'],
  },
  {
    name: 'Abhiram',
    x: 512.0, z: 688.8,
    jacket: '#2d435c', skin: '#5d3826', style: 0,
    major: { name: 'Computer Science' },
    complaint: 'If one more pass lands on top of a parked Honda Civic we are running laps.',
    reply: 'We got plenty of open asphalt out here — press F to hop in!',
    throwLines: ['Coming your way!', 'Hit the stride!', 'Catch this!'],
    catchLines: ['Money!', 'Nice ball!', 'Locked in!'],
  },
  {
    name: 'Hayyan',
    x: 516.2, z: 685.4,
    jacket: '#3d634a', skin: '#a4704f', style: 2,
    major: { name: 'Electrical Engineering' },
    complaint: 'The Westwood roof eaves are way closer than they look when you overthrow.',
    reply: 'Watch the lamppost and run a slant — press F to join!',
    throwLines: ['Wide open!', 'High arc!', 'Here it comes!'],
    catchLines: ['Smooth!', 'Butter!', 'Easy money!'],
  },
  {
    name: 'Samarth',
    x: 522.6, z: 685.2,
    jacket: '#7c3c47', skin: '#966243', style: 0,
    major: { name: 'Data Science' },
    complaint: 'Tracking completion percentage in this parking lot is a full-time job.',
    reply: 'Your catch streak starts now — press F to jump in!',
    throwLines: ['Right on the numbers!', 'Incoming!', 'Look alive!'],
    catchLines: ['Good ball!', 'On the money!', 'Clean!'],
  },
  {
    name: 'Rahul',
    x: 527.2, z: 687.2,
    jacket: '#4d738b', skin: '#926145', style: 1,
    major: { name: 'Mechanical Engineering' },
    complaint: 'Calculating the Magnus lift on a wet football beats studying thermo.',
    reply: 'Step into the circle and hit F — we will feed you!',
    throwLines: ['Spiral incoming!', 'Go get it!', 'Deep ball!'],
    catchLines: ['Textbook!', 'Nice touch!', 'Secured!'],
  },
  {
    name: 'Ashwin',
    x: 526.6, z: 693.6,
    jacket: '#363c44', skin: '#8e5c3e', style: 0,
    major: { name: 'Computer Engineering' },
    complaint: 'Wait till you see the new West Wood lot — best pickup turf on Chauncey Hill.',
    reply: 'Press F to join the circle and X to rifle it back!',
    throwLines: ['Heads up, coming to you!', 'Hit me back!', 'Right in the breadbasket!'],
    catchLines: ['Let’s go!', 'Dime!', 'Crispy spiral!'],
  },
  {
    name: 'Shiv',
    x: 523.4, z: 699.8,
    jacket: '#9b523c', skin: '#855539', style: 3,
    major: { name: 'Industrial Engineering' },
    complaint: 'Two-hand touch rules apply if anyone steps over the curb into Chauncey.',
    reply: 'Hop in with F — I am always open on the corner route.',
    throwLines: ['Corner route!', 'Here you go!', 'Catch!'],
    catchLines: ['Dime!', 'Hands!', 'Too easy!'],
  },
  {
    name: 'Ryan',
    x: 517.8, z: 701.6,
    jacket: '#cfb991', skin: '#e2be9f', style: 0,
    major: { name: 'Mechanical Engineering' },
    complaint: 'Gave Kirby my spot on Mark’s die team and now they’re up 10-1 — guess I’m sticking to spirals.',
    reply: 'Press F to jump into the football circle — way safer than facing Mark and Kirby over there!',
    throwLines: ['All yours!', 'High arc!', 'Got you!'],
    catchLines: ['Butter!', 'Nice throw!', 'Locked!'],
  },
  {
    name: 'Enzo',
    x: 513.2, z: 700.0,
    jacket: '#52627a', skin: '#e1be9e', style: 0,
    major: { name: 'Mechanical Engineering' },
    complaint: 'Nobody in West Lafayette throws a tighter spiral across this asphalt than our crew.',
    reply: 'Hop in with F — I am cutting across the middle!',
    throwLines: ['Dot incoming!', 'Right to the chest!', 'Send it!'],
    catchLines: ['Snagged it!', 'Clean!', 'Easy catch!'],
  },
  {
    name: 'DJ HAY:EL',
    x: 509.6, z: 691.8,
    jacket: '#cf9e7e', skin: '#cf9e7e', style: 0,
    isDjHayel: true,
    dayOnly: true,
    major: { name: 'Purdue DJ · West Wood' },
    complaint: 'Getting a few spirals and die games in at West Wood before my set at Where Else? tonight.',
    reply: 'Catch me spinning upstairs at Where Else? after 7:30 PM — till then, press F and run a route!',
    throwLines: ['Dropping a dime!', 'Catch the drop!', 'Coming in hot!'],
    catchLines: ['Clean mix!', 'Locked in!', 'Right on beat!'],
  },
];

// Purdue-colored beer-die table crew positioned toward 210 W Wood St
// Team 0 (North end): Kirby & Mark — dominating 10-1!
// Team 1 (South end): Colin & Karthik — fighting to avoid the blowout
const DIE_CREW = [
  {
    name: 'Kirby',
    x: 503.85, z: 691.45,
    jacket: '#cfc5b2', skin: '#e2be9f', style: 4,
    role: 'player', team: 0, side: -1,
    major: { name: 'Aeronautical Engineering' },
    complaint: 'Aero major calculating exact drag and spin — me and Mark are cruising 10-1 on this table.',
    reply: 'Zero drops on our end all afternoon. Literally unfair when Mark and I team up.',
  },
  {
    name: 'Mark',
    x: 504.95, z: 691.45,
    jacket: '#2a2e34', skin: '#ddb696', style: 3,
    role: 'player', team: 0, side: 1,
    major: { name: 'Finance' },
    complaint: 'Up 10-1 with Kirby right now — honestly thinking about calling the mercy rule before we break a sweat.',
    reply: 'Back-to-back plunks off the Old Gold P. Tell Colin and Karthik to grab the next rack!',
  },
  {
    name: 'Colin',
    x: 503.85, z: 695.55,
    jacket: '#2c415c', skin: '#e5c3a6', style: 4,
    role: 'player', team: 1, side: -1,
    major: { name: 'Computer Engineering' },
    complaint: 'Down 10-1 to Mark and Kirby... I swear every single toss they throw clips the cup rim.',
    reply: 'We are NOT getting blown out 11-1 out here — just need ten straight points, easy.',
  },
  {
    name: 'Karthik',
    x: 504.95, z: 695.55,
    jacket: '#335443', skin: '#8d5b3e', style: 0,
    role: 'player', team: 1, side: 1,
    major: { name: 'Computer Science' },
    complaint: 'Mark and Kirby are up 10-1 and haven’t missed a single one-handed catch on defense.',
    reply: 'Look at the chalk score on the table — pure pain. Somebody please ice Kirby’s tossing hand.',
  },
  {
    name: 'Matt',
    x: 502.85, z: 693.50,
    jacket: '#723640', skin: '#dfb899', style: 2,
    role: 'spectator', team: -1, side: -1,
    major: { name: 'Industrial Engineering' },
    complaint: 'Official scorekeeper and height ref: Mark & Kirby 10, Colin & Karthik 1. Absolute clinic.',
    reply: 'I keep checking for low tosses to help Colin out, but Mark and Kirby clear the roof every time!',
  },
  {
    name: 'Bobby',
    x: 506.05, z: 693.50,
    jacket: '#46667c', skin: '#d9b191', style: 1,
    role: 'spectator', team: -1, side: 1,
    major: { name: 'Electrical Engineering' },
    complaint: 'Mark and Kirby are running the West Wood table 10-1 — biggest blowout of the semester.',
    reply: 'I bet five bucks against Mark and Kirby and I am never financially recovering from this.',
  },
];

function makeNameBadge(name, highlighted = false) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);

  const rx = 20;
  ctx.fillStyle = highlighted ? 'rgba(42, 34, 20, 0.92)' : 'rgba(20, 24, 30, 0.80)';
  ctx.strokeStyle = highlighted ? '#e8c474' : 'rgba(218, 205, 178, 0.55)';
  ctx.lineWidth = highlighted ? 4 : 2.5;
  ctx.beginPath();
  ctx.roundRect(14, 10, 228, 44, rx);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = highlighted ? '#f7dfa4' : '#f2ede3';
  ctx.fillText(name, 128, 33);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function mergeGroupMeshes(group, mat, disposables) {
  const meshes = group.children.filter(c => c.isMesh);
  if (meshes.length <= 1) return;
  const parts = [];
  for (const mesh of meshes) {
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    mesh.updateMatrix();
    g.applyMatrix4(mesh.matrix);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.getAttribute('color')) {
      const col = mesh.material?.color || new T.Color(1, 1, 1);
      const count = g.getAttribute('position').count;
      const arr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        arr[i * 3] = col.r;
        arr[i * 3 + 1] = col.g;
        arr[i * 3 + 2] = col.b;
      }
      g.setAttribute('color', new T.BufferAttribute(arr, 3));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    }
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  for (const mesh of meshes) group.remove(mesh);
  const combined = new T.Mesh(merged, mat);
  group.add(combined);
  disposables.push(merged);
}

function compactPerson(avatar, mat, disposables) {
  // Collapse static child meshes inside torso (4 -> 1), and detach arm/leg meshes so they are
  // rendered in shared GPU InstancedMeshes driven by the original shoulder/hip pivot groups (-37 draw calls total!).
  const torso = avatar.model.children.find(c => c.isGroup && c.children.some(ch => ch.isGroup));
  const hips = avatar.model.children.filter(c => c.isGroup && c !== torso);
  const shoulders = torso ? torso.children.filter(c => c.isGroup) : [];
  if (torso) mergeGroupMeshes(torso, mat, disposables);
  const armSample = shoulders[0]?.children.find(c => c.isMesh);
  const legSample = hips[0]?.children.find(c => c.isMesh);
  for (const sh of shoulders) {
    for (const m of sh.children.filter(c => c.isMesh)) sh.remove(m);
  }
  for (const hp of hips) {
    for (const m of hp.children.filter(c => c.isMesh)) hp.remove(m);
  }
  return { hips, shoulders, armGeo: armSample?.geometry, legGeo: legSample?.geometry };
}

function makeDjHayelJerseyTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#c81924');
  g.addColorStop(0.14, '#e0212e');
  g.addColorStop(0.84, '#cc1925');
  g.addColorStop(1, '#ae131e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle athletic mesh vertical stripes + darker side seams (matching bar-lighting.js)
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  for (let x = 13; x < 243; x += 10) ctx.fillRect(x, 0, 3, 242);
  ctx.fillStyle = '#9c101a';
  ctx.fillRect(0, 0, 7, 256);
  ctx.fillRect(249, 0, 7, 256);
  // Ribbed back collar dip
  ctx.fillStyle = '#18191f';
  ctx.beginPath(); ctx.ellipse(128, -2, 54, 21, 0, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(128, -2, 54, 21, 0, 0, Math.PI); ctx.stroke();
  // Crisp bold white athletic jersey print: "DJ HAY:EL"
  ctx.save();
  ctx.translate(128, 76);
  ctx.font = '900 42px "Arial Black", Impact, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#4a060c';
  ctx.strokeText('DJ HAY:EL', 0, 0, 222);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('DJ HAY:EL', 0, 0, 222);
  ctx.restore();
  // Bottom jersey white + dark athletic hem trim
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 238, 256, 8);
  ctx.fillStyle = '#18191f';
  ctx.fillRect(0, 246, 256, 10);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildDjHayelDayAvatar(crewMat, disposables) {
  // Exact same red DJ HAY:EL jersey, backwards snapback cap, skin tone & character build as Where Else? night booth!
  const avatar = person('#cf9e7e', '#cf9e7e', 0);
  const torso = avatar.model.children.find(c => c.isGroup && c.children.some(ch => ch.isGroup));
  const hips = avatar.model.children.filter(c => c.isGroup && c !== torso);
  const shoulders = torso ? torso.children.filter(c => c.isGroup) : [];
  const armSample = shoulders[0]?.children.find(c => c.isMesh);
  const legSample = hips[0]?.children.find(c => c.isMesh);
  for (const sh of shoulders) {
    for (const m of sh.children.filter(c => c.isMesh)) sh.remove(m);
  }
  for (const hp of hips) {
    for (const m of hp.children.filter(c => c.isMesh)) hp.remove(m);
  }
  if (torso) {
    for (const m of torso.children.filter(c => c.isMesh)) torso.remove(m);
  }

  const parts = [];
  const tmpCol = new T.Color();
  const pushGeo = (geo, lx, ly, lz, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.translate(lx, ly, lz);
    const count = g.attributes.position.count;
    const arr = new Float32Array(count * 3);
    tmpCol.set(hex);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = tmpCol.r;
      arr[i * 3 + 1] = tmpCol.g;
      arr[i * 3 + 2] = tmpCol.b;
    }
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    if (!g.attributes.normal) g.computeVertexNormals();
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    }
    parts.push(g);
  };

  const djRed = '#d61d29';
  const djRedSleeve = '#d4202c';
  const skin = '#cf9e7e';
  const capCrown = '#242936';
  const capBrim = '#151821';

  // Dark jeans waistband + vivid red athletic jersey torso (front = +Z, back = -Z)
  pushGeo(new T.BoxGeometry(0.36, 0.14, 0.21), 0, 0.94, 0, '#232934');
  pushGeo(new T.BoxGeometry(0.42, 0.48, 0.22), 0, 1.24, 0, djRed);
  // White + dark ribbed jersey collar & bottom hem trim
  pushGeo(new T.TorusGeometry(0.115, 0.022, 6, 12).rotateX(Math.PI / 2), 0, 1.485, 0.01, '#18191f');
  pushGeo(new T.TorusGeometry(0.122, 0.012, 6, 12).rotateX(Math.PI / 2), 0, 1.472, 0.01, '#ffffff');
  pushGeo(new T.BoxGeometry(0.426, 0.022, 0.226), 0, 1.015, 0, '#ffffff');
  pushGeo(new T.BoxGeometry(0.428, 0.024, 0.228), 0, 0.992, 0, '#18191f');
  // Rounded red short jersey sleeves + crisp white sleeve cuffs framing bare athletic forearms
  for (const side of [-1, 1]) {
    pushGeo(new T.SphereGeometry(0.088, 8, 6).scale(1.0, 0.95, 0.88), side * 0.225, 1.41, 0, djRedSleeve);
    pushGeo(new T.CylinderGeometry(0.078, 0.070, 0.17, 8).rotateZ(side * -0.14), side * 0.245, 1.32, 0, djRedSleeve);
    pushGeo(new T.CylinderGeometry(0.073, 0.073, 0.028, 8).rotateZ(side * -0.14), side * 0.254, 1.235, 0, '#f5f2ec');
  }
  // Neck, sculpted head, dark hair & ears (matching bar-lighting.js)
  pushGeo(new T.CylinderGeometry(0.064, 0.072, 0.12, 8), 0, 1.53, 0.015, skin);
  pushGeo(new T.SphereGeometry(0.136, 12, 10).scale(0.96, 1.04, 0.94), 0, 1.66, 0.02, skin);
  pushGeo(new T.SphereGeometry(0.140, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58).rotateX(-Math.PI * 0.32), 0, 1.655, 0.006, '#1e1917');
  for (const side of [-1, 1]) {
    pushGeo(new T.SphereGeometry(0.034, 7, 6).scale(0.65, 1.15, 0.8), side * 0.134, 1.65, 0.015, '#c49272');
  }
  // Unmistakable backwards baseball snapback cap: crown + band + red top button + flat bill jutting backward (-Z)
  pushGeo(new T.SphereGeometry(0.150, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54).scale(1.02, 0.95, 1.04), 0, 1.715, 0.018, capCrown);
  pushGeo(new T.CylinderGeometry(0.151, 0.151, 0.034, 12), 0, 1.715, 0.018, capBrim);
  pushGeo(new T.SphereGeometry(0.021, 6, 5), 0, 1.855, 0.018, djRed);
  pushGeo(new T.CylinderGeometry(0.132, 0.138, 0.020, 12, 1, false, Math.PI * 0.5, Math.PI).scale(1.05, 1, 1.32).rotateX(0.10), 0, 1.712, -0.072, capBrim);
  pushGeo(new T.CylinderGeometry(0.126, 0.130, 0.012, 12, 1, false, Math.PI * 0.5, Math.PI).scale(1.02, 1, 1.26).rotateX(0.10), 0, 1.698, -0.072, djRed);
  pushGeo(new T.CylinderGeometry(0.135, 0.135, 0.010, 12, 1, true, Math.PI * 0.52, Math.PI * 0.96).scale(1.06, 1, 1.33).rotateX(0.10), 0, 1.706, -0.072, '#e8e4dc');

  const bodyGeo = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  const bodyMesh = new T.Mesh(bodyGeo, crewMat);
  bodyMesh.name = 'DJ HAY:EL daytime body';
  if (torso) torso.add(bodyMesh);
  disposables.push(bodyGeo);

  // Crisp street-readable red "DJ HAY:EL" jersey back plate facing outward (-Z)
  let jerseyTex = null;
  let jerseyMat = null;
  let jerseyGeo = null;
  if (torso) {
    jerseyTex = makeDjHayelJerseyTexture();
    jerseyMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ map: jerseyTex }));
    jerseyGeo = new T.PlaneGeometry(0.41, 0.47);
    jerseyGeo.rotateY(Math.PI);
    jerseyGeo.translate(0, 1.235, -0.114);
    const jerseyMesh = new T.Mesh(jerseyGeo, jerseyMat);
    jerseyMesh.name = 'DJ HAY:EL red jersey back (West Wood)';
    torso.add(jerseyMesh);
    disposables.push(jerseyGeo);
  }

  return {
    avatar,
    hips,
    shoulders,
    armGeo: armSample?.geometry,
    legGeo: legSample?.geometry,
    disposeExtra() {
      jerseyMat?.dispose();
      jerseyTex?.dispose();
    },
  };
}

function buildFootballMesh() {
  const group = new T.Group();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.04 });
  const parts = [];
  const pushPart = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const col = new T.Color(hex);
    const count = g.getAttribute('position').count;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    }
    if (g !== geo) geo.dispose();
    parts.push(g);
  };

  // Stylized prolate spheroid aligned along local +Z so lookAt() points nose along velocity!
  const bodyGeo = new T.SphereGeometry(0.115, 14, 10);
  bodyGeo.scale(0.86, 0.86, 1.52);
  pushPart(bodyGeo, '#6f3a1e');

  // Two crisp white college football end-stripes
  for (const sz of [-0.095, 0.095]) {
    pushPart(new T.TorusGeometry(0.082, 0.011, 6, 16).translate(0, 0, sz), '#f3eee4');
  }

  // White lace spine + 4 cross-stitches along the top (+Y)
  pushPart(new T.BoxGeometry(0.014, 0.012, 0.11).translate(0, 0.098, 0), '#f3eee4');
  for (let i = 0; i < 4; i++) {
    pushPart(new T.BoxGeometry(0.044, 0.012, 0.011).translate(0, 0.098, -0.036 + i * 0.024), '#f3eee4');
  }

  const mergedGeo = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  group.add(new T.Mesh(mergedGeo, mat));

  group.name = 'West Wood parking lot football';
  return {
    group,
    dispose() {
      mergedGeo.dispose();
      mat.dispose();
    },
  };
}

function makePurdueDieTableTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Matte Purdue Black painted plywood base
  ctx.fillStyle = '#15171b';
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle painted plywood grain streaks
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 2;
  for (let x = 14; x < 512; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + ((x * 7) % 9) - 4, 1024);
    ctx.stroke();
  }

  // Outer Old Gold border + crisp white inner pinstripe
  ctx.strokeStyle = '#d4b26a';
  ctx.lineWidth = 22;
  ctx.strokeRect(20, 20, 472, 984);
  ctx.strokeStyle = '#f3eee2';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, 428, 940);

  // Subtle gold end-zone bands
  ctx.fillStyle = 'rgba(207, 185, 145, 0.14)';
  ctx.fillRect(46, 46, 420, 128);
  ctx.fillRect(46, 850, 420, 128);

  // Old Gold center divide line + white half-court accent
  ctx.fillStyle = '#d4b26a';
  ctx.fillRect(32, 502, 448, 20);
  ctx.fillStyle = '#15171b';
  ctx.fillRect(150, 404, 212, 216);

  // Quarter / bounce zone lines
  ctx.strokeStyle = 'rgba(207, 185, 145, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(46, 174); ctx.lineTo(466, 174);
  ctx.moveTo(46, 850); ctx.lineTo(466, 850);
  ctx.stroke();

  // Four white corner cup circles
  ctx.strokeStyle = '#f3eee2';
  ctx.lineWidth = 5;
  for (const [cx, cy] of [[104, 110], [408, 110], [104, 914], [408, 914]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Center medallion & iconic Purdue Old Gold Block "P"
  ctx.fillStyle = '#14161a';
  ctx.strokeStyle = '#d4b26a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 512, 112, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(256, 512);
  ctx.transform(1, 0, -0.14, 1, 0, 0); // subtle athletic italic slant
  ctx.font = '900 176px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#f5f0e6';
  ctx.strokeText('P', 2, 10);
  ctx.fillStyle = '#d6b368';
  ctx.fillText('P', 2, 10);
  ctx.restore();

  // Athletic end-zone lettering + chalked blowout scoreboard (Mark & Kirby 10 - 1 Colin & Karthik)
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e5cc90';
  ctx.fillText('BOILER UP', 256, 218);

  // North half (Mark & Kirby's end) — glowing Old Gold 10-point tally
  ctx.fillStyle = 'rgba(20, 22, 26, 0.85)';
  ctx.strokeStyle = '#e8c474';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(76, 254, 360, 62, 12);
  ctx.fill();
  ctx.stroke();
  ctx.font = '900 26px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#f8df9b';
  ctx.fillText('MARK & KIRBY   10', 256, 286);

  // South half (Colin & Karthik's end) — humble 1-point tally
  ctx.save();
  ctx.translate(256, 806);
  ctx.rotate(Math.PI);
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#e5cc90';
  ctx.fillText('WEST WOOD', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(256, 738);
  ctx.rotate(Math.PI);
  ctx.fillStyle = 'rgba(20, 22, 26, 0.82)';
  ctx.strokeStyle = 'rgba(207, 185, 145, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-180, -31, 360, 62, 12);
  ctx.fill();
  ctx.stroke();
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#cfd5df';
  ctx.fillText('COLIN & KARTHIK   1', 0, 1);
  ctx.restore();

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildPurdueDieTable(world, bodyMat) {
  const group = new T.Group();
  group.name = 'Purdue Beer Die Table';

  const cx = DIE_TABLE_CENTER[0];
  const cz = DIE_TABLE_CENTER[1];
  const baseY = world.ground(cx, cz);
  const tableW = 1.24;
  const tableL = 2.48;
  const topH = 0.78;
  const topY = baseY + topH;

  const parts = [];
  const pushPart = (geo, hex, tx = 0, ty = 0, tz = 0, ry = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (ry) g.rotateY(ry);
    if (tx || ty || tz) g.translate(tx, ty, tz);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const col = new T.Color(hex);
    const count = g.getAttribute('position').count;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    }
    if (g !== geo) geo.dispose();
    parts.push(g);
  };

  // Plywood slab edge & black timber perimeter apron + gold trim strip
  pushPart(new T.BoxGeometry(tableW + 0.04, 0.045, tableL + 0.04), '#17191d', cx, topY - 0.025, cz);
  pushPart(new T.BoxGeometry(tableW + 0.055, 0.016, tableL + 0.055), '#cfb06c', cx, topY - 0.014, cz);
  pushPart(new T.BoxGeometry(tableW - 0.06, 0.09, tableL - 0.06), '#1f2228', cx, topY - 0.085, cz);

  // 4 sturdy corner legs grounded individually to sloped asphalt + side stretchers
  const legOffsets = [
    [-tableW * 0.44, -tableL * 0.44],
    [tableW * 0.44, -tableL * 0.44],
    [-tableW * 0.44, tableL * 0.44],
    [tableW * 0.44, tableL * 0.44],
  ];
  for (const [ox, oz] of legOffsets) {
    const lx = cx + ox;
    const lz = cz + oz;
    const gy = world.ground(lx, lz);
    const legH = Math.max(0.4, (topY - 0.06) - gy);
    pushPart(new T.BoxGeometry(0.068, legH, 0.068), '#1c1f24', lx, gy + legH * 0.5, lz);
  }
  // Horizontal gold-painted lower tie bars at both ends & sides
  pushPart(new T.BoxGeometry(tableW * 0.88, 0.042, 0.042), '#c8a65e', cx, baseY + 0.24, cz - tableL * 0.44);
  pushPart(new T.BoxGeometry(tableW * 0.88, 0.042, 0.042), '#c8a65e', cx, baseY + 0.24, cz + tableL * 0.44);
  pushPart(new T.BoxGeometry(0.042, 0.042, tableL * 0.88), '#23262c', cx - tableW * 0.44, baseY + 0.24, cz);
  pushPart(new T.BoxGeometry(0.042, 0.042, tableL * 0.88), '#23262c', cx + tableW * 0.44, baseY + 0.24, cz);

  // 4 classic Red Solo Cups at the 4 table corners (tapered red body + white rim & top)
  for (const [sx, sz] of [[-0.42, -1.02], [0.42, -1.02], [-0.42, 1.02], [0.42, 1.02]]) {
    const cupX = cx + sx;
    const cupZ = cz + sz;
    pushPart(new T.CylinderGeometry(0.047, 0.032, 0.125, 10), '#c8262b', cupX, topY + 0.064, cupZ);
    pushPart(new T.CylinderGeometry(0.049, 0.046, 0.012, 10), '#f4f0e8', cupX, topY + 0.124, cupZ);
    pushPart(new T.CylinderGeometry(0.042, 0.042, 0.008, 10), '#d9a441', cupX, topY + 0.118, cupZ);
  }

  // Tailgate cooler beside Matt on the west sideline
  const coolX = cx - 1.32;
  const coolZ = cz - 0.92;
  const coolY = world.ground(coolX, coolZ);
  pushPart(new T.BoxGeometry(0.56, 0.34, 0.38), '#bc2c2f', coolX, coolY + 0.17, coolZ, 0.18);
  pushPart(new T.BoxGeometry(0.58, 0.065, 0.40), '#f2eee5', coolX, coolY + 0.365, coolZ, 0.18);
  pushPart(new T.BoxGeometry(0.18, 0.028, 0.04), '#cfd4da', coolX, coolY + 0.28, coolZ + 0.20, 0.18);

  // Two compact Purdue black & Old Gold folding camp chairs tucked clear of all 6 die players
  for (const [chX, chZ, chYaw] of [[cx - 1.55, cz + 1.25, 0.65], [cx + 1.65, cz - 1.35, -2.45]]) {
    const chY = world.ground(chX, chZ);
    pushPart(new T.BoxGeometry(0.50, 0.045, 0.46), '#1d2026', chX, chY + 0.43, chZ, chYaw);
    pushPart(new T.BoxGeometry(0.50, 0.48, 0.05), '#1d2026', chX - Math.sin(chYaw) * 0.22, chY + 0.68, chZ - Math.cos(chYaw) * 0.22, chYaw);
    pushPart(new T.BoxGeometry(0.44, 0.08, 0.056), '#cfb06c', chX - Math.sin(chYaw) * 0.22, chY + 0.84, chZ - Math.cos(chYaw) * 0.22, chYaw);
    for (const lx of [-0.21, 0.21]) {
      for (const lz of [-0.19, 0.19]) {
        const wx = chX + lx * Math.cos(chYaw) + lz * Math.sin(chYaw);
        const wz = chZ - lx * Math.sin(chYaw) + lz * Math.cos(chYaw);
        pushPart(new T.BoxGeometry(0.032, 0.43, 0.032), '#3c4149', wx, chY + 0.215, wz);
      }
    }
  }

  const bodyGeo = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  const bodyMesh = new T.Mesh(bodyGeo, bodyMat);
  group.add(bodyMesh);

  // Top painted Purdue playing surface plane (1 CanvasTexture draw call)
  const topTex = makePurdueDieTableTexture();
  const topMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ map: topTex }));
  const topGeo = new T.PlaneGeometry(tableW, tableL);
  topGeo.rotateX(-Math.PI / 2);
  const topMesh = new T.Mesh(topGeo, topMat);
  topMesh.position.set(cx, topY + 0.002, cz);
  group.add(topMesh);

  // Live animated white die cube with black pips (1 tiny merged mesh)
  const dieParts = [];
  const pushDie = (geo, hex, tx = 0, ty = 0, tz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (tx || ty || tz) g.translate(tx, ty, tz);
    const col = new T.Color(hex);
    const count = g.getAttribute('position').count;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    }
    if (g !== geo) geo.dispose();
    dieParts.push(g);
  };
  const d = 0.056;
  const h = d * 0.5 + 0.002;
  pushDie(new T.BoxGeometry(d, d, d), '#f7f4ec');
  // Black pip dots across faces
  pushDie(new T.BoxGeometry(0.013, 0.004, 0.013), '#181a1f', 0, h, 0);
  for (const [px, pz] of [[-0.014, -0.014], [0.014, 0.014], [-0.014, 0.014], [0.014, -0.014]]) {
    pushDie(new T.BoxGeometry(0.011, 0.004, 0.011), '#181a1f', px, -h, pz);
    pushDie(new T.BoxGeometry(0.004, 0.011, 0.011), '#181a1f', h, px, pz);
    pushDie(new T.BoxGeometry(0.011, 0.011, 0.004), '#181a1f', px, pz, h);
  }
  const dieGeo = mergeGeometries(dieParts, false);
  for (const g of dieParts) g.dispose();
  const dieMesh = new T.Mesh(dieGeo, bodyMat);
  dieMesh.position.set(cx, topY + 0.04, cz);
  group.add(dieMesh);

  return {
    group,
    dieMesh,
    cx,
    cz,
    topY,
    dispose() {
      bodyGeo.dispose();
      topGeo.dispose();
      topMat.dispose();
      topTex?.dispose();
      dieGeo.dispose();
    },
  };
}

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function buildWoodStreetFootball(scene, world) {
  const root = new T.Group();
  root.name = 'West Wood Football Crew';
  scene.add(root);

  const lotX = FOOTBALL_LOT_CENTER[0];
  const lotZ = FOOTBALL_LOT_CENTER[1];
  const football = buildFootballMesh();
  root.add(football.group);

  const crewMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  const limbMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ color: '#ffffff' }));
  const dieTable = buildPurdueDieTable(world, crewMat);
  root.add(dieTable.group);

  const crewGeos = [];
  let sharedArmGeo = null;
  let sharedLegGeo = null;
  const handGeo = new T.IcosahedronGeometry(0.049, 1).translate(0, -0.47, 0.01);

  const buildMember = (spec, idx, faceX, faceZ) => {
    let avatar, rig, disposeExtra = null;
    if (spec.isDjHayel) {
      const dj = buildDjHayelDayAvatar(crewMat, crewGeos);
      avatar = dj.avatar;
      rig = dj;
      disposeExtra = dj.disposeExtra;
    } else {
      avatar = person(spec.jacket, spec.skin, spec.style);
      rig = compactPerson(avatar, crewMat, crewGeos);
    }
    if (!sharedArmGeo && rig.armGeo) sharedArmGeo = rig.armGeo;
    if (!sharedLegGeo && rig.legGeo) sharedLegGeo = rig.legGeo;
    const gy = world.ground(spec.x, spec.z) + 0.22;
    const baseYaw = Math.atan2(faceX - spec.x, faceZ - spec.z);
    avatar.model.position.set(spec.x, gy, spec.z);
    avatar.model.rotation.y = baseYaw;
    root.add(avatar.model);

    const texNormal = makeNameBadge(spec.name, false);
    const texActive = makeNameBadge(spec.name, true);
    const badgeMat = new T.SpriteMaterial({
      map: texNormal,
      transparent: true,
      depthWrite: false,
      depthTest: true,
    });
    const badge = new T.Sprite(badgeMat);
    badge.raycast = () => {};
    badge.scale.set(1.55, 0.39, 1);
    badge.position.set(0, 2.22, 0);
    avatar.model.add(badge);

    const harrysSlot = HARRYS_MURAL_SLOTS[spec.name] || null;
    return {
      idx,
      spec,
      harrysSlot,
      avatar,
      disposeExtra,
      shoulders: rig.shoulders,
      hips: rig.hips,
      badge,
      badgeMat,
      texNormal,
      texActive,
      highlighted: false,
      present: true,
      homeX: spec.x,
      homeZ: spec.z,
      harrysY: harrysSlot ? world.ground(harrysSlot.x, harrysSlot.z) + HARRYS_SIDEWALK_LIFT : gy,
      position: avatar.model.position,
      yaw: baseYaw,
      walkDist: 0,
      throwTimer: 0,
      catchTimer: 0,
      wavePhase: idx * 0.93,
      profile: {
        name: spec.name,
        major: spec.major,
        complaint: spec.complaint,
        reply: spec.reply,
      },
    };
  };

  const members = CREW.map((spec, idx) => buildMember(spec, idx, lotX, lotZ));
  const dieMembers = DIE_CREW.map((spec, idx) => buildMember(spec, members.length + idx, dieTable.cx, dieTable.cz));
  const allMembers = [...members, ...dieMembers];

  // Shared GPU-instanced arms, hands, and legs for all 16 football + beer-die crew members (3 draw calls total!)
  // Swap boundingSphere cleanly between West Wood lot (day) and Harry's Pierce St mural (night 19:30–03:30)
  const lotCenterX = 514.0;
  const lotCenterZ = 693.5;
  const harrysCenterX = HARRYS_MURAL_CENTER[0];
  const harrysCenterZ = HARRYS_MURAL_CENTER[1];
  const lotBound = new T.Sphere(new T.Vector3(lotCenterX, world.ground(lotCenterX, lotCenterZ) + 1.5, lotCenterZ), 26);
  const harrysBound = new T.Sphere(new T.Vector3(harrysCenterX, world.ground(harrysCenterX, harrysCenterZ) + 1.5, harrysCenterZ), 14);
  let lastBoundNight = null;
  let lastProfileNight = null;
  const armInst = new T.InstancedMesh(sharedArmGeo, limbMat, allMembers.length * 2);
  const handInst = new T.InstancedMesh(handGeo, limbMat, allMembers.length * 2);
  const legInst = new T.InstancedMesh(sharedLegGeo, crewMat, allMembers.length * 2);
  const tmpCol = new T.Color();
  for (let i = 0; i < allMembers.length; i++) {
    for (let s = 0; s < 2; s++) {
      armInst.setColorAt(i * 2 + s, tmpCol.set(allMembers[i].spec.jacket));
      handInst.setColorAt(i * 2 + s, tmpCol.set(allMembers[i].spec.skin));
    }
  }
  armInst.instanceColor.needsUpdate = true;
  handInst.instanceColor.needsUpdate = true;
  for (const inst of [armInst, handInst, legInst]) {
    inst.boundingSphere = lotBound.clone();
    inst.frustumCulled = true;
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(inst);
  }

  // Ball state machine:
  // mode = 'held' (holder is member index 0..8 or -1 for player) | 'flight'
  let mode = 'held';
  let holder = 8; // Enzo starts throwing the football!
  let holdTimer = 1.1;
  let lastThrower = -1;
  let throwCount = 0;

  let flightFrom = new T.Vector3();
  let flightTo = new T.Vector3();
  let flightT = 0;
  let flightDur = 1.0;
  let flightArc = 2.6;
  let flightTarget = 0; // 0..7 or -1 (player)
  let flightSpin = 0;

  // Interactive player state
  let joined = false;
  let streak = 0;
  let playerHoldTime = 0;
  let aimTargetIdx = -1;
  let lineSeed = 0;

  // Scratch vectors & zero-scale hide matrix (zero per-frame allocations)
  const _ballPos = new T.Vector3();
  const _ballNext = new T.Vector3();
  const _fwd = new T.Vector3();
  const _toMember = new T.Vector3();
  const _up = new T.Vector3(0, 1, 0);
  const _zeroMat = new T.Matrix4().makeScale(0, 0, 0);

  function isDayOnlyPresent() {
    const hour = world.evening?.clock?.value?.x;
    return typeof hour === 'number' ? !isBarNightHour(hour) : true;
  }

  function pickLine(list) {
    lineSeed = (lineSeed + 1) % 997;
    return list[lineSeed % list.length];
  }

  function handWorldPos(member, out) {
    const sy = Math.sin(member.yaw), cy = Math.cos(member.yaw);
    // Right hand slightly forward & right of body
    return out.set(
      member.position.x + sy * 0.34 - cy * 0.24,
      member.position.y + 1.38,
      member.position.z + cy * 0.34 + sy * 0.24
    );
  }

  function playerHandPos(playerPos, playerYaw, out) {
    // Player forward in main.js is (sin(yaw), -cos(yaw)); right is (cos(yaw), sin(yaw))
    const fx = Math.sin(playerYaw), fz = -Math.cos(playerYaw);
    const rx = Math.cos(playerYaw), rz = Math.sin(playerYaw);
    return out.set(
      playerPos.x + fx * 0.36 + rx * 0.24,
      playerPos.y + 1.38,
      playerPos.z + fz * 0.36 + rz * 0.24
    );
  }

  function launchPass(fromVec, toVec, targetIdx, fromIdx) {
    flightFrom.copy(fromVec);
    flightTo.copy(toVec);
    const dist = Math.max(3.5, Math.hypot(toVec.x - fromVec.x, toVec.z - fromVec.z));
    flightDur = T.MathUtils.clamp(dist / 13.5, 0.58, 1.55);
    flightArc = T.MathUtils.clamp(1.15 + dist * 0.145, 1.4, 4.4);
    flightT = 0;
    flightTarget = targetIdx;
    lastThrower = fromIdx;
    mode = 'flight';
    holder = -2;
    if (fromIdx >= 0) {
      members[fromIdx].throwTimer = 0.55;
    }
  }

  function chooseNextNpcTarget(fromIdx, playerPos, canPassToPlayer) {
    // When the player has joined and is inside the lot, include them frequently!
    if (canPassToPlayer && lastThrower !== -1 && (throwCount % 2 === 0 || Math.hypot(playerPos.x - lotX, playerPos.z - lotZ) < 16)) {
      return -1;
    }
    // Prefer a present teammate across the circle (skip day-only members like DJ HAY:EL at night!)
    const activeIdxs = [];
    for (let i = 0; i < members.length; i++) {
      if (i !== fromIdx && members[i].present) activeIdxs.push(i);
    }
    if (!activeIdxs.length) return 0;
    const step = 2 + ((throwCount * 3 + fromIdx) % Math.max(1, activeIdxs.length - 1));
    return activeIdxs[step % activeIdxs.length];
  }

  function bestAimTarget(playerPos, playerYaw) {
    const fx = Math.sin(playerYaw), fz = -Math.cos(playerYaw);
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      if (!m.present) continue;
      const dx = m.position.x - playerPos.x;
      const dz = m.position.z - playerPos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const dot = (dx * fx + dz * fz) / dist;
      // Blend camera aim alignment heavily with comfortable throwing distance
      const score = dot * 2.4 - Math.abs(dist - 12) * 0.04;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function nearLot(playerPos, radius = 24) {
    const dx = playerPos.x - lotX;
    const dz = playerPos.z - lotZ;
    return dx * dx + dz * dz <= radius * radius;
  }

  function toggleJoin(playerPos, notice) {
    if (!joined) {
      if (!isDayOnlyPresent()) {
        notice?.('Everyone from West Wood is in line under the Harry’s mural right now!');
        return false;
      }
      if (!nearLot(playerPos, 26)) return false;
      joined = true;
      streak = 0;
      // Prompt current holder to look toward the player and toss soon
      if (mode === 'held' && holder >= 0) {
        holdTimer = Math.min(holdTimer, 0.75);
      }
      const names = 'Xavier, Abhiram, Hayyan, Samarth, Rahul, Ashwin, Shiv, Ryan, Enzo & DJ HAY:EL';
      notice?.(`Joined West Wood football catch with ${names}!`);
      return true;
    }
    leave(playerPos, notice, 'Left the West Wood football catch.');
    return true;
  }

  function leave(playerPos, notice, msg = null) {
    if (!joined) return;
    joined = false;
    streak = 0;
    aimTargetIdx = -1;
    // If player was holding or about to catch the football, hand/redirect it smoothly to a friend
    if (mode === 'held' && holder === -1) {
      const target = bestAimTarget(playerPos, 0);
      const from = playerPos.clone().add(new T.Vector3(0, 1.38, 0));
      const to = members[target].position.clone().add(new T.Vector3(0, 1.38, 0));
      launchPass(from, to, target, -1);
    } else if (mode === 'flight' && flightTarget === -1) {
      flightTarget = 5;
      flightTo.copy(members[5].position).setY(members[5].position.y + 1.38);
    }
    if (msg) notice?.(msg);
  }

  function throwFromPlayer(playerPos, playerYaw, notice) {
    if (!joined || mode !== 'held' || holder !== -1) return false;
    const targetIdx = aimTargetIdx >= 0 ? aimTargetIdx : bestAimTarget(playerPos, playerYaw);
    const target = members[targetIdx];
    const from = playerHandPos(playerPos, playerYaw, new T.Vector3());
    const to = target.position.clone().setY(target.position.y + 1.42);
    launchPass(from, to, targetIdx, -1);
    throwCount++;
    notice?.(`You fired a spiral to ${target.spec.name}!`);
    return true;
  }

  function setBadgeHighlight(m, want) {
    if (m.highlighted === want) return;
    m.highlighted = want;
    m.badgeMat.map = want ? m.texActive : m.texNormal;
    m.badgeMat.needsUpdate = true;
  }

  function syncScheduleState(isNight) {
    if (lastBoundNight !== isNight) {
      lastBoundNight = isNight;
      const bound = isNight ? harrysBound : lotBound;
      for (const inst of [armInst, handInst, legInst]) {
        inst.boundingSphere.copy(bound);
      }
    }
    if (lastProfileNight !== isNight) {
      lastProfileNight = isNight;
      for (let i = 0; i < allMembers.length; i++) {
        const m = allMembers[i];
        if (isNight && m.harrysSlot) {
          m.profile.complaint = m.harrysSlot.complaint;
          m.profile.reply = m.harrysSlot.reply;
          m.position.set(m.harrysSlot.x, m.harrysY, m.harrysSlot.z);
          m.yaw = Math.PI + m.harrysSlot.turn;
          m.avatar.model.rotation.y = m.yaw;
        } else {
          m.profile.complaint = m.spec.complaint;
          m.profile.reply = m.spec.reply;
          m.position.set(m.homeX, world.ground(m.homeX, m.homeZ) + 0.22, m.homeZ);
        }
      }
    }
  }

  function update(dt, runtime, cameraPos, playerPos, playerYaw, active, notice) {
    const isNight = !isDayOnlyPresent();
    syncScheduleState(isNight);

    const lotDistSq = (cameraPos.x - lotCenterX) ** 2 + (cameraPos.z - lotCenterZ) ** 2;
    const harrysDistSq = (cameraPos.x - harrysCenterX) ** 2 + (cameraPos.z - harrysCenterZ) ** 2;
    const lotVisible = lotDistSq < 135 * 135;
    const crewDistSq = isNight ? harrysDistSq : lotDistSq;
    const crewVisible = crewDistSq < (isNight ? 120 * 120 : 135 * 135);

    root.visible = lotVisible || crewVisible;
    dieTable.group.visible = lotVisible;
    football.group.visible = lotVisible;
    armInst.visible = crewVisible;
    handInst.visible = crewVisible;
    legInst.visible = crewVisible;

    if (isNight) {
      if (joined) leave(playerPos, active ? notice : null, active ? 'Night fell — the West Wood crew headed to Harry’s!' : null);
      // Park football & die quietly on/by the empty West Wood table at night
      if (lotVisible) {
        football.group.position.set(dieTable.cx + 1.85, world.ground(dieTable.cx + 1.85, dieTable.cz + 0.6) + 0.11, dieTable.cz + 0.6);
        football.group.rotation.set(0.08, 0.72, Math.PI * 0.5);
        dieTable.dieMesh.position.set(dieTable.cx, dieTable.topY + 0.03, dieTable.cz);
        dieTable.dieMesh.rotation.set(0, 0.35, 0);
      }
      if (!crewVisible) {
        for (let i = 0; i < allMembers.length; i++) {
          allMembers[i].avatar.model.visible = false;
          allMembers[i].badge.visible = false;
        }
        return;
      }

      // All 15 West Wood friends (football + die) stand together in line right under Harry's Pierce St mural!
      // DJ HAY:EL stays hidden here because he spins upstairs at Where Else? from 19:30–03:30.
      const showBadges = harrysDistSq < 34 * 34;
      const badgeOpacity = showBadges ? T.MathUtils.clamp(1 - (Math.sqrt(harrysDistSq) - 24) / 10, 0, 1) : 0;
      for (let i = 0; i < allMembers.length; i++) {
        const m = allMembers[i];
        const wantPresent = Boolean(!m.spec.dayOnly && m.harrysSlot);
        m.present = wantPresent;
        m.avatar.model.visible = wantPresent;
        if (!wantPresent) {
          m.badge.visible = false;
          for (let s = 0; s < 2; s++) {
            armInst.setMatrixAt(i * 2 + s, _zeroMat);
            handInst.setMatrixAt(i * 2 + s, _zeroMat);
            legInst.setMatrixAt(i * 2 + s, _zeroMat);
          }
          continue;
        }

        const slot = m.harrysSlot;
        const shiftX = Math.sin(runtime * 0.62 + m.wavePhase) * 0.04;
        const shiftZ = Math.cos(runtime * 0.54 + m.wavePhase * 1.17) * 0.04;
        m.position.set(slot.x + shiftX, m.harrysY, slot.z + shiftZ);

        // Turn gently toward player when they walk right up to say hi, otherwise chat in line facing Harry's door
        const pdx = playerPos.x - m.position.x;
        const pdz = playerPos.z - m.position.z;
        const pDistSq = pdx * pdx + pdz * pdz;
        const nearPlayer = pDistSq < 4.5 * 4.5;
        const targetYaw = nearPlayer
          ? Math.atan2(pdx, pdz)
          : Math.PI + slot.turn + Math.sin(runtime * 0.48 + m.wavePhase) * 0.14;
        m.yaw += angleDiff(m.yaw, targetYaw) * Math.min(1, dt * 5.0);
        m.avatar.model.rotation.y = m.yaw;

        m.avatar.pose(0, false, false, 0, 0, runtime + m.wavePhase);
        // Natural conversational hand gestures while waiting in line under the mural
        const talkWave = Math.sin(runtime * 1.85 + m.wavePhase * 1.7);
        if (nearPlayer) {
          const greet = -1.35 + Math.sin(runtime * 6.5 + i) * 0.18;
          m.avatar.gesture(-0.22, greet, -0.10, 0.24);
        } else if (talkWave > 0.35) {
          const gLift = -0.58 - (talkWave - 0.35) * 0.42;
          m.avatar.gesture(-0.26, gLift, -0.10, 0.16);
        } else {
          m.avatar.gesture(-0.18, -0.22, -0.06, 0.08);
        }

        m.badge.visible = showBadges;
        if (showBadges) {
          m.badge.scale.set(1.10, 0.28, 1);
          m.badge.position.y = slot.x > 397.0 ? 2.50 : 2.16;
          m.badgeMat.opacity = badgeOpacity;
          setBadgeHighlight(m, nearPlayer);
        }

        m.avatar.model.updateMatrixWorld(true);
        for (let s = 0; s < 2; s++) {
          if (m.shoulders[s]) {
            armInst.setMatrixAt(i * 2 + s, m.shoulders[s].matrixWorld);
            handInst.setMatrixAt(i * 2 + s, m.shoulders[s].matrixWorld);
          }
          if (m.hips[s]) {
            legInst.setMatrixAt(i * 2 + s, m.hips[s].matrixWorld);
          }
        }
      }
      armInst.instanceMatrix.needsUpdate = true;
      handInst.instanceMatrix.needsUpdate = true;
      legInst.instanceMatrix.needsUpdate = true;
      return;
    }

    if (!lotVisible) {
      if (joined) leave(playerPos, null);
      for (let i = 0; i < allMembers.length; i++) {
        allMembers[i].avatar.model.visible = false;
        allMembers[i].badge.visible = false;
      }
      return;
    }

    // Daytime (03:30–19:30): All football + beer-die crew + DJ HAY:EL active in the West Wood parking lot!
    const camDistSq = lotDistSq;
    for (let i = 0; i < allMembers.length; i++) {
      allMembers[i].present = true;
      allMembers[i].avatar.model.visible = true;
      allMembers[i].badge.scale.set(1.55, 0.39, 1);
      allMembers[i].badge.position.y = 2.22;
    }

    const playerDistSq = (playerPos.x - lotX) ** 2 + (playerPos.z - lotZ) ** 2;
    // Auto-leave if player leaves the lot area or enters a vehicle/menu
    if (joined && (!active || playerDistSq > 36 * 36)) {
      leave(playerPos, active ? notice : null, active ? 'Stepped out of the West Wood football circle.' : null);
    }

    const canPassToPlayer = joined && active && playerDistSq < 25 * 25;

    // Track current aim target when player is holding the ball
    if (joined && mode === 'held' && holder === -1) {
      aimTargetIdx = bestAimTarget(playerPos, playerYaw);
      playerHoldTime += dt;
    } else {
      aimTargetIdx = -1;
      playerHoldTime = 0;
    }

    // Update football state machine
    if (mode === 'held') {
      if (holder >= 0) {
        const h = members[holder];
        handWorldPos(h, _ballPos);
        football.group.position.copy(_ballPos);
        football.group.rotation.set(0.35, h.yaw, 0.25);

        holdTimer -= dt;
        if (holdTimer <= 0) {
          const nextTarget = chooseNextNpcTarget(holder, playerPos, canPassToPlayer);
          const toVec = nextTarget === -1
            ? new T.Vector3(playerPos.x, playerPos.y + 1.38, playerPos.z)
            : new T.Vector3(members[nextTarget].position.x, members[nextTarget].position.y + 1.42, members[nextTarget].position.z);
          launchPass(_ballPos, toVec, nextTarget, holder);
          throwCount++;
          if (nextTarget === -1) {
            notice?.(`${h.spec.name}: "${pickLine(h.spec.throwLines)}"`);
          }
        }
      } else if (holder === -1) {
        playerHandPos(playerPos, playerYaw, _ballPos);
        football.group.position.copy(_ballPos);
        football.group.rotation.set(0.25, Math.PI - playerYaw, 0.2);
      }
    } else if (mode === 'flight') {
      flightT += dt / flightDur;
      // Gently home onto player if they are running a route while ball is in the air!
      if (flightTarget === -1 && joined && active) {
        flightTo.x = T.MathUtils.lerp(flightTo.x, playerPos.x, Math.min(1, dt * 4.5));
        flightTo.z = T.MathUtils.lerp(flightTo.z, playerPos.z, Math.min(1, dt * 4.5));
        flightTo.y = playerPos.y + 1.38;
      }

      const u = Math.min(1, flightT);
      const uNext = Math.min(1, u + 0.03);
      const arc = 4 * flightArc * u * (1 - u);
      const arcNext = 4 * flightArc * uNext * (1 - uNext);

      _ballPos.lerpVectors(flightFrom, flightTo, u);
      _ballPos.y += arc;
      _ballNext.lerpVectors(flightFrom, flightTo, uNext);
      _ballNext.y += arcNext;

      football.group.position.copy(_ballPos);
      if (_ballNext.distanceToSquared(_ballPos) > 1e-6) {
        football.group.lookAt(_ballNext);
        flightSpin += dt * 19.0;
        football.group.rotateZ(flightSpin);
      }

      if (flightT >= 1) {
        mode = 'held';
        holder = flightTarget;
        if (holder === -1) {
          streak++;
          const fromName = lastThrower >= 0 ? members[lastThrower].spec.name : 'the crew';
          notice?.(`Caught ${fromName}'s pass! Aim at a friend & press X to throw (Streak ${streak})`);
        } else {
          const catcher = members[holder];
          catcher.catchTimer = 0.65;
          holdTimer = 1.15 + ((throwCount * 37) % 10) * 0.11;
          if (lastThrower === -1 && joined) {
            streak++;
            notice?.(`${catcher.spec.name}: "${pickLine(catcher.spec.catchLines)}" (Streak ${streak})`);
          }
        }
      }
    }

    // Animate all crew members & floating name badges
    const showBadges = camDistSq < 34 * 34;
    const badgeOpacity = showBadges ? T.MathUtils.clamp(1 - (Math.sqrt(camDistSq) - 24) / 10, 0, 1) : 0;
    const dieCycleDur = 3.0;
    const diePhasePreview = (runtime % dieCycleDur) / dieCycleDur;

    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      if (!m.present) {
        for (let s = 0; s < 2; s++) {
          armInst.setMatrixAt(i * 2 + s, _zeroMat);
          handInst.setMatrixAt(i * 2 + s, _zeroMat);
          legInst.setMatrixAt(i * 2 + s, _zeroMat);
        }
        continue;
      }
      if (m.throwTimer > 0) m.throwTimer = Math.max(0, m.throwTimer - dt);
      if (m.catchTimer > 0) m.catchTimer = Math.max(0, m.catchTimer - dt);

      // Subtle lively athletic footwork around each person's spot in the parking lot
      const swayX = Math.sin(runtime * 0.95 + m.wavePhase) * 0.52;
      const swayZ = Math.cos(runtime * 0.78 + m.wavePhase * 1.3) * 0.45;
      const tx = m.homeX + swayX;
      const tz = m.homeZ + swayZ;
      const moveStep = Math.hypot(tx - m.position.x, tz - m.position.z);
      m.position.x = tx;
      m.position.z = tz;
      m.position.y = world.ground(tx, tz) + 0.22;
      m.walkDist += moveStep;

      // Turn smoothly toward the football (or glance over to hype the beer-die table for DJ HAY:EL between passes!)
      const isThrowing = m.throwTimer > 0;
      const isIncoming = mode === 'flight' && flightTarget === i;
      const isHolding = mode === 'held' && holder === i;
      const isTarget = aimTargetIdx === i;
      const hypingDie = Boolean(m.spec.isDjHayel && !isHolding && !isIncoming && !isThrowing && !isTarget && diePhasePreview >= 0.62 && diePhasePreview < 0.92);

      let lookX = hypingDie ? dieTable.cx : _ballPos.x;
      let lookZ = hypingDie ? dieTable.cz : _ballPos.z;
      if (isHolding) {
        if (canPassToPlayer && holdTimer < 0.75) {
          lookX = playerPos.x;
          lookZ = playerPos.z;
        } else {
          lookX = lotX;
          lookZ = lotZ;
        }
      }
      const targetYaw = Math.atan2(lookX - m.position.x, lookZ - m.position.z);
      m.yaw += angleDiff(m.yaw, targetYaw) * Math.min(1, dt * 6.5);
      m.avatar.model.rotation.y = m.yaw;

      // Base idle / step pose
      m.avatar.pose(m.walkDist, moveStep > 0.004, false, 0, 0, runtime + m.wavePhase);

      // Expressive football & die-table sideline gestures!
      if (isThrowing) {
        // Overhead quarterback follow-through
        const p = 1 - m.throwTimer / 0.55;
        const swing = p < 0.35 ? T.MathUtils.lerp(-2.55, -0.45, p / 0.35) : T.MathUtils.lerp(-0.45, 0.15, (p - 0.35) / 0.65);
        m.avatar.gesture(-0.45, swing, -0.18, 0.24);
      } else if (isIncoming) {
        // Both hands raised ready to catch the spiral!
        const lift = -1.55 - Math.sin(runtime * 9 + i) * 0.12;
        m.avatar.gesture(lift, lift, -0.26, 0.26);
      } else if (m.catchTimer > 0) {
        // Celebratory catch tuck / fist pump
        m.avatar.gesture(-0.85, -1.15, -0.18, 0.22);
      } else if (isHolding) {
        // Quarterback wind-up when about to pass
        const wind = holdTimer < 0.45 ? T.MathUtils.lerp(-1.05, -2.55, 1 - holdTimer / 0.45) : -1.05;
        m.avatar.gesture(-0.55, wind, -0.14, 0.22);
      } else if (isTarget) {
        // Waving "I'm open!" when the player aims at them!
        const wave = -2.25 + Math.sin(runtime * 11 + i) * 0.28;
        m.avatar.gesture(-0.25, wave, -0.10, 0.34);
      } else if (hypingDie) {
        // DJ HAY:EL hyping a big bounce/snag at the Purdue beer-die table!
        const cheer = -1.45 - Math.sin(runtime * 10 + i) * 0.24;
        m.avatar.gesture(cheer, -0.35, -0.16, 0.18);
      }

      // Update floating name badge visibility & gold highlight
      m.badge.visible = showBadges;
      if (showBadges) {
        m.badgeMat.opacity = badgeOpacity;
        setBadgeHighlight(m, isHolding || isTarget || isIncoming);
      }

      // Sync shared GPU-instanced arm/hand/leg transforms from animated shoulder/hip pivots
      m.avatar.model.updateMatrixWorld(true);
      for (let s = 0; s < 2; s++) {
        if (m.shoulders[s]) {
          armInst.setMatrixAt(i * 2 + s, m.shoulders[s].matrixWorld);
          handInst.setMatrixAt(i * 2 + s, m.shoulders[s].matrixWorld);
        }
        if (m.hips[s]) {
          legInst.setMatrixAt(i * 2 + s, m.hips[s].matrixWorld);
        }
      }
    }

    // Animate Purdue beer-die table toss cycle — Mark & Kirby dominating 10-1!
    // Players at ends: 0=Kirby (N, team 0), 1=Mark (N, team 0), 2=Colin (S, team 1), 3=Karthik (S, team 1); spectators: 4=Matt (W), 5=Bobby (E)
    const dieTurn = Math.floor(runtime / dieCycleDur);
    const diePhase = diePhasePreview; // 0..1
    const tossOrder = [0, 2, 1, 3]; // Kirby -> Colin -> Mark -> Karthik
    const tosserIdx = tossOrder[dieTurn % 4];
    const defenderIdx = tossOrder[(dieTurn + 1) % 4];
    const tosser = dieMembers[tosserIdx];
    const defender = dieMembers[defenderIdx];
    const markKirbyTossing = tosser.spec.team === 0;
    const targetHalfSign = markKirbyTossing ? 1 : -1;
    // Mark & Kirby clip the south cup rim / back corner for points; Colin & Karthik toss cleanly into Mark & Kirby's hands
    const bounceX = markKirbyTossing
      ? dieTable.cx + (tosserIdx === 0 ? -0.40 : 0.40)
      : dieTable.cx + ((dieTurn % 2 === 0 ? 1 : -1) * 0.24);
    const bounceZ = dieTable.cz + targetHalfSign * (markKirbyTossing ? 0.96 : 0.70);

    let dieX = tosser.homeX;
    let dieY = dieTable.topY + 0.55;
    let dieZ = tosser.homeZ;
    if (diePhase < 0.24) {
      // Held in tosser's hand before high underhand release
      const u = diePhase / 0.24;
      dieX = tosser.homeX + tosser.spec.side * 0.16;
      dieZ = tosser.homeZ + (tosser.spec.team === 0 ? 0.28 : -0.28);
      dieY = tosser.position.y + 0.96 + Math.sin(u * Math.PI) * 0.14;
      dieTable.dieMesh.rotation.set(0, runtime * 2, 0);
    } else if (diePhase < 0.68) {
      // High collegiate beer-die arc across the Purdue table!
      const u = (diePhase - 0.24) / 0.44;
      const sx = tosser.homeX + tosser.spec.side * 0.16;
      const sz = tosser.homeZ + (tosser.spec.team === 0 ? 0.28 : -0.28);
      const sy = tosser.position.y + 1.05;
      dieX = T.MathUtils.lerp(sx, bounceX, u);
      dieZ = T.MathUtils.lerp(sz, bounceZ, u);
      dieY = T.MathUtils.lerp(sy, dieTable.topY + (markKirbyTossing ? 0.12 : 0.03), u) + 4 * (markKirbyTossing ? 2.65 : 2.15) * u * (1 - u);
      dieTable.dieMesh.rotation.set(runtime * 13, runtime * 17, runtime * 11);
    } else if (diePhase < 0.88) {
      const u = (diePhase - 0.68) / 0.20;
      if (markKirbyTossing) {
        // Point scored! Die clinks off Colin/Karthik's cup rim & skips past their dive onto the asphalt!
        const missX = bounceX + (tosserIdx === 0 ? -0.45 : 0.45);
        const missZ = dieTable.cz + 2.35;
        const groundY = world.ground(missX, missZ) + 0.03;
        dieX = T.MathUtils.lerp(bounceX, missX, u);
        dieZ = T.MathUtils.lerp(bounceZ, missZ, u);
        dieY = T.MathUtils.lerp(dieTable.topY + 0.12, groundY, u) + 4 * 0.42 * u * (1 - u);
        dieTable.dieMesh.rotation.set(runtime * 18, runtime * 21, runtime * 15);
      } else {
        // Crisp bounce straight into Mark/Kirby's effortless one-handed snag
        const ex = defender.homeX - defender.spec.side * 0.14;
        const ez = defender.homeZ + (defender.spec.team === 0 ? 0.30 : -0.30);
        const ey = defender.position.y + 1.15;
        dieX = T.MathUtils.lerp(bounceX, ex, u);
        dieZ = T.MathUtils.lerp(bounceZ, ez, u);
        dieY = T.MathUtils.lerp(dieTable.topY + 0.03, ey, u) + 4 * 0.52 * u * (1 - u);
        dieTable.dieMesh.rotation.set(runtime * 9, runtime * 12, runtime * 7);
      }
    } else {
      if (markKirbyTossing) {
        // Resting on asphalt behind Colin & Karthik — another point for Mark & Kirby!
        const missX = bounceX + (tosserIdx === 0 ? -0.45 : 0.45);
        const missZ = dieTable.cz + 2.35;
        dieX = missX;
        dieZ = missZ;
        dieY = world.ground(missX, missZ) + 0.03;
        dieTable.dieMesh.rotation.set(0, 0.4, 0);
      } else {
        // Effortlessly locked in by Mark or Kirby
        dieX = defender.homeX - defender.spec.side * 0.14;
        dieZ = defender.homeZ + (defender.spec.team === 0 ? 0.30 : -0.30);
        dieY = defender.position.y + 1.15;
        dieTable.dieMesh.rotation.set(0, runtime, 0);
      }
    }
    dieTable.dieMesh.position.set(dieX, dieY, dieZ);

    for (let j = 0; j < dieMembers.length; j++) {
      const m = dieMembers[j];
      const instIdx = members.length + j;
      const swayX = Math.sin(runtime * 0.85 + m.wavePhase) * 0.14;
      const swayZ = Math.cos(runtime * 0.72 + m.wavePhase * 1.2) * 0.12;
      const tx = m.homeX + swayX;
      const tz = m.homeZ + swayZ;
      const moveStep = Math.hypot(tx - m.position.x, tz - m.position.z);
      m.position.x = tx;
      m.position.z = tz;
      m.position.y = world.ground(tx, tz) + 0.22;
      m.walkDist += moveStep;

      const lookX = diePhase >= 0.24 && diePhase < 0.88 ? dieX : dieTable.cx;
      const lookZ = diePhase >= 0.24 && diePhase < 0.88 ? dieZ : dieTable.cz;
      const targetYaw = Math.atan2(lookX - m.position.x, lookZ - m.position.z);
      m.yaw += angleDiff(m.yaw, targetYaw) * Math.min(1, dt * 6.0);
      m.avatar.model.rotation.y = m.yaw;

      m.avatar.pose(m.walkDist, moveStep > 0.004, false, 0, 0, runtime + m.wavePhase);

      const isTosser = j === tosserIdx;
      const isDefender = j === defenderIdx;
      const isMarkOrKirby = m.spec.team === 0;
      const isColinOrKarthik = m.spec.team === 1;
      if (isTosser && diePhase < 0.38) {
        // Underhand high beer-die toss swing!
        const u = Math.min(1, diePhase / 0.34);
        const swing = u < 0.55 ? T.MathUtils.lerp(0.45, -1.55, u / 0.55) : T.MathUtils.lerp(-1.55, -0.35, (u - 0.55) / 0.45);
        m.avatar.gesture(-0.22, swing, -0.10, 0.14);
      } else if (isMarkOrKirby && markKirbyTossing && diePhase >= 0.68) {
        // BOTH Mark & Kirby celebrate another plunk / point with twin fist-pumps!
        const pump = -2.25 - Math.sin(runtime * 12 + j) * 0.25;
        m.avatar.gesture(pump, pump, -0.28, 0.28);
      } else if (isColinOrKarthik && markKirbyTossing && diePhase >= 0.64) {
        // Colin & Karthik lunge and miss, then drop arms in exasperation
        if (diePhase < 0.84 && isDefender) {
          m.avatar.gesture(-0.35, -1.30, -0.15, 0.34);
        } else {
          m.avatar.gesture(-0.95, -0.95, -0.45, 0.45);
        }
      } else if (isDefender && !markKirbyTossing && diePhase >= 0.58) {
        // Mark or Kirby effortlessly snags Colin/Karthik's toss one-handed & flexes!
        const lift = diePhase < 0.88 ? -1.45 : -1.95;
        m.avatar.gesture(-0.25, lift, -0.14, 0.22);
      } else if (m.spec.role === 'spectator' && diePhase >= 0.68 && diePhase < 0.94) {
        // Matt & Bobby hyping Mark & Kirby's clinic from the sidelines
        const cheer = -1.55 - Math.sin(runtime * 11 + j) * 0.24;
        m.avatar.gesture(cheer, markKirbyTossing ? cheer : -0.35, -0.18, 0.18);
      }

      m.badge.visible = showBadges;
      if (showBadges) {
        m.badgeMat.opacity = badgeOpacity;
        setBadgeHighlight(
          m,
          (isTosser && diePhase < 0.40) ||
          (isMarkOrKirby && markKirbyTossing && diePhase >= 0.68) ||
          (isDefender && !markKirbyTossing && diePhase >= 0.65)
        );
      }

      m.avatar.model.updateMatrixWorld(true);
      for (let s = 0; s < 2; s++) {
        if (m.shoulders[s]) {
          armInst.setMatrixAt(instIdx * 2 + s, m.shoulders[s].matrixWorld);
          handInst.setMatrixAt(instIdx * 2 + s, m.shoulders[s].matrixWorld);
        }
        if (m.hips[s]) {
          legInst.setMatrixAt(instIdx * 2 + s, m.hips[s].matrixWorld);
        }
      }
    }

    armInst.instanceMatrix.needsUpdate = true;
    handInst.instanceMatrix.needsUpdate = true;
    legInst.instanceMatrix.needsUpdate = true;
  }

  function nearby(playerPos, rangeSq = 4.5 * 4.5) {
    const isNight = !isDayOnlyPresent();
    syncScheduleState(isNight);
    let best = null;
    let bestD = rangeSq;
    for (let i = 0; i < allMembers.length; i++) {
      const m = allMembers[i];
      if (isNight && (m.spec.dayOnly || !m.harrysSlot)) continue;
      const dx = playerPos.x - m.position.x;
      const dz = playerPos.z - m.position.z;
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        best = m;
      }
    }
    return best;
  }

  function status(playerPos) {
    if (!isDayOnlyPresent()) {
      return { near: false, joined: false, hasBall: false, targetName: null, streak: 0 };
    }
    const isNear = nearLot(playerPos, 24);
    const hasBall = joined && mode === 'held' && holder === -1;
    const targetName = hasBall && aimTargetIdx >= 0 ? members[aimTargetIdx].spec.name : null;
    return {
      near: isNear,
      joined,
      hasBall,
      targetName,
      streak,
    };
  }

  function dispose() {
    football.dispose();
    dieTable.dispose();
    crewMat.dispose();
    limbMat.dispose();
    handGeo.dispose();
    for (const g of crewGeos) g.dispose();
    for (const m of allMembers) {
      m.avatar.dispose();
      m.disposeExtra?.();
      m.texNormal?.dispose();
      m.texActive?.dispose();
      m.badgeMat.dispose();
    }
    scene.remove(root);
  }

  return { update, toggleJoin, leave, throwFromPlayer, nearby, status, dispose };
}
