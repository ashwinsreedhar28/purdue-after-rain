import * as T from 'three';
import { landmarkBuilder, landmarkFinish } from '../landmark-builder.js';

export const STEWART_ID = 117146484;
export const STEWART_HEIGHT = 19;

const brick = '#834d3e';
const limestone = '#b8ad9b';
const recess = '#8f8577';
const paving = '#8d8d88';
const mullion = '#a0a7ab';
const rail = '#777b7a';
const glass = ['#4f6668', '#40575e', '#647577', '#566368'];
const warmGlass = '#d9a45c';

export function buildStewart(scene, world, material) {
  const b = world.buildings.find(building => building.id === STEWART_ID);
  if (!b) return;
  const builder=landmarkBuilder(scene,b,material);
  const add=(geometry,color,finish)=>builder.add(geometry,color,finish??landmarkFinish(color));

  const split = 55.7;
  const roofY = x => x < split ? 11.8 : 15.2;
  const signedArea = b.ring.reduce((sum, [x, z], i, ring) => {
    const [nx, nz] = ring[(i + 1) % ring.length];
    return sum + x * nz - z * nx;
  }, 0);
  const ring = signedArea < 0 ? b.ring : [...b.ring].reverse();
  function polygon(points) {
    return new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  }

  function wall(a, p) {
    const [ax, az] = a, [px, pz] = p;
    const w = Math.hypot(px - ax, pz - az);
    if (w < .04) return;
    const angle = Math.atan2(az - pz, px - ax);
    const h = roofY((ax + px) / 2);
    const move = geo => geo.rotateY(angle).translate(ax - b.x, 0, az - b.z);
    const block = (width, height, depth, x, y, z, color, finish) => {
      const flat = depth < .15 && z < .10;
      const geo = flat ? new T.PlaneGeometry(width, height) : new T.BoxGeometry(width, height, depth);
      add(move(geo.translate(x, y, flat ? z + depth / 2 : z)), color, finish);
    };
    const openings = [];
    const bottom = -1.2;

    // The glazing sits behind an actual cutout and its continuous limestone jamb.
    function opening(x, y, width, height, { door = false, columns = 2, deep = .24, framed = false } = {}) {
      const l = x - width / 2, r = x + width / 2, top = y + height;
      const seed = Math.abs(Math.round(x * 7 + y * 13));
      if (!framed && !door) {
        block(width + .31, height + .31, .10, x, y + height / 2, .021, limestone, 3);
        for (let col = 0; col < columns; col++) {
          const gx = l + width * (col + .5) / columns;
          const lit = (seed + col) % 3 === 0;
          block(width / columns - .07, height, .08, gx, y + height / 2, .088, lit ? warmGlass : glass[col % 4], lit ? 5 : 6);
          if (col) block(.054, height, .07, gx - width / columns / 2, y + height / 2, .134, mullion, 0);
        }
        return;
      }
      openings.push(new T.Path([
        new T.Vector2(l, y), new T.Vector2(r, y), new T.Vector2(r, top), new T.Vector2(l, top),
      ]));
      const trim = framed ? .32 : .16;
      const borderDepth = framed ? deep : .12;
      for (const s of [-1, 1]) block(trim, height + trim * 2, borderDepth, x + s * (width + trim) / 2, y + height / 2, -.045, limestone, 3);
      for (const t of [y - trim / 2, top + trim / 2]) block(width, trim, borderDepth, x, t, -.045, limestone, 3);
      if (framed) {
        for (const s of [-1, 1]) block(.10, height, deep, x + s * (width - .10) / 2, y + height / 2, -deep / 2, recess, 3);
        block(width, .08, deep, x, top - .04, -deep / 2, recess, 3);
        block(width, .08, deep, x, y + .04, -deep / 2, recess, 3);
      }
      const sill = door ? 2.03 : 0;
      const upper = (height - sill) / (door ? 2 : 1);
      block(width + .16, height + .18, .03, x, y + height / 2, -deep - .11, '#293031', 0);
      for (let col = 0; col < columns; col++) {
        const gx = l + width * (col + .5) / columns;
        const paneW = width / columns - .09;
        for (let row = 0; row < (door ? 2 : 1); row++) {
          const lit = door || (seed + col + row) % 3 === 0;
          block(paneW, upper - (door ? .12 : .07), .08, gx, y + sill + upper * (row + .5), -deep, lit ? warmGlass : glass[(col + row) % 4], lit ? 5 : 6);
        }
        if (door) {
          const walkway = y + 1;
          block(paneW, 1.95, .08, gx, walkway, -deep, warmGlass, 5);
          block(.085, 1.95, .13, gx + paneW / 2 - .03, walkway, -deep + .018, mullion, 0);
          block(paneW, .055, .065, gx, walkway + .05, -deep + .065, rail, 0);
          block(.055, .24, .06, gx + paneW * .32, walkway + .17, -deep + .10, mullion, 0);
        }
        if (col) block(.075, height, .07, gx - width / columns / 2, y + height / 2, -deep + .095, mullion, 0);
      }
      if (door) {
        block(width, .40, .08, x, y + sill + .11, -deep + .025, '#777d7b');
        for (let i = .09; i < width - .05; i += .19) block(.036, .32, .045, l + i, y + sill + .11, -deep + .074, mullion);
        block(width, .084, .075, x, y + sill + upper, -deep + .13, mullion);
      }
    }

    function railing(x1, x2, y1, y2, z) {
      const length = Math.hypot(x2 - x1, y2 - y1);
      for (const y of [.55, 1.0]) add(move(new T.BoxGeometry(length, .045, .045)
        .rotateZ(Math.atan2(y2 - y1, x2 - x1)).translate((x1 + x2) / 2, (y1 + y2) / 2 + y, z)), rail);
      const bays = Math.ceil(Math.abs(x2 - x1) / 2.4);
      for (let i = 0; i <= bays; i++) {
        const u = i / bays;
        block(.045, 1.02, .045, T.MathUtils.lerp(x1, x2, u), T.MathUtils.lerp(y1, y2, u) + .50, z, rail);
      }
    }

    const west = px < 29 && ax < 29 && az < 395 && pz > 410;
    const southEntry = az > 434 && pz > 434 && ax > 55 && ax < 56 && px > 70 && px < 71;
    const southEastEntry = az > 434 && pz > 434 && ax > 124 && ax < 125 && px > 139 && px < 140;
    if (west) {
      const center = 395.6 - az;
      const rise = Math.max(.58, world.ground(25, 396) - b.y + .94);
      for (const offset of [-7.15, 0, 7.15]) opening(center + offset, rise, 5.15, 8.15, { door: true, columns: 3, deep: .84, framed: true });
      for (const offset of [-15.5, -13.4, -11.3, 11.3, 13.4, 15.5]) opening(center + offset, 1.72, 1.02, 1.55);
      const grade = world.ground(24, 396) - b.y + .30;
      for (let step = 0; step < 5; step++) {
        const high = rise - (rise - grade) * step / 5;
        const depth = .7 + step * .59;
        block(23.3, high - grade + .18, depth, center, (high + grade - .18) / 2, depth / 2, paving);
      }
      for (const offset of [-10.8, -3.54, 3.54, 10.8]) {
        const x = center + offset;
        for (const z of [.54, 1.56, 2.57]) block(.041, .94, .041, x, rise + .46 - z * .16, z, rail);
        add(move(new T.BoxGeometry(.045, .045, 2.36)
          .rotateX(.18).translate(x, rise + .71, 1.62)), rail);
      }
      const a = center - 22.2, end = center - 10.7;
      const length = Math.hypot(end - a, rise - grade);
      add(move(new T.BoxGeometry(length, .21, 1.77).rotateZ(Math.atan2(rise - grade, end - a))
        .translate((a + end) / 2, (rise + grade) / 2 - .105, 2.78)), paving);
      for (const z of [1.94, 3.62]) railing(a, end, grade, rise, z);
      for (const offset of [-3.59, 3.59]) {
        block(1.48, 6.34, .04, center + offset, 5.3, .047, '#343b48');
        block(1.16, .13, .045, center + offset, 7.58, .069, '#af9867');
      }
    } else if (southEntry || southEastEntry) {
      const grade = world.ground((ax + px) / 2, az + 1) - b.y + .29;
      const y = Math.max(bottom + .25, grade + .15);
      for (const x of [w / 2 - 4.08, w / 2, w / 2 + 4.08]) {
        opening(x, y, 2.93, 9.09, { door: true, columns: 2, deep: .37, framed: true });
        opening(x, 11.65, 2.86, 2.21);
      }
      const base = y - grade + .24;
      block(w, base, 1.44, w / 2, y - base / 2, .62, paving);
    } else if (h > 14 || az < 354 && pz < 354) {
      const bays = Math.floor(w / 4.9);
      for (let i = 0; i < bays; i++) {
        const x = w * (i + .5) / bays;
        const width = Math.min(2.78, w / bays - 1.17);
        const externalDoor = px > 155 && ax > 155 && Math.abs((az + pz) / 2 - 414.1) < 8 && i === 2;
        const eastY = externalDoor ? world.ground(161.2, 417.7) - b.y + .29 : 2.10;
        const eastH = externalDoor ? Math.min(3.48, 5.82 - eastY) : 2.56;
        opening(x, eastY, width, eastH, { door: externalDoor, framed: externalDoor });
        opening(x, 6.54, width, 2.65);
        if (h > 14) opening(x, 11.62, width, 2.23);
      }
    }
    const shape = polygon([[0, bottom], [w, bottom], [w, h], [0, h]]);
    shape.holes = openings;
    add(move(new T.ShapeGeometry(shape)), brick);
    block(w, .37, .35, w / 2, h - .15, -.015, limestone);
    block(w, .16, .29, w / 2, h - .57, -.02, recess);
    if (h > 14) block(w, .41, .22, w / 2, 10.87, -.025, limestone);
  }

  function roofSection(high) {
    const points = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], p = ring[(i + 1) % ring.length];
      const hasA = (a[0] >= split) === high, hasP = (p[0] >= split) === high;
      if (hasA) points.push(a);
      if (hasA !== hasP) points.push([split, T.MathUtils.lerp(a[1], p[1], (split - a[0]) / (p[0] - a[0]))]);
    }
    const shape = polygon(points.map(([x, z]) => [x - b.x, b.z - z]));
    add(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, high ? 15.11 : 11.71, 0), '#525254');
  }

  function tiledHip(west, east, north, south, base, height) {
    const width = east - west, depth = south - north;
    const hip = Math.min(depth / 2, width * .24);
    const ridge = (north + south) / 2;
    const points = [[west, base, north], [east, base, north], [east, base, south], [west, base, south],
      [west + hip, base + height, ridge], [east - hip, base + height, ridge]];
    const push = (faces, color) => {
      const coords = faces.flatMap(i => [points[i][0] - b.x, points[i][1], points[i][2] - b.z]);
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
      geo.computeVertexNormals();
      add(geo, color);
    };
    push([0, 4, 5, 0, 5, 1], '#684138');
    push([1, 5, 2], '#704238');
    push([2, 5, 4, 2, 4, 3], '#895146');
    push([3, 4, 0], '#76473e');

    for (const edge of [north, south]) {
      for (let x = west + .28; x < east; x += .56) {
        const upperX = T.MathUtils.clamp(x, west + hip, east - hip);
        const line = new T.Vector3(upperX - x, height, ridge - edge);
        const ridgeTile = new T.CylinderGeometry(.032, .040, line.length(), 3, 1, true);
        ridgeTile.applyQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, line.normalize()));
        ridgeTile.translate((x + upperX) / 2 - b.x, base + height / 2 + .045, (edge + ridge) / 2 - b.z);
        add(ridgeTile, '#74463b');
      }
    }
  }

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], p = ring[(i + 1) % ring.length];
    if ((a[0] < split) === (p[0] < split)) wall(a, p);
    else {
      const cut = [split, T.MathUtils.lerp(a[1], p[1], (split - a[0]) / (p[0] - a[0]))];
      wall(a, cut);
      wall(cut, p);
    }
  }
  // Close the step between the low theater roof and the taller library wing.
  const step = new T.BoxGeometry(.17, 3.48, 85.34).translate(split - b.x, 13.47, 390.4 - b.z);
  add(step, brick);
  roofSection(false);
  roofSection(true);
  tiledHip(55.8, 70.9, 409.2, 434.5, 15.15, 2.48);
  tiledHip(70.85, 112, 371.1, 431.3, 15.15, 3.85);
  tiledHip(112, 149, 354.4, 430.5, 15.14, 3.55);

  builder.finish('Stewart Center');
}
