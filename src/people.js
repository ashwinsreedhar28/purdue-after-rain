import { punchFlag, waveFlag } from './emotes.js';
import { studentProfile } from './majors.js';
import * as T from 'three';
import { enhanceCharacterMaterial } from './character-lighting.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRouter } from './routing.js';

function coloredGeo(source, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = source.index ? source.toNonIndexed() : source;
  if (g !== source) source.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  if (x || y || z) g.translate(x, y, z);
  const c = new T.Color(color);
  const data = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < data.length; i += 3) c.toArray(data, i);
  g.setAttribute('color', new T.BufferAttribute(data, 3));
  return g;
}

function mergePlain(list) {
  const parts = list.map(source => {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    return g;
  });
  const merged = mergeGeometries(parts);
  for (let i = 0; i < parts.length; i++) parts[i].dispose();
  return merged;
}

function mergeColored(parts) {
  const merged = mergeGeometries(parts);
  for (let i = 0; i < parts.length; i++) parts[i].dispose();
  return merged;
}

const detailMaterial = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));

// Shared character geometries (merged per animated segment for minimal draw calls)
const chestGeometry = mergePlain([
  new T.CapsuleGeometry(.193, .28, 3, 8).translate(0, 1.19, 0),
  // Hoodie collar & folded hood accent at the back of the neck
  new T.TorusGeometry(.125, .042, 6, 12).rotateX(Math.PI / 2).translate(0, 1.48, -.01),
  new T.BoxGeometry(.22, .11, .11).rotateX(-.22).translate(0, 1.44, -.15),
]);

const armGeometry = mergePlain([
  new T.CapsuleGeometry(.054, .41, 2, 6).translate(0, -.22, 0),
  new T.CylinderGeometry(.059, .062, .06, 8).translate(0, -.42, 0),
]);

const headGeometry = new T.IcosahedronGeometry(.137, 2);
const handGeometry = new T.IcosahedronGeometry(.049, 1);

function buildLegGeometry(pantsColor, shoeColor, soleColor) {
  return mergeColored([
    coloredGeo(new T.CapsuleGeometry(.071, .55, 2, 6), pantsColor, 0, -.31, 0),
    // Subtle pant cuff
    coloredGeo(new T.CylinderGeometry(.076, .079, .065, 8), pantsColor, 0, -.64, 0),
    // Stylized sneaker upper
    coloredGeo(new T.BoxGeometry(.146, .072, .255), shoeColor, 0, -.752, .058),
    coloredGeo(new T.BoxGeometry(.132, .042, .11), shoeColor, 0, -.722, .02),
    // Crisp sneaker sole
    coloredGeo(new T.BoxGeometry(.152, .028, .265), soleColor, 0, -.796, .058),
  ]);
}

const legGeometries = [
  buildLegGeometry('#27323d', '#24292e', '#ebe7de'),
  buildLegGeometry('#31373d', '#2e3338', '#dfd5c3'),
  buildLegGeometry('#4a463d', '#25282c', '#f0ede6'),
  buildLegGeometry('#252f3e', '#3e332d', '#e8e2d6'),
];

function buildPackGeometry(packColor, trimColor, scarfColor) {
  const parts = [
    coloredGeo(new T.BoxGeometry(.29, .33, .145), packColor, 0, 1.24, -.205),
    // Rounded top flap & front pocket
    coloredGeo(new T.BoxGeometry(.265, .075, .135), trimColor, 0, 1.40, -.202),
    coloredGeo(new T.BoxGeometry(.23, .14, .05), trimColor, 0, 1.17, -.282),
    // Gold/accent zipper strip
    coloredGeo(new T.BoxGeometry(.20, .022, .016), '#d4b782', 0, 1.235, -.306),
    // Shoulder strap hints
    coloredGeo(new T.BoxGeometry(.042, .29, .04), trimColor, -.12, 1.27, .165),
    coloredGeo(new T.BoxGeometry(.042, .29, .04), trimColor, .12, 1.27, .165),
  ];
  if (scarfColor) {
    parts.push(
      coloredGeo(new T.TorusGeometry(.132, .038, 6, 12), scarfColor, 0, 1.50, .01, Math.PI / 2),
      coloredGeo(new T.BoxGeometry(.082, .21, .036), scarfColor, .06, 1.38, .185, 0, 0, -.08),
    );
  }
  return mergeColored(parts);
}

const packGeometries = [
  buildPackGeometry('#262c30', '#384148', null),
  buildPackGeometry('#2d292a', '#48403c', '#c8a664'),
  buildPackGeometry('#25313a', '#394b57', '#8b525c'),
  buildPackGeometry('#33362f', '#4b5046', '#d9d3c5'),
];

function buildHeadAccessory(style) {
  const parts = [
    // Charming stylized dark eyes on the front (+Z) of the face
    coloredGeo(new T.SphereGeometry(.0165, 6, 5), '#17191e', -.047, 1.662, .148),
    coloredGeo(new T.SphereGeometry(.0165, 6, 5), '#17191e', .047, 1.662, .148),
  ];
  if (style === 0) {
    // Sleek low-profile dark hair crown (also sits cleanly under police caps)
    parts.push(
      coloredGeo(new T.SphereGeometry(.141, 10, 7, 0, Math.PI * 2, 0, Math.PI * .56), '#2a2220', 0, 1.662, .015),
      coloredGeo(new T.SphereGeometry(.134, 8, 6, 0, Math.PI * 2, 0, Math.PI * .5), '#2a2220', 0, 1.635, -.022, -.38),
    );
  } else if (style === 1) {
    // Old Gold Purdue knit beanie with charcoal cuff & pom
    parts.push(
      coloredGeo(new T.SphereGeometry(.145, 10, 7, 0, Math.PI * 2, 0, Math.PI * .58), '#c7a259', 0, 1.678, .016, -.12),
      coloredGeo(new T.CylinderGeometry(.142, .146, .052, 12), '#26292e', 0, 1.702, .015, -.12),
      coloredGeo(new T.IcosahedronGeometry(.040, 1), '#dfd4bd', 0, 1.832, -.005),
    );
  } else if (style === 2) {
    // Charcoal & gold knit beanie
    parts.push(
      coloredGeo(new T.SphereGeometry(.144, 10, 7, 0, Math.PI * 2, 0, Math.PI * .58), '#2d333a', 0, 1.678, .016, -.10),
      coloredGeo(new T.CylinderGeometry(.142, .146, .048, 12), '#b8944f', 0, 1.70, .016, -.10),
      coloredGeo(new T.IcosahedronGeometry(.036, 1), '#2d333a', 0, 1.828, -.002),
    );
  } else if (style === 3) {
    // Purdue campus baseball cap
    parts.push(
      coloredGeo(new T.SphereGeometry(.145, 10, 7, 0, Math.PI * 2, 0, Math.PI * .54), '#23282e', 0, 1.672, .018),
      coloredGeo(new T.BoxGeometry(.188, .022, .135), '#c9a45c', 0, 1.716, .135, .08),
      coloredGeo(new T.BoxGeometry(.055, .048, .016), '#d4b782', 0, 1.752, .152),
    );
  } else if (style === 4) {
    // Warm chestnut hair with stylized bangs
    parts.push(
      coloredGeo(new T.SphereGeometry(.144, 10, 7, 0, Math.PI * 2, 0, Math.PI * .60), '#56392c', 0, 1.668, .010),
      coloredGeo(new T.BoxGeometry(.17, .048, .06), '#56392c', 0, 1.735, .112, .22),
      coloredGeo(new T.SphereGeometry(.125, 8, 6), '#56392c', 0, 1.615, -.055),
    );
  } else {
    // Cream/plum knit beanie with warm cuff
    parts.push(
      coloredGeo(new T.SphereGeometry(.144, 10, 7, 0, Math.PI * 2, 0, Math.PI * .58), '#dfd6c7', 0, 1.678, .016, -.12),
      coloredGeo(new T.CylinderGeometry(.142, .146, .048, 12), '#7e4d55', 0, 1.70, .016, -.12),
      coloredGeo(new T.IcosahedronGeometry(.036, 1), '#7e4d55', 0, 1.828, -.004),
    );
  }
  return mergeColored(parts);
}

const headAccessories = [0, 1, 2, 3, 4, 5].map(buildHeadAccessory);

function part(group, geo, mat, x, y, z) {
  const mesh = new T.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

export const jacketColors = ['#d4b782', '#8a5963', '#79949d'];

export function person(jacket, skin = '#ac765b', styleSeed, { backpack = true } = {}) {
  const model = new T.Group();
  const coat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ color: jacket }));
  const tone = enhanceCharacterMaterial(new T.MeshLambertMaterial({ color: skin }));
  const torso = new T.Group();
  model.add(torso);

  const styled = styleSeed !== undefined;
  const seed = styled ? Math.abs(Math.floor(styleSeed)) : 0;
  const headGeo = headAccessories[styled ? seed % headAccessories.length : 0];
  const packGeo = packGeometries[styled ? seed % packGeometries.length : 0];
  const legGeo = legGeometries[styled ? (seed * 3) % legGeometries.length : 0];

  part(torso, chestGeometry, coat, 0, 0, 0);
  part(torso, headGeometry, tone, 0, 1.65, .025);
  part(torso, headGeo, detailMaterial, 0, 0, 0);
  if (backpack) part(torso, packGeo, detailMaterial, 0, 0, 0);

  const pivots = [];
  let low = 0;
  let lastDist = 0;
  let sprintBlend = 0;

  for (const side of [-1, 1]) {
    const hip = new T.Group(), shoulder = new T.Group();
    hip.position.set(side * .105, .88, 0);
    shoulder.position.set(side * .225, 1.39, 0);
    part(hip, legGeo, detailMaterial, 0, 0, 0);
    part(shoulder, armGeometry, coat, 0, 0, 0);
    part(shoulder, handGeometry, tone, 0, -.47, .01);
    model.add(hip);
    torso.add(shoulder);
    pivots.push([hip, shoulder]);
  }

  function height(amount) {
    if (amount === low) return;
    low = amount;
    torso.position.y = -amount * .38;
    torso.position.z = amount * .10;
    for (let i = 0; i < 2; i++) {
      const hip = pivots[i][0];
      hip.position.y = .88 - amount * .31;
      hip.scale.y = 1 - amount * .34;
    }
  }

  function pose(distance, moving, air = false, crouch = 0, action = 0, elapsed = 0) {
    height(crouch);
    const delta = Math.abs(distance - lastDist);
    lastDist = distance;
    const rawSprint = moving && !air && crouch < .2 && delta > .001 && delta < 1
      ? T.MathUtils.clamp((delta - .095) / .095, 0, 1) : 0;
    sprintBlend += (rawSprint - sprintBlend) * .22;

    const strideAmp = (.48 + sprintBlend * .22) - crouch * .18;
    const phase = distance * (4.6 - sprintBlend * .45);
    const stride = moving ? Math.sin(phase) : 0;
    const bob = air ? 0 : moving
      ? Math.abs(stride) * (.032 + sprintBlend * .026) * (1 - crouch * .5)
      : (Number.isFinite(elapsed) ? Math.sin(elapsed * 2.1) * .006 : 0);

    torso.position.y = -crouch * .38 + bob;
    torso.position.z = crouch * .10;
    torso.rotation.x = air ? .18 : moving ? (.045 + sprintBlend * .15) * (1 - crouch * .4) + crouch * .22 : crouch * .24;
    torso.rotation.y = air ? 0 : moving ? -stride * (.09 + sprintBlend * .07) : 0;
    torso.rotation.z = air ? 0 : moving ? stride * .028 : 0;

    for (let i = 0; i < 2; i++) {
      const hip = pivots[i][0], shoulder = pivots[i][1];
      const step = moving ? Math.sin(phase + i * Math.PI) * strideAmp : 0;
      if (air) {
        hip.rotation.x = i === 0 ? -.34 : .28;
        shoulder.rotation.x = i === 0 ? -1.45 : -.78;
        shoulder.rotation.z = i === 0 ? -.18 : .18;
      } else {
        hip.rotation.x = step - crouch * .34;
        shoulder.rotation.x = -step * (.86 + sprintBlend * .24);
        shoulder.rotation.z = moving ? (i === 0 ? -.055 : .055) : (i === 0 ? -.04 : .04);
      }
    }

    const left = pivots[0][1], right = pivots[1][1];
    if (action === punchFlag) {
      const reach = T.MathUtils.smoothstep(elapsed, .03, .15) * (1 - T.MathUtils.smoothstep(elapsed, .21, .43));
      right.rotation.x = T.MathUtils.lerp(right.rotation.x, -1.78, reach);
      right.rotation.z = -.16 * reach;
      left.rotation.x -= reach * .58;
      torso.rotation.y -= reach * .32;
      torso.rotation.x += reach * .12;
    } else if (action === waveFlag) {
      const raised = T.MathUtils.smoothstep(elapsed, 0, .18) * (1 - T.MathUtils.smoothstep(elapsed, .91, 1.18));
      right.rotation.x = -.28 * raised;
      right.rotation.z = raised * (2.52 + Math.sin(elapsed * 26) * .28);
      torso.rotation.z -= raised * .07;
    }
  }

  function ride(distance) {
    height(0);
    const bob = Math.sin(distance * .94) * .035;
    torso.position.y = bob * .55;
    torso.position.z = 0;
    torso.rotation.set(.10, 0, Math.sin(distance * .47) * .025);
    for (let i = 0; i < 2; i++) {
      const hip = pivots[i][0], shoulder = pivots[i][1];
      hip.rotation.x = i === 0 ? .24 : -.22;
      shoulder.rotation.x = -.98 + bob;
      shoulder.rotation.z = i === 0 ? .17 : -.17;
    }
  }

  function gesture(left, right, leftSpread, rightSpread) {
    pivots[0][1].rotation.x = left;
    pivots[1][1].rotation.x = right;
    pivots[0][1].rotation.z = leftSpread;
    pivots[1][1].rotation.z = rightSpread;
  }

  function relaxed() {
    height(0);
    torso.position.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    pivots[0][1].rotation.z = 0;
    pivots[1][1].rotation.z = 0;
  }

  function dispose() {
    coat.dispose();
    tone.dispose();
  }

  return { model, coat, pose, ride, gesture, relaxed, dispose };
}

