import { landmarkBuilder, landmarkFinish } from '../landmark-builder.js';
import * as T from 'three';

const limestone = '#a9a397';
const band = '#c4bbae';
const brick = '#79564d';
const slate = '#393840';
const dark = '#292c31';
const windowLight = '#b98e58';

// Each model is assembled in local coordinates, then batched into one opaque mesh.
function masonry(scene, material, name, x, y, z, yaw = 0) {
  const builder=landmarkBuilder(scene,{x,y,z},material);
  const {model}=builder;
  model.rotation.y=yaw;
  function add(source, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    builder.add(source.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),
      color,color===brick?1:color===limestone||color===band?3:color===slate?2:landmarkFinish(color));
  }

  function box(w, h, d, x, y, z, color) {
    add(new T.BoxGeometry(w, h, d), color, x, y, z);
  }

  function shape(poly, depth, x, y, z, color, yaw = 0, holes = []) {
    const path = points => points.map(([px, py]) => new T.Vector2(px, py));
    const profile = new T.Shape(path(poly));
    profile.holes = holes.map(points => new T.Path(path(points)));
    add(new T.ExtrudeGeometry(profile, { depth, bevelEnabled: false }), color, x, y, z, 0, yaw);
  }

  const finish=()=>builder.finish(name);
  return { add, box, shape, finish, model };
}

function archTop(width, spring, segments = 12) {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const a = Math.PI * i / segments;
    return [width * .5 * Math.cos(a), spring + width * .5 * Math.sin(a)];
  });
}

function archedFront(m, width, spring, top, depth, x, y, z, color, yaw = 0) {
  const edge = width * .66;
  const outer = [[-edge, 0], [-width / 2, 0], ...archTop(width, spring).reverse(),
    [width / 2, 0], [edge, 0], [edge, top], [-edge, top]];
  m.shape(outer, depth, x, y, z, color, yaw);
}

function buildTower(scene, material, b) {
  const m = masonry(scene, material, 'Purdue Bell Tower', b.x, b.y, b.z, .72);
  const { add, box } = m;
  box(5.5, .36, 5.5, 0, .1, 0, limestone);
  box(5.05, 23.35, 5.05, 0, 20.05, 0, brick);
  for (const x of [-2.04, 2.04]) for (const z of [-2.04, 2.04]) {
    box(1.14, 8.1, 1.14, x, 4.25, z, limestone);
    box(1.35, .4, 1.35, x, .62, z, band);
    box(1.30, .25, 1.30, x, 4.65, z, band);
    box(.55, 22.2, .55, x * 1.12, 20.2, z * 1.12, '#6a4a43');
  }
  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const sx = Math.sin(angle), cz = Math.cos(angle);
    archedFront(m, 3.86, 2.1, 4.8, .42, sx * 2.26, 4.4, cz * 2.26, limestone, angle);
    archedFront(m, 3.58, .54, 2.34, .32, sx * 2.02, 39.80, cz * 2.02, band, angle);
    add(new T.CircleGeometry(1.12, 24), dark, sx * 2.59, 34.0, cz * 2.59, 0, angle);
    add(new T.CircleGeometry(1.02, 24), '#e7ddc2', sx * 2.61, 34.0, cz * 2.61, 0, angle);
    function mark(a, radius, w, h) {
      const px = Math.sin(a) * radius;
      const py = Math.cos(a) * radius;
      const tick = new T.BoxGeometry(w, h, .022).rotateZ(-a).translate(px, py, 2.632).rotateY(angle);
      add(tick, dark, 0, 34.0, 0);
    }
    for (let i = 0; i < 12; i++) mark(i * Math.PI / 6, .84, .043, .17);
    mark(-Math.PI / 3, .27, .074, .56);
    mark(Math.PI * .69, .40, .049, .82);
    add(new T.BoxGeometry(4.66, .20, .24).translate(0, 38.8, 2.31).rotateY(angle), band);
  }
  for (const h of [9.3, 21.2, 31.4]) {
    box(5.45, .18, 5.45, 0, h, 0, band);
    box(5.24, .33, 5.24, 0, h - .19, 0, limestone);
  }
  box(5.06, 5.52, 5.06, 0, 34.2, 0, limestone);
  box(5.24, .24, 5.24, 0, 37.1, 0, band);
  for (const x of [-1.95, 1.95]) for (const z of [-1.95, 1.95]) {
    box(.69, 5.11, .69, x, 39.72, z, band);
  }
  add(new T.CylinderGeometry(.38, .82, .95, 12), '#564844', 0, 39.3, 0);
  add(new T.CylinderGeometry(.82, .89, .19, 12), slate, 0, 38.84, 0);
  box(5.05, .53, 5.05, 0, 42.01, 0, limestone);
  box(5.33, .22, 5.33, 0, 42.41, 0, band);
  add(new T.ConeGeometry(3.60, 5.54, 4).rotateY(Math.PI / 4), '#654a48', 0, 45.35, 0);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 2 * i;
    for (const x of [-1.27, 0, 1.27]) {
      const from = new T.Vector3(x, 42.52, 2.57).applyAxisAngle(T.Object3D.DEFAULT_UP, a);
      const to = new T.Vector3(0, 48.08, 0);
      const rib = new T.CylinderGeometry(.024, .037, from.distanceTo(to), 4);
      rib.applyQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, to.clone().sub(from).normalize()));
      rib.translate(...from.add(to).multiplyScalar(.5).toArray());
      add(rib, band);
    }
  }
  add(new T.CylinderGeometry(.025, .095, .82, 6), band, 0, 48.38, 0);
  m.finish();
}

