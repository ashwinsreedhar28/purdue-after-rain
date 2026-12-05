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
    complaint: 'Lost five bucks betting against Mark and Kirby at West Wood — down to the last quarter of this fifth in the Harry’s line.',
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
    major: { name: 'Computer Engineering' },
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
    major: { name: 'Computer Engineering' },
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
    major: { name: 'Computer Engineering' },
    complaint: 'Two-hand touch rules apply if anyone steps over the curb into Chauncey.',
    reply: 'Hop in with F — I am always open on the corner route.',
    throwLines: ['Corner route!', 'Here you go!', 'Catch!'],
    catchLines: ['Dime!', 'Hands!', 'Too easy!'],
  },
  {
    name: 'Ryan',
    x: 517.8, z: 701.6,
    jacket: '#cfb991', skin: '#e2be9f', style: 0,
    major: { name: 'Accounting and Finance' },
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
    major: { name: 'Aerospace Engineering' },
    complaint: 'Aero major calculating exact drag and spin — me and Mark are cruising 10-1 on this table.',
    reply: 'Zero drops on our end all afternoon. Literally unfair when Mark and I team up.',
  },
  {
    name: 'Mark',
    x: 504.95, z: 691.45,
    jacket: '#2a2e34', skin: '#ddb696', style: 3,
    role: 'player', team: 0, side: 1,
    major: { name: 'Computer Science' },
    complaint: 'Up 10-1 with Kirby right now — honestly thinking about calling the mercy rule before we break a sweat.',
    reply: 'Back-to-back plunks off the Old Gold P. Tell Colin and Karthik to grab the next rack!',
  },
  {
    name: 'Colin',
    x: 503.85, z: 695.55,
    jacket: '#2c415c', skin: '#e5c3a6', style: 4,
    role: 'player', team: 1, side: -1,
    major: { name: 'Accounting and Finance' },
    complaint: 'Down 10-1 to Mark and Kirby... I swear every single toss they throw clips the cup rim.',
    reply: 'We are NOT getting blown out 11-1 out here — just need ten straight points, easy.',
  },
  {
    name: 'Karthik',
    x: 504.95, z: 695.55,
    jacket: '#335443', skin: '#8d5b3e', style: 0,
    role: 'player', team: 1, side: 1,
    major: { name: 'Biomedical Engineering' },
    complaint: 'Mark and Kirby are up 10-1 and haven’t missed a single one-handed catch on defense.',
    reply: 'Look at the chalk score on the table — pure pain. Somebody please ice Kirby’s tossing hand.',
  },
  {
    name: 'Matt',
    x: 502.85, z: 693.50,
    jacket: '#723640', skin: '#dfb899', style: 2,
    role: 'spectator', team: -1, side: -1,
    major: { name: 'Aerospace Engineering' },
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

function drawPurdueDieTable(ctx, northLabel = 'MARK & KIRBY', northScore = 10, southLabel = 'COLIN & KARTHIK', southScore = 1) {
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

  // Athletic end-zone lettering + dynamic chalked scoreboard
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e5cc90';
  ctx.fillText('BOILER UP', 256, 218);

  const northLeading = northScore >= southScore;
  ctx.fillStyle = 'rgba(20, 22, 26, 0.86)';
  ctx.strokeStyle = northLeading ? '#e8c474' : 'rgba(207, 185, 145, 0.55)';
  ctx.lineWidth = northLeading ? 4 : 3;
  ctx.beginPath();
  ctx.roundRect(66, 254, 380, 62, 12);
  ctx.fill();
  ctx.stroke();
  ctx.font = '900 25px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = northLeading ? '#f8df9b' : '#cfd5df';
  ctx.fillText(`${northLabel}   ${northScore}`, 256, 286, 360);

  ctx.save();
  ctx.translate(256, 806);
  ctx.rotate(Math.PI);
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#e5cc90';
  ctx.fillText('WEST WOOD', 0, 0);
  ctx.restore();

  const southLeading = southScore > northScore;
  ctx.save();
  ctx.translate(256, 738);
  ctx.rotate(Math.PI);
  ctx.fillStyle = 'rgba(20, 22, 26, 0.86)';
  ctx.strokeStyle = southLeading ? '#e8c474' : 'rgba(207, 185, 145, 0.55)';
  ctx.lineWidth = southLeading ? 4 : 3;
  ctx.beginPath();
  ctx.roundRect(-190, -31, 380, 62, 12);
  ctx.fill();
  ctx.stroke();
  ctx.font = '900 24px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = southLeading ? '#f8df9b' : '#cfd5df';
  ctx.fillText(`${southLabel}   ${southScore}`, 0, 1, 360);
  ctx.restore();
}

function makePurdueDieTableTexture() {
  if (typeof document === 'undefined') return { tex: null, redraw: () => {} };
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  drawPurdueDieTable(ctx);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  let lastKey = 'MARK & KIRBY|10|COLIN & KARTHIK|1';
  return {
    tex,
    redraw(northLabel, northScore, southLabel, southScore) {
      const key = `${northLabel}|${northScore}|${southLabel}|${southScore}`;
      if (key === lastKey) return;
      lastKey = key;
      drawPurdueDieTable(ctx, northLabel, northScore, southLabel, southScore);
      tex.needsUpdate = true;
    },
  };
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

  // Top painted Purdue playing surface plane (1 CanvasTexture draw call, dynamically redrawn on match score updates)
  const { tex: topTex, redraw: updateScoreboard } = makePurdueDieTableTexture();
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
    updateScoreboard,
    dispose() {
      bodyGeo.dispose();
      topGeo.dispose();
      topMat.dispose();
      topTex?.dispose();
      dieGeo.dispose();
    },
  };
}

// Selectable teammates for playable 2v2 West Wood Beer Die vs. Mark & Kirby
const DIE_TEAMMATE_INFO = {
  Colin: { tag: 'Revenge Mode', tossSkill: 0.62, catchSkill: 0.56 },
  Karthik: { tag: 'Quick Hands', tossSkill: 0.58, catchSkill: 0.68 },
  Matt: { tag: 'Height Ref', tossSkill: 0.66, catchSkill: 0.54 },
  Bobby: { tag: 'Clutch Gambler', tossSkill: 0.64, catchSkill: 0.58 },
  Ashwin: { tag: 'Chauncey Captain', tossSkill: 0.68, catchSkill: 0.66 },
  Enzo: { tag: 'Laser Arc', tossSkill: 0.70, catchSkill: 0.60 },
  Xavier: { tag: 'Pinpoint Toss', tossSkill: 0.65, catchSkill: 0.62 },
  Abhiram: { tag: 'Lockdown Defense', tossSkill: 0.58, catchSkill: 0.70 },
  Hayyan: { tag: 'Sky-High Arc', tossSkill: 0.67, catchSkill: 0.58 },
  Samarth: { tag: 'Analytics Ace', tossSkill: 0.65, catchSkill: 0.63 },
  Rahul: { tag: 'Magnus Spin', tossSkill: 0.66, catchSkill: 0.60 },
  Shiv: { tag: 'Corner Seeker', tossSkill: 0.67, catchSkill: 0.61 },
  Ryan: { tag: 'Former Partner', tossSkill: 0.68, catchSkill: 0.64 },
  'DJ HAY:EL': { tag: 'On-Beat Tosses', tossSkill: 0.69, catchSkill: 0.62 },
};