// --- GPU-Instanced 1,760-Person Dynamic Campus, Dorm/CoRec & Chauncey Crowd System ---

const TOTAL_STUDENTS = 1760;
const HANGOUT_TARGET = 520;
const MAX_VISIBLE = 240;

const TIER_LOW = { radiusSq: 95 * 95, maxVisible: 68 };
const TIER_MED = { radiusSq: 145 * 145, maxVisible: 112 };
const TIER_HIGH = { radiusSq: 185 * 185, maxVisible: 165 };

function tierBudget(tier) {
  if (tier === 0 || tier === 'Low') return TIER_LOW;
  if (tier === 2 || tier === 'High') return TIER_HIGH;
  return TIER_MED;
}

// Pre-parsed collegiate color palettes (zero per-frame hex parsing or T.Color allocations)
const jacketPalette = [
  '#c9a65d', '#3a4048', '#8d565c', '#587185',
  '#4e6e67', '#9e6b4c', '#525f73', '#b29d83',
  '#353b42', '#70586d', '#4c614c', '#b78950',
  '#63757d', '#864c4c', '#45515e', '#c9c0af',
].map(c => new T.Color(c));

const skinPalette = [
  '#d2a486', '#b88668', '#996750', '#744a39', '#dfa98c', '#a6755b',
].map(c => new T.Color(c));

const pantsPalette = [
  '#8c9cb0', '#9e9585', '#7d8590', '#78889e', '#928a7f', '#82888e',
].map(c => new T.Color(c));

const packPalette = [
  '#373f47', '#4b423c', '#374857', '#484f43', '#5c4347', '#6a5b44', '#31363d',
].map(c => new T.Color(c));

const beaniePalette = [
  '#d4b165', '#3c424b', '#e3dac8', '#8f4f59', '#3f5670', '#4d6b58',
].map(c => new T.Color(c));

const umbrellaPalette = [
  '#d6aa4f', '#ab4448', '#42828e', '#39557a',
  '#467358', '#4f5a68', '#7e4f71', '#c7903e', '#d9d2c4',
].map(c => new T.Color(c));

// Role-specific palettes (Professors / Faculty, PUPD & WLPD Police, Facilities & Construction)
const profJacketPalette = [
  '#3e4652', '#5b4e41', '#2c384a', '#64594c',
  '#475348', '#6f5a46', '#383d46', '#56474c',
].map(c => new T.Color(c));

const profPantsPalette = [
  '#4b4f56', '#7a7061', '#3b424d', '#686258', '#52565c',
].map(c => new T.Color(c));

const profSatchelPalette = [
  '#6c462c', '#4a3324', '#825536', '#3c3029',
].map(c => new T.Color(c));

const policeNavyColor = new T.Color('#1c2638');
const policePantsColor = new T.Color('#18202e');
const policeTintColor = new T.Color('#ffffff');

const workerShirtPalette = [
  '#485463', '#5c554c', '#3c4959', '#6b5e50', '#455148',
].map(c => new T.Color(c));

const workerPantsPalette = [
  '#4d5e73', '#635c4e', '#435061', '#5a5347',
].map(c => new T.Color(c));

const workerVestPalette = [
  '#d8eb34', '#f07c24', '#d4e83a', '#e86f20',
].map(c => new T.Color(c));

const PROF_PROFILES = [
  ['Dr. Evelyn Chen', 'Professor · Aeronautics & Astronautics', 'Half my 8:30 lecture in Armstrong is still holding coffee and the other half is debugging lab 4.', 'Come to office hours before Friday — the wind-tunnel data makes way more sense on a whiteboard.'],
  ['Prof. David Kowalski', 'Professor · Electrical & Computer Engineering', 'If the Bell Tower chimes while I am deriving Maxwell’s equations, I lose the room for thirty seconds.', 'Check your ground rail before blaming the oscilloscope, Boiler Up!'],
  ['Dr. Priya Subramanian', 'Professor · Computer Science', 'Office hours were completely empty all week until ninety minutes before the compiler deadline.', 'Start early, test your edge cases, and take a walk by the fountain when you get stuck.'],
  ['Prof. Arthur Vance', 'Professor · Mechanical Engineering', 'My thermo students swear the wind tunnel between Hovde and Beering violates the second law.', 'Keep your units straight and you will survive ME 200 just fine.'],
  ['Dr. Hannah Lindqvist', 'Professor · Physics & Astronomy', 'I left my chalk in PHYS 112 and somehow walked all the way to WALC before noticing.', 'Stop by the Friday colloquium — there are always leftover cookies in the lounge.'],
  ['Prof. Marcus Brooks', 'Professor · Daniels School of Business', 'Every group project meets at PMU or Greyhouse until someone forgets to book a study room.', 'Good presentation deck beats fifty crowded slides every time.'],
  ['Dr. Mei-Ling Zhou', 'Professor · Chemistry', 'Wetherill smells like autumn rain today instead of organic synthesis lab for once.', 'Always label your flasks — future you will thank present you.'],
  ['Prof. Robert Gallagher', 'Professor · Mathematics', 'Calculus exams at Elliott Hall still feel like walking into a concert venue.', 'Review the past exam archive and get some actual sleep tonight.'],
  ['Dr. Nadia Al-Mansoor', 'Professor · Civil Engineering', 'I catch myself grading the concrete curbs on State Street every time I walk to lunch.', 'Good infrastructure is invisible until it rains — enjoy campus!'],
  ['Prof. Samuel Okafor', 'Professor · Agriculture & Biological Eng.', 'The south ag mall is the quietest walk on campus between classes.', 'Swing by Lilly Hall anytime if you want to see the new greenhouse rigs.'],
];

const POLICE_PROFILES = [
  ['Officer Ramirez', 'Purdue Police Dept. (PUPD)', 'Keep your eyes up near the Stadium Mall bike lane — scooters come flying through during passing period.', 'Stay safe out there, and flag us down anytime you need a hand.'],
  ['Sgt. Patel', 'Purdue Police Dept. (PUPD)', 'Pretty smooth patrol from Engineering Mall over to Chauncey so far — knock on wood.', 'Need a Safe Walk escort back to the dorms after dark? Give PUPD a ring anytime.'],
  ['Officer Kowalczyk', 'West Lafayette Police Dept.', 'State Street crosswalks get packed right at the :20 class change — always wait for the walk signal.', 'Have a good one, Boilermaker — watch out for puddles after the rain.'],
  ['Officer Dawson', 'Purdue Police Dept. (PUPD)', 'Checking in along Northwestern and Mackey before the evening crowd rolls in.', 'Lock your bike frame and front wheel to the rack, not just the tire!'],
  ['Officer Morales', 'West Lafayette Police Dept.', 'Cruiser units are rotating through Chauncey and River Road while we cover foot patrol here.', 'Everything’s calm today — enjoy the walk around campus.'],
  ['Officer Bennett', 'Purdue Police Dept. (PUPD)', 'Saw the Boilermaker Special rolling down Grant Street a few minutes ago — always stops traffic.', 'Boiler Up, and stay warm if the wind picks up!'],
];

const WORKER_PROFILES = [
  ['Mike', 'Purdue Facilities & Construction', 'Two seasons in West Lafayette: winter and campus construction season.', 'Watch your step near the cones — dump truck is bringing fresh gravel up Northwestern.'],
  ['Carlos', 'Purdue Grounds & Facilities', 'We just finished resetting those limestone curb blocks before the rain rolled through.', 'Appreciate folks staying on the crosswalks while we haul gear across campus!'],
  ['Tanya', 'Campus Utilities & Construction', 'Every time we open a utility trench near State Street we find pipes older than the Bell Tower.', 'Keep clear of the staging trucks and have a great semester!'],
  ['Greg', 'Purdue Physical Facilities', 'Just wrapping a steam-tunnel inspection over by Hovde — keeps the sidewalks melted in January.', 'Hard hat stays on till five, then I’m grabbing coffee in Chauncey.'],
  ['Darnell', 'West Lafayette Public Works', 'Fresh striping on Northwestern and Grant finally looks sharp — just waiting on the next crane delivery.', 'Watch out for the big orange trucks turning off Stadium Ave!'],
  ['Brenda', 'Purdue Grounds & Maintenance', 'Keeping 5,000 campus trees and every plaza drain clear after rain is a full-time sport.', 'Enjoy the dry sidewalks — took half the morning to clear the leaves!'],
];

function roleProfile(role, idx) {
  if (role === 'professor') {
    const [name, dept, complaint, reply] = PROF_PROFILES[idx % PROF_PROFILES.length];
    return { name, major: { name: dept }, complaint, reply };
  }
  if (role === 'police') {
    const [name, dept, complaint, reply] = POLICE_PROFILES[idx % POLICE_PROFILES.length];
    return { name, major: { name: dept }, complaint, reply };
  }
  if (role === 'worker') {
    const [name, dept, complaint, reply] = WORKER_PROFILES[idx % WORKER_PROFILES.length];
    return { name, major: { name: dept }, complaint, reply };
  }
  return studentProfile(idx);
}

// Module-scoped scratch objects for zero per-frame JS allocations
const _dummy = new T.Object3D();
const _limb = new T.Object3D();
const _rootMat = new T.Matrix4();
const _torsoMat = new T.Matrix4();
const _worldMat = new T.Matrix4();
const _initColor = new T.Color(0xffffff);