function buildFountain(scene, material, world) {
  const x = .75, z = -4.7, y = world.ground(x, z) + .28;
  const m = masonry(scene, material, 'Engineering Fountain', x, y, z);
  const { add, shape } = m;
  add(new T.CylinderGeometry(9.22, 9.31, .44, 28), limestone, 0, .22, 0);
  add(new T.CylinderGeometry(8.91, 8.91, .06, 28), '#557681', 0, .47, 0);
  add(new T.CylinderGeometry(.44, .52, .26, 12), '#929c9d', 0, .55, 0);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * i / 2 + Math.PI / 4;
    const nx = Math.cos(a), nz = -Math.sin(a);
    const offset = new T.Vector3(0, 0, -.25).applyAxisAngle(T.Object3D.DEFAULT_UP, a);
    const wing = [[1.08, .45], [8.18, .45], [8.18, .68], [7.4, .73], [6.45, .90],
      [5.58, 1.18], [4.8, 1.72], [4.05, 2.43], [3.36, 3.42], [2.77, 4.68],
      [2.23, 6.15], [1.88, 7.7], [1.65, 9.24], [1.55, 11.56], [1.05, 11.56]];
    shape(wing, .56, offset.x, 0, offset.z, i % 2 ? '#a7a49c' : '#b5aea0', a);
    for (let j = 0; j < 6; j++) {
      const lo = 1.48 + j * .18;
      shape([[lo, .50], [lo + .047, .50], [lo + 1.72, 2.7], [lo + 1.65, 2.74]],
        .026, -.034 * nz, 0, .031 * nx, j % 2 ? '#82796f' : '#968d7e', a);
    }
  }
  m.finish();

  const count = 350, vertices = new Float32Array(count * 3);
  const sprays = Array.from({ length: count }, (_, i) => ({
    phase: (i * .61803399) % 1,
    spread: .3 + ((i * .754877) % 1) * 1.1,
    angle: 2 * Math.PI * ((i * .381966) % 1),
    rise: 7.2 + 2.8 * ((i * .414214) % 1),
  }));
  const drops = new T.BufferGeometry();
  drops.setAttribute('position', new T.BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage));
  const spray = new T.Points(drops, new T.PointsMaterial({ color: '#b6d3da', size: .16, opacity: .66, transparent: true, depthWrite: false }));
  spray.boundingSphere = new T.Sphere(new T.Vector3(0, 5, 0), 6);
  m.model.add(spray);

  let seconds = 0;
  return dt => {
    seconds += dt;
    for (let i = 0; i < count; i++) {
      const { phase, spread, angle, rise } = sprays[i];
      const age = (phase + seconds * .66) % 1;
      const radius = (age * age + .07) * spread;
      vertices[i * 3] = Math.cos(angle) * radius;
      vertices[i * 3 + 1] = .52 + 4 * rise * age * (1 - age);
      vertices[i * 3 + 2] = Math.sin(angle) * radius;
    }
    drops.attributes.position.needsUpdate = true;
  };
}

