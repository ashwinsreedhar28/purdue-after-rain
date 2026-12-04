import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRouter } from './routing.js';

const vehicleMaterial = new T.MeshLambertMaterial({ vertexColors: true });
const windshieldMaterial = new T.MeshLambertMaterial({ color: '#5c7a86', transparent: true, opacity: .60, depthWrite: false });
const lampGlowMaterial = new T.MeshBasicMaterial({ vertexColors: true });

const colors = ['#7e747a', '#a84e3d', '#c5c9be', '#476b7e', '#b6975d', '#344755', '#5e6b5c'];
const riderJackets = ['#b69458', '#7d525a', '#55727e', '#4f5d52', '#9d6a4c'];
const helmetColors = ['#262b30', '#c7a259', '#d8d3c8', '#7e484a', '#395264'];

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

// Single shared scooter LED geometry so player/peer scooter disposal never leaks GPU buffers
const scooterLampGeometry = (() => {
  const parts = [
    // Bright front stem white LED headlight
    paint(new T.BoxGeometry(.095, .072, .05).translate(0, .96, .43), '#fff7dc'),
    // Rear deck ruby taillight strip
    paint(new T.BoxGeometry(.16, .048, .04).translate(0, .23, -.52), '#ff463c'),
  ];
  const merged = mergeGeometries(parts);
  parts.forEach(g => g.dispose());
  return merged;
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
    add(new T.CylinderGeometry(r, r, w, 12).rotateZ(Math.PI / 2).translate(x, y, z), '#1a2023');
    if (hub) {
      add(new T.CylinderGeometry(r * .56, r * .56, w + .018, 8).rotateZ(Math.PI / 2).translate(x, y, z), '#b6bdc2');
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
    const mesh = new T.Mesh(mergeGeometries(parts), vehicleMaterial);
    parts.forEach(g => g.dispose());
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
  // Tapered rear trunk deck (sedan) or compact hatch lip
  if (style === 0) {
    box(1.66, .14, length * .20, 0, .86, -half + length * .13, finish, -.06);
  }
  // Sculpted roof cap (aligned at y≈1.43 for style===2 so police lightbar sits flush!)
  box(1.44, .11, cabinLen * .82, 0, roofY, cabinZ - .04, finish);
  // Subtle roof rails on crossover
  if (style === 2) {
    for (const x of [-.66, .66]) box(.05, .045, cabinLen * .74, x, roofY + .065, cabinZ - .04, '#2a3238');
  }

  // A, B, and C cabin pillars so windows look cleanly framed
  const frontGlassZ = cabinZ + cabinLen * .48;
  const backGlassZ = cabinZ - cabinLen * .48;
  for (const x of [-.73, .73]) {
    box(.085, .52, .09, x, 1.11, frontGlassZ - .06, finish, -.34);
    box(.085, .50, .10, x, 1.11, cabinZ + .02, '#22282d');
    box(.095, .50, .16, x, 1.11, backGlassZ + .08, finish, style === 1 ? .22 : .30);
    // Side mirrors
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

  // Glowing warm headlights & ruby taillights (modulated by evening)
  for (const x of [-.59, .59]) {
    lamp(.36, .14, .05, x, .67, half + .01, '#fff3cf');
    lamp(.12, .12, .05, x * 1.26, .66, half - .02, '#ffb648');
    lamp(.38, .13, .05, x, .70, -half - .005, '#ff433a');
  }
  // Rear center brake light
  lamp(.36, .045, .04, 0, roofY - .06, backGlassZ - .01, '#ff4a40');

  const bodyMesh = new T.Mesh(mergeGeometries(parts), vehicleMaterial);
  parts.forEach(g => g.dispose());
  const glassMesh = new T.Mesh(mergeGeometries(glassParts), windshieldMaterial);
  glassParts.forEach(g => g.dispose());
  const glowMesh = new T.Mesh(mergeGeometries(lampParts), lampGlowMaterial);
  lampParts.forEach(g => g.dispose());

  const car = new T.Group();
  car.add(bodyMesh, glassMesh, glowMesh);
  return car;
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

function loopFor(router, points) {
  const ids = points.map(([x, z]) => router.near(x, z));
  const line = [];
  for (let i = 0; i < ids.length; i++) {
    const leg = router.route(ids[i], ids[(i + 1) % ids.length]);
    if (leg.length < 2) return [];
    line.push(...leg.slice(0, -1));
  }
  return line.map((a, i) => {
    const b = line[(i + 1) % line.length], mx = b[0] - a[0], mz = b[1] - a[1];
    const length = Math.hypot(mx, mz);
    return { a, b, length, dx: mx / (length || 1), dz: mz / (length || 1) };
  }).filter(segment => segment.length > .05);
}

const carLoops = [
  [[390, 512], [762, 664], [1084, 718], [388, 717], [298, 515]],
  [[199, 507], [387, 511], [485, 318], [290, 173], [267, 409]],
  [[-901, 491], [-456, 489], [-349, -63], [-591, -318], [-1018, -120]],
  [[-200, -520], [295, -260], [490, 246], [435, 529], [-456, 510], [-451, -300]],
];
const scooterLoops = [
  [[-5, 13], [6, 150], [201, 428], [402, 529], [258, 407]],
  [[-885, 205], [-616, 220], [-471, 98], [-106, -20], [-512, -120]],
  [[390, 611], [534, 723], [695, 650], [851, 620], [490, 527]],
];

function vehicleRangeSq(tier) {
  if (tier === 0 || tier === 'Low') return 200 * 200;
  if (tier === 2 || tier === 'High') return 360 * 360;
  return 300 * 300;
}

export function streetLife(scene, world, traffic) {
  const cars = makeRouter(world.roads, true);
  const rideable = world.roads.filter(([type, , , , walk]) => walk !== false && !['trunk', 'primary_link', 'trunk_link', 'motorway', 'steps'].includes(type));
  const scooters = makeRouter(rideable, false, true);
  const agents = [];
  function spawn(loops, router, scooter, count) {
    loops.forEach((waypoints, routeIndex) => {
      const path = loopFor(router, waypoints);
      if (!path.length) return;
      const total = path.reduce((sum, edge) => sum + edge.length, 0);
      const stops = path.map(edge => traffic.ruleFor(...edge.b, edge.dx, edge.dz));
      for (let i = 0; i < count; i++) {
        const mesh = vehicleMesh(scooter, routeIndex * count + i);
        scene.add(mesh);
        let offset = i === 0 ? 4 + routeIndex * 3 : total * (i + .15 + routeIndex * .04) / count, index = 0;
        while (index < path.length - 1 && offset >= path[index].length) offset -= path[index++].length;
        const speed = scooter ? 4.6 + (i % 4) * .42 : 8.4 + (i % 4) * .72;
        agents.push({ mesh, path, stops, index, offset, topSpeed: speed, speed, wait: 0, held: -1, scooter });
      }
    });
  }
  spawn(carLoops, cars, false, 5);
  spawn(scooterLoops, scooters, true, 4);

  function update(dt, seconds, player, evening = .5, tier = 1) {
    const glow = T.MathUtils.clamp(evening, 0, 1);
    lampGlowMaterial.color.setScalar(.68 + glow * .42);
    const maxDistSq = vehicleRangeSq(tier);
    const px = player.x, pz = player.z;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      let segment = a.path[a.index];
      const left = segment.length - a.offset, rule = a.stops[a.index];
      const shouldHold = rule?.kind === 'stop' && a.held !== a.index;
      const red = rule?.kind === 'traffic_signals' && !traffic.green(rule, seconds);
      const stopping = left < 17 && (shouldHold || red);
      const goal = stopping ? Math.min(a.topSpeed, Math.max(0, (left - 1.5) * 1.35)) : a.topSpeed;
      if (shouldHold && left < 2.3 && a.speed < 1.25) { a.wait = 1.25; a.held = a.index; }
      a.wait = Math.max(0, a.wait - dt);
      a.speed = T.MathUtils.lerp(a.speed, a.wait > 0 ? 0 : goal, Math.min(1, dt * (stopping ? 5 : 2.2)));
      const advance = a.wait > 0 ? 0 : a.speed * dt;
      a.offset += red && stopping ? Math.min(advance, Math.max(0, left - .8)) : advance;
      while (a.offset >= segment.length) {
        a.offset -= segment.length;
        a.index = (a.index + 1) % a.path.length;
        a.held = -1;
        segment = a.path[a.index];
      }
      const lane = a.scooter ? .76 : 1.46;
      const x = segment.a[0] + segment.dx * a.offset - segment.dz * lane;
      const z = segment.a[1] + segment.dz * a.offset + segment.dx * lane;
      a.mesh.position.set(x, world.ground(x, z) + .31, z);
      const dxp = x - px, dzp = z - pz;
      a.mesh.visible = dxp * dxp + dzp * dzp < maxDistSq;
      let heading = Math.atan2(segment.dx, segment.dz);
      if (a.offset < 3) {
        const previous = a.path[(a.index + a.path.length - 1) % a.path.length];
        const initial = Math.atan2(previous.dx, previous.dz);
        const turn = Math.atan2(Math.sin(heading - initial), Math.cos(heading - initial));
        heading = initial + turn * a.offset / 3;
      }
      a.mesh.rotation.y = heading;
    }
  }
  const scooterCount = agents.filter(a => a.scooter).length;
  const poses = () => agents.map(a => [a.mesh.position.x, a.mesh.position.z]);
  return { update, poses, stats: { cars: agents.length - scooterCount, scooters: scooterCount } };
}