let crowdAssets = null;
function getCrowdAssets() {
  if (crowdAssets) return crowdAssets;

  // 1. Torso / hoodie (~60 tris): flat-hem hoodie cylinder + shoulder bevel + collar + folded hood back
  const torsoGeo = mergeColored([
    coloredGeo(new T.CylinderGeometry(.186, .198, .54, 6), '#ffffff', 0, 1.13, 0),
    coloredGeo(new T.CylinderGeometry(.132, .186, .10, 6, 1, true), '#ffffff', 0, 1.45, 0),
    coloredGeo(new T.CylinderGeometry(.125, .138, .06, 6, 1, true), '#e2e2e2', 0, 1.47, -.005),
    coloredGeo(new T.BoxGeometry(.21, .10, .10), '#d4d4d4', 0, 1.43, -.145, -.22),
  ]);

  // 2. Head + hair + eyes (~62 tris), pivoted at neck base (0, 0, 0)
  const headGeo = mergeColored([
    coloredGeo(new T.SphereGeometry(.137, 6, 4), '#ffffff', 0, .11, .005),
    coloredGeo(new T.SphereGeometry(.144, 6, 2, 0, Math.PI * 2, 0, Math.PI * .56), '#352c29', 0, .122, -.005),
    coloredGeo(new T.TetrahedronGeometry(.018, 0), '#15171c', -.046, .122, .135),
    coloredGeo(new T.TetrahedronGeometry(.018, 0), '#15171c', .046, .122, .135),
  ]);

  // 3. Leg (~22 tris each, x2 = 44 tris): pants cylinder overlapping cleanly into torso & flush sneaker
  const legGeo = mergeColored([
    coloredGeo(new T.CylinderGeometry(.076, .058, .88, 5, 1, true), '#6d6d6d', 0, -.34, 0),
    coloredGeo(new T.BoxGeometry(.146, .092, .255), '#464646', 0, -.814, .054),
  ]);

  // 4. Arm (~18 tris each, x2 = 36 tris): jacket sleeve + hand, pivoted at shoulder (0, 0, 0)
  const armGeo = mergeColored([
    coloredGeo(new T.CylinderGeometry(.056, .048, .44, 5, 1, true), '#ffffff', 0, -.23, 0),
    coloredGeo(new T.OctahedronGeometry(.047, 0), '#d6c4b4', 0, -.46, .01),
  ]);

  // 5. Backpack (~24 tris), mounted in torso space
  const packGeo = mergeColored([
    coloredGeo(new T.BoxGeometry(.28, .33, .14), '#ffffff', 0, 1.23, -.20),
    coloredGeo(new T.BoxGeometry(.22, .14, .05), '#787878', 0, 1.16, -.278),
  ]);

  // 6. Knit beanie / cap (~32 tris, selective per-student & snow-boosted), mounted in head space
  const beanieGeo = mergeColored([
    coloredGeo(new T.CylinderGeometry(.092, .148, .105, 6, 1, false), '#ffffff', 0, .195, -.004, -.10),
    coloredGeo(new T.OctahedronGeometry(.034, 0), '#dcdcdc', 0, .265, -.016),
  ]);

  // 7. Rain umbrella (~24 tris, active ONLY during rain), pivoted at handle grip (0, 0, 0)
  const umbrellaGeo = mergeColored([
    coloredGeo(new T.ConeGeometry(.58, .20, 8, 1, false), '#ffffff', 0, .82, 0),
    coloredGeo(new T.CylinderGeometry(.013, .013, .82, 4, 1, true), '#343940', 0, .41, 0),
  ]);

  // 8. Professor leather briefcase/satchel + subtle collared shirt V & silver-gray temples (torso space)
  const profGearGeo = mergeColored([
    // Leather briefcase carried at left side
    coloredGeo(new T.BoxGeometry(.095, .28, .37), '#ffffff', -.28, .79, .02),
    coloredGeo(new T.BoxGeometry(.105, .045, .14), '#3b2b20', -.28, .945, .02),
    coloredGeo(new T.BoxGeometry(.102, .028, .35), '#d8be7c', -.28, .85, .02),
    // Crisp white dress shirt collar & tie V on front chest
    coloredGeo(new T.BoxGeometry(.12, .18, .04), '#ece9e1', 0, 1.35, .178),
    coloredGeo(new T.BoxGeometry(.045, .24, .045), '#7a3138', 0, 1.24, .184),
  ]);

  // 9. PUPD / WLPD officer peaked patrol cap w/ gold shield + gold chest badge + tactical duty belt (torso space)
  const policeGearGeo = mergeColored([
    // Peaked navy patrol cap crown, dark band, glossy visor & gold cap emblem
    coloredGeo(new T.CylinderGeometry(.152, .138, .085, 8), '#1c2638', 0, 1.745, .012),
    coloredGeo(new T.CylinderGeometry(.141, .141, .026, 8), '#121822', 0, 1.702, .012),
    coloredGeo(new T.BoxGeometry(.18, .018, .12), '#11151c', 0, 1.692, .115, .16),
    coloredGeo(new T.BoxGeometry(.042, .045, .02), '#e3be58', 0, 1.735, .155),
    // Gold breast shield badge & shoulder radio mic
    coloredGeo(new T.BoxGeometry(.052, .058, .025), '#e8c45e', .088, 1.31, .188),
    coloredGeo(new T.BoxGeometry(.046, .062, .035), '#171c24', -.14, 1.38, .14),
    // Black tactical duty belt with silver/gold buckle & hip pouches
    coloredGeo(new T.CylinderGeometry(.206, .206, .072, 8), '#151920', 0, .91, 0),
    coloredGeo(new T.BoxGeometry(.065, .065, .04), '#d8b454', 0, .91, .205),
    coloredGeo(new T.BoxGeometry(.06, .11, .09), '#1b2029', .205, .89, -.02),
    coloredGeo(new T.BoxGeometry(.06, .10, .08), '#1b2029', -.205, .89, .01),
  ]);

  // 10. Construction / Facilities worker high-vis vest (tinted lime/orange) + retroreflective stripes + safety hard hat (torso space)
  const workerGearGeo = mergeColored([
    // High-vis vest overlay shell (tinted by workerVestPalette via instanceColor)
    coloredGeo(new T.CylinderGeometry(.196, .208, .48, 6), '#ffffff', 0, 1.14, 0),
    // Bright silver-white reflective safety bands (front, back & shoulders)
    coloredGeo(new T.CylinderGeometry(.209, .212, .055, 6), '#f0f4f7', 0, 1.00, 0),
    coloredGeo(new T.BoxGeometry(.052, .42, .39), '#f0f4f7', -.105, 1.19, 0),
    coloredGeo(new T.BoxGeometry(.052, .42, .39), '#f0f4f7', .105, 1.19, 0),
    // Safety hard hat dome + stiff front brim + top ridge
    coloredGeo(new T.SphereGeometry(.152, 8, 5, 0, Math.PI * 2, 0, Math.PI * .56), '#f5cb2e', 0, 1.675, .016),
    coloredGeo(new T.CylinderGeometry(.168, .172, .022, 8), '#f5cb2e', 0, 1.675, .026),
    coloredGeo(new T.BoxGeometry(.16, .02, .085), '#f5cb2e', 0, 1.672, .148, .08),
    coloredGeo(new T.BoxGeometry(.045, .032, .22), '#e8bc22', 0, 1.815, .016),
  ]);

  const sharedMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }));

  crowdAssets = {
    torsoGeo,
    headGeo,
    legGeo,
    armGeo,
    packGeo,
    beanieGeo,
    umbrellaGeo,
    profGearGeo,
    policeGearGeo,
    workerGearGeo,
    mat: sharedMat,
  };
  return crowdAssets;
}

function makeInstancedPart(geo, mat, capacity) {
  const mesh = new T.InstancedMesh(geo, mat, capacity);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.visible = false;
  mesh.setColorAt(0, _initColor);
  mesh.instanceColor.needsUpdate = true;
  return mesh;
}

// Deterministic fast PRNG for reproducible campus crowd placement & palettes
function makeRng(seed) {
  let s = seed | 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
}

// Real-world Purdue time-of-day density curve (hour 0..24)
function campusTimeDensity(hour) {
  const h = ((Number.isFinite(hour) ? hour : 13) % 24 + 24) % 24;
  let base;
  if (h < 6) {
    base = .15;
  } else if (h < 8.5) {
    base = T.MathUtils.lerp(.15, .85, T.MathUtils.smoothstep(h, 6, 8.5));
  } else if (h < 16.5) {
    // Peak class hours (0.90–1.02) + Purdue :20–:35 passing-period surge up to ~1.12
    const middayArch = .90 + Math.sin(((h - 8.5) / 8) * Math.PI) * .10;
    const min = (h - Math.floor(h)) * 60;
    const passing = min >= 18 && min <= 37
      ? Math.sin(((min - 18) / 19) * Math.PI) * .13
      : 0;
    base = Math.min(1.12, middayArch + passing);
  } else if (h < 19.5) {
    base = T.MathUtils.lerp(.94, .68, T.MathUtils.smoothstep(h, 16.5, 19.5));
  } else {
    base = T.MathUtils.lerp(.48, .24, T.MathUtils.smoothstep(h, 19.5, 24));
  }
  return base;
}

function zoneTimeBias(zone, hour) {
  const h = ((Number.isFinite(hour) ? hour : 13) % 24 + 24) % 24;
  // Chauncey Village (Harry's -> Vienna/Noodles -> The Tap -> Raising Cane's) is always bustling
  if (zone === 'chauncey') {
    if (h >= 10 && h < 23) return 1.38;
    if (h >= 7 && h < 10) return 1.18;
    return 1.65;
  }
  // West Campus residence halls, dining courts, Third St spine & CoRec stay dense all day
  if (zone === 'residential') {
    if (h >= 6 && h < 10) return 1.28;   // morning class exodus + breakfast + early CoRec
    if (h >= 10 && h < 17) return 1.20;  // lunch dining rush + CoRec + class-change waves
    if (h >= 17 && h < 21.5) return 1.36;// peak CoRec gym crowd + dinner at dining courts
    if (h >= 21.5) return 1.12;          // evening dorm foot traffic
    return .92;
  }
  if (h >= 8 && h < 17) {
    return zone === 'academic' || zone === 'core' ? 1.08 : 1.0;
  }
  if (h >= 19.5) {
    return zone === 'core' ? 1.15 : .56;
  }
  if (h < 6) {
    return zone === 'core' ? 1.15 : .38;
  }
  return zone === 'core' ? 1.10 : .96;
}

// Campus routing hubs: [landmarkNameOrLabel, zone] or [label, zone, explicitX, explicitZ]
const HUB_SPECS = [
  // Core central campus
  ['Engineering Fountain', 'core'],
  ['Purdue Bell Tower', 'core'],
  ['WALC', 'core'],
  ['Purdue Memorial Union', 'core'],
  ['Stewart Center', 'core'],
  ['Hicks Undergraduate Library', 'core'],
  ['Elliott Hall of Music', 'core'],
  ['Hovde Hall of Administration', 'core'],
  ['University Hall', 'core'],
  ['Loeb Fountain', 'core'],
  // Academic, Engineering, South Campus & Discovery Park
  ['Neil Armstrong Hall of Engineering', 'academic'],
  ['Lawson Hall', 'academic'],
  ['Beering Hall', 'academic'],
  ['Mechanical Engineering Building', 'academic'],
  ['Forney Hall of Chemical Engineering', 'academic'],
  ['Wetherill Laboratory of Chemistry', 'academic'],
  ['Physics Building', 'academic'],
  ['Knoy Hall', 'academic'],
  ['Krannert', 'academic'],
  ['Chaney-Hale Hall of Science', 'academic'],
  ['Lilly Hall / South Ag Mall', 'academic', -340, 745],
  ['Discovery Park / Convergence', 'academic', -740, 620],
  ['Bindley / Birck District', 'academic', -860, 560],
  ['MSEE / Northwestern Plaza', 'academic', 165, -20],
  // Chauncey Village high-density corridor (Harry's Chocolate Shop -> Raising Cane's -> Hub)
  ['Harry’s Chocolate Shop', 'chauncey'],
  ['Von’s / Pierce & State', 'chauncey', 426, 518],
  ['Brothers / W State St', 'chauncey', 460, 511],
  ['Target', 'chauncey'],
  ['Chauncey Plaza / Greyhouse', 'chauncey', 504, 514],
  ['Vienna Coffee / South St', 'chauncey', 529, 513],
  ['Noodles & Company / Chauncey Sq', 'chauncey', 588, 512],
  ['Chipotle / S Chauncey Ave', 'chauncey', 576, 550],
  ['The Tap / YGF / Raising Cane’s', 'chauncey', 596, 616],
  ['RISE on Chauncey', 'chauncey'],
  ['Hub / Bibibop / E State St', 'chauncey', 654, 650],
  ['VERVE West Lafayette', 'chauncey'],
  ['Campus Edge on Pierce', 'chauncey'],
  ['Neon Cactus', 'chauncey'],
  ['Hawkins Hall', 'chauncey'],
  ['Wabash Landing / Tapawingo', 'chauncey', 865, 745],
  // Residence halls, Dining Courts, Third Street Spine, CoRec, Greek Rows & Athletics
  ['CoRec', 'residential'],
  ['CoRec North / Outdoor Courts', 'residential', -785, -18],
  ['CoRec / Jischke & Third St', 'residential', -650, 128],
  ['Third St & Russell St', 'residential', -465, 132],
  ['Wiley Dining Court', 'residential'],
  ['Wiley Hall', 'residential'],
  ['Tarkington Hall', 'residential'],
  ['Owen Hall', 'residential'],
  ['Ford Dining Court', 'residential'],
  ['Cary Quadrangle', 'residential'],
  ['Windsor Dining Court', 'residential'],
  ['Windsor Halls', 'residential'],
  ['Honors College & Residences', 'residential'],
  ['Meredith Hall', 'residential'],
  ['Shreve Hall', 'residential'],
  ['Earhart Hall', 'residential'],
  ['Earhart Dining Court', 'residential'],
  ['First Street Towers', 'residential'],
  ['Hillenbrand Hall', 'residential'],
  ['Hillenbrand Dining Court', 'residential'],
  ['Harrison Hall', 'residential'],
  ['McCutcheon Hall', 'residential'],
  ['Mackey Arena', 'residential'],
  ['Ross-Ade / John Purdue Plaza', 'residential', -235, -720],
  ['Tower Acres / Greek Row', 'residential', -540, -520],
];

