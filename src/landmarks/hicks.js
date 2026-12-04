import * as T from 'three';
import { landmarkBuilder, landmarkFinish } from '../landmark-builder.js';

export const HICKS_ID = 158307900;
export const HICKS_HEIGHT = 6.2;

const brick = '#775246';
const paver = '#8c5846';
const coping = '#92877a';
const mullion = '#29292b';
const glass = ['#3b4d56', '#354852', '#44555e', '#3a4c57'];
const warmGlass = '#d9a45c';

export function buildHicks(scene, world, material) {
  const building = world.buildings.find(({ id }) => id === HICKS_ID);
  if (!building) return;

  const builder=landmarkBuilder(scene,building,material);
  const add=(geometry,color,finish)=>builder.add(geometry,color,finish??landmarkFinish(color));

  function box(w, h, d, x, y, z, color, yaw = 0, finish) {
    add(new T.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y, z), color, finish);
  }

  function face(a, b, c, d, color, finish) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    geo.computeVertexNormals();
    add(geo, color, finish);
  }

  // Only the low entry pavilion rises above the lawn; the library is below grade.
  const halfWidth = 12.82, halfDepth = 6.65;
  const roofEdge = HICKS_HEIGHT - .10, lintel = 3.13;
  box(halfWidth * 2, roofEdge - lintel, halfDepth * 2, 0, (roofEdge + lintel) / 2, 0, brick, 0, 1);
  box(halfWidth * 2 + .08, .12, halfDepth * 2 + .08, 0, roofEdge + .025, 0, coping, 0, 3);
  box(halfWidth * 2 - .35, .02, halfDepth * 2 - .35, 0, roofEdge + .09, 0, '#4b4947', 0, 2);
  box(halfWidth * 2 - 1.55, 3.15, halfDepth * 2 - 1.55, 0, 1.56, 0, '#272522', 0, 0);

  // Each angled buttress joins the roof rectangle to an outer corner of the mapped outline.
  const corners = [[-1, -1, -15.60, -9.27, 7.02, 4.05], [1, -1, 15.52, -9.41, 6.86, 4.08],
    [1, 1, 15.68, 9.27, 12.05, 7.70], [-1, 1, -15.47, 9.40, 11.75, 7.34]];
  const paverColors = ['#8c5846', '#925e4b', '#855342', '#94614e', '#895744'].map(hex => new T.Color(hex));
  const mix = (a, b, t) => a.map((value, index) => T.MathUtils.lerp(value, b[index], t));
  function inclinedPavers(innerA, innerB, outerA, outerB, reverse) {
    // Real buttresses use narrow contrasting rows that run down to the lawn.
    const count = Math.ceil(Math.abs(outerB[0] - outerA[0] || outerB[2] - outerA[2]) / .16);
    face(...(reverse ? [innerB, innerA, outerA, outerB] : [innerA, innerB, outerB, outerA]), '#654337');
    for (let i = 0; i < count; i++) {
      const start = i / count + .0008, end = (i + 1) / count - .0008;
      const a = mix(innerA, innerB, start);
      const b = mix(innerA, innerB, end);
      const c = mix(outerA, outerB, end);
      const d = mix(outerA, outerB, start);
      for (const v of [a, b, c, d]) v[1] += .016;
      face(...(reverse ? [b, a, d, c] : [a, b, c, d]), paverColors[(i * 7 + Math.floor(i / 6)) % paverColors.length]);
    }
  }
  for (const [sideX, sideZ, outerX, outerZ, spanX, spanZ] of corners) {
    const topCorner = [sideX * halfWidth, 2.92, sideZ * halfDepth];
    const skirtCorner = [outerX, .28, outerZ];
    const innerEndX = outerX - sideX * spanX;
    const innerEndZ = outerZ - sideZ * spanZ;
    const northInner = [innerEndX, 2.92, sideZ * halfDepth];
    const sideInner = [sideX * halfWidth, 2.92, innerEndZ];
    const northOuter = [innerEndX, .28, outerZ];
    const sideOuter = [outerX, .28, innerEndZ];
    inclinedPavers(topCorner, northInner, skirtCorner, northOuter, sideX * sideZ < 0);
    inclinedPavers(topCorner, sideInner, skirtCorner, sideOuter, sideX * sideZ > 0);
    const northEnd = [northOuter, northInner, [innerEndX, .10, sideZ * halfDepth], [innerEndX, .10, outerZ]];
    const sideEnd = [sideOuter, sideInner, [sideX * halfWidth, .10, innerEndZ], [outerX, .10, innerEndZ]];
    if (sideX !== sideZ) northEnd.reverse();
    if (sideX === sideZ) sideEnd.reverse();
    face(...northEnd, paver);
    face(...sideEnd, paver);
  }

  function facade(yaw, extent, from, to, entry) {
    const axis = new T.Vector3(), up = T.Object3D.DEFAULT_UP;
    const sideBox = (w, h, d, u, y, depth, color, finish) => {
      axis.set(u, y, extent + depth).applyAxisAngle(up, yaw);
      box(w, h, d, axis.x, axis.y, axis.z, color, yaw, finish);
    };
    sideBox(to - from + .24, .16, .53, (from + to) / 2, 3.14, -.24, '#6a4f42', 1);
    sideBox(to - from, .44, .29, (from + to) / 2, .43, -.54, brick, 1);
    const count = Math.max(5, Math.round((to - from) / 1.15));
    const width = (to - from) / count;
    const door = Math.floor(count / 2);
    for (let i = 0; i < count; i++) {
      const u = from + width * (i + .5);
      const isDoor = entry && (i === door || i === door - 1);
      const lit = isDoor || (i % 3 === 1);
      if (isDoor) {
        sideBox(width + .015, .47, .07, u, .44, -.36, warmGlass, 5);
        sideBox(width * .66, .045, .065, u, 1.25, -.31, '#8d8171', 0);
      }
      sideBox(width - .04, 2.39, .07, u, 1.81, -.345, lit ? warmGlass : glass[i % glass.length], lit ? 5 : 6);
      sideBox(.072, isDoor ? 2.85 : 2.42, .14, u - width * .5, isDoor ? 1.58 : 1.82, -.302, mullion, 0);
    }
    sideBox(.072, 2.40, .14, to, 1.81, -.302, mullion, 0);
    sideBox(to - from, .104, .10, (from + to) / 2, 2.98, -.31, mullion, 0);
    if (entry) sideBox(2.1, .095, .42, from + door * width, .296, -.105, '#a19a8b', 3);
  }

  facade(0, halfDepth, -3.71, 3.63, true);
  facade(Math.PI, halfDepth, -8.64, 8.59, false);
  facade(Math.PI / 2, halfWidth, -1.57, 5.26, true);
  facade(-Math.PI / 2, halfWidth, -4.93, 2.26, true);

  // The shallow stone bollard sits beside the west doors in the library's exterior photos.
  add(new T.IcosahedronGeometry(.57, 0).scale(1, .53, .65).rotateY(.22)
    .translate(-14.0, .46, -2.45), '#a29883', 3);

  builder.finish('Hicks Undergraduate Library');
}
