import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

const bronze = '#675346';
const bronzeDark = '#4e3e33';
const edge = '#876d56';
const goldBronze = '#b4945e';
const coat = '#594b40';
const stone = '#a9a292';
const stoneLight = '#beb7a7';
const stoneDark = '#878276';
const granite = '#474c4f';
const brick = '#7f5546';
const iron = '#2c2f34';

export const monuments = {
  armstrong: { x: -170.8, z: -282.6, yaw: -1.85 },
  john: { x: -72.1, z: 383.8, yaw: 1.54 },
  grave: { x: -81, z: 371.7, yaw: 1.1 },
  johnFountain: { x: -76.3, z: 367.5, yaw: 0 },
  unfinishedP: { x: 56.9, z: 321.6, yaw: -Math.PI / 2 },
  gateway: { x: -237.2, z: -294.2, yaw: .88 },
  loeb: { x: -173.0, z: 397.1, yaw: 0 },
  boilermaker: { x: -274.0, z: -660.0, yaw: -.95 },
  wooden: { x: -268.0, z: -562.0, yaw: -1.15 },
  earhart: { x: -933.5, z: 351.5, yaw: 0 },
  hailPurdueWall: { x: -64.58, z: 117.83, yaw: -2.464 },
  lionFountain: { x: -10.75, z: 274.40, yaw: 0 },
};

// Map/search destinations for newly added campus monuments (existing armstrong/john/grave stay in main.js)
export const monumentLandmarks = [
  ['Unfinished Block P', 'Unfinished Block P', monuments.unfinishedP.x, monuments.unfinishedP.z, [48.8, 321.6, -.05], 'Academy Park (north of Stewart Center)', [50.6, 321.6], [56.9, 321.6]],
  ['Gateway to the Future Arch', 'Gateway to the Future Arch', monuments.gateway.x, monuments.gateway.z, [-247.5, -303.5, .08], 'Stadium Mall & W. Stadium Ave.', [-244.5, -300.5], [-237.2, -294.2]],
  ['Loeb Fountain', 'Loeb Fountain', monuments.loeb.x, monuments.loeb.z, [-173.0, 409.5, -.05], 'Founders Park (south of Beering Hall)', [-173.0, 407.0], [-173.0, 397.1]],
  ['The Boilermaker Statue', 'The Boilermaker Statue', monuments.boilermaker.x, monuments.boilermaker.z, [-283.5, -654.0, .10], 'John R. Wooden Dr. (near Ross-Ade Stadium)', [-281.5, -655.5], [-274.0, -660.0]],
  ['John Wooden Statue', 'John Wooden Statue', monuments.wooden.x, monuments.wooden.z, [-276.5, -558.5, .04], 'Weist Plaza (NW Mackey Arena)', [-274.5, -559.5], [-268.0, -562.0]],
  ['Amelia Earhart Statue', 'Amelia Earhart Statue', monuments.earhart.x, monuments.earhart.z, [-933.5, 359.5, -.04], 'Earhart Hall South Plaza', [-933.5, 357.5], [-933.5, 351.5]],
  ['Hail Purdue Wall', 'Hail Purdue Wall', monuments.hailPurdueWall.x, monuments.hailPurdueWall.z, [-67.4, 114.4, .05], 'South of Elliott Hall of Music', [-66.8, 115.1], [-64.58, 117.83]],
  ['Lion Head Fountain', 'Lion Head Fountain', monuments.lionFountain.x, monuments.lionFountain.z, [-10.75, 279.0, .04], 'SE of Stanley Coulter Hall · Centennial Mall', [-10.75, 278.0], [-10.75, 274.40]],
];

function freezeStatic(root) {
  root.traverse(obj => {
    obj.updateMatrix();
    obj.matrixAutoUpdate = false;
  });
  return root;
}

function plaque(group, lines, width, height, x, y, z, tilt = 0, yaw = 0, bg = '#64533e', border = '#ab9771', fg = '#ede1c6') {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 176);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  lines.forEach((line, i) => {
    ctx.font = (i === 0 ? '700 38px' : '500 24px') + ' Georgia, serif';
    ctx.fillText(line, 256, 96 + (i - (lines.length - 1) / 2) * 50, 468);
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const panel = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }));
  panel.position.set(x, y, z);
  panel.rotation.order = 'YXZ';
  panel.rotation.y = yaw;
  panel.rotation.x = tilt;
  panel.updateMatrix();
  panel.matrixAutoUpdate = false;
  group.add(panel);
  return panel;
}

function makeSculptHelpers(b) {
  const egg = (w, h, d, x, y, z, tint = bronze, rx = 0, ry = 0, rz = 0) => b.add(
    new T.SphereGeometry(1, 12, 9).scale(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z), tint);
  const limb = (from, to, ra, rb, tint = bronze) => {
    const a = new T.Vector3(...from), p = new T.Vector3(...to), dir = p.clone().sub(a);
    const len = dir.length();
    if (len < 1e-4) return;
    b.add(new T.CylinderGeometry(rb, ra, len, 10)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, dir.normalize()))
      .translate(...a.lerp(p, .5).toArray()), tint);
  };
  return { egg, limb };
}

function body(scene, world, point, material, name, isJohn) {
  const { x, z, yaw } = point;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .30, z }, material);
  b.model.rotation.y = yaw;
  const { egg, limb } = makeSculptHelpers(b);
  const hip = isJohn ? .64 : .78;
  if (isJohn) {
    // Brick & limestone plaza pad + bench base
    b.add(new T.CylinderGeometry(2.05, 2.12, .06, 24).translate(.35, .018, -.02), stoneDark, 3);
    b.box(2.06, .42, .58, .35, .254, -.09, brick, 1);
    b.box(2.18, .11, .70, .35, .515, -.09, stone, 3);
    b.box(2.23, .07, .73, .35, .057, -.09, stoneDark, 3);
  } else {
    // Kirk Plaza circular granite/limestone dais under Armstrong's seated plinth
    b.add(new T.CylinderGeometry(2.58, 2.66, .06, 28).translate(-.25, .016, .04), stoneDark, 3);
    b.add(new T.CylinderGeometry(2.38, 2.40, .068, 28).translate(-.25, .022, .04), granite, 4);
    b.box(1.98, .08, .82, -.30, .06, -.07, stoneLight, 3);
    b.box(1.85, .64, .70, -.30, .325, -.07, stoneDark, 3);
    b.box(1.89, .065, .73, -.30, .666, -.07, stone, 3);
  }
  egg(.21, .14, .18, 0, hip, .08, coat);
  egg(.207, .285, .127, -.023, hip + .275, .032, coat, -.11, 0, -.12);
  egg(.149, .11, .115, -.06, hip + .485, .055, coat);
  egg(.066, .077, .065, -.058, hip + .53, .076, bronze);
  const headX = -.067, headY = hip + .667, headZ = .09, glance = isJohn ? .12 : .67;
  egg(.103, .14, .098, headX, headY, headZ, bronze, 0, glance);
  egg(.097, .080, .093, headX, headY + .080, headZ - .010, coat, 0, glance);
  const dx = Math.sin(glance), dz = Math.cos(glance);
  egg(.021, .032, .039, headX + dx * .094, headY - .012, headZ + dz * .094, edge, 0, glance);
  for (const sign of [-1, 1]) {
    egg(.022, .040, .017, headX + sign * .097, headY - .012, headZ - .008, bronze, .14, glance);
    if (isJohn) egg(.043, .051, .050, headX + sign * .054, headY - .073, headZ + .028, coat);
  }
  for (const [side, kneeY, kneeZ, footX, footZ] of [
    [-1, hip - .08, .40, -.16, .42], [1, hip - .065, .38, .13, isJohn ? .47 : .19],
  ]) {
    const knee = [side * .153, kneeY, kneeZ], ankle = [footX, .082, footZ];
    limb([side * .112, hip, .09], knee, .099, .068, bronze);
    egg(.072, .068, .069, ...knee, bronze);
    limb(knee, ankle, .071, .044, bronze);
    egg(.060, .049, .117, footX, .051, footZ + .057, coat);
  }
  for (const [shoulder, elbow, hand] of [
    [[-.198, hip + .413, .045], [-.289, hip + .179, .068], isJohn ? [-.32, hip + .065, .367] : [-.39, hip - .045, .21]],
    [[.153, hip + .43, .064], [.235, hip + .19, .182], isJohn ? [.16, hip + .086, .423] : [.135, hip + .008, .36]],
  ]) {
    limb(shoulder, elbow, .075, .053, coat); egg(.054, .057, .055, ...elbow, coat);
    limb(elbow, hand, .052, .035, coat);
    egg(.043, .034, .054, ...hand, edge);
  }
  for (let i = 0; i < 4; i++) egg(.014, .014, .009, -.013, hip + .17 + i * .070, .160, edge);
  if (isJohn) {
    b.add(new T.BoxGeometry(.20, .032, .22).rotateZ(-.13).translate(.125, hip + .071, .39), edge);
    b.add(new T.BoxGeometry(.18, .031, .22).rotateZ(.14).translate(-.053, hip + .079, .39), edge);
    limb([-.32, .037, .384], [-.32, hip + .08, .365], .013, .014, edge);
    egg(.045, .018, .018, -.293, hip + .117, .365, bronze);
  } else {
    for (let i = 0; i < 3; i++) b.box(.31 - i * .019, .032, .25, -.45, hip - .078 + i * .033, .19, i === 1 ? edge : coat);
    b.add(new T.BoxGeometry(.23, .016, .032).rotateY(-.30).translate(.094, hip + .014, .365), edge);
  }
  const model = b.finish(name);
  if (isJohn) plaque(model, ['JOHN PURDUE', 'Education was the flame that lit the world'], .92, .24, .57, .267, .206);
  else plaque(model, ['NEIL ARMSTRONG', 'AERONAUTICAL ENGINEERING · 1955'], 1.04, .31, -.38, .31, .287);
  // Heroic life-scale monument proportion (~1.42x so seated John Purdue reads prominently beside Memorial Mall)
  model.scale.setScalar(1.42);
  freezeStatic(model);
}

// Upgraded Kirk Plaza Apollo 11 moon-boot impressions + granite spacecraft trajectory arc & quote plaque
function footprints(scene, world, material) {
  const x = monuments.armstrong.x, z = monuments.armstrong.z;
  const b = landmarkBuilder(scene, { x, y: 0, z }, material);

  const curvePt = t => [
    -1.2 - t * .69,
    1.53 + Math.sin(t * .21) * 1.63,
  ];
  const curveAngle = t => {
    const [x0, z0] = curvePt(t - .15);
    const [x1, z1] = curvePt(t + .15);
    return Math.atan2(x1 - x0, z1 - z0);
  };

  // Honed dark-granite spacecraft-trajectory inlay ribbon + twin burnished-bronze trajectory rails
  for (let seg = -1; seg <= 20; seg++) {
    const [lx0, lz0] = curvePt(seg - .5);
    const [lx1, lz1] = curvePt(seg + .5);
    const mx = (lx0 + lx1) * .5, mz = (lz0 + lz1) * .5;
    const len = Math.hypot(lx1 - lx0, lz1 - lz0) + .08;
    const ang = Math.atan2(lx1 - lx0, lz1 - lz0);
    const y = world.ground(x + mx, z + mz) + .304;
    // Limestone outer border + dark granite trajectory band
    b.add(new T.BoxGeometry(1.46, .012, len).rotateY(ang).translate(mx, y, mz), stone, 3);
    b.add(new T.BoxGeometry(1.22, .015, len).rotateY(ang).translate(mx, y + .003, mz), '#3f4346', 4);
    // Twin slender bronze trajectory rails along the arc edges
    const nx = Math.cos(ang), nz = -Math.sin(ang);
    for (const s of [-.63, .63]) {
      b.add(new T.BoxGeometry(.038, .018, len).rotateY(ang).translate(mx + nx * s, y + .005, mz + nz * s), edge);
    }
  }

  // 20 crisp sculpted Apollo A7L lunar bootprint reliefs inside bronze-framed stone tiles
  for (let i = 0; i < 20; i++) {
    const [cx, cz] = curvePt(i);
    const ang = curveAngle(i);
    const nx = Math.cos(ang), nz = -Math.sin(ang);
    const side = i % 2 ? .22 : -.22;
    const localX = cx + nx * side;
    const localZ = cz + nz * side;
    const y = world.ground(x + localX, z + localZ) + .314;

    // Bronze/slate casting frame plate + dark recessed boot impression outline
    b.add(new T.BoxGeometry(.25, .012, .42).rotateY(ang).translate(localX, y, localZ), '#6d665c', 4);
    b.add(new T.BoxGeometry(.165, .016, .355).rotateY(ang).translate(localX, y + .004, localZ), '#3a3833', 4);
    // Rounded toe & heel relief lobes
    const sx = Math.sin(ang), czDir = Math.cos(ang);
    b.add(new T.CylinderGeometry(.082, .082, .017, 10).translate(localX + sx * .135, y + .004, localZ + czDir * .135), '#3a3833', 4);
    b.add(new T.CylinderGeometry(.072, .072, .017, 10).translate(localX - sx * .135, y + .004, localZ - czDir * .135), '#3a3833', 4);
    // 9 crisp Apollo lunar overshoe horizontal tread ribs
    for (let tread = 0; tread < 9; tread++) {
      const dist = (tread - 4) * .036;
      const ribW = tread === 0 || tread === 8 ? .105 : .134;
      b.add(new T.BoxGeometry(ribW, .009, .018).rotateY(ang)
        .translate(localX + sx * dist, y + .013, localZ + czDir * dist), '#9b9487', 4);
    }
  }

  // Sloped limestone & bronze Apollo 11 commemorative quote lectern beside trailhead (clear of Armstrong's plinth & plaque)
  const hx = -2.25, hz = 2.95;
  const hy = world.ground(x + hx, z + hz) + .30;
  b.box(.96, .34, .56, hx, hy + .17, hz, stoneDark, 3);
  b.add(new T.BoxGeometry(1.02, .10, .60).rotateX(.34).translate(hx, hy + .38, hz), stoneLight, 3);
  const model = b.finish('Armstrong Moon Boot Impressions');
  plaque(model, ['ONE SMALL STEP FOR A MAN', 'ONE GIANT LEAP FOR MANKIND · APOLLO 11'], .86, .32, hx, hy + .438, hz + .021, -1.23);
  freezeStatic(model);
}