// Campus & Chauncey outdoor social hangout clusters:
//   [landmarkName, dx, dz, zone, size]  OR  [null, worldX, worldZ, zone, size]
const HANGOUT_SPECS = [
  // --- CHAUNCEY VILLAGE CORRIDOR (Harry's -> Target -> Vienna -> Noodles -> Tap -> Cane's -> Hub) ---
  ['Harry’s Chocolate Shop', -4, -15, 'chauncey', 6],
  ['Harry’s Chocolate Shop', 7, -14, 'chauncey', 5],
  [null, 424, 520, 'chauncey', 5],   // Von's Books & Mad Mushroom sidewalk
  [null, 456, 509, 'chauncey', 6],   // Brothers Bar & Grill frontage
  ['Target', -12, 8, 'chauncey', 6],
  ['Target', 10, 9, 'chauncey', 5],
  [null, 504, 513, 'chauncey', 6],   // Chauncey Plaza / Greyhouse corner
  [null, 522, 513, 'chauncey', 5],   // South St / Vienna Coffee promenade edge
  [null, 535, 514, 'chauncey', 5],   // East of Vienna / South St crossing
  [null, 588, 510, 'chauncey', 6],   // Noodles & Company / N Chauncey SW corner
  [null, 594, 513, 'chauncey', 5],   // South St outside Noodles & Company patio
  [null, 574, 548, 'chauncey', 5],   // Chipotle / S Chauncey Ave
  [null, 584, 610, 'chauncey', 6],   // Outside The Tap
  [null, 598, 614, 'chauncey', 6],   // Outside YGF Malatang & Raising Cane's
  [null, 608, 628, 'chauncey', 6],   // Raising Cane's / State St sidewalk
  ['RISE on Chauncey', -18, -8, 'chauncey', 5],
  [null, 650, 650, 'chauncey', 5],   // Bibibop / Pizza Uncommon / Hub
  ['VERVE West Lafayette', -18, 12, 'chauncey', 5],
  ['Campus Edge on Pierce', -10, -34, 'chauncey', 5],
  ['Tommy Johnston Neighborhood Park', 4, 4, 'chauncey', 4],

  // --- CORE CENTRAL CAMPUS ---
  ['Engineering Fountain', -11, 4, 'core', 6],
  ['Engineering Fountain', 11, -3, 'core', 6],
  ['Engineering Fountain', 3, 13, 'core', 5],
  ['Engineering Fountain', -3, -12, 'core', 5],
  ['Purdue Bell Tower', -9, 10, 'core', 6],
  ['Purdue Bell Tower', 11, 8, 'core', 6],
  ['Purdue Bell Tower', 2, -12, 'core', 5],
  ['Unfinished Block P', -4, 6, 'core', 5],
  ['Unfinished Block P', 8, -5, 'core', 5],
  ['WALC', -34, 4, 'core', 6],
  ['WALC', -28, 16, 'core', 5],
  ['WALC', -26, -12, 'core', 5],
  ['WALC', 32, 6, 'core', 4],
  ['Purdue Memorial Union Terraces', -8, 12, 'core', 6],
  ['Purdue Memorial Union Terraces', 10, 14, 'core', 6],
  ['Purdue Memorial Union', -32, 8, 'core', 5],
  ['Stewart Center', -55, 10, 'core', 5],
  ['Stewart Center', 18, 36, 'core', 5],
  ['Hicks Undergraduate Library', -24, 2, 'core', 5],
  ['Loeb Fountain', 0, 12, 'core', 5],
  ['Loeb Fountain', -11, -4, 'core', 5],
  ['Hail Purdue Wall', -5, -4, 'core', 5],
  ['Hovde Hall of Administration', 18, 28, 'core', 5],
  ['University Hall', 24, 4, 'core', 5],

  // --- ACADEMIC, ENGINEERING, SOUTH CAMPUS & DISCOVERY PARK ---
  ['Neil Armstrong Statue', 6, 8, 'academic', 6],
  ['Lawson Hall', 28, 6, 'academic', 5],
  ['Lawson Hall', 22, -14, 'academic', 5],
  ['Beering Hall', 14, 28, 'academic', 5],
  ['Chaney-Hale Hall of Science', 36, -18, 'academic', 5],
  ['Wetherill Laboratory of Chemistry', 12, 46, 'academic', 5],
  ['Krannert', 0, -36, 'academic', 5],
  ['Physics Building', -24, 18, 'academic', 4],
  [null, 155, -24, 'academic', 5],    // MSEE / Northwestern plaza
  [null, -335, 735, 'academic', 5],   // Lilly Hall / South Ag Mall
  [null, -725, 615, 'academic', 5],   // Discovery Park / Convergence plaza
  ['VOSS Model (Solar System)', 10, 6, 'academic', 4],

  // --- RESIDENCE HALLS, DINING COURTS, THIRD ST CORRIDOR, COREC, ATHLETICS & GREEK ROWS ---
  // CoRec front plaza, bike racks, Martin Jischke crossing & outdoor courts
  ['CoRec', 84, -12, 'residential', 6],
  ['CoRec', 88, 16, 'residential', 6],
  [null, -650, 42, 'residential', 6],    // Martin Jischke Dr between CoRec & Wiley Dining Court
  [null, -652, -32, 'residential', 5],   // North CoRec sidewalk along Jischke Dr
  [null, -830, -10, 'residential', 5],   // CoRec west side / outdoor basketball, sand volleyball & tennis
  // Wiley, Tarkington, Owen, Ford & Cary Quad (North dorm cluster)
  ['Wiley Dining Court', -46, -6, 'residential', 6],
  ['Wiley Dining Court', -40, 20, 'residential', 6],
  ['Wiley Hall', -48, 4, 'residential', 6],
  ['Tarkington Hall', -48, 4, 'residential', 6],
  ['Owen Hall', -48, 4, 'residential', 5],
  ['Ford Dining Court', -24, 24, 'residential', 6],
  ['Ford Dining Court', 16, -24, 'residential', 5],
  ['Cary Quadrangle', -6, 44, 'residential', 6],
  ['Cary Quadrangle', 24, 34, 'residential', 5],
  // Third Street Mall, Windsor, Honors/Parker, Meredith, Shreve, Earhart, First St, Hillenbrand, Harrison & McCutcheon
  [null, -654, 134, 'residential', 6],   // Third St & Martin Jischke major dorm-to-class junction
  [null, -482, 132, 'residential', 6],   // Third St & Russell / Honors & Parker promenade
  ['Windsor Dining Court', -12, -16, 'residential', 6],
  ['Windsor Halls', 22, -16, 'residential', 6],
  ['Honors College & Residences', 46, 2, 'residential', 6],
  ['Meredith Hall', -36, 2, 'residential', 6],
  ['Shreve Hall', 44, 6, 'residential', 6],
  [null, -900, 188, 'residential', 6],   // Shreve / Meredith Third St crosswalk plaza
  ['Earhart Dining Court', 0, 22, 'residential', 6],
  ['Amelia Earhart Statue', 4, 6, 'residential', 5],
  ['First Street Towers', 2, -40, 'residential', 6],
  ['Hillenbrand Dining Court', -24, 12, 'residential', 6],
  ['Hillenbrand Hall', 40, -26, 'residential', 5],
  ['Harrison Hall', -44, 4, 'residential', 5],
  ['McCutcheon Hall', 42, 4, 'residential', 5],
  // Athletics & Gateway Arch
  ['Gateway to the Future Arch', -8, -8, 'residential', 5],
  ['John Wooden Statue', -6, -4, 'residential', 5],
  ['The Boilermaker Statue', -8, 6, 'residential', 5],
  [null, -230, -690, 'residential', 5],  // Ross-Ade South Plaza
];

const CAR_ROAD_TYPES = new Set([
  'primary', 'secondary', 'tertiary', 'residential', 'unclassified',
  'trunk', 'primary_link', 'secondary_link', 'tertiary_link',
]);