function buildUnion(scene, material, b) {
  const m = masonry(scene, material, 'Purdue Memorial Union', 228.45, b.y, 448.7);
  const { add, box, shape } = m;
  box(24.1, 26.1, 11, 0, 13.05, -5.48, '#825f50');
  for (const x of [-11.25, 11.25]) {
    box(1.8, 27, 11.1, x, 13.5, -5.42, brick);
    for (let j = 0; j < 6; j++) box(1.85, .18, 11.25, x, 18.2 + 1.72 * j, -5.41, limestone);
  }
  for (const y of [20.2, 23.8, 25.4]) box(24.1, .20, 11.2, 0, y, -5.44, limestone);
  for (const x of [-9.3, -5.6, 0, 5.6, 9.3]) {
    box(.35, 3.5, .23, x, 25.3, .175, band);
    box(2.1, .35, .48, x, 26.66, .25, brick);
  }
  box(13.6, 9, .62, 0, 4.57, .50, limestone);
  box(9.7, 9.7, .31, 0, 8.95, .91, band);
  for (const x of [-5.7, 5.7]) box(1.31, 13.4, .87, x, 6.8, .82, limestone);
  function windows(x, y, w, h, z, columns) {
    const trim = [[-w / 2, 0], [w / 2, 0], ...archTop(w, h)];
    shape(trim, .10, x, y, z, limestone);
    const inset = w - .47;
    shape([[-inset / 2, 0], [inset / 2, 0], ...archTop(inset, h - .21)],
      .055, x, y + .18, z + .125, windowLight);
    for (let j = 1; j < columns; j++) {
      const dx = -inset / 2 + j * inset / columns;
      const height = h - .27 + Math.sqrt((inset / 2) ** 2 - dx ** 2);
      box(.105, height, .08, x + dx, y + height / 2 + .18, z + .22, band);
    }
    box(inset, .12, .09, x, y + h * .60, z + .21, band);
  }
  windows(0, 1.0, 7.95, 3.16, 1.13, 8);
  box(8.25, 5.15, .11, 0, 11.20, 1.12, windowLight);
  for (let i = -3; i <= 3; i++) box(.095, 5.18, .09, i * 1.12, 11.20, 1.21, band);
  for (const y of [10.5, 12.65]) box(8.25, .12, .09, 0, y, 1.21, band);
  windows(0, 15.3, 8.8, 3.8, .20, 7);
  for (let i = 0; i < 4; i++) {
    box(11.2 + i * .2, .25, 3.1 + i * .88, 0, .87 - i * .25, .94 - i * .05, band);
  }
  const roof = (left, right, z, width) => {
    // Long wing roofs are triangular prisms with the ridge aligned to State Street.
    const g = new T.ExtrudeGeometry(new T.Shape([
      new T.Vector2(-width / 2, 0), new T.Vector2(width / 2, 0), new T.Vector2(0, 4.25),
    ]), { depth: right - left, bevelEnabled: false });
    add(g, slate, left, 18.9, z, 0, Math.PI / 2);
  };
  roof(179 - 228.45, -12.4, -17.4, 28.3);
  roof(12.4, 273.9 - 228.45, -20.0, 25.8);
  for (const x of [-44, -36, -28, -20]) {
    windows(x, 5.4, 3.2, 4.15, -3.41, 3);
    windows(x, 13.0, 2.42, 2.09, -3.43, 2);
  }
  for (const x of [15.9, 21.5, 37.5, 42]) {
    const z = x < 25 ? -8.44 : -7.40;
    windows(x, 5.4, 3.2, 4.15, z, 3);
    windows(x, 13, 2.42, 2.09, z, 2);
  }
  m.finish();
}

export function buildMall(scene, material, world) {
  const tower = world.buildings.find(b => b.id === 301837711);
  if (tower) buildTower(scene, material, tower);
  const union = world.buildings.find(b => b.id === 117146490);
  if (union) buildUnion(scene, material, union);
  const update = buildFountain(scene, material, world);
  update(0);
  return update;
}