// 1. Unfinished Block P — Academy Park (exact OSM node north of Stewart Center)
function buildUnfinishedBlockP(scene, world, material) {
  const { x, z, yaw } = monuments.unfinishedP;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .30, z }, material);
  b.model.rotation.y = yaw;

  // Circular brick-paver plaza apron & Indiana limestone border curb
  b.add(new T.CylinderGeometry(4.55, 4.65, .07, 32).translate(0, .025, 0), stoneLight, 3);
  b.add(new T.CylinderGeometry(4.24, 4.28, .082, 32).translate(0, .030, 0), '#895f50', 1);
  b.add(new T.CylinderGeometry(2.55, 2.62, .095, 24).translate(0, .038, 0), stone, 3);

  // Tiered Indiana limestone & dark-granite pedestal
  b.box(2.55, .24, 1.82, 0, .18, 0, stoneDark, 3);
  b.box(2.14, .22, 1.46, 0, .41, 0, stone, 3);
  b.box(1.78, .62, 1.16, 0, .82, 0, '#78736a', 3);
  b.box(1.92, .12, 1.28, 0, 1.18, 0, stoneLight, 3);

  // Iconic 8-foot (2.45m) sculpted bronze Purdue Block P with crisp D-shaped inner counter
  const pShape = new T.Shape([
    new T.Vector2(-.86, 0),
    new T.Vector2(.14, 0),
    new T.Vector2(.14, .34),
    new T.Vector2(-.04, .34),
    new T.Vector2(-.04, .98),
    new T.Vector2(.46, .98),
    new T.Vector2(.76, 1.16),
    new T.Vector2(.92, 1.44),
    new T.Vector2(.94, 1.88),
    new T.Vector2(.80, 2.22),
    new T.Vector2(.50, 2.40),
    new T.Vector2(-.86, 2.40),
    new T.Vector2(-.86, 2.04),
    new T.Vector2(-.66, 2.04),
    new T.Vector2(-.66, .34),
    new T.Vector2(-.86, .34),
  ]);
  const counter = new T.Path([
    new T.Vector2(-.04, 1.34),
    new T.Vector2(.30, 1.34),
    new T.Vector2(.46, 1.48),
    new T.Vector2(.46, 1.90),
    new T.Vector2(.30, 2.04),
    new T.Vector2(-.04, 2.04),
  ]);
  pShape.holes.push(counter);

  // Main patinated-black bronze Block P body (scaled slightly larger while keeping the pedestal base untouched)
  const pedTop = 1.24;
  const pScale = 1.20;
  const pShiftX = .12;
  const extrudeP = new T.ExtrudeGeometry(pShape, { depth: .44, bevelEnabled: true, bevelThickness: .035, bevelSize: .03, bevelSegments: 2 });
  extrudeP.translate(0, 0, -.22).scale(pScale, pScale, pScale).translate(pShiftX, pedTop, 0);
  b.add(extrudeP, '#1e1f22');

  // Signature "unfinished" chiseled dark-charcoal/black bronze blocks emerging from top-right & lower-left
  const rawBlocks = [
    // Lower-left uncarved stone matrix around stem base
    [.62, .44, .68, -.58, 1.45, .02, '#26282c', 3, .04, .08, -.06],
    [.44, .36, .58, -.82, 1.72, -.05, '#1c1d20', 0, -.05, .12, .05],
    [.38, .28, .54, -.26, 1.40, .14, '#2d3035', 3, .03, -.09, .04],
    // Upper-right "unfinished" rough-hewn cutout blocks breaking the bowl corner
    [.58, .50, .64, .76, 3.36, .02, '#25272b', 3, -.06, .14, -.09],
    [.42, .42, .56, .96, 3.06, -.04, '#1b1c1f', 0, .08, -.10, .07],
    [.34, .30, .52, .54, 3.54, .08, '#303338', 3, -.04, .06, .11],
    [.28, .24, .50, .88, 2.74, .09, '#202226', 0, .05, .09, -.05],
    // Mid-bowl chiseled facets & chisel-mark steps
    [.26, .22, .56, .16, 2.16, .03, '#282a2f', 0, .02, -.08, .04],
    [.24, .28, .54, -.78, 3.44, -.03, '#2b2d32', 3, -.05, .07, .06],
  ];
  for (const [w, h, d, bx, by, bz, col, fin, rx, ry, rz] of rawBlocks) {
    b.add(
      new T.BoxGeometry(w * pScale, h * pScale, d * pScale)
        .rotateX(rx).rotateY(ry).rotateZ(rz)
        .translate(bx * pScale + pShiftX, pedTop + (by - pedTop) * pScale, bz * pScale),
      col,
      fin
    );
  }

  // Front & rear bronze dedication plaques
  const model = b.finish('Unfinished Block P');
  plaque(model, ['UNFINISHED BLOCK P', 'PURDUE UNIVERSITY · DEDICATED 2008'], 1.24, .36, 0, .82, .592);
  plaque(model, ['UNFINISHED BLOCK P', 'IRON KEY & CLASS OF 2008'], 1.24, .36, 0, .82, -.592, 0, Math.PI);
  freezeStatic(model);
}

// 2. Gateway to the Future Arch — North entrance of Stadium Mall (Stadium Ave & University St)
function buildGatewayArch(scene, world, material) {
  const { x, z, yaw } = monuments.gateway;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .30, z }, material);
  b.model.rotation.y = yaw;

  const spanHalf = 4.45; // 7.4m clear walkway between piers for pedestrians, scooters & bikes

  // Twin ~8.2m tapered Indiana limestone piers topped with glowing vintage brass/bronze lanterns
  for (const side of [-1, 1]) {
    const px = side * spanHalf;
    // Stepped limestone plinth & base
    b.box(2.14, .42, 2.14, px, .21, 0, stoneDark, 3);
    b.box(1.86, .74, 1.86, px, .79, 0, stone, 3);
    b.box(1.94, .14, 1.94, px, 1.22, 0, stoneLight, 3);
    // Tapered limestone column shaft (two cleanly stepped tiers with recessed vertical corner grooves)
    b.box(1.48, 2.65, 1.48, px, 2.60, 0, stone, 3);
    b.box(1.56, .16, 1.56, px, 3.98, 0, stoneLight, 3);
    b.box(1.34, 2.38, 1.34, px, 5.22, 0, stone, 3);
    // Subtle dark vertical recessed panels on all 4 faces
    for (const fz of [-.75, .75]) b.box(.54, 2.20, .05, px, 2.60, fz, stoneDark, 3);
    for (const fz of [-.68, .68]) b.box(.46, 1.95, .05, px, 5.22, fz, stoneDark, 3);
    // Molded classical limestone capital
    b.box(1.56, .18, 1.56, px, 6.48, 0, stoneLight, 3);
    b.box(1.78, .26, 1.78, px, 6.68, 0, stone, 3);
    b.box(1.50, .14, 1.50, px, 6.88, 0, stoneDark, 3);

    // Ornate vintage bronze lantern with warm glowing glass core (finish=5 glows warmly at dusk!)
    b.box(.78, .12, .78, px, 7.01, 0, iron);
    b.box(.56, .84, .56, px, 7.48, 0, '#f2c872', 5);
    // Bronze lantern corner mullions
    for (const mx of [-.30, .30]) for (const mz of [-.30, .30]) {
      b.box(.065, .88, .065, px + mx, 7.48, mz, iron);
    }
    b.box(.82, .10, .82, px, 7.94, 0, iron);
    b.add(new T.ConeGeometry(.52, .42, 4).rotateY(Math.PI / 4).translate(px, 8.20, 0), bronzeDark);
    b.add(new T.SphereGeometry(.09, 10, 8).translate(px, 8.44, 0), goldBronze);

    // Flanking low Indiana limestone seat/wing walls on the outer sides of each pier
    const wx = side * (spanHalf + 1.85);
    b.box(1.65, .66, .84, wx, .33, 0, stone, 3);
    b.box(1.76, .12, .96, wx, .71, 0, stoneLight, 3);
  }

  // Graceful overhead elliptical dark-bronze / wrought-iron portal arch spanning between the two piers
  const segs = 18;
  const span = spanHalf - .65;
  const archY = (u, baseY, rise) => baseY + rise * Math.sqrt(Math.max(0, 1 - u * u));
  for (let i = 0; i < segs; i++) {
    const u0 = -1 + (2 * i) / segs;
    const u1 = -1 + (2 * (i + 1)) / segs;
    const x0 = u0 * span, x1 = u1 * span;
    const xm = (x0 + x1) * .5;
    // Lower chord
    const ly0 = archY(u0, 5.42, 1.08), ly1 = archY(u1, 5.42, 1.08);
    const lLen = Math.hypot(x1 - x0, ly1 - ly0) + .04;
    const lAng = Math.atan2(ly1 - ly0, x1 - x0);
    b.add(new T.BoxGeometry(lLen, .16, .34).rotateZ(lAng).translate(xm, (ly0 + ly1) * .5, 0), iron);
    // Upper chord
    const uy0 = archY(u0, 6.32, 1.34), uy1 = archY(u1, 6.32, 1.34);
    const uLen = Math.hypot(x1 - x0, uy1 - uy0) + .04;
    const uAng = Math.atan2(uy1 - uy0, x1 - x0);
    b.add(new T.BoxGeometry(uLen, .20, .38).rotateZ(uAng).translate(xm, (uy0 + uy1) * .5, 0), iron);
    b.add(new T.BoxGeometry(uLen, .06, .42).rotateZ(uAng).translate(xm, (uy0 + uy1) * .5 + .11, 0), goldBronze);
    // Vertical lattice web struts
    const cyLow = (ly0 + ly1) * .5, cyHigh = (uy0 + uy1) * .5;
    b.box(.08, Math.max(.2, cyHigh - cyLow), .24, xm, (cyLow + cyHigh) * .5, 0, bronzeDark);
  }
  // Central dark-bronze arch banner backing plate (visible cleanly from both north and south)
  b.box(5.36, .92, .40, 0, 6.92, 0, '#242321');
  b.box(5.48, .08, .46, 0, 7.40, 0, goldBronze);
  b.box(5.48, .08, .46, 0, 6.44, 0, goldBronze);

  const model = b.finish('Gateway to the Future Arch');
  // Double-sided high-contrast gold-on-bronze Purdue University portal banner
  plaque(model, ['PURDUE UNIVERSITY', 'GATEWAY TO THE FUTURE'], 5.20, .82, 0, 6.92, .208, 0, 0, '#23201d', '#c5a35e', '#f4dc9b');
  plaque(model, ['PURDUE UNIVERSITY', 'GATEWAY TO THE FUTURE'], 5.20, .82, 0, 6.92, -.208, 0, Math.PI, '#23201d', '#c5a35e', '#f4dc9b');
  freezeStatic(model);
}