function pointInRing2D(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function students(scene, world, landmarks) {
  const router = makeRouter(world.roads);
  const rng = makeRng(20260417);
  const assets = getCrowdAssets();

  // 6 core draw calls + selective role/weather batches (only drawn when count > 0)
  const torsoMesh = makeInstancedPart(assets.torsoGeo, assets.mat, MAX_VISIBLE);
  const headMesh = makeInstancedPart(assets.headGeo, assets.mat, MAX_VISIBLE);
  const legsMesh = makeInstancedPart(assets.legGeo, assets.mat, MAX_VISIBLE * 2);
  const armsMesh = makeInstancedPart(assets.armGeo, assets.mat, MAX_VISIBLE * 2);
  const packMesh = makeInstancedPart(assets.packGeo, assets.mat, MAX_VISIBLE);
  const beanieMesh = makeInstancedPart(assets.beanieGeo, assets.mat, MAX_VISIBLE);
  const umbrellaMesh = makeInstancedPart(assets.umbrellaGeo, assets.mat, MAX_VISIBLE);
  const profGearMesh = makeInstancedPart(assets.profGearGeo, assets.mat, MAX_VISIBLE);
  const policeGearMesh = makeInstancedPart(assets.policeGearGeo, assets.mat, MAX_VISIBLE);
  const workerGearMesh = makeInstancedPart(assets.workerGearGeo, assets.mat, MAX_VISIBLE);
  scene.add(
    torsoMesh, headMesh, legsMesh, armsMesh, packMesh, beanieMesh, umbrellaMesh,
    profGearMesh, policeGearMesh, workerGearMesh
  );

  // Resolve ~30+ real Purdue campus routing hubs
  const landmarkByName = new Map();
  for (let i = 0; i < landmarks.length; i++) {
    if (landmarks[i]?.name) landmarkByName.set(landmarks[i].name, landmarks[i]);
  }
  const hubs = [];
  for (let i = 0; i < HUB_SPECS.length; i++) {
    const [name, zone, expX, expZ] = HUB_SPECS[i];
    let ax, az, lm = null;
    if (Number.isFinite(expX) && Number.isFinite(expZ)) {
      ax = expX;
      az = expZ;
    } else {
      lm = landmarkByName.get(name);
      if (!lm) continue;
      ax = lm.approach?.[0] ?? lm.arrival?.[0] ?? lm.x;
      az = lm.approach?.[1] ?? lm.arrival?.[1] ?? lm.z;
    }
    const node = router.near(ax, az);
    if (node < 0) continue;
    hubs.push({ name, zone, lm, node, x: ax, z: az });
  }
  if (hubs.length < 2) {
    for (let i = 0; i < Math.min(12, landmarks.length); i++) {
      const lm = landmarks[i];
      if (!lm) continue;
      const node = router.near(lm.x, lm.z);
      if (node >= 0) hubs.push({ name: lm.name, zone: 'core', lm, node, x: lm.x, z: lm.z });
    }
  }

  // Lazy cached undirected routing over campus hubs
  const routeCache = new Map();
  function getRoute(a, b) {
    if (a === b || a < 0 || b < 0 || a >= hubs.length || b >= hubs.length) return null;
    const forward = a < b;
    const lo = forward ? a : b;
    const hi = forward ? b : a;
    const key = lo * 256 + hi;
    let entry = routeCache.get(key);
    if (!entry) {
      const pts = router.route(hubs[lo].node, hubs[hi].node);
      if (pts.length < 2) {
        entry = { fwd: null, rev: null, lengths: null, total: 0 };
      } else {
        const rev = pts.slice().reverse();
        const lengths = new Float32Array(pts.length);
        let total = 0;
        for (let i = 1; i < pts.length; i++) {
          total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          lengths[i] = total;
        }
        entry = { fwd: pts, rev, lengths, total };
      }
      routeCache.set(key, entry);
    }
    return forward ? entry.fwd : entry.rev;
  }

  // Init-only spatial index of car roads & water polygons to verify open-air hangout spots
  const roadGrid = new Map();
  for (let i = 0; i < world.roads.length; i++) {
    const [type, , rawWidth, pts] = world.roads[i];
    if (!CAR_ROAD_TYPES.has(type) || !pts || pts.length < 2) continue;
    const hw = Math.max(2.6, (rawWidth || 6) * .5) + .85;
    for (let j = 1; j < pts.length; j++) {
      const ax = pts[j - 1][0], az = pts[j - 1][1], bx = pts[j][0], bz = pts[j][1];
      const minX = Math.floor((Math.min(ax, bx) - hw) / 24);
      const maxX = Math.floor((Math.max(ax, bx) + hw) / 24);
      const minZ = Math.floor((Math.min(az, bz) - hw) / 24);
      const maxZ = Math.floor((Math.max(az, bz) + hw) / 24);
      const seg = [ax, az, bx, bz, hw * hw];
      for (let gx = minX; gx <= maxX; gx++) {
        for (let gz = minZ; gz <= maxZ; gz++) {
          const k = gx + ',' + gz;
          let list = roadGrid.get(k);
          if (!list) { list = []; roadGrid.set(k, list); }
          list.push(seg);
        }
      }
    }
  }

  const waterAreas = [];
  if (world.areas) {
    for (let i = 0; i < world.areas.length; i++) {
      const [type, ring] = world.areas[i];
      if (type !== 'water' || !ring?.length) continue;
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let j = 0; j < ring.length; j++) {
        const rx = ring[j][0], rz = ring[j][1];
        if (rx < x0) x0 = rx; if (rx > x1) x1 = rx;
        if (rz < z0) z0 = rz; if (rz > z1) z1 = rz;
      }
      waterAreas.push({ x0, z0, x1, z1, ring });
    }
  }

  const engFountain = landmarkByName.get('Engineering Fountain');
  const loebFountain = landmarkByName.get('Loeb Fountain');
  const sinningerPond = landmarkByName.get('Sinninger Pond');
  const bounds = world.bounds || [-1600, -1600, 1600, 1600];

  function onCarRoad(x, z) {
    const list = roadGrid.get(Math.floor(x / 24) + ',' + Math.floor(z / 24));
    if (!list) return false;
    for (let i = 0; i < list.length; i++) {
      const [ax, az, bx, bz, hwSq] = list[i];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = T.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
      const px = x - (ax + dx * t), pz = z - (az + dz * t);
      if (px * px + pz * pz < hwSq) return true;
    }
    return false;
  }

  function inWaterOrFountain(x, z) {
    if (engFountain && Math.hypot(x - engFountain.x, z - engFountain.z) < 8.8) return true;
    if (loebFountain && Math.hypot(x - loebFountain.x, z - loebFountain.z) < 7.5) return true;
    if (sinningerPond && Math.hypot(x - sinningerPond.x, z - sinningerPond.z) < 11.5) return true;
    for (let i = 0; i < waterAreas.length; i++) {
      const w = waterAreas[i];
      if (x >= w.x0 && x <= w.x1 && z >= w.z0 && z <= w.z1 && pointInRing2D(x, z, w.ring)) return true;
    }
    return false;
  }

  function isSafeOutdoorSpot(x, z, pad = .78) {
    if (x < bounds[0] + 10 || x > bounds[2] - 10 || z < bounds[1] + 10 || z > bounds[3] - 10) return false;
    if (world.buildingAt(x, z) ||
        world.buildingAt(x + pad, z) || world.buildingAt(x - pad, z) ||
        world.buildingAt(x, z + pad) || world.buildingAt(x, z - pad)) return false;
    if (inWaterOrFountain(x, z)) return false;
    if (onCarRoad(x, z)) return false;
    // Keep clear of AM:PM street encounter (554.9, 509.0), Noodles patio (595.4..606.8, 507.6..512.0), and Vienna patio (523.2..546.5, 505.5..510.6)
    if (Math.hypot(x - 554.9, z - 509.0) < 4.0) return false;
    if (x >= 595.3 && x <= 606.9 && z >= 507.4 && z <= 512.1) return false;
    if (x >= 523.0 && x <= 546.6 && z >= 505.3 && z <= 510.7) return false;
    return true;
  }

  function findOpenSpot(cx, cz, pad = .85) {
    if (isSafeOutdoorSpot(cx, cz, pad)) return [cx, cz];
    for (let r = 2.5; r <= 20; r += 2.5) {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + r * .37;
        const tx = cx + Math.cos(a) * r;
        const tz = cz + Math.sin(a) * r;
        if (isSafeOutdoorSpot(tx, tz, pad)) return [tx, tz];
      }
    }
    return null;
  }

  // Helper to assign realistic Purdue campus roles & appearance:
  // ~78% college students, ~13% professors/faculty (higher in academic/core), ~4% PUPD/WLPD officers, ~5% facilities/construction workers
  function pickRole(zone, kind, forceRole = null) {
    if (forceRole) return forceRole;
    const r = rng();
    if (kind === 'hangout') {
      // Hangout circles are mostly students with occasional faculty chats near academic/core hubs
      if ((zone === 'academic' || zone === 'core') && r < 0.08) return 'professor';
      if (r < 0.025) return 'police';
      return 'student';
    }
    if (zone === 'academic') {
      if (r < 0.22) return 'professor';
      if (r < 0.265) return 'police';
      if (r < 0.335) return 'worker';
      return 'student';
    }
    if (zone === 'core') {
      if (r < 0.16) return 'professor';
      if (r < 0.215) return 'police';
      if (r < 0.275) return 'worker';
      return 'student';
    }
    if (zone === 'chauncey') {
      if (r < 0.08) return 'professor';
      if (r < 0.135) return 'police';
      if (r < 0.185) return 'worker';
      return 'student';
    }
    // residential
    if (r < 0.06) return 'professor';
    if (r < 0.095) return 'police';
    if (r < 0.14) return 'worker';
    return 'student';
  }

  function makeStyle(idx, role = 'student') {
    const isProf = role === 'professor';
    const isCop = role === 'police';
    const isWorker = role === 'worker';
    return {
      role,
      jacketIdx: isProf
        ? Math.floor(rng() * profJacketPalette.length)
        : isWorker
          ? Math.floor(rng() * workerShirtPalette.length)
          : Math.floor(rng() * jacketPalette.length),
      skinIdx: Math.floor(rng() * skinPalette.length),
      pantsIdx: isProf
        ? Math.floor(rng() * profPantsPalette.length)
        : isWorker
          ? Math.floor(rng() * workerPantsPalette.length)
          : Math.floor(rng() * pantsPalette.length),
      packIdx: isProf
        ? Math.floor(rng() * profSatchelPalette.length)
        : isWorker
          ? Math.floor(rng() * workerVestPalette.length)
          : Math.floor(rng() * packPalette.length),
      beanieIdx: Math.floor(rng() * beaniePalette.length),
      umbrellaIdx: Math.floor(rng() * umbrellaPalette.length),
      beanieThreshold: role === 'student' ? rng() : 2.0, // only students wear knit beanies
      hasUmbrella: (role === 'student' || isProf) ? rng() < .58 : false,
      scaleY: isCop ? (1.00 + rng() * .07) : isProf ? (.97 + rng() * .10) : (.93 + rng() * .14),
      scaleXZ: isCop ? (1.00 + rng() * .07) : isWorker ? (.98 + rng() * .08) : (.94 + rng() * .12),
      phase: rng() * Math.PI * 2,
      priority: ((idx * 0.61803398875) % 1), // low-discrepancy golden ratio spread
    };
  }

  const people = [];

  // --- Phase 1: Spawn ~200 verified open-air plaza/lawn social hangout students ---
  let hangoutCount = 0;
  for (let c = 0; c < HANGOUT_SPECS.length && hangoutCount < HANGOUT_TARGET; c++) {
    const [lmName, ox, oz, zone, size] = HANGOUT_SPECS[c];
    let center = null;
    if (lmName === null) {
      center = findOpenSpot(ox, oz, 1.10);
    } else {
      const lm = landmarkByName.get(lmName);
      if (!lm) continue;
      const baseX = (lm.approach?.[0] ?? lm.x) + ox * (lm.approach ? .35 : 1);
      const baseZ = (lm.approach?.[1] ?? lm.z) + oz * (lm.approach ? .35 : 1);
      center = findOpenSpot(lm.x + ox, lm.z + oz, 1.35) || findOpenSpot(baseX, baseZ, 1.15);
    }
    if (!center) continue;
    const [cx, cz] = center;
    const ringR = .92 + rng() * .42;
    const baseAng = rng() * Math.PI * 2;
    const clusterPriority = ((c * 0.61803398875) % 1) * .92;
    const members = Math.min(size, HANGOUT_TARGET - hangoutCount);
    for (let m = 0; m < members; m++) {
      const ang = baseAng + (m / members) * Math.PI * 2 + (rng() - .5) * .28;
      const r = ringR * (.86 + rng() * .28);
      let sx = cx + Math.cos(ang) * r;
      let sz = cz + Math.sin(ang) * r;
      if (!isSafeOutdoorSpot(sx, sz, .62)) {
        const alt = findOpenSpot(cx, cz, .62);
        if (!alt) continue;
        sx = alt[0]; sz = alt[1];
      }
      const sy = world.ground(sx, sz) + .29;
      const role = pickRole(zone, 'hangout');
      const style = makeStyle(people.length, role);
      // Group members share similar threshold so whole friend circles appear/disappear organically
      style.priority = T.MathUtils.clamp(clusterPriority + (m / members) * .08, 0, .995);
      const yaw = Math.atan2(cx - sx, cz - sz) + (rng() - .5) * .24;
      people.push({
        kind: 'hangout',
        zone,
        position: new T.Vector3(sx, sy, sz),
        profile: roleProfile(role, people.length),
        yaw,
        baseYaw: yaw,
        hit: 0,
        pause: 0,
        distance: 0,
        speed: 0,
        active: true,
        visible: false,
        talkPhase: rng() * Math.PI * 2,
        gestureSeed: rng() * 10,
        ...style,
      });
      hangoutCount++;
    }
  }

  // --- Phase 2: Spawn remaining ~520 campus walkers (solo + friend pairs) ---
  // Group hub indices by zone for realistic Purdue time-of-day routing
  const hubsByZone = { core: [], academic: [], chauncey: [], residential: [] };
  for (let i = 0; i < hubs.length; i++) hubsByZone[hubs[i].zone].push(i);
  const allHubIdx = hubs.map((_, i) => i);

  function pickHub(pool, seed) {
    const arr = pool.length ? pool : allHubIdx;
    return arr[Math.abs(seed) % arr.length];
  }

  function nextDestination(hour, currentHub, idx) {
    const h = ((Number.isFinite(hour) ? hour : 13) % 24 + 24) % 24;
    const roll = (idx * 7 + currentHub * 13 + Math.floor(h * 3)) % 20;
    let pool;
    if (h < 6) {
      pool = roll < 8 ? hubsByZone.chauncey : roll < 16 ? hubsByZone.residential : hubsByZone.core;
    } else if (h < 9.5) {
      // Morning rush: dorms -> class/core + breakfast/early CoRec
      pool = roll < 7 ? hubsByZone.academic : roll < 13 ? hubsByZone.core : roll < 18 ? hubsByZone.residential : hubsByZone.chauncey;
    } else if (h < 12) {
      // Mid-morning: steady two-way flow between dorms/CoRec, academic, core & Chauncey
      pool = roll < 5 ? hubsByZone.core : roll < 10 ? hubsByZone.academic : roll < 15 ? hubsByZone.residential : hubsByZone.chauncey;
    } else if (h < 14.5) {
      // Lunch wave: dining courts (residential) + Chauncey + central campus
      pool = roll < 5 ? hubsByZone.core : roll < 12 ? hubsByZone.residential : hubsByZone.chauncey;
    } else if (h < 17) {
      // Afternoon classes + CoRec surge
      pool = roll < 5 ? hubsByZone.academic : roll < 10 ? hubsByZone.core : roll < 16 ? hubsByZone.residential : hubsByZone.chauncey;
    } else if (h < 21) {
      // Peak CoRec + dinner at dining courts + Chauncey evening
      pool = roll < 10 ? hubsByZone.residential : roll < 16 ? hubsByZone.chauncey : hubsByZone.core;
    } else {
      pool = roll < 9 ? hubsByZone.chauncey : roll < 16 ? hubsByZone.residential : hubsByZone.core;
    }
    let b = pickHub(pool, idx * 5 + currentHub * 3 + roll);
    if (b === currentHub) b = (currentHub + 1 + (idx % Math.max(1, hubs.length - 1))) % hubs.length;
    return b;
  }

  // Pre-select high-traffic Purdue corridors (including dense Dorm <-> CoRec <-> Dining <-> Campus flows)
  const corridorPairs = [];
  if (hubs.length >= 2) {
    const corePool = hubsByZone.core.length ? hubsByZone.core : allHubIdx;
    const acadPool = hubsByZone.academic.length ? hubsByZone.academic : allHubIdx;
    const resPool = hubsByZone.residential.length ? hubsByZone.residential : allHubIdx;
    const chaPool = hubsByZone.chauncey.length ? hubsByZone.chauncey : allHubIdx;
    const templates = [
      [resPool, resPool, 44],   // Dense West Campus dorm <-> CoRec <-> 5 dining courts <-> Third St foot traffic
      [resPool, corePool, 36],  // Major commuter river: dorms & CoRec <-> WALC / Bell Tower / Fountain / PMU
      [resPool, acadPool, 24],  // Dorms & CoRec <-> Engineering / Lawson / Beering / Armstrong / Ag
      [chaPool, chaPool, 34],   // Busy Harry's <-> Target <-> Vienna <-> Noodles <-> Tap <-> Cane's spine
      [corePool, chaPool, 22],  // PMU / Stewart / WALC <-> Chauncey Village
      [corePool, corePool, 22],
      [corePool, acadPool, 20],
      [chaPool, resPool, 18],   // Dorms <-> Chauncey Village
      [acadPool, chaPool, 10],
      [acadPool, acadPool, 10], // Engineering / South Ag / Discovery Park foot traffic
    ];
    for (let t = 0; t < templates.length; t++) {
      const [fromPool, toPool, count] = templates[t];
      for (let k = 0; k < count; k++) {
        const a = fromPool[(k * 3 + t) % fromPool.length];
        let b = toPool[(k * 5 + t * 2 + 1) % toPool.length];
        if (a === b) b = (a + 1) % hubs.length;
        const path = getRoute(a, b);
        if (path && path.length >= 2) corridorPairs.push([a, b, path]);
      }
    }
  }

  function pointAlongPath(path, frac) {
    let total = 0;
    for (let i = 1; i < path.length; i++) {
      total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    }
    let rem = total * T.MathUtils.clamp(frac, .02, .98);
    for (let i = 1; i < path.length; i++) {
      const ax = path[i - 1][0], az = path[i - 1][1];
      const bx = path[i][0], bz = path[i][1];
      const len = Math.hypot(bx - ax, bz - az);
      if (rem <= len || i === path.length - 1) {
        const t = len > .001 ? rem / len : 0;
        const dx = bx - ax, dz = bz - az;
        const inv = len > .001 ? 1 / len : 0;
        return {
          cx: ax + dx * t,
          cz: az + dz * t,
          segment: i,
          nx: -dz * inv,
          nz: dx * inv,
          yaw: Math.atan2(dx, dz),
        };
      }
      rem -= len;
    }
    return { cx: path[0][0], cz: path[0][1], segment: 1, nx: 0, nz: 1, yaw: 0 };
  }

  const walkersNeeded = Math.max(0, TOTAL_STUDENTS - people.length);
  let wCreated = 0;
  let corridorCursor = 0;
  while (wCreated < walkersNeeded && corridorPairs.length > 0) {
    const pairTuple = corridorPairs[corridorCursor % corridorPairs.length];
    const [a, b, path] = pairTuple;
    corridorCursor++;
    const makeFriendPair = (wCreated + 1 < walkersNeeded) && rng() < .34;
    const baseFrac = .04 + ((Math.floor(corridorCursor / corridorPairs.length) * .17 + rng() * .14) % .92);
    const speed = 1.16 + rng() * .44;
    const zone = hubs[a].zone === 'chauncey' || hubs[b].zone === 'chauncey'
      ? 'chauncey'
      : hubs[a].zone === 'residential' || hubs[b].zone === 'residential'
        ? 'residential'
        : hubs[a].zone === 'core' || hubs[b].zone === 'core'
          ? 'core'
          : hubs[a].zone;

    const groupRole = pickRole(zone, 'walker');
    const countInGroup = (makeFriendPair && groupRole === 'student') ? 2 : 1;
    let leader = null;
    for (let m = 0; m < countInGroup; m++) {
      const frac = T.MathUtils.clamp(baseFrac - m * .004, .02, .98);
      const st = pointAlongPath(path, frac);
      const lane = countInGroup > 1 ? (m === 0 ? -.42 : .42) : (rng() - .5) * 1.45;
      let px = st.cx + st.nx * lane;
      let pz = st.cz + st.nz * lane;
      if (world.buildingAt(px, pz)) { px = st.cx; pz = st.cz; }
      const py = world.ground(px, pz) + .29;
      const style = makeStyle(people.length, groupRole);
      if (leader) {
        style.priority = leader.priority;
      }
      const roleSpeed = groupRole === 'professor' ? (1.06 + rng() * .26)
        : groupRole === 'police' ? (1.18 + rng() * .20)
        : groupRole === 'worker' ? (1.12 + rng() * .24)
        : speed;
      const student = {
        kind: 'walker',
        zone,
        position: new T.Vector3(px, py, pz),
        profile: roleProfile(groupRole, people.length),
        a,
        b,
        path,
        segment: st.segment,
        cx: st.cx,
        cz: st.cz,
        nx: st.nx,
        nz: st.nz,
        lane,
        yaw: st.yaw,
        pause: 0,
        hit: 0,
        distance: rng() * 12,
        speed: leader ? leader.speed : roleSpeed,
        active: true,
        visible: false,
        leader,
        partner: null,
        ...style,
      };
      if (leader) leader.partner = student;
      else leader = student;
      people.push(student);
      wCreated++;
    }
  }

  // Clear init-only structures so they can be GC'd right away
  roadGrid.clear();
  waterAreas.length = 0;

  // Fixed-capacity max-heap buffers for zero-allocation nearest-N visible selection
  const heapIdx = new Int32Array(MAX_VISIBLE);
  const heapDist = new Float32Array(MAX_VISIBLE);
  let visibleCount = 0;
  let outdoorCount = people.length;
  let animTime = 0;
  let simFrame = 0;

  function heapInsert(studentIdx, distSq, cap) {
    if (visibleCount < cap) {
      let i = visibleCount++;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (heapDist[parent] >= distSq) break;
        heapIdx[i] = heapIdx[parent];
        heapDist[i] = heapDist[parent];
        i = parent;
      }
      heapIdx[i] = studentIdx;
      heapDist[i] = distSq;
    } else if (distSq < heapDist[0]) {
      let i = 0;
      while (true) {
        let largest = i;
        const l = i * 2 + 1;
        const r = l + 1;
        if (l < cap && heapDist[l] > distSq) largest = l;
        if (r < cap && heapDist[r] > (largest === i ? distSq : heapDist[largest])) largest = r;
        if (largest === i) break;
        heapIdx[i] = heapIdx[largest];
        heapDist[i] = heapDist[largest];
        i = largest;
      }
      heapIdx[i] = studentIdx;
      heapDist[i] = distSq;
    }
  }

  function update(dt, hour, player, talking = null, tier = 1, weather = null) {
    const stepDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0, 0), .1);
    animTime += stepDt;
    if (stepDt > 0) simFrame = (simFrame + 1) & 0x3fffffff;

    const budget = tierBudget(tier);
    const maxDistSq = budget.radiusSq;
    const nearSimSq = Math.max(maxDistSq * 1.45, 25600);
    const cap = budget.maxVisible;

    // Weather × Time-of-Day density factors
    const wKind = weather?.kind ?? 'clear';
    const wStrength = Number.isFinite(weather?.strength)
      ? T.MathUtils.clamp(weather.strength, 0, 1)
      : (wKind === 'clear' ? 0 : 1);

    let weatherFactor = 1.0;
    let hangoutWeather = 1.0;
    let speedMult = 1.0;
    let rainLean = 0;
    let beanieChance = .34;
    let umbrellaActive = false;

    if (wKind === 'rain') {
      weatherFactor = T.MathUtils.lerp(1.0, .36, wStrength);
      hangoutWeather = Math.max(0, 1 - wStrength * 3.5);
      speedMult = T.MathUtils.lerp(1.0, 1.24, wStrength);
      rainLean = .07 * wStrength;
      beanieChance = T.MathUtils.lerp(.34, .54, wStrength);
      umbrellaActive = wStrength > .08;
    } else if (wKind === 'snow') {
      weatherFactor = T.MathUtils.lerp(1.0, .25, wStrength);
      hangoutWeather = Math.max(0, 1 - wStrength * 4.0);
      speedMult = T.MathUtils.lerp(1.0, .88, wStrength);
      beanieChance = T.MathUtils.lerp(.34, .90, wStrength);
    }

    const timeFactor = campusTimeDensity(hour);
    const hangoutTimeFactor = T.MathUtils.clamp(timeFactor * 1.04, .08, 1.0);

    const px = player.x, py = player.y, pz = player.z;
    visibleCount = 0;
    outdoorCount = 0;

    // --- Pass 1: Simulate active students & select nearest `cap` within tier radius ---
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      p.visible = false;

      const zBias = zoneTimeBias(p.zone, hour);
      const isTalking = p === talking;
      let active;
      if (isTalking) {
        active = true;
      } else if (p.kind === 'hangout') {
        const floor = p.zone === 'chauncey'
          ? .62 * hangoutWeather
          : p.zone === 'residential'
            ? .54 * hangoutWeather
            : 0;
        active = hangoutWeather > .001 && p.priority < T.MathUtils.clamp(Math.max(floor, hangoutTimeFactor * hangoutWeather * zBias), 0, 1);
      } else {
        const floor = p.zone === 'chauncey'
          ? .76 * Math.max(weatherFactor, .52)
          : p.zone === 'residential'
            ? .64 * Math.max(weatherFactor, .48)
            : .08;
        active = p.priority < T.MathUtils.clamp(Math.max(floor, timeFactor * weatherFactor * zBias), .08, 1);
      }
      p.active = active;
      if (!active) continue;
      outdoorCount++;

      if (p.hit > 0) p.hit = Math.max(0, p.hit - stepDt);

      const pos = p.position;
      const dx0 = pos.x - px, dz0 = pos.z - pz;
      const nearSim = isTalking || (dx0 * dx0 + dz0 * dz0) < nearSimSq;

      if (isTalking) {
        p.yaw = Math.atan2(px - pos.x, pz - pos.z);
        if (p.partner) p.partner.pause = Math.max(p.partner.pause, .25);
        if (p.leader) p.leader.pause = Math.max(p.leader.pause, .25);
      } else if (p.kind === 'walker' && stepDt > 0) {
        if (nearSim) {
          if (p.pause > 0) {
            p.pause = Math.max(0, p.pause - stepDt);
          } else if (p.segment >= p.path.length) {
            if (p.leader && p.leader.path && p.leader.path !== p.path) {
              p.a = p.leader.a;
              p.b = p.leader.b;
              p.path = p.leader.path;
              p.segment = 1;
              p.pause = p.leader.pause;
            } else {
              const nextB = nextDestination(hour, p.b, i);
              const nextPath = getRoute(p.b, nextB);
              if (nextPath && nextPath.length >= 2) {
                p.a = p.b;
                p.b = nextB;
                p.path = nextPath;
                p.segment = 1;
                p.pause = 3 + (i % 7);
                if (p.partner) {
                  p.partner.a = p.a;
                  p.partner.b = p.b;
                  p.partner.path = nextPath;
                  p.partner.segment = 1;
                  p.partner.pause = p.pause;
                }
              } else {
                p.pause = 2;
              }
            }
          } else {
            const nextPt = p.path[p.segment];
            const dx = nextPt[0] - p.cx;
            const dz = nextPt[1] - p.cz;
            const length = Math.hypot(dx, dz);
            const step = p.speed * speedMult * stepDt;
            if (length < step + .08) {
              p.cx = nextPt[0];
              p.cz = nextPt[1];
              p.segment++;
            } else {
              const inv = 1 / length;
              const ux = dx * inv, uz = dz * inv;
              p.cx += ux * step;
              p.cz += uz * step;
              const blend = Math.min(1, stepDt * 4.5);
              p.nx += (-uz - p.nx) * blend;
              p.nz += (ux - p.nz) * blend;
              const nLen = Math.hypot(p.nx, p.nz) || 1;
              p.nx /= nLen;
              p.nz /= nLen;
              let wx = p.cx + p.nx * p.lane;
              let wz = p.cz + p.nz * p.lane;
              if (world.buildingAt(wx, wz)) { wx = p.cx; wz = p.cz; }
              pos.x = wx;
              pos.z = wz;
              pos.y = world.ground(wx, wz) + .29;
              p.needsGround = false;
              p.yaw = Math.atan2(ux, uz);
              p.distance += step;
            }
          }
        } else if (((i + simFrame) & 7) === 0) {
          // Far off-screen walker: advance coarse path 1/8th as often and skip buildingAt/ground/atan2
          const coarseDt = Math.min(.45, stepDt * 8);
          if (p.pause > 0) {
            p.pause = Math.max(0, p.pause - coarseDt);
          } else if (p.segment >= p.path.length) {
            if (p.leader && p.leader.path && p.leader.path !== p.path) {
              p.a = p.leader.a;
              p.b = p.leader.b;
              p.path = p.leader.path;
              p.segment = 1;
              p.pause = p.leader.pause;
            } else {
              const nextB = nextDestination(hour, p.b, i);
              const nextPath = getRoute(p.b, nextB);
              if (nextPath && nextPath.length >= 2) {
                p.a = p.b;
                p.b = nextB;
                p.path = nextPath;
                p.segment = 1;
                p.pause = 3 + (i % 7);
                if (p.partner) {
                  p.partner.a = p.a;
                  p.partner.b = p.b;
                  p.partner.path = nextPath;
                  p.partner.segment = 1;
                  p.partner.pause = p.pause;
                }
              } else {
                p.pause = 2;
              }
            }
          } else {
            const nextPt = p.path[p.segment];
            const dx = nextPt[0] - p.cx;
            const dz = nextPt[1] - p.cz;
            const length = Math.hypot(dx, dz);
            const step = p.speed * speedMult * coarseDt;
            if (length < step + .08) {
              p.cx = nextPt[0];
              p.cz = nextPt[1];
              p.segment++;
            } else {
              const inv = 1 / length;
              p.cx += dx * inv * step;
              p.cz += dz * inv * step;
              pos.x = p.cx;
              pos.z = p.cz;
              p.needsGround = true;
              p.distance += step;
            }
          }
        }
      }

      if (nearSim && p.needsGround) {
        pos.y = world.ground(pos.x, pos.z) + .29;
        p.needsGround = false;
      }

      const dxp = pos.x - px, dyp = pos.y - py, dzp = pos.z - pz;
      const distSq = dxp * dxp + dyp * dyp + dzp * dzp;
      if (isTalking) {
        heapInsert(i, -1, cap);
      } else if (distSq < maxDistSq) {
        heapInsert(i, distSq, cap);
      }
    }

    // --- Pass 2: Write GPU instance matrices & colors for the selected visible campus pedestrians ---
    let packCount = 0;
    let beanieCount = 0;
    let umbrellaCount = 0;
    let profGearCount = 0;
    let policeGearCount = 0;
    let workerGearCount = 0;

    for (let slot = 0; slot < visibleCount; slot++) {
      const p = people[heapIdx[slot]];
      p.visible = true;

      const pos = p.position;
      const isTalking = p === talking;
      const isWalker = p.kind === 'walker';
      const moving = isWalker && !isTalking && p.pause <= 0 && p.hit <= 0;
      const carryingUmbrella = umbrellaActive && isWalker && p.hasUmbrella && p.hit <= 0;
      const role = p.role || 'student';

      const jacketColor = role === 'police'
        ? policeNavyColor
        : role === 'professor'
          ? profJacketPalette[p.jacketIdx]
          : role === 'worker'
            ? workerShirtPalette[p.jacketIdx]
            : jacketPalette[p.jacketIdx];
      const pantsColor = role === 'police'
        ? policePantsColor
        : role === 'professor'
          ? profPantsPalette[p.pantsIdx]
          : role === 'worker'
            ? workerPantsPalette[p.pantsIdx]
            : pantsPalette[p.pantsIdx];

      // Snowball hit duck / recoil
      const recoil = p.hit > 0 ? Math.min(1, p.hit * 1.45) : 0;
      const recoilRoll = recoil > 0 ? Math.sin(p.hit * 14) * recoil * .48 : 0;
      const duck = recoil * .55;

      // Walk stride or idle hangout animation
      const stridePhase = p.distance * 4.45 + p.phase;
      const stride = moving ? Math.sin(stridePhase) : 0;
      const strideAmp = moving ? (.44 + (speedMult - 1) * .28) : 0;
      const bob = moving
        ? Math.abs(stride) * .030
        : Math.sin(animTime * 2.1 + p.phase) * .007;

      const torsoPitch = recoil > 0
        ? .26 * recoil
        : moving
          ? .05 + rainLean + Math.max(0, speedMult - 1) * .12
          : .02 * Math.sin(animTime * 1.3 + p.phase);
      const torsoTwist = moving ? -stride * .085 : 0;
      const torsoSway = moving ? stride * .026 : 0;

      // Root transform (world position, heading, build variation, hit recoil)
      _dummy.position.set(pos.x, pos.y, pos.z);
      _dummy.rotation.set(0, p.yaw, recoilRoll, 'YXZ');
      _dummy.scale.set(p.scaleXZ, p.scaleY, p.scaleXZ);
      _dummy.updateMatrix();
      _rootMat.copy(_dummy.matrix);

      // Torso transform
      _limb.position.set(0, bob - duck * .22, duck * .07);
      _limb.rotation.set(torsoPitch, torsoTwist, torsoSway, 'YXZ');
      _limb.scale.set(1, 1, 1);
      _limb.updateMatrix();
      _torsoMat.multiplyMatrices(_rootMat, _limb.matrix);

      torsoMesh.setMatrixAt(slot, _torsoMat);
      torsoMesh.setColorAt(slot, jacketColor);

      if (role === 'student') {
        packMesh.setMatrixAt(packCount, _torsoMat);
        packMesh.setColorAt(packCount, packPalette[p.packIdx]);
        packCount++;
      } else if (role === 'professor') {
        profGearMesh.setMatrixAt(profGearCount, _torsoMat);
        profGearMesh.setColorAt(profGearCount, profSatchelPalette[p.packIdx]);
        profGearCount++;
      } else if (role === 'police') {
        policeGearMesh.setMatrixAt(policeGearCount, _torsoMat);
        policeGearMesh.setColorAt(policeGearCount, policeTintColor);
        policeGearCount++;
      } else if (role === 'worker') {
        workerGearMesh.setMatrixAt(workerGearCount, _torsoMat);
        workerGearMesh.setColorAt(workerGearCount, workerVestPalette[p.packIdx]);
        workerGearCount++;
      }

      // Head (+ optional knit beanie) transform in torso space
      let headPitch = 0;
      let headYaw = 0;
      if (role !== 'police' && role !== 'worker') {
        if (isTalking) {
          headPitch = Math.sin(animTime * 3.4 + p.phase) * .06;
        } else if (!isWalker) {
          headYaw = Math.sin(animTime * .85 + p.talkPhase) * .18;
          headPitch = Math.sin(animTime * 2.6 + p.gestureSeed) * .05;
        } else if (rainLean > 0 && !carryingUmbrella) {
          headPitch = .14 * wStrength;
        }
      }
      _limb.position.set(0, 1.54, .02);
      _limb.rotation.set(headPitch, headYaw, 0, 'YXZ');
      _limb.scale.set(1, 1, 1);
      _limb.updateMatrix();
      _worldMat.multiplyMatrices(_torsoMat, _limb.matrix);

      headMesh.setMatrixAt(slot, _worldMat);
      headMesh.setColorAt(slot, skinPalette[p.skinIdx]);

      if (role === 'student' && p.beanieThreshold < beanieChance) {
        beanieMesh.setMatrixAt(beanieCount, _worldMat);
        beanieMesh.setColorAt(beanieCount, beaniePalette[p.beanieIdx]);
        beanieCount++;
      }

      // Legs (left & right in 1 shared InstancedMesh)
      const legBaseSlot = slot * 2;
      const legScaleY = 1 - duck * .26;
      const hipY = .86 - duck * .20;
      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        const side = sideIdx === 0 ? -1 : 1;
        const legSwing = moving ? Math.sin(stridePhase + sideIdx * Math.PI) * strideAmp : 0;
        _limb.position.set(side * .105, hipY, 0);
        _limb.rotation.set(legSwing - duck * .30, 0, 0, 'YXZ');
        _limb.scale.set(1, legScaleY, 1);
        _limb.updateMatrix();
        _worldMat.multiplyMatrices(_rootMat, _limb.matrix);
        legsMesh.setMatrixAt(legBaseSlot + sideIdx, _worldMat);
        legsMesh.setColorAt(legBaseSlot + sideIdx, pantsColor);
      }

      // Arms (left & right in 1 shared InstancedMesh)
      const armBaseSlot = slot * 2;
      const hangoutTalker = !isWalker && !isTalking && Math.sin(animTime * .55 + p.gestureSeed) > .45;
      for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
        const side = sideIdx === 0 ? -1 : 1;
        let armX = 0;
        let armZ = side * .05;
        if (recoil > 0) {
          armX = -1.15 * recoil;
          armZ = side * (.24 * recoil);
        } else if (carryingUmbrella && sideIdx === 1) {
          armX = -.78 + Math.sin(stridePhase) * .04;
          armZ = .08;
        } else if (role === 'professor' && sideIdx === 0) {
          // Left hand carries briefcase steadier at side
          armX = moving ? -Math.sin(stridePhase) * .18 : 0;
          armZ = -.08;
        } else if (moving) {
          armX = -Math.sin(stridePhase + sideIdx * Math.PI) * strideAmp * .82;
          armZ = side * .06;
        } else if (hangoutTalker) {
          const gest = Math.sin(animTime * 4.2 + p.phase + sideIdx * 1.6);
          armX = -.34 + gest * .20;
          armZ = side * (.12 + Math.abs(gest) * .06);
        }
        _limb.position.set(side * .22, 1.38, 0);
        _limb.rotation.set(armX, 0, armZ, 'YXZ');
        _limb.scale.set(1, 1, 1);
        _limb.updateMatrix();
        _worldMat.multiplyMatrices(_torsoMat, _limb.matrix);
        armsMesh.setMatrixAt(armBaseSlot + sideIdx, _worldMat);
        armsMesh.setColorAt(armBaseSlot + sideIdx, jacketColor);
      }

      // Rain umbrella (active ONLY when raining, held in right hand over head)
      if (carryingUmbrella) {
        _limb.position.set(.21, 1.32, .24);
        _limb.rotation.set(.12 + Math.sin(stridePhase) * .03, 0, .14, 'YXZ');
        _limb.scale.set(1, 1, 1);
        _limb.updateMatrix();
        _worldMat.multiplyMatrices(_torsoMat, _limb.matrix);
        umbrellaMesh.setMatrixAt(umbrellaCount, _worldMat);
        umbrellaMesh.setColorAt(umbrellaCount, umbrellaPalette[p.umbrellaIdx]);
        umbrellaCount++;
      }
    }

    // Finalize GPU instanced draw counts & dirty flags
    const hasVisible = visibleCount > 0;
    torsoMesh.count = visibleCount;
    headMesh.count = visibleCount;
    packMesh.count = packCount;
    legsMesh.count = visibleCount * 2;
    armsMesh.count = visibleCount * 2;
    beanieMesh.count = beanieCount;
    umbrellaMesh.count = umbrellaCount;
    profGearMesh.count = profGearCount;
    policeGearMesh.count = policeGearCount;
    workerGearMesh.count = workerGearCount;

    torsoMesh.visible = hasVisible;
    headMesh.visible = hasVisible;
    packMesh.visible = packCount > 0;
    legsMesh.visible = hasVisible;
    armsMesh.visible = hasVisible;
    beanieMesh.visible = beanieCount > 0;
    umbrellaMesh.visible = umbrellaCount > 0;
    profGearMesh.visible = profGearCount > 0;
    policeGearMesh.visible = policeGearCount > 0;
    workerGearMesh.visible = workerGearCount > 0;

    if (hasVisible) {
      torsoMesh.instanceMatrix.needsUpdate = true;
      torsoMesh.instanceColor.needsUpdate = true;
      headMesh.instanceMatrix.needsUpdate = true;
      headMesh.instanceColor.needsUpdate = true;
      legsMesh.instanceMatrix.needsUpdate = true;
      legsMesh.instanceColor.needsUpdate = true;
      armsMesh.instanceMatrix.needsUpdate = true;
      armsMesh.instanceColor.needsUpdate = true;
    }
    if (packCount > 0) {
      packMesh.instanceMatrix.needsUpdate = true;
      packMesh.instanceColor.needsUpdate = true;
    }
    if (beanieCount > 0) {
      beanieMesh.instanceMatrix.needsUpdate = true;
      beanieMesh.instanceColor.needsUpdate = true;
    }
    if (umbrellaCount > 0) {
      umbrellaMesh.instanceMatrix.needsUpdate = true;
      umbrellaMesh.instanceColor.needsUpdate = true;
    }
    if (profGearCount > 0) {
      profGearMesh.instanceMatrix.needsUpdate = true;
      profGearMesh.instanceColor.needsUpdate = true;
    }
    if (policeGearCount > 0) {
      policeGearMesh.instanceMatrix.needsUpdate = true;
      policeGearMesh.instanceColor.needsUpdate = true;
    }
    if (workerGearCount > 0) {
      workerGearMesh.instanceMatrix.needsUpdate = true;
      workerGearMesh.instanceColor.needsUpdate = true;
    }
  }

  function hit(find) {
    for (let slot = 0; slot < visibleCount; slot++) {
      const student = people[heapIdx[slot]];
      if (!student.visible || !find(student.position)) continue;
      student.hit = .85;
      student.pause = Math.max(student.pause, .55);
      return true;
    }
    return false;
  }

  function nearby(player, maxDistance = 4.5) {
    let closest = null;
    let range = maxDistance * maxDistance;
    for (let i = 0; i < people.length; i++) {
      const student = people[i];
      if (!student.active) continue;
      const distance = student.position.distanceToSquared(player);
      if (distance >= range) continue;
      closest = student;
      range = distance;
    }
    if (!closest && maxDistance === Infinity && people.length > 0) {
      for (let i = 0; i < people.length; i++) {
        const student = people[i];
        const distance = student.position.distanceToSquared(player);
        if (distance >= range) continue;
        closest = student;
        range = distance;
      }
    }
    return closest;
  }

  return {
    update,
    hit,
    nearby,
    count: people.length,
    get outdoor() { return outdoorCount; },
    get visible() { return visibleCount; },
  };
}