const DIE_WIN_SCORE = 5;

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function paintGeoColor(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const c = new T.Color(hex);
  const count = g.getAttribute('position').count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new T.BufferAttribute(arr, 3));
  for (const k of Object.keys(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
  }
  return g;
}

function makeJackDanielsLabelTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  // Iconic matte-black Jack Daniel's Old No. 7 square label
  ctx.fillStyle = '#111214';
  ctx.fillRect(0, 0, 128, 128);
  // Crisp double white ornamental border
  ctx.strokeStyle = '#f2ede2';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 116, 116);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(11, 11, 106, 106);
  // Corner filigree dots
  ctx.fillStyle = '#f2ede2';
  for (const [cx, cy] of [[15, 15], [113, 15], [15, 113], [113, 113]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f7f3ea';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText('JACK', 64, 30);
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('DANIEL’S', 64, 49);
  // Signature Old No. 7 cartouche badge
  ctx.strokeStyle = '#e8dfc8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(64, 73, 28, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText('Old No.7', 64, 73.5);
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillStyle = '#ddd4c2';
  ctx.fillText('TENNESSEE', 64, 96);
  ctx.font = '600 9px system-ui, sans-serif';
  ctx.fillText('WHISKEY · 750ML', 64, 108);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildBobbyHarrysNightKit(root, bobby) {
  if (!bobby) {
    return { setVisible() {}, update() {}, dispose() {} };
  }
  const leftShoulder = bobby.shoulders?.[0];
  const rightShoulder = bobby.shoulders?.[1];
  const disposables = [];

  // 1) Left hand: Quarter-full fifth (750mL) of Jack Daniel's Tennessee Whiskey
  const bottleRig = new T.Group();
  bottleRig.name = 'Bobby Jack Daniels Fifth';
  // Gripped naturally around the bottle neck in Bobby's left hand (0, -0.47, 0.01)
  bottleRig.position.set(0.012, -0.472, 0.032);
  bottleRig.rotation.set(0.36, 0.22, 0.08);
  bottleRig.visible = false;
  if (leftShoulder) leftShoulder.add(bottleRig);

  // Opaque bottle details merged into 1 draw call: black screw cap, black/gold neck seal,
  // and quarter-full rich amber whiskey (~25% fill at bottom of the 0.180m square body) + meniscus cap.
  const opaqueParts = [
    // Fluted black plastic cap + gold neck foil ring
    paintGeoColor(new T.CylinderGeometry(0.0175, 0.0175, 0.022, 8).translate(0, 0.068, 0), '#141518'),
    paintGeoColor(new T.CylinderGeometry(0.0172, 0.0178, 0.026, 8).translate(0, 0.044, 0), '#1a1b20'),
    paintGeoColor(new T.CylinderGeometry(0.0176, 0.0176, 0.004, 8).translate(0, 0.030, 0), '#d4b56a'),
    // Quarter-full amber-mahogany Tennessee whiskey inside bottom 25% of square bottle (height 0.045m of 0.180m)
    paintGeoColor(new T.BoxGeometry(0.070, 0.045, 0.070).translate(0, -0.193, 0), '#8f3f0c'),
    // Brighter golden-amber meniscus rim at the 1/4-full waterline so the liquid level pops clearly
    paintGeoColor(new T.BoxGeometry(0.071, 0.005, 0.071).translate(0, -0.169, 0), '#d48224'),
  ];
  const bottleOpaqueGeo = mergeGeometries(opaqueParts, false);
  for (const g of opaqueParts) g.dispose();
  const bottleOpaqueMat = new T.MeshLambertMaterial({ vertexColors: true });
  const bottleOpaqueMesh = new T.Mesh(bottleOpaqueGeo, bottleOpaqueMat);
  bottleOpaqueMesh.raycast = () => {};
  bottleRig.add(bottleOpaqueMesh);
  disposables.push(bottleOpaqueGeo, bottleOpaqueMat);

  // Clear transparent glass fifth shell (square body + tapered 4-sided Jack Daniel's shoulder + neck + thick glass base)
  const glassParts = [
    paintGeoColor(new T.BoxGeometry(0.080, 0.180, 0.080).translate(0, -0.132, 0), '#dce6ea'),
    paintGeoColor(new T.BoxGeometry(0.080, 0.012, 0.080).translate(0, -0.222, 0), '#c5d2d8'),
    paintGeoColor(new T.CylinderGeometry(0.018, 0.0566, 0.046, 4).rotateY(Math.PI * 0.25).translate(0, -0.019, 0), '#dce6ea'),
    paintGeoColor(new T.CylinderGeometry(0.0158, 0.0172, 0.044, 8).translate(0, 0.024, 0), '#dce6ea'),
  ];
  const glassGeo = mergeGeometries(glassParts, false);
  for (const g of glassParts) g.dispose();
  const glassMat = new T.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const glassMesh = new T.Mesh(glassGeo, glassMat);
  glassMesh.renderOrder = 2;
  glassMesh.raycast = () => {};
  bottleRig.add(glassMesh);
  disposables.push(glassGeo, glassMat);

  // Wrap-around black-and-white Jack Daniel's label band positioned cleanly above the 1/4-full amber waterline
  const labelTex = makeJackDanielsLabelTexture();
  const labelGeo = new T.BoxGeometry(0.0825, 0.074, 0.0825).translate(0, -0.114, 0);
  const labelSideMat = new T.MeshLambertMaterial({ map: labelTex, color: '#ffffff' });
  const labelCapMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const labelMesh = new T.Mesh(labelGeo, [
    labelSideMat, labelSideMat, labelCapMat, labelCapMat, labelSideMat, labelSideMat,
  ]);
  labelMesh.raycast = () => {};
  bottleRig.add(labelMesh);
  disposables.push(labelGeo, labelSideMat, labelCapMat);
  if (labelTex) disposables.push(labelTex);

  // 2) Right hand: Lit cigarette (tan filter + crisp white paper + charcoal ash + glowing pulsing ember)
  const cigRig = new T.Group();
  cigRig.name = 'Bobby Harrys Night Cigarette';
  cigRig.position.set(-0.012, -0.472, 0.024);
  cigRig.rotation.set(1.62, 0.18, 0.10);
  cigRig.visible = false;
  if (rightShoulder) rightShoulder.add(cigRig);

  const cigParts = [
    paintGeoColor(new T.CylinderGeometry(0.0085, 0.0085, 0.028, 6).rotateX(Math.PI * 0.5).translate(0, 0, 0.004), '#cfa066'),
    paintGeoColor(new T.CylinderGeometry(0.0082, 0.0082, 0.072, 6).rotateX(Math.PI * 0.5).translate(0, 0, 0.054), '#f2efe7'),
    paintGeoColor(new T.CylinderGeometry(0.0084, 0.0080, 0.014, 6).rotateX(Math.PI * 0.5).translate(0, 0, 0.097), '#52575c'),
  ];
  const cigGeo = mergeGeometries(cigParts, false);
  for (const g of cigParts) g.dispose();
  const cigMat = new T.MeshLambertMaterial({ vertexColors: true });
  const cigMesh = new T.Mesh(cigGeo, cigMat);
  cigMesh.raycast = () => {};
  const emberGeo = new T.IcosahedronGeometry(0.0105, 0);
  const emberMat = new T.MeshBasicMaterial({ color: '#d85424' });
  const emberMesh = new T.Mesh(emberGeo, emberMat);
  emberMesh.position.set(0, 0, 0.108);
  emberMesh.raycast = () => {};
  cigRig.add(cigMesh, emberMesh);
  disposables.push(cigGeo, cigMat, emberGeo, emberMat);

  // 3) Rising cigarette smoke wisps & exhaled plumes (1 InstancedMesh, 7 instances, strictly night-only)
  const smokeGeo = new T.IcosahedronGeometry(1, 1);
  const smokeMat = new T.MeshBasicMaterial({
    color: '#d8dfe4',
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const smokeMesh = new T.InstancedMesh(smokeGeo, smokeMat, 7);
  smokeMesh.frustumCulled = false;
  smokeMesh.visible = false;
  smokeMesh.raycast = () => {};
  smokeMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(smokeMesh);
  disposables.push(smokeGeo, smokeMat);

  const dummy = new T.Object3D();
  const tipPos = new T.Vector3();
  const emberIdle = new T.Color('#b8441e');
  const emberGlow = new T.Color('#ff9d3b');
  const period = 8.4;

  function setVisible(on) {
    bottleRig.visible = on;
    cigRig.visible = on;
    smokeMesh.visible = on;
  }

  function applyPose(runtime, nearPlayer) {
    const cycle = (runtime + 1.8) % period;
    const lift =
      T.MathUtils.smoothstep(cycle, 0.65, 1.40) *
      (1 - T.MathUtils.smoothstep(cycle, 2.25, 3.05));
    const drag =
      T.MathUtils.smoothstep(cycle, 1.25, 1.65) *
      (1 - T.MathUtils.smoothstep(cycle, 2.05, 2.45));
    // Left arm casually holds the quarter-full Jack fifth out at waist/hip height with gentle sway
    const leftX = (nearPlayer ? -0.58 : -0.44) + Math.sin(runtime * 0.92) * 0.08;
    const leftZ = -0.10 + Math.sin(runtime * 0.65) * 0.04;
    // Right arm raises cigarette to mouth for drags, rests comfortably between puffs
    const rightX = T.MathUtils.lerp(-0.62 + Math.sin(runtime * 0.78) * 0.06, -2.02, lift);
    const rightZ = T.MathUtils.lerp(-0.08, -0.42, lift);
    bobby.avatar.gesture(leftX, rightX, leftZ, rightZ);
    emberMat.color.lerpColors(emberIdle, emberGlow, drag);
    emberMesh.scale.setScalar(0.95 + drag * 0.44);
    return cycle;
  }

  function updateSmoke(runtime, cycle) {
    emberMesh.getWorldPosition(tipPos);
    const dirX = Math.sin(bobby.yaw);
    const dirZ = Math.cos(bobby.yaw);
    let inst = 0;
    // 4 continuous thin curling wisps rising from the glowing cigarette tip
    for (let p = 0; p < 4; p++) {
      const age = (runtime * 0.36 + p * 0.25) % 1;
      const driftX = Math.sin(runtime * 1.25 + p * 2.1) * (0.04 + age * 0.14) + age * 0.24;
      const driftZ = Math.cos(runtime * 1.05 + p * 1.7) * (0.04 + age * 0.11) + age * 0.14;
      const fade = Math.sin(age * Math.PI);
      const r = (0.022 + age * 0.095) * (0.45 + 0.55 * fade);
      dummy.position.set(tipPos.x + driftX, tipPos.y + 0.03 + age * 0.92, tipPos.z + driftZ);
      dummy.rotation.set(age * 1.2, runtime * 0.4 + p, 0);
      dummy.scale.set(r, r * 1.25, r);
      dummy.updateMatrix();
      smokeMesh.setMatrixAt(inst++, dummy.matrix);
    }
    // 3 exhaled smoke plume wisps drifting out from Bobby's mouth right after a drag (cycle 2.55..5.6)
    for (let p = 0; p < 3; p++) {
      const exTime = cycle - (2.55 + p * 0.28);
      const exAge = exTime / 2.6;
      if (exAge > 0 && exAge < 1) {
        const fade = Math.sin(exAge * Math.PI);
        const mouthY = bobby.position.y + 1.56;
        const forward = 0.22 + exAge * 0.72;
        const r = (0.045 + exAge * 0.16) * (0.35 + 0.65 * fade);
        dummy.position.set(
          bobby.position.x + dirX * forward + Math.sin(runtime * 1.1 + p) * exAge * 0.18,
          mouthY + exAge * 0.56,
          bobby.position.z + dirZ * forward + Math.cos(runtime * 0.9 + p) * exAge * 0.16
        );
        dummy.rotation.set(exAge * 0.8, runtime * 0.3 + p, 0);
        dummy.scale.set(r, r * 0.92, r);
        dummy.updateMatrix();
        smokeMesh.setMatrixAt(inst++, dummy.matrix);
      } else {
        dummy.position.set(0, -999, 0);
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        smokeMesh.setMatrixAt(inst++, dummy.matrix);
      }
    }
    smokeMesh.instanceMatrix.needsUpdate = true;
  }

  function dispose() {
    if (leftShoulder) leftShoulder.remove(bottleRig);
    if (rightShoulder) rightShoulder.remove(cigRig);
    root.remove(smokeMesh);
    for (const d of disposables) d.dispose();
  }

  return { setVisible, applyPose, updateSmoke, dispose };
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
      inDieMatch: false,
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
  const bobbyMember = dieMembers.find(m => m.spec.name === 'Bobby') || null;
  const bobbyNightKit = buildBobbyHarrysNightKit(root, bobbyMember);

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

  // Interactive Beer Die match state (Player + chosen teammate vs. Mark & Kirby)
  const dieMatch = {
    active: false,
    teammate: null,
    teammateName: 'Colin',
    youScore: 0,
    oppScore: 0,
    turnIdx: 0, // 0=player, 1=kirby, 2=teammate, 3=mark
    phase: 'aim', // 'aim' | 'windup' | 'flight' | 'bounce' | 'result' | 'gameover'
    phaseTime: 0,
    aimPhase: 0,
    meterPos: 0, // aim: -1..1, catch: 0..1
    bounceX: dieTable.cx,
    bounceZ: dieTable.cz,
    startX: dieTable.cx,
    startY: dieTable.topY + 0.5,
    startZ: dieTable.cz,
    endX: dieTable.cx,
    endY: dieTable.topY + 0.5,
    endZ: dieTable.cz,
    arcH: 2.35,
    targetIsPlayer: false,
    outcome: 'miss', // 'sink' | 'plunk' | 'caught' | 'score' | 'miss'
    pointsAwarded: 0,
    playerCaught: false,
    playerWhiffed: false,
    catchWindowOpen: false,
    callout: '',
    winner: null, // 'you' | 'opp' | null
    rngSeed: 17,
  };

  function dieRand() {
    dieMatch.rngSeed = (dieMatch.rngSeed * 1664525 + 1013904223) >>> 0;
    return (dieMatch.rngSeed % 10000) / 10000;
  }

  function dieTurnOwner() {
    return ['player', 'kirby', 'teammate', 'mark'][dieMatch.turnIdx % 4];
  }

  function nearDieTable(playerPos, radius = 10.5) {
    const dx = playerPos.x - dieTable.cx;
    const dz = playerPos.z - dieTable.cz;
    return dx * dx + dz * dz <= radius * radius;
  }

  function dieTeammates() {
    return allMembers
      .filter(m => m.spec.name !== 'Mark' && m.spec.name !== 'Kirby')
      .map(m => {
        const info = DIE_TEAMMATE_INFO[m.spec.name] || { tag: 'West Wood Regular', tossSkill: 0.6, catchSkill: 0.6 };
        return {
          name: m.spec.name,
          major: m.spec.major?.name || 'Purdue',
          tag: info.tag,
        };
      });
  }

  function syncDieTableScoreboard() {
    if (!dieMatch.active) {
      dieTable.updateScoreboard('MARK & KIRBY', 10, 'COLIN & KARTHIK', 1);
    } else {
      const mateShort = dieMatch.teammateName.toUpperCase();
      dieTable.updateScoreboard('MARK & KIRBY', dieMatch.oppScore, `YOU & ${mateShort}`, dieMatch.youScore);
    }
  }

  function setupDieTurn(notice) {
    const owner = dieTurnOwner();
    dieMatch.phaseTime = 0;
    dieMatch.playerCaught = false;
    dieMatch.playerWhiffed = false;
    dieMatch.catchWindowOpen = false;
    dieMatch.pointsAwarded = 0;
    dieMatch.outcome = 'miss';
    dieMatch.targetIsPlayer = false;
    if (owner === 'player') {
      dieMatch.phase = 'aim';
      dieMatch.aimPhase = 0;
      dieMatch.meterPos = 0;
      dieMatch.callout = 'Your toss! Hit X / Space in the gold center to plunk Mark & Kirby’s cups.';
    } else {
      dieMatch.phase = 'windup';
      if (owner === 'teammate') {
        dieMatch.callout = `${dieMatch.teammateName} winds up at Mark & Kirby…`;
      } else {
        const who = owner === 'kirby' ? 'Kirby' : 'Mark';
        const aimAtYou = dieRand() < 0.62;
        dieMatch.targetIsPlayer = aimAtYou;
        dieMatch.callout = aimAtYou
          ? `${who} is tossing at YOUR cup — get ready to snag it [X / Space]!`
          : `${who} is tossing toward ${dieMatch.teammateName}’s side…`;
      }
    }
    if (notice && owner === 'player' && (dieMatch.youScore > 0 || dieMatch.oppScore > 0)) {
      notice(`Your toss! Score: You & ${dieMatch.teammateName} ${dieMatch.youScore} – ${dieMatch.oppScore} Mark & Kirby`);
    }
  }

  function startDieMatch(teammateName, playerPos, notice) {
    if (!isDayOnlyPresent()) {
      notice?.('Everyone from West Wood is in line under the Harry’s mural right now!');
      return { ok: false };
    }
    const chosen = allMembers.find(m => m.spec.name === teammateName && m.spec.name !== 'Mark' && m.spec.name !== 'Kirby')
      || dieMembers[2];
    if (joined) leave(playerPos, null);
    const prevMate = dieMatch.teammate;
    for (const m of allMembers) m.inDieMatch = false;
    if (prevMate && prevMate !== chosen) {
      prevMate.position.set(prevMate.homeX, world.ground(prevMate.homeX, prevMate.homeZ) + 0.22, prevMate.homeZ);
    }
    chosen.inDieMatch = true;
    // Snap chosen teammate to South-Right and displaced south-end players to sidelines on frame 1
    const srX = dieTable.cx + 0.55;
    const srZ = dieTable.cz + 2.05;
    chosen.position.set(srX, world.ground(srX, srZ) + 0.22, srZ);
    chosen.yaw = Math.atan2(dieTable.cx - srX, dieTable.cz - srZ);
    const snapSlots = [
      [dieTable.cx - 2.15, dieTable.cz + 1.15],
      [dieTable.cx + 2.25, dieTable.cz + 1.15],
    ];
    let snapIdx = 0;
    for (const dm of [dieMembers[2], dieMembers[3]]) {
      if (dm === chosen) continue;
      const slot = snapSlots[snapIdx++] || snapSlots[0];
      dm.position.set(slot[0], world.ground(slot[0], slot[1]) + 0.22, slot[1]);
      dm.yaw = Math.atan2(dieTable.cx - slot[0], dieTable.cz - slot[1]);
    }
    // If chosen teammate was holding the football, hand it cleanly to another friend in the circle
    const fbIdx = members.indexOf(chosen);
    if (fbIdx >= 0 && mode === 'held' && holder === fbIdx) {
      holder = members.findIndex((m, idx) => idx !== fbIdx && m.present);
      if (holder < 0) holder = 0;
      holdTimer = 0.8;
    } else if (fbIdx >= 0 && mode === 'flight' && flightTarget === fbIdx) {
      flightTarget = members.findIndex((m, idx) => idx !== fbIdx && m.present);
      if (flightTarget < 0) flightTarget = 0;
    }

    dieMatch.active = true;
    dieMatch.teammate = chosen;
    dieMatch.teammateName = chosen.spec.name;
    dieMatch.youScore = 0;
    dieMatch.oppScore = 0;
    dieMatch.turnIdx = 0;
    dieMatch.winner = null;
    syncDieTableScoreboard();
    setupDieTurn(null);
    notice?.(`Beer Die started! You & ${chosen.spec.name} vs. Mark & Kirby (First to ${DIE_WIN_SCORE}). Your toss!`);
    return {
      ok: true,
      spawnX: dieTable.cx - 0.56,
      spawnZ: dieTable.cz + 2.18,
      spawnYaw: 0.08,
    };
  }

  function leaveDieMatch(notice, silent = false) {
    if (!dieMatch.active) return false;
    dieMatch.active = false;
    dieMatch.winner = null;
    dieMatch.callout = '';
    for (const m of allMembers) m.inDieMatch = false;
    dieMatch.teammate = null;
    syncDieTableScoreboard();
    if (!silent && notice) notice('Left the West Wood Beer Die table.');
    return true;
  }

  function launchDieFromPlayer(playerPos, playerYaw, notice) {
    const absM = Math.abs(dieMatch.meterPos);
    const from = playerHandPos(playerPos, playerYaw, new T.Vector3());
    dieMatch.startX = from.x;
    dieMatch.startY = from.y;
    dieMatch.startZ = from.z;
    const cupSide = dieMatch.meterPos < 0 ? -0.42 : 0.42;
    dieMatch.phase = 'flight';
    dieMatch.phaseTime = 0;

    if (absM <= 0.13) {
      // DEAD-CENTER CUP SINK (+2 pts!)
      dieMatch.outcome = 'sink';
      dieMatch.pointsAwarded = 2;
      dieMatch.bounceX = dieTable.cx + cupSide;
      dieMatch.bounceZ = dieTable.cz - 1.02;
      dieMatch.endX = dieMatch.bounceX;
      dieMatch.endY = dieTable.topY + 0.11;
      dieMatch.endZ = dieMatch.bounceZ;
      dieMatch.arcH = 2.85;
      dieMatch.callout = 'SPLASH!! Dead-center CUP SINK on Mark & Kirby!';
      notice?.('CUP SINK!! +2 points on Mark & Kirby!');
    } else if (absM <= 0.28) {
      // RIM PLUNK (+1 pt!)
      dieMatch.outcome = 'plunk';
      dieMatch.pointsAwarded = 1;
      dieMatch.bounceX = dieTable.cx + cupSide * 0.96;
      dieMatch.bounceZ = dieTable.cz - 0.98;
      dieMatch.endX = dieMatch.bounceX + (cupSide < 0 ? -0.52 : 0.52);
      dieMatch.endZ = dieTable.cz - 2.35;
      dieMatch.endY = world.ground(dieMatch.endX, dieMatch.endZ) + 0.03;
      dieMatch.arcH = 2.65;
      dieMatch.callout = 'CLINK! Rim plunk right past Mark & Kirby!';
    } else if (absM <= 0.58) {
      // Clean high-arc table hit — Mark & Kirby are tough (~56% catch rate!)
      const oppSnag = dieRand() < 0.56;
      dieMatch.bounceX = dieTable.cx + dieMatch.meterPos * 0.72;
      dieMatch.bounceZ = dieTable.cz - 0.65 - dieRand() * 0.34;
      dieMatch.arcH = 2.42;
      if (oppSnag) {
        const catcher = dieMatch.bounceX < dieTable.cx ? dieMembers[0] : dieMembers[1];
        dieMatch.outcome = 'caught';
        dieMatch.pointsAwarded = 0;
        dieMatch.endX = catcher.homeX - catcher.spec.side * 0.12;
        dieMatch.endZ = catcher.homeZ + 0.28;
        dieMatch.endY = catcher.position.y + 1.18;
        dieMatch.callout = `Clean arc — ${catcher.spec.name} dives for the snag…`;
      } else {
        dieMatch.outcome = 'score';
        dieMatch.pointsAwarded = 1;
        dieMatch.endX = dieMatch.bounceX + (dieMatch.bounceX < dieTable.cx ? -0.45 : 0.45);
        dieMatch.endZ = dieTable.cz - 2.32;
        dieMatch.endY = world.ground(dieMatch.endX, dieMatch.endZ) + 0.03;
        dieMatch.callout = 'High bounce right over Mark & Kirby’s reach!';
      }
    } else {
      // Short / wide miss (height check / off-table)
      dieMatch.outcome = 'miss';
      dieMatch.pointsAwarded = 0;
      dieMatch.bounceX = dieTable.cx + (dieMatch.meterPos < 0 ? -0.92 : 0.92);
      dieMatch.bounceZ = dieTable.cz - 0.15;
      dieMatch.endX = dieMatch.bounceX * 1 + (dieMatch.meterPos < 0 ? -0.35 : 0.35);
      dieMatch.endZ = dieTable.cz - 0.85;
      dieMatch.endY = world.ground(dieMatch.endX, dieMatch.endZ) + 0.03;
      dieMatch.arcH = 1.45;
      dieMatch.callout = 'Off the edge! Matt calls "No table!"';
    }
  }

  function launchNpcDieToss(owner, playerPos) {
    const tosser = owner === 'kirby' ? dieMembers[0] : owner === 'mark' ? dieMembers[1] : dieMatch.teammate;
    const isOpp = owner === 'kirby' || owner === 'mark';
    const mateInfo = DIE_TEAMMATE_INFO[dieMatch.teammateName] || { tossSkill: 0.64, catchSkill: 0.62 };
    dieMatch.startX = tosser.position.x + (isOpp ? tosser.spec.side * 0.16 : 0.16);
    dieMatch.startY = tosser.position.y + 1.05;
    dieMatch.startZ = tosser.position.z + (isOpp ? 0.28 : -0.28);
    dieMatch.phase = 'flight';
    dieMatch.phaseTime = 0;

    if (!isOpp) {
      // Chosen teammate tossing at Mark & Kirby!
      const roll = dieRand();
      const cupSide = roll < 0.5 ? -0.42 : 0.42;
      if (roll < mateInfo.tossSkill * 0.22) {
        dieMatch.outcome = 'plunk';
        dieMatch.pointsAwarded = 1;
        dieMatch.bounceX = dieTable.cx + cupSide * 0.95;
        dieMatch.bounceZ = dieTable.cz - 0.98;
        dieMatch.endX = dieMatch.bounceX + (cupSide < 0 ? -0.48 : 0.48);
        dieMatch.endZ = dieTable.cz - 2.35;
        dieMatch.endY = world.ground(dieMatch.endX, dieMatch.endZ) + 0.03;
        dieMatch.arcH = 2.68;
        dieMatch.callout = `${dieMatch.teammateName} fires a beauty right at the cup rim!`;
      } else if (roll < mateInfo.tossSkill) {
        const oppSnag = dieRand() < 0.58;
        dieMatch.bounceX = dieTable.cx + (dieRand() - 0.5) * 0.72;
        dieMatch.bounceZ = dieTable.cz - 0.68 - dieRand() * 0.30;
        dieMatch.arcH = 2.45;
        if (oppSnag) {
          const catcher = dieMatch.bounceX < dieTable.cx ? dieMembers[0] : dieMembers[1];
          dieMatch.outcome = 'caught';
          dieMatch.pointsAwarded = 0;
          dieMatch.endX = catcher.homeX - catcher.spec.side * 0.12;
          dieMatch.endZ = catcher.homeZ + 0.28;
          dieMatch.endY = catcher.position.y + 1.18;
          dieMatch.callout = `${dieMatch.teammateName} hits the table — ${catcher.spec.name} lunges…`;
        } else {
          dieMatch.outcome = 'score';
          dieMatch.pointsAwarded = 1;
          dieMatch.endX = dieMatch.bounceX + (dieMatch.bounceX < dieTable.cx ? -0.42 : 0.42);
          dieMatch.endZ = dieTable.cz - 2.30;
          dieMatch.endY = world.ground(dieMatch.endX, dieMatch.endZ) + 0.03;
          dieMatch.callout = `${dieMatch.teammateName} drops a nasty back-corner bounce!`;
        }
      } else {
        dieMatch.outcome = 'miss';
        dieMatch.pointsAwarded = 0;
        dieMatch.bounceX = dieTable.cx + (cupSide < 0 ? -0.90 : 0.90);
        dieMatch.bounceZ = dieTable.cz - 0.20;
        dieMatch.endX = dieMatch.bounceX + (cupSide < 0 ? -0.35 : 0.35);
        dieMatch.endZ = dieTable.cz - 0.90;
        dieMatch.endY = world.ground(dieMatch.endX, dieMatch.endZ) + 0.03;
        dieMatch.arcH = 1.65;
        dieMatch.callout = `${dieMatch.teammateName} pulls it just wide!`;
      }
      return;
    }

    // Mark or Kirby tossing at South End (You & Teammate)!
    const who = owner === 'kirby' ? 'Kirby' : 'Mark';
    const oppMiss = dieRand() < 0.16; // Mark & Kirby rarely miss!
    if (oppMiss) {
      dieMatch.targetIsPlayer = false;
      dieMatch.outcome = 'miss';
      dieMatch.pointsAwarded = 0;
      dieMatch.bounceX = dieTable.cx + (owner === 'kirby' ? -0.88 : 0.88);
      dieMatch.bounceZ = dieTable.cz + 0.25;
      dieMatch.endX = dieMatch.bounceX + (owner === 'kirby' ? -0.35 : 0.35);
      dieMatch.endZ = dieTable.cz + 0.95;
      dieMatch.endY = world.ground(dieMatch.endX, dieMatch.endZ) + 0.03;
      dieMatch.arcH = 1.70;
      dieMatch.callout = `${who} short-arms it — off the table!`;
    } else if (dieMatch.targetIsPlayer) {
      // Headed straight toward player's south-left cup! Player gets a live catch timing window!
      dieMatch.outcome = 'score'; // defaults to opp score unless player snags it!
      dieMatch.pointsAwarded = 1;
      dieMatch.bounceX = dieTable.cx - 0.36 + (dieRand() - 0.5) * 0.16;
      dieMatch.bounceZ = dieTable.cz + 0.82 + dieRand() * 0.18;
      dieMatch.endX = dieMatch.bounceX - 0.42;
      dieMatch.endZ = dieTable.cz + 2.38;
      dieMatch.endY = world.ground(dieMatch.endX, dieMatch.endZ) + 0.03;
      dieMatch.arcH = 2.62;
      dieMatch.callout = `${who} fires at YOUR cup — press X / Space on the bounce to CATCH!`;
    } else {
      // Headed toward your chosen teammate's side — teammate tries a live defensive snag!
      const mateSnag = dieRand() < mateInfo.catchSkill;
      dieMatch.bounceX = dieTable.cx + 0.36 + (dieRand() - 0.5) * 0.16;
      dieMatch.bounceZ = dieTable.cz + 0.80 + dieRand() * 0.18;
      dieMatch.arcH = 2.55;
      if (mateSnag) {
        dieMatch.outcome = 'caught';
        dieMatch.pointsAwarded = 0;
        dieMatch.endX = dieTable.cx + 0.55;
        dieMatch.endZ = dieTable.cz + 1.80;
        dieMatch.endY = world.ground(dieTable.cx + 0.55, dieTable.cz + 1.80) + 1.38;
        dieMatch.callout = `${who} aims at ${dieMatch.teammateName} — ${dieMatch.teammateName} reaches out!`;
      } else {
        dieMatch.outcome = 'score';
        dieMatch.pointsAwarded = 1;
        dieMatch.endX = dieMatch.bounceX + 0.44;
        dieMatch.endZ = dieTable.cz + 2.38;
        dieMatch.endY = world.ground(dieMatch.endX, dieMatch.endZ) + 0.03;
        dieMatch.callout = `${who} clips the right cup rim past ${dieMatch.teammateName}!`;
      }
    }
  }

  function dieAction(playerPos, playerYaw, notice) {
    if (!dieMatch.active) return { acted: false, type: null };
    if (dieMatch.phase === 'aim' && dieTurnOwner() === 'player') {
      launchDieFromPlayer(playerPos, playerYaw, notice);
      return { acted: true, type: 'toss' };
    }
    if ((dieMatch.phase === 'flight' || dieMatch.phase === 'bounce') && dieMatch.targetIsPlayer && !dieMatch.playerCaught && !dieMatch.playerWhiffed) {
      // Catch window spans late flight through mid bounce (meterPos 0.38..0.90)
      if (dieMatch.meterPos >= 0.38 && dieMatch.meterPos <= 0.92) {
        dieMatch.playerCaught = true;
        dieMatch.outcome = 'caught';
        dieMatch.pointsAwarded = 0;
        const hand = playerHandPos(playerPos, playerYaw, new T.Vector3());
        dieMatch.endX = hand.x;
        dieMatch.endY = hand.y;
        dieMatch.endZ = hand.z;
        dieMatch.callout = 'CLUTCH ONE-HANDED SNAG!! Point saved!';
        notice?.('CLUTCH SNAG!! You robbed Mark & Kirby of a point!');
        return { acted: true, type: 'catch' };
      }
      dieMatch.playerWhiffed = true;
      dieMatch.callout = 'Swung too early! Die skips right past!';
      return { acted: true, type: 'whiff' };
    }
    if (dieMatch.phase === 'gameover') {
      startDieMatch(dieMatch.teammateName, playerPos, notice);
      return { acted: true, type: 'rematch' };
    }
    return { acted: false, type: null };
  }

  function dieStatus(playerPos) {
    const isNight = !isDayOnlyPresent();
    if (isNight) {
      return {
        near: false, active: false, phase: 'idle',
        youScore: 0, oppScore: 0, teammateName: dieMatch.teammateName,
        turnOwner: 'player', turnLabel: '', actionLabel: '', canAct: false,
        meterType: 'none', meterPos: 0, callout: '', winner: null, isNight: true,
      };
    }
    const isNear = nearDieTable(playerPos, 10.5);
    const owner = dieTurnOwner();
    let turnLabel = '';
    let actionLabel = '';
    let canAct = false;
    let meterType = 'none';
    if (dieMatch.active) {
      if (dieMatch.phase === 'gameover') {
        turnLabel = dieMatch.winner === 'you' ? `VICTORY! You & ${dieMatch.teammateName} Win!` : 'Mark & Kirby Keep the Table';
        actionLabel = 'Rematch';
        canAct = true;
      } else if (owner === 'player') {
        turnLabel = 'YOUR TOSS';
        if (dieMatch.phase === 'aim') {
          actionLabel = 'Toss Die';
          canAct = true;
          meterType = 'aim';
        }
      } else if (owner === 'teammate') {
        turnLabel = `${dieMatch.teammateName.toUpperCase()}’S TOSS`;
      } else {
        const who = owner === 'kirby' ? 'KIRBY' : 'MARK';
        turnLabel = dieMatch.targetIsPlayer ? `${who} TOSSING — CATCH!` : `${who}’S TOSS`;
        if (dieMatch.targetIsPlayer && (dieMatch.phase === 'flight' || dieMatch.phase === 'bounce') && !dieMatch.playerCaught && !dieMatch.playerWhiffed) {
          actionLabel = 'CATCH!';
          canAct = true;
          meterType = 'catch';
        }
      }
    }
    return {
      near: isNear,
      active: dieMatch.active,
      phase: dieMatch.phase,
      youScore: dieMatch.youScore,
      oppScore: dieMatch.oppScore,
      winScore: DIE_WIN_SCORE,
      teammateName: dieMatch.teammateName,
      turnOwner: owner,
      turnLabel,
      actionLabel,
      canAct,
      meterType,
      meterPos: dieMatch.meterPos,
      callout: dieMatch.callout,
      winner: dieMatch.winner,
      isNight: false,
    };
  }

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
    // Prefer a present teammate across the circle (skip day-only members & anyone currently playing Beer Die!)
    const activeIdxs = [];
    for (let i = 0; i < members.length; i++) {
      if (i !== fromIdx && members[i].present && !members[i].inDieMatch) activeIdxs.push(i);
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
      if (!m.present || m.inDieMatch) continue;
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
      if (dieMatch.active) leaveDieMatch(null, true);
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
    bobbyNightKit.setVisible(isNight && crewVisible);

    if (isNight) {
      if (joined) leave(playerPos, active ? notice : null, active ? 'Night fell — the West Wood crew headed to Harry’s!' : null);
      if (dieMatch.active) leaveDieMatch(active ? notice : null, !active);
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
        let bobbySmokeCycle = -1;
        if (m === bobbyMember) {
          bobbySmokeCycle = bobbyNightKit.applyPose(runtime, nearPlayer);
        } else {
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
        }

        m.badge.visible = showBadges;
        if (showBadges) {
          m.badge.scale.set(1.10, 0.28, 1);
          m.badge.position.y = slot.x > 397.0 ? 2.50 : 2.16;
          m.badgeMat.opacity = badgeOpacity;
          setBadgeHighlight(m, nearPlayer);
        }

        m.avatar.model.updateMatrixWorld(true);
        if (m === bobbyMember && bobbySmokeCycle >= 0) {
          bobbyNightKit.updateSmoke(runtime, bobbySmokeCycle);
        }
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
      if (dieMatch.active) leaveDieMatch(null, true);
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
      if (m.inDieMatch) continue; // Positioned & animated at the Beer Die table during an active match!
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

    // Animate Purdue beer-die table — either Interactive 2v2 Match vs. Mark & Kirby, or NPC 10-1 clinic!
    const playerDieDistSq = (playerPos.x - dieTable.cx) ** 2 + (playerPos.z - dieTable.cz) ** 2;
    if (dieMatch.active && (!active || playerDieDistSq > 13 * 13)) {
      leaveDieMatch(active ? notice : null, !active);
    }

    if (dieMatch.active) {
      const owner = dieTurnOwner();
      const mate = dieMatch.teammate;
      const flightDurDie = 0.92;
      const bounceDurDie = 0.62;
      const windupDurDie = 0.55;
      const resultDurDie = 1.25;

      dieMatch.phaseTime += dt;
      if (dieMatch.phase === 'aim') {
        dieMatch.aimPhase += dt;
        dieMatch.meterPos = Math.sin(dieMatch.aimPhase * 2.85);
        const hand = playerHandPos(playerPos, playerYaw, _ballPos);
        dieTable.dieMesh.position.set(hand.x, hand.y + 0.04, hand.z);
        dieTable.dieMesh.rotation.set(0, runtime * 2.6, 0);
      } else if (dieMatch.phase === 'windup') {
        const tosser = owner === 'kirby' ? dieMembers[0] : owner === 'mark' ? dieMembers[1] : mate;
        const isOpp = owner === 'kirby' || owner === 'mark';
        const u = Math.min(1, dieMatch.phaseTime / windupDurDie);
        dieTable.dieMesh.position.set(
          tosser.position.x + (isOpp ? tosser.spec.side * 0.16 : 0.16),
          tosser.position.y + 0.96 + Math.sin(u * Math.PI) * 0.14,
          tosser.position.z + (isOpp ? 0.28 : -0.28)
        );
        dieTable.dieMesh.rotation.set(0, runtime * 3, 0);
        if (dieMatch.phaseTime >= windupDurDie) {
          launchNpcDieToss(owner, playerPos);
        }
      } else if (dieMatch.phase === 'flight') {
        const u = Math.min(1, dieMatch.phaseTime / flightDurDie);
        const hitY = dieTable.topY + (dieMatch.outcome === 'sink' || dieMatch.outcome === 'plunk' ? 0.12 : 0.03);
        const dx = T.MathUtils.lerp(dieMatch.startX, dieMatch.bounceX, u);
        const dz = T.MathUtils.lerp(dieMatch.startZ, dieMatch.bounceZ, u);
        const dy = T.MathUtils.lerp(dieMatch.startY, hitY, u) + 4 * dieMatch.arcH * u * (1 - u);
        dieTable.dieMesh.position.set(dx, dy, dz);
        dieTable.dieMesh.rotation.set(runtime * 14, runtime * 18, runtime * 12);
        if (dieMatch.targetIsPlayer) {
          // Catch meter fills from 0 -> 0.52 during flight, then 0.52 -> 1.0 during bounce (sweet spot 0.38..0.92!)
          dieMatch.meterPos = u * 0.52;
        }
        if (dieMatch.phaseTime >= flightDurDie) {
          dieMatch.phase = 'bounce';
          dieMatch.phaseTime = 0;
        }
      } else if (dieMatch.phase === 'bounce') {
        const u = Math.min(1, dieMatch.phaseTime / bounceDurDie);
        const hitY = dieTable.topY + (dieMatch.outcome === 'sink' || dieMatch.outcome === 'plunk' ? 0.12 : 0.03);
        if (dieMatch.playerCaught) {
          const hand = playerHandPos(playerPos, playerYaw, _ballPos);
          dieMatch.endX = hand.x; dieMatch.endY = hand.y; dieMatch.endZ = hand.z;
        }
        const bx = T.MathUtils.lerp(dieMatch.bounceX, dieMatch.endX, u);
        const bz = T.MathUtils.lerp(dieMatch.bounceZ, dieMatch.endZ, u);
        const bArc = dieMatch.outcome === 'sink' ? 0.10 : 0.48;
        const by = T.MathUtils.lerp(hitY, dieMatch.endY, u) + 4 * bArc * u * (1 - u);
        dieTable.dieMesh.position.set(bx, by, bz);
        dieTable.dieMesh.rotation.set(runtime * 11, runtime * 15, runtime * 9);
        if (dieMatch.targetIsPlayer) {
          dieMatch.meterPos = 0.52 + u * 0.48;
        }
        if (dieMatch.phaseTime >= bounceDurDie) {
          // Resolve scoring for this turn!
          const playerTeamTossed = owner === 'player' || owner === 'teammate';
          if (dieMatch.pointsAwarded > 0) {
            if (playerTeamTossed) dieMatch.youScore += dieMatch.pointsAwarded;
            else dieMatch.oppScore += dieMatch.pointsAwarded;
            syncDieTableScoreboard();
          }
          if (dieMatch.outcome === 'caught') {
            if (dieMatch.playerCaught) dieMatch.callout = 'CLUTCH ONE-HANDED SNAG!! Zero points for Mark & Kirby!';
            else if (!playerTeamTossed) dieMatch.callout = `${dieMatch.teammateName} snags it one-handed!! Point saved!`;
            else dieMatch.callout = `${dieMatch.bounceX < dieTable.cx ? 'Kirby' : 'Mark'} snags it one-handed — no point!`;
          } else if (dieMatch.outcome === 'sink') {
            dieMatch.callout = `CUP SINK!! +2 pts! (${dieMatch.youScore} – ${dieMatch.oppScore})`;
          } else if (dieMatch.outcome === 'plunk') {
            dieMatch.callout = `${owner === 'player' ? 'You' : dieMatch.teammateName} plunked the cup! +1 pt (${dieMatch.youScore} – ${dieMatch.oppScore})`;
          } else if (dieMatch.outcome === 'score') {
            if (playerTeamTossed) dieMatch.callout = `Point scored! You & ${dieMatch.teammateName} take +1 (${dieMatch.youScore} – ${dieMatch.oppScore})`;
            else dieMatch.callout = `${owner === 'kirby' ? 'Kirby' : 'Mark'} scores! Mark & Kirby +1 (${dieMatch.youScore} – ${dieMatch.oppScore})`;
          }
          if (dieMatch.youScore >= DIE_WIN_SCORE) {
            dieMatch.phase = 'gameover';
            dieMatch.winner = 'you';
            dieMatch.callout = `UPSET AT WEST WOOD!! You & ${dieMatch.teammateName} beat Mark & Kirby ${dieMatch.youScore}–${dieMatch.oppScore}!`;
            notice?.(dieMatch.callout);
          } else if (dieMatch.oppScore >= DIE_WIN_SCORE) {
            dieMatch.phase = 'gameover';
            dieMatch.winner = 'opp';
            dieMatch.callout = `Mark & Kirby take the table ${dieMatch.oppScore}–${dieMatch.youScore}! Hit Rematch to run it back!`;
            notice?.(dieMatch.callout);
          } else {
            dieMatch.phase = 'result';
            dieMatch.phaseTime = 0;
          }
        }
      } else if (dieMatch.phase === 'result') {
        dieTable.dieMesh.position.set(dieMatch.endX, dieMatch.endY, dieMatch.endZ);
        dieTable.dieMesh.rotation.set(0, 0.35, 0);
        if (dieMatch.phaseTime >= resultDurDie) {
          dieMatch.turnIdx = (dieMatch.turnIdx + 1) % 4;
          setupDieTurn(notice);
        }
      } else if (dieMatch.phase === 'gameover') {
        dieTable.dieMesh.position.set(dieTable.cx, dieTable.topY + 0.03, dieTable.cz);
        dieTable.dieMesh.rotation.set(0, runtime * 1.5, 0);
      }

      // Position & animate Mark, Kirby, your chosen teammate (at South-Right), and spectators cleanly!
      const diePos = dieTable.dieMesh.position;
      const mateFromFootball = members.includes(mate);
      const activeDieGroup = mateFromFootball ? [...dieMembers, mate] : dieMembers;
      const southRightX = dieTable.cx + 0.55;
      const southRightZ = dieTable.cz + 2.05;
      const displacedSlots = [
        [dieTable.cx - 2.15, dieTable.cz + 1.15],
        [dieTable.cx + 2.25, dieTable.cz + 1.15],
      ];
      let displacedCursor = 0;

      for (let k = 0; k < activeDieGroup.length; k++) {
        const m = activeDieGroup[k];
        const instIdx = allMembers.indexOf(m);
        let targetX = m.homeX;
        let targetZ = m.homeZ;
        let roleHere = m.spec.role || 'spectator';

        if (m === mate) {
          targetX = southRightX;
          targetZ = southRightZ;
          roleHere = 'teammate';
        } else if (m === dieMembers[0] || m === dieMembers[1]) {
          roleHere = m === dieMembers[0] ? 'kirby' : 'mark';
        } else if (m === dieMembers[2] || m === dieMembers[3]) {
          // Displaced south player steps cleanly onto sideline spectator spot
          const sl = displacedSlots[displacedCursor++ % displacedSlots.length];
          targetX = sl[0];
          targetZ = sl[1];
          roleHere = 'spectator';
        }

        const swayX = Math.sin(runtime * 0.85 + m.wavePhase) * 0.09;
        const swayZ = Math.cos(runtime * 0.72 + m.wavePhase * 1.2) * 0.08;
        const tx = targetX + swayX;
        const tz = targetZ + swayZ;
        const moveStep = Math.hypot(tx - m.position.x, tz - m.position.z);
        m.position.x = T.MathUtils.lerp(m.position.x, tx, Math.min(1, dt * 8));
        m.position.z = T.MathUtils.lerp(m.position.z, tz, Math.min(1, dt * 8));
        m.position.y = world.ground(m.position.x, m.position.z) + 0.22;
        m.walkDist += Math.min(moveStep, 0.35);

        const lookAtDie = dieMatch.phase === 'flight' || dieMatch.phase === 'bounce';
        const lx = lookAtDie ? diePos.x : dieTable.cx;
        const lz = lookAtDie ? diePos.z : dieTable.cz;
        const targetYaw = Math.atan2(lx - m.position.x, lz - m.position.z);
        m.yaw += angleDiff(m.yaw, targetYaw) * Math.min(1, dt * 7.0);
        m.avatar.model.rotation.y = m.yaw;
        m.avatar.pose(m.walkDist, moveStep > 0.015, false, 0, 0, runtime + m.wavePhase);

        const isOpp = roleHere === 'kirby' || roleHere === 'mark';
        const isMate = roleHere === 'teammate';
        const isTosser = (roleHere === 'kirby' && owner === 'kirby') || (roleHere === 'mark' && owner === 'mark') || (isMate && owner === 'teammate');
        const playerTeamScored = (owner === 'player' || owner === 'teammate') && dieMatch.pointsAwarded > 0;
        const oppTeamScored = (owner === 'kirby' || owner === 'mark') && dieMatch.pointsAwarded > 0;

        if (dieMatch.phase === 'gameover') {
          const won = (dieMatch.winner === 'you' && isMate) || (dieMatch.winner === 'opp' && isOpp);
          if (won) {
            const pump = -2.25 - Math.sin(runtime * 12 + k) * 0.28;
            m.avatar.gesture(pump, pump, -0.28, 0.28);
          } else if (isOpp || isMate) {
            m.avatar.gesture(-0.85, -0.85, -0.42, 0.42);
          } else {
            const cheer = -1.55 - Math.sin(runtime * 10 + k) * 0.24;
            m.avatar.gesture(cheer, cheer, -0.18, 0.18);
          }
        } else if (isTosser && (dieMatch.phase === 'windup' || (dieMatch.phase === 'flight' && dieMatch.phaseTime < 0.25))) {
          const u = Math.min(1, dieMatch.phaseTime / 0.45);
          const swing = u < 0.55 ? T.MathUtils.lerp(0.45, -1.60, u / 0.55) : T.MathUtils.lerp(-1.60, -0.35, (u - 0.55) / 0.45);
          m.avatar.gesture(-0.22, swing, -0.10, 0.14);
        } else if (dieMatch.phase === 'result' && ((isMate && (playerTeamScored || dieMatch.playerCaught)) || (isOpp && oppTeamScored))) {
          const pump = -2.20 - Math.sin(runtime * 12 + k) * 0.25;
          m.avatar.gesture(pump, pump, -0.26, 0.26);
        } else if (dieMatch.phase === 'bounce' && ((isOpp && (owner === 'player' || owner === 'teammate')) || (isMate && !dieMatch.targetIsPlayer && (owner === 'kirby' || owner === 'mark')))) {
          m.avatar.gesture(-0.30, -1.48, -0.16, 0.26);
        } else if (roleHere === 'spectator' && dieMatch.phase === 'result' && dieMatch.pointsAwarded > 0) {
          const cheer = -1.50 - Math.sin(runtime * 11 + k) * 0.22;
          m.avatar.gesture(cheer, -0.35, -0.16, 0.16);
        }

        m.badge.visible = showBadges;
        if (showBadges) {
          m.badgeMat.opacity = badgeOpacity;
          setBadgeHighlight(m, isMate || isTosser);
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
      return;
    }

    // NPC Demo Mode: Purdue beer-die table toss cycle — Mark & Kirby dominating 10-1!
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
    bobbyNightKit.dispose();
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

  return {
    update,
    toggleJoin,
    leave,
    throwFromPlayer,
    nearby,
    status,
    dieTeammates,
    dieStatus,
    startDieMatch,
    dieAction,
    leaveDieMatch,
    dispose,
  };
}
