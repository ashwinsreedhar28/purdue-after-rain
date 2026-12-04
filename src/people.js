import { punchFlag, waveFlag } from './emotes.js';
import { studentProfile } from './majors.js';
import * as T from 'three';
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

const detailMaterial = new T.MeshLambertMaterial({ vertexColors: true });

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

export function person(jacket, skin = '#ac765b', styleSeed) {
  const model = new T.Group();
  const coat = new T.MeshLambertMaterial({ color: jacket });
  const tone = new T.MeshLambertMaterial({ color: skin });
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
  part(torso, packGeo, detailMaterial, 0, 0, 0);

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

const studentJackets = [
  '#8e5c5c', '#6c7c8c', '#c1a26a', '#5d7c79',
  '#4f5e67', '#a18f7e', '#9c6c4e', '#434952',
];
const skinTones = ['#a6755b', '#ca9c7e', '#744a39', '#996750', '#b88668'];

function tierRadiusSq(tier) {
  if (tier === 0 || tier === 'Low') return 95 * 95;
  if (tier === 2 || tier === 'High') return 160 * 160;
  return 135 * 135;
}

export function students(scene, world, landmarks) {
  const router = makeRouter(world.roads);
  const keys = ['Shreve Hall', 'Engineering Fountain', 'Purdue Memorial Union', "Harry’s Chocolate Shop", 'Target', 'Mackey Arena', 'Neon Cactus', 'WALC', 'Earhart Hall', 'VERVE West Lafayette', 'Campus Edge on Pierce', 'RISE on Chauncey', 'Windsor Halls'];
  const goals = keys.map(name => landmarks.find(p => p.name === name)).filter(Boolean);
  const links = goals.map(p => router.near(p.x, p.z));
  const paths = links.map(a => links.map(b => router.route(a, b)));
  const people = [];
  const departure = [1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 0, 5, 6, 7, 7, 7, 8, 9, 10, 11, 12, 0, 2, 1, 7, 12, 6];
  for (let i = 0; i < 96; i++) {
    const avatar = person(studentJackets[i % studentJackets.length], skinTones[i % skinTones.length], i);
    // Put the first groups on pedestrian routes leaving familiar destinations.
    const a = departure[i] ?? i % goals.length;
    let b = (i * 5 + Math.floor(i / goals.length) * 3 + 1) % goals.length;
    if (a === b) b = (b + 2) % goals.length;
    const path = paths[a][b];
    if (path.length < 2) continue;
    let segment = 1, point = path[0];
    if (i < departure.length) {
      let remaining = 7 + (i % 4) * 7;
      while (segment < path.length) {
        const [ax, az] = path[segment - 1], [bx, bz] = path[segment];
        const length = Math.hypot(bx - ax, bz - az);
        if (remaining <= length) {
          const t = remaining / Math.max(length, .01);
          point = [ax + (bx - ax) * t, az + (bz - az) * t];
          break;
        }
        remaining -= length;
        point = path[segment++];
      }
    } else {
      segment = Math.min(path.length - 1, Math.max(1, Math.floor((i % 9 + 1) * path.length / 10)));
      point = path[segment - 1];
    }
    const [x, z] = point;
    avatar.model.position.set(x, world.ground(x, z) + .30, z);
    scene.add(avatar.model);
    people.push({ avatar, position: avatar.model.position, profile: studentProfile(people.length), a, b, path, segment, pause: 0, hit: 0, distance: 0, speed: 1.18 + (i % 7) * .12 });
  }
  const morningOrder = [1, 2, 7, 8, 12];
  const middayOrder = [1, 2, 5, 7];
  const lunchOrder = [2, 3, 4, 8];
  const afternoonOrder = [1, 5, 0, 7, 12];
  const eveningOrder = [2, 3, 4, 5, 6, 9, 10, 11];
  const nightOrder = [6, 3, 0, 8, 9, 10, 11, 12];
  function schedule(hour, b, i) {
    const ordering = hour < 9 ? morningOrder : hour < 12 ? middayOrder : hour < 14 ? lunchOrder : hour < 17 ? afternoonOrder : hour < 21 ? eveningOrder : nightOrder;
    return ordering[(i + b) % ordering.length] % goals.length;
  }
  function update(dt, hour, player, talking = null, tier = 1) {
    const maxDistSq = tierRadiusSq(tier);
    const px = player.x, py = player.y, pz = player.z;
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      const model = p.avatar.model;
      const pos = model.position;
      const dxp = pos.x - px, dyp = pos.y - py, dzp = pos.z - pz;
      const visible = dxp * dxp + dyp * dyp + dzp * dzp < maxDistSq;
      model.visible = visible;
      p.hit = Math.max(0, p.hit - dt);
      model.rotation.z = Math.sin(p.hit * 11) * p.hit * .55;
      if (p === talking) {
        model.rotation.y = Math.atan2(px - pos.x, pz - pos.z);
        p.avatar.pose(0, false);
        continue;
      }
      if (p.pause > 0) { p.pause -= dt; continue; }
      if (p.segment >= p.path.length) {
        p.a = p.b; p.b = schedule(hour, p.b, i);
        if (p.a === p.b) p.b = (p.b + 1) % goals.length;
        p.path = paths[p.a][p.b]; p.segment = 1; p.pause = 5 + i % 8;
        p.avatar.pose(0, false);
        continue;
      }
      const nextPt = p.path[p.segment];
      const dx = nextPt[0] - pos.x, dz = nextPt[1] - pos.z;
      const length = Math.hypot(dx, dz);
      const step = p.speed * dt;
      if (length < step + .08) { p.segment++; continue; }
      pos.x += dx * step / length;
      pos.z += dz * step / length;
      pos.y = world.ground(pos.x, pos.z) + .29;
      model.rotation.y = Math.atan2(dx, dz);
      p.distance += step;
      if (visible) p.avatar.pose(p.distance, true);
    }
  }
  function hit(find) {
    for (let i = 0; i < people.length; i++) {
      const student = people[i];
      if (!student.avatar.model.visible || !find(student.avatar.model.position)) continue;
      student.hit = .65;
      student.pause = Math.max(student.pause, .40);
      student.avatar.pose(0, false, true);
      return true;
    }
    return false;
  }
  function nearby(player, maxDistance = 4.5) {
    let closest = null, range = maxDistance ** 2;
    for (let i = 0; i < people.length; i++) {
      const student = people[i];
      const distance = student.avatar.model.position.distanceToSquared(player);
      if (distance >= range) continue;
      closest = student;
      range = distance;
    }
    return closest;
  }
  return { update, hit, nearby, count: people.length };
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