// Shared CityBus Campus Loop assets (built lazily once for all buses)
let busAssets = null;
function getBusAssets() {
  if (busAssets) return busAssets;

  const bodyParts = [
    // Main cream cabin body & lower charcoal skirt
    coloredGeo(new T.BoxGeometry(2.60, 2.34, 10.22), '#ede9dc', 0, 1.94, -.04),
    coloredGeo(new T.BoxGeometry(2.62, .44, 10.30), '#283038', 0, .68, 0),
    // Crisp Old Gold CityBus wrap stripe & upper pinstripe
    coloredGeo(new T.BoxGeometry(2.64, .34, 10.34), '#c49b4f', 0, 1.14, 0),
    coloredGeo(new T.BoxGeometry(2.63, .07, 10.26), '#20262c', 0, 1.34, -.02),
    // Sloped front windshield brow & nose bumper
    coloredGeo(new T.BoxGeometry(2.58, .38, .48), '#e6e1d2', 0, 3.04, 4.98, .24),
    coloredGeo(new T.BoxGeometry(2.64, .28, .22), '#1f252b', 0, .68, 5.20),
    coloredGeo(new T.BoxGeometry(2.64, .28, .22), '#1f252b', 0, .68, -5.20),
    // Front grille vents
    coloredGeo(new T.BoxGeometry(1.18, .32, .06), '#232a30', 0, 1.02, 5.18),
    // Roof AC pods & transit vents
    coloredGeo(new T.BoxGeometry(1.78, .24, 2.55), '#dcd7c9', 0, 3.22, .65),
    coloredGeo(new T.BoxGeometry(1.52, .20, 1.75), '#d4cfc1', 0, 3.20, -2.55),
    coloredGeo(new T.BoxGeometry(1.66, .08, 2.40), '#3b4248', 0, 3.35, .65),
    // Entry door frame on curbside (+X)
    coloredGeo(new T.BoxGeometry(.05, 1.92, .96), '#222a31', 1.315, 1.68, 3.65),
  ];

  // Side mirrors, wheel arches, tires & silver hubcaps
  for (const side of [-1, 1]) {
    bodyParts.push(
      coloredGeo(new T.BoxGeometry(.06, .06, .34), '#252b31', side * 1.44, 2.34, 5.14),
      coloredGeo(new T.BoxGeometry(.16, .36, .08), '#1c2228', side * 1.54, 2.18, 5.28),
    );
    for (const z of [-3.22, 3.12]) {
      bodyParts.push(
        // Wheel arch surround
        coloredGeo(new T.BoxGeometry(.16, .20, 1.24), '#1f252b', side * 1.28, 1.05, z),
        // Tire
        coloredGeo(new T.CylinderGeometry(.50, .50, .28, 14), '#1b2024', side * 1.19, .52, z, 0, 0, Math.PI / 2),
        // Metallic hubcap
        coloredGeo(new T.CylinderGeometry(.26, .26, .30, 10), '#aeb5ba', side * 1.19, .52, z, 0, 0, Math.PI / 2),
      );
    }
  }

  // Warm glowing passenger interior windows + sloped front/rear windshields
  const windowParts = [
    new T.BoxGeometry(2.38, .96, .08).rotateX(-.09).translate(0, 2.26, 5.13),
    new T.BoxGeometry(2.34, .82, .08).translate(0, 2.26, -5.14),
    // Curbside glass door panes
    new T.BoxGeometry(.05, 1.48, .76).translate(1.32, 1.90, 3.65),
  ];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      if (side === 1 && i === 4) continue; // front door occupies slot on curbside
      windowParts.push(new T.BoxGeometry(.06, .88, 1.46).translate(side * 1.305, 2.24, i * 1.82 - 3.62));
    }
  }

  // Glowing headlights, red taillights, and amber roof clearance markers
  const lampParts = [];
  for (const side of [-1, 1]) {
    lampParts.push(
      coloredGeo(new T.BoxGeometry(.40, .20, .07), '#fff0c4', side * .88, 1.01, 5.18),
      coloredGeo(new T.BoxGeometry(.36, .22, .07), '#ff463c', side * .92, 1.08, -5.18),
      coloredGeo(new T.BoxGeometry(.18, .10, .06), '#ffb94d', side * 1.06, 3.04, 5.12),
      coloredGeo(new T.BoxGeometry(.18, .10, .06), '#ff5244', side * 1.06, 3.04, -5.13),
    );
  }
  for (const x of [-.32, 0, .32]) {
    lampParts.push(coloredGeo(new T.BoxGeometry(.11, .08, .06), '#ffc25c', x, 3.16, 5.06));
  }

  const sign = document.createElement('canvas');
  sign.width = 256;
  sign.height = 56;
  const ctx = sign.getContext('2d');
  ctx.fillStyle = '#12161b';
  ctx.fillRect(0, 0, 256, 56);
  ctx.strokeStyle = '#d4b78266';
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 250, 50);
  ctx.fillStyle = '#ffd478';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CAMPUS LOOP', 128, 30);
  const signTexture = new T.CanvasTexture(sign);
  signTexture.colorSpace = T.SRGBColorSpace;

  const frontSignGeo = new T.BoxGeometry(1.94, .38, .07);
  const sideSignGeo = new T.BoxGeometry(.05, .28, 1.32);

  busAssets = {
    bodyGeo: mergeColored(bodyParts),
    bodyMat: new T.MeshLambertMaterial({ vertexColors: true }),
    windowGeo: mergePlain(windowParts),
    windowMat: new T.MeshLambertMaterial({ color: '#394b56', emissive: '#ffce80', emissiveIntensity: .38 }),
    lampGeo: mergeColored(lampParts),
    lampMat: new T.MeshBasicMaterial({ vertexColors: true }),
    frontSignGeo,
    sideSignGeo,
    signMat: new T.MeshBasicMaterial({ map: signTexture }),
  };
  return busAssets;
}