let cachedDropletTexture = null;
function dropletTexture() {
  if (cachedDropletTexture || typeof document === 'undefined') return cachedDropletTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(.45, 'rgba(232,246,255,0.65)');
  g.addColorStop(1, 'rgba(210,235,250,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  cachedDropletTexture = new T.CanvasTexture(canvas);
  cachedDropletTexture.colorSpace = T.SRGBColorSpace;
  return cachedDropletTexture;
}

function addHollowRingWall(b, outerR, innerR, height, yBottom, color, finish = 3, segs = 36) {
  const outer = new T.Shape();
  outer.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new T.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  outer.holes.push(hole);
  const geo = new T.ExtrudeGeometry(outer, { depth: height, bevelEnabled: false, curveSegments: segs });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, yBottom, 0);
  b.add(geo, color, finish);
}

// Reusable animated shimmering water surface + zero-alloc vertical fountain spray (used by Loeb & John Purdue Fountains)
function createAnimatedFountainWater(parent, world, radius, waterY, sprayConfig) {
  const waterTime = { value: 0 };
  const runnerUniform = (world.fountainRunner ??= { value: new T.Vector4(0, 0, 0, 0) });
  const waterMat = new T.ShaderMaterial({
    uniforms: {
      uTime: waterTime,
      uEvening: world.evening,
      uSky: world.groundFX?.wetHorizon || { value: new T.Color('#7a8c9c') },
      uRadius: { value: radius },
      uRunner: runnerUniform,
    },
    vertexShader: `
      varying vec3 vLocal;
      varying vec3 vWorld;
      void main() {
        vLocal = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uEvening;
      uniform vec3 uSky;
      uniform float uRadius;
      uniform vec4 uRunner;
      varying vec3 vLocal;
      varying vec3 vWorld;
      void main() {
        vec2 p = vLocal.xz;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float dusk = smoothstep(.18, .72, uEvening);
        float r1 = sin(r * 5.2 - uTime * 3.6);
        float r2 = sin(r * 9.0 - uTime * 5.2 + sin(ang * 4.0) * .8);
        float rip = r1 * .6 + r2 * .4;
        vec3 n = normalize(vec3((p.x / max(r, .05)) * rip * .09, 1.0, (p.y / max(r, .05)) * rip * .09));
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
        vec3 deep = mix(vec3(.12, .27, .35), vec3(.05, .11, .17), dusk);
        vec3 refl = mix(vec3(.48, .60, .69), uSky * 1.22, .68);
        vec3 col = mix(deep, refl, clamp(.26 + fresnel * .68, 0.0, .90));
        float glint = smoothstep(.55, .94, rip) * (.22 + fresnel * .26);
        col += mix(vec3(.88, .94, .98), vec3(.96, .84, .62), dusk * .5) * glint;
        float wakeFoam = 0.0;
        if (uRunner.w > .005) {
          float rd = length(vWorld.xz - uRunner.xy);
          float wRing = sin(rd * 10.5 - uTime * 9.8) * exp(-rd * 1.25);
          wakeFoam = (smoothstep(.88, .15, rd) * .68 + smoothstep(.28, .92, wRing) * smoothstep(2.5, .28, rd) * .42) * uRunner.w;
        }
        float foam = (1.0 - smoothstep(.2, max(.8, uRadius * .22), r)) * .55 + smoothstep(uRadius * .92, uRadius, r) * .28 + wakeFoam;
        col = mix(col, mix(vec3(.88, .94, .97), vec3(.95, .84, .65), dusk * .45), clamp(foam, 0.0, .86));
        float uplight = exp(-r * r * (1.2 / max(uRadius, 1.0))) * dusk;
        col += vec3(.95, .68, .34) * uplight * .85;
        gl_FragColor = vec4(col, .94);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
  const waterMesh = new T.Mesh(new T.CircleGeometry(radius, 32).rotateX(-Math.PI / 2), waterMat);
  waterMesh.position.set(0, waterY, 0);
  waterMesh.updateMatrix();
  waterMesh.matrixAutoUpdate = false;
  parent.add(waterMesh);

  const { count, baseY, jets } = sprayConfig;
  const vertices = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const jetIndex = new Uint8Array(count);
  const radialJitter = new Float32Array(count);
  const angJitter = new Float32Array(count);
  const speed = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    phase[i] = (i * .61803399) % 1;
    const jIdx = i % jets.length;
    jetIndex[i] = jIdx;
    const r1 = (i * .754877) % 1;
    const r2 = (i * .414214) % 1;
    radialJitter[i] = (.12 + r1 * .88) * jets[jIdx].spread;
    angJitter[i] = 2 * Math.PI * r2;
    speed[i] = .62 + r1 * .24;
    colors[i * 3] = .84 + r2 * .10;
    colors[i * 3 + 1] = .93 + r2 * .05;
    colors[i * 3 + 2] = .97;
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  const mat = new T.PointsMaterial({
    size: .34,
    map: dropletTexture(),
    vertexColors: true,
    transparent: true,
    opacity: .84,
    depthWrite: false,
  });
  const spray = new T.Points(geo, mat);
  spray.frustumCulled = false;
  spray.updateMatrix();
  spray.matrixAutoUpdate = false;
  parent.add(spray);

  let clock = 0;
  return dt => {
    clock += dt;
    waterTime.value = clock;
    const pos = geo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const t = (phase[i] + clock * speed[i]) % 1;
      const j = jets[jetIndex[i]];
      const h = 4 * t * (1 - t) * j.height;
      const drift = radialJitter[i] * t;
      pos[i * 3] = j.x + Math.cos(angJitter[i]) * drift;
      pos[i * 3 + 1] = baseY + h;
      pos[i * 3 + 2] = j.z + Math.sin(angJitter[i]) * drift;
    }
    geo.attributes.position.needsUpdate = true;
  };
}

// 3. Loeb Fountain — Founders Park (exact OSM fountain node south of Beering Hall)
function buildLoebFountain(scene, world, material) {
  const { x, z } = monuments.loeb;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .30, z }, material);

  // Hollow circular Indiana limestone seat-wall curb framing a real recessed dark-granite water basin
  addHollowRingWall(b, 6.62, 6.08, .44, 0, stone, 3, 36);
  addHollowRingWall(b, 6.72, 6.02, .10, .44, stoneLight, 3, 36);
  b.add(new T.CylinderGeometry(6.10, 6.10, .18, 36).translate(0, .18, 0), '#24343c', 4);
  // Concentric inner granite nozzle ring + central stainless jet manifold
  b.add(new T.TorusGeometry(2.65, .13, 8, 32).rotateX(Math.PI / 2).translate(0, .38, 0), '#6b7276', 4);
  b.add(new T.CylinderGeometry(.56, .68, .28, 16).translate(0, .44, 0), '#899296', 4);
  b.add(new T.CylinderGeometry(.18, .24, .32, 12).translate(0, .62, 0), '#b4bcc0', 0);

  // 8 perimeter granite/bronze Founders Park bollards framing the circular plaza
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const bx = Math.cos(a) * 7.35, bz = Math.sin(a) * 7.35;
    b.add(new T.CylinderGeometry(.14, .16, .84, 10).translate(bx, .42, bz), granite, 4);
    b.add(new T.SphereGeometry(.145, 10, 8).translate(bx, .85, bz), bronze);
  }

  const model = b.finish('Loeb Fountain');
  const jets = [
    { x: 0, z: 0, height: 5.2, spread: .52 },
    { x: 0, z: 0, height: 4.3, spread: .72 },
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    jets.push({ x: Math.cos(a) * 2.65, z: Math.sin(a) * 2.65, height: 2.9, spread: .42 });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    jets.push({ x: Math.cos(a) * 4.25, z: Math.sin(a) * 4.25, height: 1.75, spread: .36 });
  }
  const update = createAnimatedFountainWater(model, world, 6.08, .42, { count: 240, baseY: .44, jets });
  freezeStatic(model);
  return update;
}

// 4. John Purdue Memorial Fountain — directly beside John Purdue Gravesite (exact OSM node)
function buildJohnPurdueFountain(scene, world, material) {
  const { x, z } = monuments.johnFountain;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .30, z }, material);

  addHollowRingWall(b, 2.74, 2.34, .50, 0, stone, 3, 28);
  addHollowRingWall(b, 2.82, 2.28, .10, .50, stoneLight, 3, 28);
  b.add(new T.CylinderGeometry(2.36, 2.36, .18, 28).translate(0, .20, 0), '#283840', 4);
  // Central sculpted Indiana limestone tiered fountain pedestal & bowl
  b.add(new T.CylinderGeometry(.38, .54, .95, 16).translate(0, .92, 0), stone, 3);
  b.add(new T.CylinderGeometry(.92, .42, .26, 20).translate(0, 1.44, 0), stoneLight, 3);
  b.add(new T.CylinderGeometry(.18, .28, .44, 12).translate(0, 1.72, 0), stone, 3);
  b.add(new T.SphereGeometry(.16, 10, 8).translate(0, 1.98, 0), edge);

  const model = b.finish('John Purdue Memorial Fountain');
  const update = createAnimatedFountainWater(model, world, 2.34, .47, {
    count: 64,
    baseY: 2.00,
    jets: [{ x: 0, z: 0, height: 1.35, spread: .80 }],
  });
  freezeStatic(model);
  return update;
}

// 4b. Purdue Lion Head Fountain (Class of 1903, restored by Reamer Club 2001) — SE of Stanley Coulter Hall / Centennial Mall
function buildLionHeadFountain(scene, world, material) {
  const { x, z } = monuments.lionFountain;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .285, z }, material);

  const stoneWarm = '#c4baa3';
  const maneLight = '#b7ac94';
  const maneDark = '#9a8f79';
  const patinatedBronze = '#4d6b59';
  const wetStone = '#384c54';
  const poolBlue = '#6bb4cf';

  // Flush circular limestone & granite plaza medallion (skirts -0.06 below ground so zero floating gaps on grade)
  b.add(new T.CylinderGeometry(2.50, 2.58, .095, 32).translate(0, -.015, 0), granite, 4);
  b.add(new T.CylinderGeometry(2.36, 2.40, .102, 32).translate(0, -.012, 0), stoneLight, 3);
  b.add(new T.CylinderGeometry(1.94, 1.98, .108, 24).translate(0, -.009, 0), stone, 3);

  // Two-tier octagonal Indiana limestone base steps
  b.add(new T.CylinderGeometry(1.66, 1.72, .22, 8).rotateY(Math.PI / 8).translate(0, .13, 0), stoneDark, 3);
  b.add(new T.CylinderGeometry(1.36, 1.42, .20, 8).rotateY(Math.PI / 8).translate(0, .34, 0), stoneLight, 3);

  // Monumental square Indiana limestone pedestal & classical shaft
  b.box(1.22, .56, 1.22, 0, .72, 0, stone, 3);
  b.box(1.32, .10, 1.32, 0, 1.04, 0, stoneLight, 3);
  b.box(.98, 1.56, .98, 0, 1.87, 0, stone, 3);
  // 4 raised classical corner pilasters framing the recessed lion panels
  for (const px of [-.45, .45]) for (const pz of [-.45, .45]) {
    b.box(.16, 1.56, .16, px, 1.87, pz, stoneLight, 3);
  }
  // Entablature frieze, classical dentils, overhanging cornice & stepped attic cap
  b.box(1.06, .16, 1.06, 0, 2.73, 0, stone, 3);
  for (let side = 0; side < 4; side++) {
    const ry = (side * Math.PI) / 2;
    for (let k = -2; k <= 2; k++) {
      const dent = new T.BoxGeometry(.09, .065, .07).translate(k * .20, 2.815, .55);
      if (ry) dent.rotateY(ry);
      b.add(dent, stoneLight, 3);
    }
  }
  b.box(1.32, .14, 1.32, 0, 2.91, 0, stoneLight, 3);
  b.box(1.02, .16, 1.02, 0, 3.06, 0, stone, 3);
  b.box(.74, .11, .74, 0, 3.195, 0, stoneLight, 3);

  // Classical carved Indiana limestone urn finial crowning the monument (y = 3.25..3.78)
  b.add(new T.CylinderGeometry(.14, .22, .14, 12).translate(0, 3.31, 0), stone, 3);
  b.add(new T.CylinderGeometry(.28, .15, .24, 14).translate(0, 3.49, 0), stoneLight, 3);
  b.add(new T.CylinderGeometry(.20, .28, .11, 14).translate(0, 3.65, 0), stone, 3);
  b.add(new T.SphereGeometry(.11, 10, 8).translate(0, 3.74, 0), stoneLight, 3);

  // Four sculpted stone lion heads, patinated bronze drinking spouts & scalloped catch basins (S, E, N, W)
  const spoutCurves = [];
  for (let side = 0; side < 4; side++) {
    const ry = (side * Math.PI) / 2;
    const addFace = (geo, col, fin = 3) => {
      if (ry) geo.rotateY(ry);
      b.add(geo, col, fin);
    };

    // Sculpted lion medallion backing plate on shaft face (z = +0.49)
    addFace(new T.CylinderGeometry(.28, .295, .06, 16).rotateX(Math.PI / 2).translate(0, 1.62, .51), stoneLight, 3);

    // 10 radial carved lion mane tufts ringing the face
    for (let m = 0; m < 10; m++) {
      const ma = (m * Math.PI * 2) / 10;
      const mx = Math.cos(ma) * .195, my = 1.62 + Math.sin(ma) * .195;
      const tuft = new T.DodecahedronGeometry(.075, 0);
      tuft.scale(1.15, .82, .72);
      tuft.rotateZ(ma);
      tuft.translate(mx, my, .555);
      addFace(tuft, m % 2 === 0 ? maneLight : maneDark, 3);
    }

    // Lion cranium, cheeks, rounded ears, brow ridge, eyes, nose & muzzle
    addFace(new T.SphereGeometry(.152, 12, 10).scale(1.06, 1.02, .80).translate(0, 1.63, .575), stoneWarm, 3);
    for (const ex of [-.125, .125]) {
      addFace(new T.SphereGeometry(.052, 8, 6).scale(1, .88, .65).translate(ex, 1.745, .565), maneLight, 3);
      addFace(new T.SphereGeometry(.024, 7, 6).translate(ex * .44, 1.665, .678), '#3b352c', 0); // Deep-set shadowed eyes
    }
    addFace(new T.BoxGeometry(.185, .042, .075).translate(0, 1.695, .648), stoneLight, 3); // Heavy sculpted brow
    addFace(new T.BoxGeometry(.058, .068, .082).translate(0, 1.628, .678), stoneWarm, 3);  // Nose bridge
    addFace(new T.SphereGeometry(.036, 8, 6).scale(1.15, .78, .85).translate(0, 1.595, .712), maneDark, 3); // Nose tip
    for (const cx of [-.052, .052]) {
      addFace(new T.SphereGeometry(.052, 8, 6).scale(1.08, .86, .85).translate(cx, 1.572, .672), stoneLight, 3); // Muzzle pads
    }
    addFace(new T.CylinderGeometry(.044, .040, .06, 10).rotateX(Math.PI / 2).translate(0, 1.535, .645), '#2e2923', 0); // Open mouth
    addFace(new T.SphereGeometry(.052, 8, 6).scale(1.12, .68, .78).translate(0, 1.495, .645), maneLight, 3); // Lower jaw

    // Patinated bronze drinking water spout pipe projecting out of the lion's mouth
    addFace(new T.CylinderGeometry(.018, .024, .17, 8).rotateX(Math.PI / 2 + .18).translate(0, 1.532, .705), patinatedBronze, 4);
    addFace(new T.TorusGeometry(.021, .006, 6, 10).translate(0, 1.518, .782), bronzeDark, 4);

    // Carved stepped limestone corbel bracket anchoring the catch basin cleanly into the plinth
    addFace(new T.BoxGeometry(.36, .16, .24).translate(0, .66, .62), stoneDark, 3);
    addFace(new T.BoxGeometry(.44, .18, .34).translate(0, .82, .66), stone, 3);

    // Semicircular scalloped Indiana limestone drinking catch basin + wet stone pool + bronze drain
    addFace(new T.CylinderGeometry(.38, .24, .22, 12).translate(0, 1.00, .74), stoneLight, 3);
    addFace(new T.CylinderGeometry(.41, .39, .055, 12).translate(0, 1.115, .74), stoneLight, 3);
    addFace(new T.CylinderGeometry(.315, .315, .024, 12).translate(0, 1.132, .74), wetStone, 4);
    addFace(new T.CylinderGeometry(.295, .295, .016, 12).translate(0, 1.140, .74), poolBlue, 4);
    addFace(new T.CylinderGeometry(.035, .035, .022, 8).translate(0, 1.142, .74), bronzeDark, 4);

    // Parabolic arching drinking water stream points (rotated into monument local coords)
    const rotPt = (lx, ly, lz) => new T.Vector3(
      lx * Math.cos(ry) + lz * Math.sin(ry),
      ly,
      -lx * Math.sin(ry) + lz * Math.cos(ry),
    );
    spoutCurves.push(new T.CatmullRomCurve3([
      rotPt(0, 1.518, .782),
      rotPt(0, 1.505, .845),
      rotPt(0, 1.410, .888),
      rotPt(0, 1.265, .896),
      rotPt(0, 1.146, .870),
    ]));
  }

  // Angled limestone plaque lectern tucked cleanly at the SE chamfered step corner (clear of both S & E basins)
  {
    const a = Math.PI / 4;
    const px = Math.sin(a) * 1.18, pz = Math.cos(a) * 1.18;
    const ped = new T.BoxGeometry(.46, .26, .34).rotateY(a).translate(px, .46, pz);
    b.add(ped, stoneDark, 3);
    const cap = new T.BoxGeometry(.48, .08, .36).rotateX(.42).rotateY(a).translate(px, .60, pz);
    b.add(cap, stoneLight, 3);
  }

  const model = b.finish('Lion Head Fountain');

  // Crisp bronze dedication plaque mounted on the SE lectern + Class of 1903 tablet on South shaft face
  {
    const a = Math.PI / 4;
    const px = Math.sin(a) * 1.195, pz = Math.cos(a) * 1.195;
    plaque(model, ['LION HEAD FOUNTAIN', 'CLASS OF 1903 · RESTORED 2001', 'DRINK FOR GOOD LUCK'], .42, .24, px, .652, pz, -1.15, a);
    plaque(model, ['CLASS OF 1903'], .58, .20, 0, 2.26, .498, 0, 0, '#b9b09d', '#938976', '#4a4337');
  }

  // 4 glistening translucent parabolic drinking water streams (merged into 1 tiny mesh)
  const streamMat = new T.MeshBasicMaterial({
    color: '#d4f2ff',
    transparent: true,
    opacity: .72,
    depthWrite: false,
  });
  for (const curve of spoutCurves) {
    const stream = new T.Mesh(new T.TubeGeometry(curve, 12, .014, 6, false), streamMat);
    stream.frustumCulled = false;
    model.add(stream);
  }

  // 48 lightweight animated falling water droplets & basin sparkles (1 draw call)
  const dropCount = 48;
  const dropPos = new Float32Array(dropCount * 3);
  const dropPhase = new Float32Array(dropCount);
  const dropCurveIdx = new Uint8Array(dropCount);
  for (let i = 0; i < dropCount; i++) {
    dropPhase[i] = (i % 12) / 12;
    dropCurveIdx[i] = i % 4;
  }
  const dropGeo = new T.BufferGeometry();
  dropGeo.setAttribute('position', new T.BufferAttribute(dropPos, 3));
  const dropMat = new T.PointsMaterial({
    color: '#eef9ff',
    size: .075,
    transparent: true,
    opacity: .84,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const drops = new T.Points(dropGeo, dropMat);
  drops.frustumCulled = false;
  model.add(drops);

  freezeStatic(model);
  const tmpPt = new T.Vector3();
  let tAccum = 0;
  return dt => {
    tAccum += dt;
    const attr = dropGeo.attributes.position;
    for (let i = 0; i < dropCount; i++) {
      const p = (dropPhase[i] + tAccum * 1.45) % 1;
      const curve = spoutCurves[dropCurveIdx[i]];
      if (p < .82) {
        curve.getPoint(p / .82, tmpPt);
        const jitter = Math.sin(tAccum * 18 + i * 2.1) * .008;
        attr.setXYZ(i, tmpPt.x + jitter, tmpPt.y, tmpPt.z - jitter);
      } else {
        // Gentle splash mist shimmering right on the catch-basin water surface
        const sp = (p - .82) / .18;
        curve.getPoint(1, tmpPt);
        const ang = i * 2.39996;
        const rad = .04 + sp * .14;
        attr.setXYZ(i, tmpPt.x + Math.cos(ang) * rad, tmpPt.y + Math.sin(sp * Math.PI) * .065, tmpPt.z + Math.sin(ang) * rad);
      }
    }
    attr.needsUpdate = true;
    streamMat.opacity = .64 + Math.sin(tAccum * 9.5) * .09;
  };
}

// 5. The Boilermaker Statue — 18-ft heroic bronze statue along John R. Wooden Dr. near Ross-Ade & Brees
function buildBoilermakerStatue(scene, world, material) {
  const { x, z, yaw } = monuments.boilermaker;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .30, z }, material);
  b.model.rotation.y = yaw;
  const { egg, limb } = makeSculptHelpers(b);

  // Grand circular Purdue-brick plaza apron + Indiana limestone border
  b.add(new T.CylinderGeometry(4.45, 4.55, .07, 32).translate(0, .025, 0), stoneLight, 3);
  b.add(new T.CylinderGeometry(4.15, 4.20, .082, 32).translate(0, .030, 0), '#895c4d', 1);

  // Tiered Purdue brick & limestone pedestal (2.2m tall)
  b.box(3.10, .28, 3.10, 0, .18, 0, stoneDark, 3);
  b.box(2.58, .28, 2.58, 0, .46, 0, stone, 3);
  b.box(2.04, 1.42, 2.04, 0, 1.31, 0, brick, 1);
  // Corner limestone quoins on the brick pedestal
  for (const qx of [-.98, .98]) for (const qz of [-.98, .98]) {
    b.box(.22, 1.42, .22, qx, 1.31, qz, stone, 3);
  }
  b.box(2.36, .20, 2.36, 0, 2.12, 0, stoneLight, 3);
  b.box(1.92, .16, 1.92, 0, 2.30, 0, bronzeDark);

  // Heroic 5.4m (18-ft) standing bronze Boilermaker (total monument ~7.9m)
  const base = 2.38;
  const s = 2.85; // Heroic scale factor
  const pt = (lx, ly, lz) => [lx * s, base + ly * s, lz * s];

  // Heavy work boots & striding legs
  const lAnkle = pt(-.22, .12, .16), lKnee = pt(-.24, .54, .12), lHip = pt(-.14, .96, .02);
  const rAnkle = pt(.24, .12, -.14), rKnee = pt(.22, .54, -.06), rHip = pt(.14, .96, .0);
  egg(.12 * s, .08 * s, .20 * s, ...pt(-.22, .08, .22), bronzeDark);
  egg(.12 * s, .08 * s, .20 * s, ...pt(.24, .08, -.08), bronzeDark);
  limb(lAnkle, lKnee, .085 * s, .105 * s, coat);
  limb(lKnee, lHip, .105 * s, .13 * s, coat);
  limb(rAnkle, rKnee, .085 * s, .105 * s, coat);
  limb(rKnee, rHip, .105 * s, .13 * s, coat);

  // Broad muscular torso, work apron/belt & shoulders
  egg(.22 * s, .14 * s, .16 * s, ...pt(0, .98, .01), coat);
  egg(.25 * s, .31 * s, .17 * s, ...pt(0, 1.30, .02), bronze);
  egg(.29 * s, .12 * s, .15 * s, ...pt(0, 1.54, .02), bronze);
  b.box(.48 * s, .07 * s, .34 * s, ...pt(0, 1.06, .02), edge); // Tool belt

  // Neck & proud determined head looking forward
  limb(pt(0, 1.58, .02), pt(0, 1.69, .04), .08 * s, .072 * s, bronze);
  egg(.115 * s, .148 * s, .122 * s, ...pt(0, 1.79, .05), bronze);
  egg(.120 * s, .075 * s, .128 * s, ...pt(0, 1.88, .03), bronzeDark); // Hair / cap crown
  egg(.026 * s, .038 * s, .042 * s, ...pt(0, 1.77, .165), edge);

  // Right arm raised holding heavy sledgehammer resting back over shoulder
  const rSh = pt(.27, 1.52, .02), rEl = pt(.40, 1.36, .16), rHa = pt(.28, 1.66, .14);
  limb(rSh, rEl, .09 * s, .075 * s, bronze);
  limb(rEl, rHa, .075 * s, .062 * s, bronze);
  egg(.068 * s, .062 * s, .068 * s, ...rHa, edge);
  // Long heavy bronze sledgehammer handle + massive forged steel-bronze hammer head
  const hamBot = pt(.26, 1.38, .34), hamTop = pt(.30, 1.98, -.32);
  limb(hamBot, hamTop, .028 * s, .030 * s, bronzeDark);
  b.add(new T.BoxGeometry(.22 * s, .16 * s, .34 * s).rotateX(.45).translate(...hamTop), edge);

  // Left arm gripping a heavy iron locomotive rivet & blacksmith tongs
  const lSh = pt(-.27, 1.52, .02), lEl = pt(-.38, 1.24, .08), lHa = pt(-.26, 1.08, .28);
  limb(lSh, lEl, .09 * s, .075 * s, bronze);
  limb(lEl, lHa, .075 * s, .062 * s, bronze);
  egg(.068 * s, .062 * s, .068 * s, ...lHa, edge);
  // Rivet / wrench bar held boldly in left hand
  limb(pt(-.30, .92, .32), pt(-.20, 1.24, .24), .032 * s, .032 * s, goldBronze);
  egg(.065 * s, .065 * s, .065 * s, ...pt(-.20, 1.25, .24), goldBronze);

  const model = b.finish('The Boilermaker Statue');
  plaque(model, ['THE BOILERMAKER', 'PURDUE UNIVERSITY · DEDICATED 2005'], 1.44, .42, 0, 1.34, 1.032);
  freezeStatic(model);
}

// 6. John Wooden Statue & Pyramid of Success — Sally & Bob Weist Plaza (NW Mackey Arena)
function buildJohnWoodenStatue(scene, world, material) {
  const { x, z, yaw } = monuments.wooden;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .30, z }, material);
  b.model.rotation.y = yaw;
  const { egg, limb } = makeSculptHelpers(b);

  // Granite & limestone Weist Plaza apron
  b.add(new T.CylinderGeometry(4.10, 4.20, .07, 28).translate(0, .025, -.35), stoneLight, 3);
  b.add(new T.CylinderGeometry(3.82, 3.85, .08, 28).translate(0, .030, -.35), granite, 4);

  // Iconic 5-tier stepped Indiana limestone "Pyramid of Success" monument wall behind Coach Wooden
  const tiers = [
    [5.20, .62, .74, .34],
    [4.24, .62, .68, .96],
    [3.28, .62, .62, 1.58],
    [2.32, .62, .56, 2.20],
    [1.36, .66, .52, 2.84],
  ];
  for (let i = 0; i < tiers.length; i++) {
    const [w, h, d, cy] = tiers[i];
    b.box(w, h, d, 0, cy, -1.72, i % 2 ? stoneLight : stone, 3);
    // Bronze Pyramid cornerstone block accents across each course
    const blocks = 5 - i;
    for (let k = 0; k < blocks; k++) {
      const bx = (k - (blocks - 1) / 2) * .96;
      b.box(.74, .34, .06, bx, cy, -1.72 + d * .5 + .01, bronzeDark);
    }
  }
  // Apex gold-bronze "Competitive Greatness" keystone crest cleanly crowning the top tier
  b.add(new T.CylinderGeometry(.20, .20, .08, 16).rotateX(Math.PI / 2).translate(0, 3.46, -1.44), goldBronze);

  // Circular limestone statue plinth in front of the Pyramid + flat front plaque tablet
  b.add(new T.CylinderGeometry(1.18, 1.28, .24, 24).translate(0, .15, .38), stoneDark, 3);
  b.add(new T.CylinderGeometry(.92, .98, .54, 24).translate(0, .54, .38), stone, 3);
  b.add(new T.CylinderGeometry(.98, .96, .08, 24).translate(0, .84, .38), stoneLight, 3);
  b.box(1.42, .44, .22, 0, .54, 1.28, stoneDark, 3);

  // Heroic ~9-foot (2.75m) bronze statue of Purdue All-American John Wooden holding a basketball
  const base = .88;
  const s = 1.48;
  const pt = (lx, ly, lz) => [lx * s, base + ly * s, .38 + lz * s];

  // Classic 1930s athletic stance
  limb(pt(-.16, .08, .08), pt(-.17, .52, .06), .062 * s, .078 * s, bronze);
  limb(pt(-.17, .52, .06), pt(-.12, .96, .0), .08 * s, .10 * s, coat);
  limb(pt(.18, .08, -.08), pt(.16, .52, -.03), .062 * s, .078 * s, bronze);
  limb(pt(.16, .52, -.03), pt(.12, .96, .0), .08 * s, .10 * s, coat);
  egg(.08 * s, .055 * s, .15 * s, ...pt(-.16, .05, .13), bronzeDark);
  egg(.08 * s, .055 * s, .15 * s, ...pt(.18, .05, -.03), bronzeDark);

  // Basketball shorts, Purdue jersey torso, shoulders & head
  egg(.19 * s, .14 * s, .14 * s, ...pt(0, .98, .0), coat);
  egg(.19 * s, .29 * s, .13 * s, ...pt(0, 1.30, .01), bronze);
  egg(.22 * s, .10 * s, .12 * s, ...pt(0, 1.52, .01), bronze);
  limb(pt(0, 1.56, .01), pt(0, 1.66, .03), .062 * s, .056 * s, bronze);
  egg(.098 * s, .132 * s, .102 * s, ...pt(0, 1.76, .04), bronze);
  egg(.100 * s, .066 * s, .104 * s, ...pt(0, 1.84, .02), bronzeDark);

  // Right arm cradling a bronze basketball at his hip; left arm balanced forward
  limb(pt(.22, 1.50, .01), pt(.34, 1.24, .06), .064 * s, .052 * s, bronze);
  limb(pt(.34, 1.24, .06), pt(.26, 1.06, .20), .052 * s, .044 * s, bronze);
  egg(.135 * s, .135 * s, .135 * s, ...pt(.25, 1.12, .22), goldBronze); // Sculpted basketball
  limb(pt(-.22, 1.50, .01), pt(-.32, 1.24, .12), .064 * s, .052 * s, bronze);
  limb(pt(-.32, 1.24, .12), pt(-.20, 1.14, .28), .052 * s, .044 * s, bronze);

  const model = b.finish('John Wooden Statue');
  plaque(model, ['JOHN WOODEN', 'PYRAMID OF SUCCESS · PURDUE 1932'], 1.32, .34, 0, .54, 1.402);
  freezeStatic(model);
}

// 7. Amelia Earhart Statue — Earhart Hall South Plaza
function buildAmeliaEarhartStatue(scene, world, material) {
  const { x, z, yaw } = monuments.earhart;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .30, z }, material);
  b.model.rotation.y = yaw;
  const { egg, limb } = makeSculptHelpers(b);

  // Circular limestone & brick plaza apron + tiered Indiana limestone pedestal
  b.add(new T.CylinderGeometry(3.15, 3.24, .07, 28).translate(0, .025, 0), stoneLight, 3);
  b.add(new T.CylinderGeometry(2.85, 2.88, .08, 28).translate(0, .030, 0), '#895e4f', 1);
  b.box(2.05, .22, 1.65, 0, .16, 0, stoneDark, 3);
  b.box(1.62, .74, 1.24, 0, .64, 0, stone, 3);
  b.box(1.76, .12, 1.38, 0, 1.07, 0, stoneLight, 3);

  // Heroic ~9-foot (2.80m) bronze Amelia Earhart in belted flight jacket & boots beside a sculpted airplane propeller
  const base = 1.13;
  const s = 1.52;
  const pt = (lx, ly, lz) => [lx * s, base + ly * s, lz * s];

  // Tall aviator boots & confident stance
  limb(pt(-.14, .06, .04), pt(-.14, .52, .03), .058 * s, .070 * s, bronzeDark);
  limb(pt(-.14, .52, .03), pt(-.10, .95, .0), .074 * s, .092 * s, coat);
  limb(pt(.14, .06, -.05), pt(.13, .52, -.02), .058 * s, .070 * s, bronzeDark);
  limb(pt(.13, .52, -.02), pt(.10, .95, .0), .074 * s, .092 * s, coat);
  egg(.068 * s, .048 * s, .135 * s, ...pt(-.14, .04, .09), bronzeDark);
  egg(.068 * s, .048 * s, .135 * s, ...pt(.14, .04, .0), bronzeDark);

  // Belted 1930s leather flight jacket torso, windswept scarf & bobbed-hair head looking skyward
  egg(.17 * s, .13 * s, .13 * s, ...pt(0, .96, .0), coat);
  egg(.17 * s, .29 * s, .12 * s, ...pt(0, 1.28, .01), coat);
  egg(.20 * s, .09 * s, .11 * s, ...pt(0, 1.50, .01), coat);
  b.box(.34 * s, .055 * s, .24 * s, ...pt(0, 1.09, .01), edge); // Aviator belt
  // Flowing bronze aviator scarf sweeping back over her left shoulder
  limb(pt(0, 1.54, .05), pt(-.16, 1.46, -.16), .055 * s, .042 * s, goldBronze);
  limb(pt(-.16, 1.46, -.16), pt(-.24, 1.24, -.28), .042 * s, .024 * s, goldBronze);
  // Neck & head tilted slightly upward toward the sky
  limb(pt(0, 1.54, .01), pt(0, 1.65, .03), .055 * s, .050 * s, bronze);
  egg(.090 * s, .124 * s, .096 * s, ...pt(0, 1.75, .04), bronze, -.12, .10, 0);
  egg(.104 * s, .086 * s, .106 * s, ...pt(0, 1.81, .02), bronzeDark, -.10, .10, 0); // Classic 1930s bob

  // Right arm resting on an upright twin-blade bronze airplane propeller
  limb(pt(.20, 1.48, .01), pt(.34, 1.24, .08), .058 * s, .046 * s, coat);
  limb(pt(.34, 1.24, .08), pt(.39, 1.18, .12), .046 * s, .038 * s, bronze);
  // Left hand resting confidently on hip
  limb(pt(-.20, 1.48, .01), pt(-.30, 1.26, .02), .058 * s, .046 * s, coat);
  limb(pt(-.30, 1.26, .02), pt(-.18, 1.08, .06), .046 * s, .038 * s, bronze);

  // Upright sculpted twin-blade airplane propeller mounted on the pedestal beside her right side
  const propHub = pt(.44, .74, .10);
  b.add(new T.CylinderGeometry(.085 * s, .085 * s, .12 * s, 12).rotateX(Math.PI / 2).translate(...propHub), goldBronze);
  // Upper & lower twisted aerodynamic propeller blades
  b.add(new T.BoxGeometry(.13 * s, .64 * s, .028 * s).rotateY(.28).rotateZ(-.05).translate(...pt(.46, 1.06, .10)), edge);
  b.add(new T.BoxGeometry(.13 * s, .66 * s, .028 * s).rotateY(-.28).rotateZ(-.05).translate(...pt(.42, .40, .10)), edge);
  b.add(new T.CylinderGeometry(.09 * s, .12 * s, .08 * s, 12).translate(...pt(.42, .04, .10)), bronzeDark);

  const model = b.finish('Amelia Earhart Statue');
  plaque(model, ['AMELIA EARHART', 'PURDUE AERONAUTICS ADVISER · 1935–1937'], 1.24, .36, 0, .64, .632);
  freezeStatic(model);
}

function drawFivePointStar(ctx, cx, cy, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawFlagHoistAndWeave(ctx, W, H, hoistW) {
  const fieldW = W - hoistW;
  // White canvas hoist heading, stitch line, and top/bottom brass grommets
  ctx.fillStyle = '#e0dac8';
  ctx.fillRect(0, 0, hoistW, H);
  ctx.fillStyle = '#bfb7a4';
  ctx.fillRect(0, 0, 2, H);
  ctx.fillRect(hoistW - 1.5, 0, 1.5, H);
  for (const gy of [16, H - 16]) {
    ctx.fillStyle = '#9e8247';
    ctx.beginPath();
    ctx.arc(hoistW * .5, gy, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e483d';
    ctx.beginPath();
    ctx.arc(hoistW * .5, gy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle woven fabric grain & stitched fly hem
  ctx.fillStyle = 'rgba(0,0,0,0.035)';
  for (let x = hoistW; x < W; x += 6) ctx.fillRect(x, 0, 1, H);
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < H; y += 6) ctx.fillRect(hoistW, y, fieldW, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.fillRect(W - 4, 0, 1, H);
}

let cachedAmericanFlagTexture = null;
function americanFlagTexture() {
  if (cachedAmericanFlagTexture || typeof document === 'undefined') return cachedAmericanFlagTexture;
  const W = 512, H = 270;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const hoistW = 11;
  const fieldW = W - hoistW;
  const stripeH = H / 13;

  // 13 alternating Old Glory red & warm fabric white stripes
  for (let i = 0; i < 13; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#a92334' : '#f2efe7';
    ctx.fillRect(hoistW, i * stripeH, fieldW, stripeH + .6);
    if (i > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(hoistW, i * stripeH, fieldW, 1);
    }
  }

  // Navy blue canton (40% of field width, top 7 stripes high)
  const cantonW = fieldW * .40;
  const cantonH = stripeH * 7;
  ctx.fillStyle = '#1b345d';
  ctx.fillRect(hoistW, 0, cantonW, cantonH);

  // Official 50 five-pointed stars in 9 staggered rows (5x6 + 4x5)
  ctx.fillStyle = '#f6f4ee';
  const outerR = stripeH * .36;
  const innerR = outerR * .39;
  for (let row = 0; row < 9; row++) {
    const isSix = row % 2 === 0;
    const cols = isSix ? 6 : 5;
    const startCol = isSix ? 1 : 2;
    const cy = ((row + 1) / 10) * cantonH;
    for (let c = 0; c < cols; c++) {
      const cx = hoistW + ((startCol + c * 2) / 12) * cantonW;
      drawFivePointStar(ctx, cx, cy, outerR, innerR);
    }
  }

  drawFlagHoistAndWeave(ctx, W, H, hoistW);

  cachedAmericanFlagTexture = new T.CanvasTexture(canvas);
  cachedAmericanFlagTexture.colorSpace = T.SRGBColorSpace;
  cachedAmericanFlagTexture.anisotropy = 4;
  return cachedAmericanFlagTexture;
}

let cachedIndianaFlagTexture = null;
function indianaFlagTexture() {
  if (cachedIndianaFlagTexture || typeof document === 'undefined') return cachedIndianaFlagTexture;
  const W = 512, H = 307; // Official 5:3 statutory proportion (Indiana Code IC 1-2-2-1)
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const hoistW = 11;
  const fieldW = W - hoistW;
  const cx = hoistW + fieldW * .5;
  const cy = H * .50;

  // Deep official Indiana navy blue field
  ctx.fillStyle = '#0d225c';
  ctx.fillRect(hoistW, 0, fieldW, H);

  const gold = '#f5c736';
  const goldShade = '#d9a422';
  const outerRingR = H * .415;
  const starR = H * .032;

  // Golden radiating rays fanning outward from the torch flame toward the upper stars (3 each side of top-center)
  const flameBaseY = cy - H * .032;
  const rayTargets = [-3, -2, -1, 1, 2, 3];
  ctx.fillStyle = gold;
  for (const idx of rayTargets) {
    const a = -Math.PI / 2 + (idx * Math.PI * 2) / 13;
    const tx = cx + Math.cos(a) * (outerRingR - starR * 1.65);
    const ty = cy + Math.sin(a) * (outerRingR - starR * 1.65);
    const dx = tx - cx, dy = ty - flameBaseY;
    const len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len;
    const px = -uy, py = ux;
    const sx = cx + ux * (H * .07);
    const sy = flameBaseY + uy * (H * .07);
    ctx.beginPath();
    ctx.moveTo(sx + px * 1.3, sy + py * 1.3);
    ctx.lineTo(tx + px * 3.6, ty + py * 3.6);
    ctx.lineTo(tx - px * 3.6, ty - py * 3.6);
    ctx.lineTo(sx - px * 1.3, sy - py * 1.3);
    ctx.closePath();
    ctx.fill();
  }
  // Shorter intermediate golden burst rays between the primary rays
  for (const halfIdx of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) {
    const a = -Math.PI / 2 + (halfIdx * Math.PI * 2) / 13;
    const rayLen = Math.abs(halfIdx) < 1 ? H * .13 : H * .25;
    const tx = cx + Math.cos(a) * rayLen;
    const ty = flameBaseY + Math.sin(a) * rayLen;
    const dx = tx - cx, dy = ty - flameBaseY;
    const len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len;
    const px = -uy, py = ux;
    const sx = cx + ux * (H * .06);
    const sy = flameBaseY + uy * (H * .06);
    ctx.beginPath();
    ctx.moveTo(sx + px * 1.0, sy + py * 1.0);
    ctx.lineTo(tx + px * 2.1, ty + py * 2.1);
    ctx.lineTo(tx - px * 2.1, ty - py * 2.1);
    ctx.lineTo(sx - px * 1.0, sy - py * 1.0);
    ctx.closePath();
    ctx.fill();
  }

  // Central Torch of Liberty & Enlightenment (tapered handle, molded collar/cup, flickering gold flame)
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(cx - 8.2, cy + H * .005);
  ctx.lineTo(cx + 8.2, cy + H * .005);
  ctx.lineTo(cx + 4.0, cy + H * .170);
  ctx.lineTo(cx - 4.0, cy + H * .170);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy + H * .176, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 16.5, cy - H * .028);
  ctx.lineTo(cx + 16.5, cy - H * .028);
  ctx.lineTo(cx + 10.5, cy + H * .018);
  ctx.lineTo(cx - 10.5, cy + H * .018);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = goldShade;
  ctx.fillRect(cx - 13.5, cy - H * .010, 27, 3.0);
  ctx.fillRect(cx - 6.2, cy + H * .042, 12.4, 2.4);
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(cx - 11.5, cy - H * .030);
  ctx.quadraticCurveTo(cx - 17, cy - H * .082, cx - 6.8, cy - H * .112);
  ctx.quadraticCurveTo(cx - 10.5, cy - H * .142, cx, cy - H * .172);
  ctx.quadraticCurveTo(cx + 10.5, cy - H * .140, cx + 6.8, cy - H * .108);
  ctx.quadraticCurveTo(cx + 17, cy - H * .080, cx + 11.5, cy - H * .030);
  ctx.closePath();
  ctx.fill();

  // Outer circle of 13 gold stars (original 13 colonies, star 0 at exact 12 o'clock)
  ctx.fillStyle = gold;
  for (let k = 0; k < 13; k++) {
    const a = -Math.PI / 2 + (k * Math.PI * 2) / 13;
    drawFivePointStar(ctx, cx + Math.cos(a) * outerRingR, cy + Math.sin(a) * outerRingR, starR, starR * .39);
  }

  // Inner lower semicircle of 5 gold stars (5 states admitted prior to Indiana)
  const innerRingR = H * .268;
  const innerAngles = [
    Math.PI * .13,
    Math.PI * .315,
    Math.PI * .50,
    Math.PI * .685,
    Math.PI * .87,
  ];
  for (const a of innerAngles) {
    drawFivePointStar(ctx, cx + Math.cos(a) * innerRingR, cy + Math.sin(a) * innerRingR, starR * .94, starR * .37);
  }

  // Large 19th star (Indiana) directly above the torch flame
  const bigStarR = H * .050;
  drawFivePointStar(ctx, cx, cy - H * .236, bigStarR, bigStarR * .39);

  // Curved bold gold "INDIANA" lettering arched cleanly above the 19th star, below top-center outer star
  const word = 'INDIANA';
  const arcR = H * .335;
  const arcSpan = .48;
  ctx.font = '700 15px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = gold;
  for (let i = 0; i < word.length; i++) {
    const t = word.length > 1 ? i / (word.length - 1) - .5 : 0;
    const a = -Math.PI / 2 + t * arcSpan;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * arcR, cy + Math.sin(a) * arcR);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(word[i], 0, 0);
    ctx.restore();
  }

  drawFlagHoistAndWeave(ctx, W, H, hoistW);

  cachedIndianaFlagTexture = new T.CanvasTexture(canvas);
  cachedIndianaFlagTexture.colorSpace = T.SRGBColorSpace;
  cachedIndianaFlagTexture.anisotropy = 4;
  return cachedIndianaFlagTexture;
}

// Reusable animated billowing flag mesh (96 tris, 1 draw call, zero per-frame allocs)
function createAnimatedFlag(parent, world, { name, tex, flagW, flagH, hoistX, topY, phaseOffset = 0 }) {
  const geo = new T.PlaneGeometry(flagW, flagH, 12, 4);
  geo.translate(flagW * .5, 0, 0);

  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  const count = posAttr.count;
  const baseX = new Float32Array(count);
  const baseY = new Float32Array(count);
  const uNorm = new Float32Array(count);
  const vNorm = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const bx = Math.max(0, posAttr.getX(i));
    const by = posAttr.getY(i);
    baseX[i] = bx;
    baseY[i] = by;
    uNorm[i] = Math.max(0, Math.min(1, bx / flagW));
    vNorm[i] = by / (flagH * .5);
  }

  const mat = new T.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new T.Color('#ffe8c2'),
    emissiveIntensity: 0,
    roughness: .80,
    metalness: .02,
    side: T.DoubleSide,
  });

  const mesh = new T.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(hoistX, topY - flagH * .5, 0);
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  geo.boundingSphere = new T.Sphere(new T.Vector3(flagW * .5, 0, 0), flagW * .88);
  parent.add(mesh);

  const scale = flagW / 2.70;
  const amp1 = .165 * scale;
  const amp2 = .052 * scale;
  const droopScale = .115 * scale;
  const rippleY = .020 * scale;
  const pullX = .048 * scale;
  const invW = 1 / flagW;
  const invHalfH = 2 / flagH;

  const applyWave = t => {
    const pos = posAttr.array;
    const norm = normAttr.array;
    const gust = .86 + .18 * Math.sin(t * .58) + .08 * Math.sin(t * 1.37 + phaseOffset * .4);
    for (let i = 0; i < count; i++) {
      const u = uNorm[i];
      const v = vNorm[i];
      const sqrtU = Math.sqrt(Math.max(0, u));
      const pin = u * sqrtU;
      const dPinDu = 1.5 * sqrtU;

      const p1 = u * 5.2 - t * 3.4 + phaseOffset;
      const p2 = u * 9.8 + v * 1.85 - t * 5.4 + phaseOffset * 1.3;
      const s1 = Math.sin(p1), c1 = Math.cos(p1);
      const s2 = Math.sin(p2), c2 = Math.cos(p2);

      const wave = amp1 * s1 + amp2 * s2;
      const z = pin * gust * wave;
      const droop = -droopScale * pin * (1.12 - .24 * gust) + rippleY * pin * Math.sin(u * 4.0 - t * 2.8 + v + phaseOffset);
      const dx = -pullX * pin * (.55 + .45 * s1 * s1);

      pos[i * 3] = baseX[i] + dx;
      pos[i * 3 + 1] = baseY[i] + droop;
      pos[i * 3 + 2] = z;

      const dzdu = gust * (dPinDu * wave + pin * (amp1 * 5.2 * c1 + amp2 * 9.8 * c2));
      const dzdv = gust * pin * (amp2 * 1.85 * c2);
      const nx = -dzdu * invW;
      const ny = -dzdv * invHalfH;
      const invLen = 1 / Math.hypot(nx, ny, 1);
      norm[i * 3] = nx * invLen;
      norm[i * 3 + 1] = ny * invLen;
      norm[i * 3 + 2] = invLen;
    }
    posAttr.needsUpdate = true;
    normAttr.needsUpdate = true;

    const ev = world.evening ? world.evening.value : 0;
    const dusk = Math.max(0, Math.min(1, (ev - .22) / .50));
    mat.emissiveIntensity = dusk * .45;
  };

  applyWave(0);
  return applyWave;
}

// Ceremonial U.S. Flag (top) + official Indiana State Flag (directly below) on the Memorial Mall flagpole
function createMemorialMallFlags(parent, world) {
  const updateUS = createAnimatedFlag(parent, world, {
    name: 'American Flag',
    tex: americanFlagTexture(),
    flagW: 5.13,
    flagH: 2.70,
    hoistX: .162,
    topY: 23.84,
    phaseOffset: 0,
  });
  const updateIN = createAnimatedFlag(parent, world, {
    name: 'Indiana State Flag',
    tex: indianaFlagTexture(),
    flagW: 3.67,
    flagH: 2.20,
    hoistX: .174,
    topY: 20.66,
    phaseOffset: .58,
  });

  let clock = 0;
  return dt => {
    clock += dt;
    updateUS(clock);
    updateIN(clock);
  };
}

// 8. Hail Purdue Wall — South of Elliott Hall of Music (dedicated Nov 8, 2014)
// Three clear etched glass panels carrying the full "Hail Purdue" fight song lyrics,
// framed in brushed stainless steel between red-brick & fluted Art-Deco limestone piers.
function makeHailPurdueGlassTexture() {
  if (typeof document === 'undefined') return null;
  const W = 1536, H = 768, panelW = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const drawEtchedLine = (text, cx, y, font, alpha = .98) => {
    ctx.font = font;
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = 'rgba(18, 28, 36, 0.30)';
    ctx.strokeText(text, cx, y, panelW - 38);
    ctx.fillStyle = `rgba(252, 253, 255, ${alpha})`;
    ctx.fillText(text, cx, y, panelW - 38);
  };

  const verse1 = [
    'To your call once more we rally,',
    'Alma Mater, hear our praise;',
    'Where the Wabash spreads its valley,',
    'Filled with joy our voices raise.',
    'From the skies in swelling echoes',
    'Come the cheers that tell the tale,',
    "Of your vict'ries and your heroes,",
    'Hail Purdue! We sing all hail!',
  ];
  verse1.forEach((line, i) => {
    drawEtchedLine(line, panelW * .5, 112 + i * 62, '600 27px Georgia, "Times New Roman", serif');
  });
  drawEtchedLine('Words by James Morrison', panelW * .5, 658, 'italic 18px Georgia, serif', .92);
  drawEtchedLine('Class of 1915', panelW * .5, 684, 'italic 17px Georgia, serif', .88);

  drawEtchedLine('Hail Purdue', panelW * 1.5, 134, '700 68px Georgia, "Times New Roman", serif', 1.0);
  const chorus = [
    'Hail, Hail to Old Purdue!',
    'All hail to our old gold and black!',
    'Hail, Hail to Old Purdue!',
    'Our friendship may she never lack,',
    'Ever grateful, ever true,',
    'Thus we raise our song anew,',
    "Of the days we've spent with you",
    'All hail our own Purdue.',
  ];
  chorus.forEach((line, i) => {
    drawEtchedLine(line, panelW * 1.5, 254 + i * 56, '600 28px Georgia, "Times New Roman", serif');
  });

  const verse2 = [
    "When in after years we're turning,",
    'Alma Mater, back to you,',
    'May our hearts with love be yearning,',
    'For the scenes of old Purdue.',
    'Back among your pathways winding,',
    'Let us seek what lies before,',
    "Fondest hopes and aims e'er finding,",
    'While we sing of days of yore.',
  ];
  verse2.forEach((line, i) => {
    drawEtchedLine(line, panelW * 2.5, 112 + i * 62, '600 27px Georgia, "Times New Roman", serif');
  });
  drawEtchedLine('Music by Edward J. Wotawa', panelW * 2.5, 658, 'italic 18px Georgia, serif', .92);
  drawEtchedLine('Class of 1912', panelW * 2.5, 684, 'italic 17px Georgia, serif', .88);

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function buildHailPurdueWall(scene, world, material) {
  const { x, z, yaw } = monuments.hailPurdueWall;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .30, z }, material);
  b.model.rotation.y = yaw;

  // Concrete plaza pad flush with the Elliott Hall south diagonal walkway
  b.box(6.40, .06, 2.80, 0, .025, .68, '#b7b3a8', 4);

  // Tiered Indiana limestone base wall & overhanging bullnose cap
  b.box(5.68, .08, .96, 0, .09, 0, stoneDark, 3);
  b.box(5.52, .46, .86, 0, .36, 0, '#b6ac98', 3);
  b.box(5.56, .14, .89, 0, .66, 0, '#ada38f', 3);
  b.box(5.72, .10, 1.00, 0, .78, 0, stoneLight, 3);
  b.box(4.24, .06, .38, 0, .86, 0, stone, 3);

  // Flanking red-brick piers with Art-Deco fluted limestone capitals matching Elliott Hall
  const pierBrick = '#763c30';
  const pewter = '#6e6d69';
  const pewterLight = '#878681';
  const pewterDark = '#4a4a47';
  for (const side of [-1, 1]) {
    const px = side * 2.38;
    b.box(.86, .10, .72, px, .88, 0, stoneLight, 3);
    b.box(.76, 1.72, .62, px, 1.79, 0, pierBrick, 1);
    b.box(.80, .08, .66, px, 2.69, 0, stoneLight, 3);
    b.box(.74, .52, .60, px, 2.99, 0, '#a59b88', 3);
    for (let i = -2; i <= 2; i++) {
      const rx = px + i * .142;
      b.box(.088, .50, .028, rx, 2.99, .308, stoneLight, 3);
      b.box(.088, .50, .028, rx, 2.99, -.308, stoneLight, 3);
    }
    for (let i = -1.5; i <= 1.5; i += 1) {
      b.box(.028, .50, .095, px + side * .378, 2.99, i * .148, stoneLight, 3);
    }
    b.box(.78, .05, .64, px, 3.275, 0, '#cbc1ae', 3);
  }

  // Brushed satin-stainless architectural mullions & rails framing the 3 tall glass bays
  for (const mx of [-1.96, -0.655, 0.655, 1.96]) {
    b.box(.086, 2.58, .21, mx, 2.15, 0, pewter);
    b.box(.082, .042, .18, mx, 3.46, 0, pewterLight);
  }
  b.box(3.92, .12, .14, 0, 3.32, 0, pewter);
  b.box(3.92, .12, .15, 0, .94, 0, pewterDark);
  // Warm recessed LED edge-light strips tucked along sill & header (glow warmly at dusk)
  b.box(3.80, .024, .06, 0, 1.005, 0, '#f4dfb0', 5);
  b.box(3.80, .020, .05, 0, 3.255, 0, '#f4dfb0', 5);
  for (const bx of [-1.3075, 0, 1.3075]) {
    b.box(1.225, .028, .09, bx, 3.245, 0, pewterDark);
    b.box(1.225, .028, .09, bx, 1.015, 0, pewterDark);
  }

  const model = b.finish('Hail Purdue Wall');

  // Merged 3-panel transparent etched glass (6 triangles, 1 draw call)
  const glassMap = makeHailPurdueGlassTexture();
  if (glassMap) {
    const pos = [];
    const nrm = [];
    const uvs = [];
    const idx = [];
    const paneW = 1.22, paneH = 2.21, cy = 2.13;
    const centers = [-1.3075, 0, 1.3075];
    for (let i = 0; i < 3; i++) {
      const cx = centers[i];
      const x0 = cx - paneW * .5, x1 = cx + paneW * .5;
      const y0 = cy - paneH * .5, y1 = cy + paneH * .5;
      const u0 = i / 3, u1 = (i + 1) / 3;
      const base = i * 4;
      pos.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0);
      nrm.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
      uvs.push(u0, 0, u1, 0, u1, 1, u0, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const glassGeo = new T.BufferGeometry();
    glassGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    glassGeo.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
    glassGeo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    glassGeo.setIndex(idx);

    const glassMat = new T.ShaderMaterial({
      uniforms: {
        uMap: { value: glassMap },
        uEvening: world.evening,
        uSky: world.groundFX?.wetHorizon || { value: new T.Color('#869cac') },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uEvening;
        uniform vec3 uSky;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          float dusk = smoothstep(.18, .72, uEvening);
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 N = gl_FrontFacing ? normalize(vWorldNormal) : -normalize(vWorldNormal);
          float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndv, 3.0);

          float localU = fract(vUv.x * 3.0);
          float edgeDist = min(min(localU, 1.0 - localU), min(vUv.y, 1.0 - vUv.y));
          float edgeRim = smoothstep(.035, 0.0, edgeDist);
          float uplight = (pow(clamp(1.0 - vUv.y, 0.0, 1.0), 2.4) * .85 + pow(clamp(vUv.y, 0.0, 1.0), 3.6) * .45) * dusk;

          float glint = smoothstep(.55, .96, sin((localU * 1.4 + vUv.y * .9) * 3.14159)) * .12 * (1.0 - dusk * .65);
          vec3 dayGlass = mix(vec3(.78, .87, .92), uSky * 1.15, .45);
          vec3 glassTint = mix(dayGlass, vec3(.86, .76, .60), dusk * .60);
          glassTint += vec3(.95, .98, 1.0) * (fresnel * .34 + glint) + vec3(1.0, .86, .58) * (uplight * .55 + edgeRim * .28 * dusk);
          float glassAlpha = clamp(.09 + fresnel * .22 + edgeRim * .14 + glint * .30 + uplight * .16, .08, .42);

          float etch = tex.a;
          vec3 etchCol = mix(tex.rgb * vec3(.98, .99, 1.0), vec3(1.0, .95, .84) * 1.14, dusk);
          vec3 col = mix(glassTint, etchCol, clamp(etch * 1.25, 0.0, 1.0));
          float alpha = clamp(max(glassAlpha, etch * mix(.95, .99, dusk)), 0.0, .99);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const glassMesh = new T.Mesh(glassGeo, glassMat);
    glassMesh.renderOrder = 4;
    model.add(glassMesh);
  }

  freezeStatic(model);
}

function addMemorialMallFurnishings(b, world, origin) {
  const { x: gx, z: gz, yaw: gyaw } = origin;
  const gy = world.ground(gx, gz) + .30;
  const cInv = Math.cos(-gyaw), sInv = Math.sin(-gyaw);
  const toLocal = (wx, wz, yOff = 0) => {
    const dx = wx - gx, dz = wz - gz;
    return [
      dx * cInv + dz * sInv,
      world.ground(wx, wz) + .30 - gy + yOff,
      -dx * sInv + dz * cInv,
    ];
  };
  const place = (geo, wx, wz, yOff, wYaw, color, finish = 0) => {
    const [lx, ly, lz] = toLocal(wx, wz, yOff);
    b.add(geo.rotateY(wYaw - gyaw).translate(lx, ly, lz), color, finish);
  };

  // Authentic Purdue Memorial Mall black cast-iron & steel-slat park bench
  const addBench = (wx, wz, wYaw, width = 2.1, hasBack = true) => {
    const metal = '#25292e';
    const slat = '#2f343a';
    const foot = '#1c1f24';
    const legCount = width > 3.2 ? 3 : 2;
    const halfW = width * .5;
    for (let i = 0; i < legCount; i++) {
      const ox = legCount === 2 ? (i === 0 ? -halfW + .16 : halfW - .16) : (i - 1) * (halfW - .18);
      // Front & rear cast-iron leg posts + foot pads + horizontal tie bar
      place(new T.BoxGeometry(.055, .44, .055).translate(ox, .22, .20), wx, wz, 0, wYaw, metal);
      place(new T.BoxGeometry(.055, hasBack ? .86 : .44, .055).translate(ox, hasBack ? .43 : .22, -.22), wx, wz, 0, wYaw, metal);
      place(new T.BoxGeometry(.06, .05, .48).translate(ox, .41, -.01), wx, wz, 0, wYaw, metal);
      place(new T.BoxGeometry(.10, .03, .12).translate(ox, .015, .20), wx, wz, 0, wYaw, foot);
      place(new T.BoxGeometry(.10, .03, .12).translate(ox, .015, -.22), wx, wz, 0, wYaw, foot);
      if (hasBack && (i === 0 || i === legCount - 1)) {
        // Curved cast-iron side armrest bar
        place(new T.BoxGeometry(.045, .04, .44).translate(ox, .64, -.01), wx, wz, 0, wYaw, metal);
        place(new T.BoxGeometry(.045, .23, .045).translate(ox, .53, .20), wx, wz, 0, wYaw, metal);
      }
    }
    // 4 contoured horizontal metal seat slats
    for (let s = 0; s < 4; s++) {
      const sz = -.17 + s * .125;
      place(new T.BoxGeometry(width, .032, .085).translate(0, .455, sz), wx, wz, 0, wYaw, slat);
    }
    // 4 angled backrest slats
    if (hasBack) {
      for (let s = 0; s < 4; s++) {
        const sy = .56 + s * .092;
        const sz = -.22 - s * .018;
        place(new T.BoxGeometry(width, .062, .028).rotateX(-.18).translate(0, sy, sz), wx, wz, 0, wYaw, slat);
      }
    }
  };

  // Sculpted trimmed dark-green boxwood hedge along a polyline (exact OSM Memorial Mall arcs)
  const addHedge = (pts, width = .92, height = .82) => {
    const hedgeMain = '#28442a';
    const hedgeTop = '#355635';
    const hedgeDark = '#1e3521';
    const mulch = '#3f342a';
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const mx = (ax + bx) * .5, mz = (az + bz) * .5;
      const len = Math.hypot(bx - ax, bz - az);
      if (len < .15) continue;
      const segYaw = Math.atan2(bx - ax, bz - az);
      // Dark mulch bed under the hedge
      place(new T.BoxGeometry(width + .22, .06, len + .16).translate(0, .03, 0), mx, mz, 0, segYaw, mulch, 3);
      // Lower fuller boxwood body + slightly tapered chamfered top crown
      place(new T.BoxGeometry(width, height * .76, len + .12).translate(0, height * .38 + .04, 0), mx, mz, 0, segYaw, hedgeMain, 3);
      place(new T.BoxGeometry(width * .84, height * .28, len + .06).translate(0, height * .86 + .04, 0), mx, mz, 0, segYaw, hedgeTop, 3);
      // Subtle sculpted foliage joint bulge at interior vertices so curves look lush & organic
      if (i > 0) {
        place(new T.CylinderGeometry(width * .46, width * .52, height * .94, 8).translate(0, height * .47 + .04, 0), ax, az, 0, 0, hedgeDark, 3);
      }
    }
  };

  // Purdue hooded grey campus waste basket
  const addWasteBasket = (wx, wz) => {
    place(new T.CylinderGeometry(.25, .22, .74, 10).translate(0, .37, 0), wx, wz, 0, 0, '#5a5f64');
    place(new T.CylinderGeometry(.27, .26, .08, 10).translate(0, .76, 0), wx, wz, 0, 0, '#44484d');
    place(new T.SphereGeometry(.25, 10, 6, 0, Math.PI * 2, 0, Math.PI * .52).translate(0, .79, 0), wx, wz, 0, 0, '#52575c');
    place(new T.BoxGeometry(.26, .16, .12).translate(0, .82, .19), wx, wz, 0, 0, '#1e2125');
  };

  // 1. 6 OSM-verified black metal benches ringing John Purdue Fountain (-76.3, 367.5) & Diamond Gravesite (-65.1, 367.5)
  const faceToward = (bx, bz, tx, tz) => Math.atan2(tx - bx, tz - bz);
  addBench(-80.0, 372.4, faceToward(-80.0, 372.4, -76.3, 367.5), 2.85, true);  // OSM 13097013497 (5-seat SW)
  addBench(-76.5, 373.6, faceToward(-76.5, 373.6, -76.3, 367.5), 2.05, true);  // OSM 13097048415 (3-seat S)
  addBench(-80.1, 362.7, faceToward(-80.1, 362.7, -76.3, 367.5), 2.85, true);  // OSM 13097048411 (5-seat NW)
  addBench(-76.8, 361.7, faceToward(-76.8, 361.7, -76.3, 367.5), 2.05, true);  // OSM 13097013498 (3-seat N)
  addBench(-65.9, 372.4, faceToward(-65.9, 372.4, -65.1, 367.5), 4.10, true);  // OSM 13097048403 (7-seat Grave S)
  addBench(-65.9, 362.8, faceToward(-65.9, 362.8, -65.1, 367.5), 4.10, true);  // OSM 13097048414 (7-seat Grave N)

  // 2. Flanking Hello Walk semicircle benches (West & East Memorial Mall) + 4 OSM South Mall benches
  addBench(-72.6, 391.5, faceToward(-72.6, 391.5, -77.5, 396.0), 2.20, true);
  addBench(-72.6, 400.5, faceToward(-72.6, 400.5, -77.5, 396.0), 2.20, true);
  addBench(-16.5, 391.2, faceToward(-16.5, 391.2, -12.0, 396.0), 2.30, true);
  addBench(-16.5, 400.8, faceToward(-16.5, 400.8, -12.0, 396.0), 2.30, true);
  addBench(-69.2, 481.0, 0.45, 2.00, false);  // OSM 13097013496
  addBench(-70.2, 479.5, 0.45, 2.00, false);  // OSM 13097048412
  addBench(-17.5, 482.2, -0.45, 2.00, false); // OSM 13097048408
  addBench(-16.6, 480.8, -0.45, 2.00, false); // OSM 13097048409

  // 3. 2 OSM grey campus waste baskets along the Memorial Mall diagonal path curb
  addWasteBasket(-55.6, 373.4); // OSM 13097048402
  addWasteBasket(-59.5, 377.6); // OSM 13097048410

  // 4. Exact OSM curved trimmed boxwood hedges around John Purdue Fountain, Statue, West & East Hello Walk
  addHedge([[-81.2, 372.9], [-80.0, 374.1], [-78.1, 375.1], [-76.0, 375.4], [-73.8, 375.0]], .88, .78); // OSM 942935562
  addHedge([[-81.3, 362.5], [-80.0, 361.5], [-77.8, 360.8], [-75.5, 360.9], [-73.5, 361.7]], .88, .78); // Fountain N symmetry
  addHedge([[-81.7, 383.3], [-79.6, 383.4], [-77.8, 383.9], [-75.7, 385.1], [-74.2, 386.8]], .92, .84); // OSM 942935556 (behind John Statue)
  addHedge([[-71.7, 389.5], [-71.0, 391.0], [-70.2, 393.2], [-70.0, 394.8]], .88, .82);                 // OSM 942935535
  addHedge([[-70.0, 398.4], [-70.3, 400.2], [-71.2, 402.4], [-72.4, 404.2]], .88, .82);                 // OSM 942935533
  addHedge([[-81.3, 409.8], [-78.0, 409.1], [-75.1, 407.7], [-73.8, 406.8]], .92, .84);                 // OSM 942935558
  // East Hello Walk matching garden hedges (visible in satellite inside area#945 & area#946)
  addHedge([[-19.8, 394.0], [-19.4, 391.6], [-18.3, 389.6], [-17.0, 388.2]], .86, .80);
  addHedge([[-17.0, 404.2], [-18.3, 402.8], [-19.4, 400.6], [-19.8, 398.0]], .86, .80);
  // Low manicured boxwood accents inside the East Chevron planting bed (area#955)
  addHedge([[-59.2, 369.5], [-56.6, 372.0], [-51.0, 367.6], [-56.8, 363.0], [-59.2, 365.5]], .72, .56);

  // 5. John Purdue Gravesite ceremonial granite & bronze memorial ledger inside the diamond bed (area#953, -65.1, 367.5)
  const gdx = -65.15, gdz = 367.55, gdYaw = 0.34;
  // Dark evergreen ivy/mulch carpet + beveled Indiana limestone curb diamond
  place(new T.BoxGeometry(2.68, .08, 2.68).translate(0, .04, 0), gdx, gdz, 0, gdYaw, '#2a3d28', 3);
  place(new T.BoxGeometry(2.88, .12, .16).translate(0, .07, 1.38), gdx, gdz, 0, gdYaw, stone, 3);
  place(new T.BoxGeometry(2.88, .12, .16).translate(0, .07, -1.38), gdx, gdz, 0, gdYaw, stone, 3);
  place(new T.BoxGeometry(.16, .12, 2.68).translate(1.38, .07, 0), gdx, gdz, 0, gdYaw, stone, 3);
  place(new T.BoxGeometry(.16, .12, 2.68).translate(-1.38, .07, 0), gdx, gdz, 0, gdYaw, stone, 3);
  // Sloped honed grey granite gravestone ledger + raised bronze commemorative inscription plate
  place(new T.BoxGeometry(1.56, .20, .98).translate(0, .14, 0), gdx, gdz, 0, 0, '#787b7d', 3);
  place(new T.BoxGeometry(1.42, .09, .86).rotateX(.10).translate(0, .27, 0), gdx, gdz, 0, 0, '#96999b', 4);
  place(new T.BoxGeometry(1.12, .03, .58).rotateX(.10).translate(0, .325, 0), gdx, gdz, 0, 0, bronze, 0);
  // Low ornamental ivy/boxwood corner shrubs inside the 4 corners of the diamond bed
  for (const [cx, cz] of [[-.95, -.95], [.95, -.95], [-.95, .95], [.95, .95]]) {
    place(new T.SphereGeometry(.32, 8, 6).scale(1, .68, 1).translate(cx, .18, cz), gdx, gdz, 0, gdYaw, '#254227', 3);
  }
}

export function buildMonuments(scene, world, material) {
  // Neil Armstrong Statue & Apollo 11 Moon Footprints are built directly at their real NW Kirk Plaza
  // coordinates inside buildArmstrong() (src/landmarks/engineering-icons.js).
  body(scene, world, monuments.john, material, 'John Purdue Statue', true);

  // John Purdue Gravesite & Monumental Memorial Mall Flagpole
  const { x, z, yaw } = monuments.grave;
  const b = landmarkBuilder(scene, { x, y: world.ground(x, z) + .30, z }, material);
  b.model.rotation.y = yaw;
  addMemorialMallFurnishings(b, world, monuments.grave);
  b.add(new T.CylinderGeometry(2.36, 2.36, .10, 32).translate(0, .095, 0), '#464941');
  b.add(new T.RingGeometry(2.12, 2.40, 32).rotateX(-Math.PI / 2).translate(0, .149, 0), stone, 3);
  // Stepped octagonal Indiana limestone pedestal & flared flash collar
  b.add(new T.CylinderGeometry(.62, .68, .22, 8).translate(0, .25, 0), stoneDark, 3);
  b.add(new T.CylinderGeometry(.46, .54, .20, 8).translate(0, .46, 0), stoneLight, 3);
  b.add(new T.CylinderGeometry(.24, .36, .24, 12).translate(0, .68, 0), '#8e928f');
  // Towering ~24m (~78 ft) tapered satin-aluminum Memorial Mall flagpole shaft
  b.add(new T.CylinderGeometry(.095, .22, 23.5, 12).translate(0, 12.43, 0), '#c6cac7');
  // Revolving top truck collar, pulley housing, brass spindle & gilded gold ball finial
  b.add(new T.CylinderGeometry(.155, .125, .22, 10).translate(0, 24.22, 0), '#b2b6b3');
  b.box(.16, .14, .08, .14, 24.18, 0, '#9ba09d');
  b.add(new T.CylinderGeometry(.032, .042, .22, 8).translate(0, 24.42, 0), goldBronze);
  b.add(new T.SphereGeometry(.26, 12, 10).translate(0, 24.72, 0), '#caa04e');
  // Taper-aligned braided halyard rope, lockable cleat box & 4 brass snap-hook clips
  b.add(new T.CylinderGeometry(.014, .014, 22.31, 6).rotateZ(Math.atan2(.245 - .155, 22.31)).translate(.200, 13.005, 0), '#e2dfd6');
  b.box(.09, .34, .08, .245, 1.85, 0, '#858986');
  for (const [hx, hy] of [[.156, 23.82], [.167, 21.16], [.169, 20.64], [.178, 18.48]]) {
    b.box(.045, .045, .045, hx, hy, 0, goldBronze);
  }
  // Twin memorial ground uplight fixtures aimed up at the towering flags
  b.add(new T.CylinderGeometry(.095, .115, .18, 8).rotateZ(-.28).translate(-.88, .22, .68), bronzeDark);
  b.add(new T.CylinderGeometry(.075, .075, .022, 8).rotateZ(-.28).translate(-.85, .30, .68), '#f5d28c', 5);
  b.add(new T.CylinderGeometry(.095, .115, .18, 8).rotateZ(.28).translate(.88, .22, -.68), bronzeDark);
  b.add(new T.CylinderGeometry(.075, .075, .022, 8).rotateZ(.28).translate(.85, .30, -.68), '#f5d28c', 5);
  b.box(.91, .21, .50, .63, .21, 1.26, '#898980', 3);
  b.add(new T.BoxGeometry(.84, .09, .49).rotateX(.28).translate(.63, .343, 1.26), '#969488', 3);
  const monument = b.finish('John Purdue Gravesite');
  plaque(monument, ['CLASS OF 1946', 'MEMORIAL GIFTS'], .64, .26, .63, .392, 1.26, -1.28);
  const updateFlag = createMemorialMallFlags(monument, world);
  freezeStatic(monument);

  // New Purdue campus monuments & memorial fountains
  buildUnfinishedBlockP(scene, world, material);
  buildGatewayArch(scene, world, material);
  const updateLoeb = buildLoebFountain(scene, world, material);
  const updateJohnFountain = buildJohnPurdueFountain(scene, world, material);
  const updateLionFountain = buildLionHeadFountain(scene, world, material);
  buildBoilermakerStatue(scene, world, material);
  buildJohnWoodenStatue(scene, world, material);
  buildAmeliaEarhartStatue(scene, world, material);
  buildHailPurdueWall(scene, world, material);

  return dt => {
    updateFlag(dt);
    updateLoeb(dt);
    updateJohnFountain(dt);
    updateLionFountain(dt);
  };
}