function busModel() {
  const a = getBusAssets();
  const model = new T.Group();
  model.add(
    new T.Mesh(a.bodyGeo, a.bodyMat),
    new T.Mesh(a.windowGeo, a.windowMat),
    new T.Mesh(a.lampGeo, a.lampMat),
  );
  const frontSign = new T.Mesh(a.frontSignGeo, a.signMat);
  frontSign.position.set(0, 2.91, 5.15);
  const sideSign = new T.Mesh(a.sideSignGeo, a.signMat);
  sideSign.position.set(1.31, 2.84, 2.55);
  model.add(frontSign, sideSign);
  return model;
}

export function campusBuses(scene, world, landmarks) {
  const router = makeRouter(world.roads, true);
  const destinations = ['Shreve Hall', 'Purdue Memorial Union', 'Target', 'Neon Cactus', 'Mackey Arena'];
  const stops = destinations.map(name => landmarks.find(p => p.name === name));
  const ids = stops.map(p => router.near(p.x, p.z));
  const paths = ids.map((id, i) => router.route(id, ids[(i + 1) % ids.length]));
  const buses = [0, 2, 4].map(leg => {
    const model = busModel(), path = paths[leg];
    scene.add(model);
    return { model, leg, segment: 1, wait: 15, arrived: leg, x: path[0][0], z: path[0][1], heading: 0 };
  });
  const assets = getBusAssets();
  function update(dt, evening = .5) {
    const glow = T.MathUtils.clamp(evening, 0, 1);
    assets.windowMat.emissiveIntensity = .16 + glow * .76;
    assets.lampMat.color.setScalar(.74 + glow * .34);
    for (let i = 0; i < buses.length; i++) {
      const bus = buses[i];
      if (bus.wait > 0) bus.wait = Math.max(0, bus.wait - dt);
      else {
        const path = paths[bus.leg], pt = path[bus.segment];
        const dx = pt[0] - bus.x, dz = pt[1] - bus.z, length = Math.hypot(dx, dz);
        const step = 10 * dt;
        if (length <= step) {
          bus.x = pt[0]; bus.z = pt[1]; bus.segment++;
          if (bus.segment >= path.length) {
            bus.leg = (bus.leg + 1) % paths.length;
            bus.arrived = bus.leg;
            bus.segment = 1;
            bus.wait = 16;
          }
        } else {
          bus.x += dx * step / length;
          bus.z += dz * step / length;
          bus.heading = Math.atan2(dx, dz);
        }
      }
      bus.model.position.set(bus.x, world.ground(bus.x, bus.z) + .28, bus.z);
      bus.model.rotation.y = bus.heading;
    }
  }
  update(0);
  return { buses, update, destinations };
}
