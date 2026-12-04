import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Purdue Athletics Corridor architectural landmarks:
// - Ross-Ade Stadium Complex: Horseshoe Bowl (8706157), West Pavilion / Shively Club (1193765873),
//   and 2023 South End Zone / Rail Yard / Monster HDR Scoreboard (1122575972)
// - Purdue Football Performance Complex & Mollenkopf Indoor Facility (128488700)
// - Ward L. Lambert Fieldhouse & Gymnasium (128488701)
// - Drew & Brittany Brees Student-Athletic Academic Center (128488702)

export const ROSS_ADE_BOWL_ID = 8706157;
export const ROSS_ADE_PAVILION_ID = 1193765873;
export const ROSS_ADE_SOUTH_ID = 1122575972;
export const FOOTBALL_COMPLEX_ID = 128488700;
export const LAMBERT_ID = 128488701;
export const BREES_ID = 128488702;

export const athleticsIds = [
  ROSS_ADE_BOWL_ID,
  ROSS_ADE_PAVILION_ID,
  ROSS_ADE_SOUTH_ID,
  FOOTBALL_COMPLEX_ID,
  LAMBERT_ID,
  BREES_ID,
];

export const athleticsHeights = {
  [ROSS_ADE_BOWL_ID]: 23.0,
  [ROSS_ADE_PAVILION_ID]: 33.8,
  [ROSS_ADE_SOUTH_ID]: 29.5,
  [FOOTBALL_COMPLEX_ID]: 21.5,
  [LAMBERT_ID]: 19.0,
  [BREES_ID]: 18.5,
};

// [name, osmName, x, z, [arrivalX, arrivalZ, pitch], address, [approachX, approachZ], [lookAtX, lookAtZ]]
export const athleticsLandmarks = [
  [
    'Ross-Ade Stadium',
    'Ross-Ade Stadium',
    -391.0,
    -643.5,
    [-395.0, -664.0, 0.14],
    '850 Steven Beering Dr.',
    [-392.0, -650.0],
    [-372.0, -572.0],
  ],
  [
    'Lambert Fieldhouse',
    'Lambert (Ward L.) Fieldhouse and Gymnasium',
    -181.1,
    -396.5,
    [-181.1, -322.0, 0.13],
    '800 W. Stadium Ave.',
    [-181.1, -340.0],
    [-181.1, -396.5],
  ],
  [
    'Purdue Football Complex',
    'Purdue Football Performance Complex',
    -253.5,
    -776.8,
    [-294.0, -692.0, 0.10],
    '1260 John R. Wooden Dr.',
    [-280.0, -708.0],
    [-248.0, -756.0],
  ],
  [
    'Brees Athletic Center',
    'Drew and Brittany Brees Student-Athletic Academic Center (BRES)',
    -234.8,
    -610.4,
    [-283.0, -612.0, 0.08],
    '1010 John R. Wooden Dr.',
    [-272.0, -612.0],
    [-234.8, -610.4],
  ],
];

// Shared Purdue Athletics material palette
const P = {
  brick: '#884a3d',
  brickDeep: '#723c31',
  brickWarm: '#965646',
  limestone: '#d4cbb8',
  stoneTrim: '#c2b8a3',
  concrete: '#b4afa4',
  concreteDark: '#7c7b77',
  steel: '#32373e',
  steelLight: '#59616a',
  roofSlate: '#586168',
  roofMetal: '#7a838a',
  gold: '#cfb991',
  goldBright: '#dfc68c',
  black: '#23262b',
  glassWarm: '#e6b15c',
  glassCool: '#5b778a',
  glassDark: '#364552',
  bronze: '#483b32',
};

function makeBatch() {
  const parts = [];
  function add(source, color, finish = 0) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tags = new Uint8Array(count).fill(finish);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('finish', new T.BufferAttribute(tags, 1));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function cyl(rt, rb, h, x, y, z, color, finish = 0, segs = 8) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function extrude(ring, base, height, color, finish = 0, ox = 0, oz = 0) {
    const shape = new T.Shape(ring.map(([px, pz]) => new T.Vector2(px - ox, -(pz - oz))));
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, base, 0);
    add(g, color, finish);
  }
  function quad(a, b, c, d, color, finish = 0) {
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)
    );
    g.computeVertexNormals();
    add(g, color, finish);
  }
  function build(material, name, castShadow = true) {
    const geo = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
  return { add, box, cyl, extrude, quad, build };
}

function makeBannerMesh(drawFn, cw, ch, w, h, opts = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, cw, ch);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = opts.emissive
    ? new T.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new T.Color('#ffffff'),
        emissiveIntensity: opts.emissiveIntensity ?? 0.35,
        roughness: 0.45,
        metalness: 0.05,
        side: opts.doubleSide ? T.DoubleSide : T.FrontSide,
      })
    : new T.MeshLambertMaterial({
        map: tex,
        transparent: !!opts.transparent,
        alphaTest: opts.transparent ? 0.2 : 0,
        side: opts.doubleSide ? T.DoubleSide : T.FrontSide,
      });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  mesh.name = opts.name || 'Athletic Sign';
  return { mesh, mat, tex };
}

function drawFriezeSign(text, bg, fg, accent = P.gold) {
  return (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, Math.max(4, h * 0.07));
    ctx.fillRect(0, h - Math.max(4, h * 0.07), w, Math.max(4, h * 0.07));
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.round(h * 0.54);
    ctx.font = `800 ${fontSize}px "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(text, w / 2, h / 2 + 2);
  };
}

function drawMotionP(ctx, cx, cy, size, fill = '#cfb991', stroke = '#181a1e') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.transform(1, 0, -0.22, 1, 0, 0); // bold italic Purdue Motion P slant
  ctx.font = `900 ${size}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size * 0.09);
  ctx.strokeStyle = stroke;
  ctx.strokeText('P', 0, 0);
  ctx.fillStyle = fill;
  ctx.fillText('P', 0, 0);
  ctx.restore();
}

// ============================================================================
// 1. ROSS-ADE STADIUM COMPLEX (8706157 + 1193765873 + 1122575972)
// ============================================================================
function buildRossAde(scene, world, material, glowMaterials) {
  const bowl = world.buildings.find((b) => b.id === ROSS_ADE_BOWL_ID);
  if (!bowl) return null;

  const group = new T.Group();
  group.name = 'Ross-Ade Stadium';

  // Exact Rohrman Field local coordinate frame (from OSM pitch #713)
  const cx = -391.05;
  const cz = -643.52;
  const fieldY = 5.0;
  // South axis S (North->South along field) and East axis E (West->East across field)
  const Sx = 0.2603, Sz = 0.9655;
  const Ex = 0.9655, Ez = -0.2603;
  const fieldYaw = Math.atan2(Sx, Sz); // ~+0.2634 rad (+15.09 deg)

  const pt = (e, s, y) => [cx + e * Ex + s * Sx, fieldY + y, cz + e * Ez + s * Sz];
  const worldXZ = (e, s) => [cx + e * Ex + s * Sx, cz + e * Ez + s * Sz];

  const m = makeBatch();
  const glowParts = [];

  function addGlowBox(w, h, d, e, s, y, yaw = fieldYaw) {
    const [wx, wy, wz] = pt(e, s, y);
    const g = new T.BoxGeometry(w, h, d);
    g.rotateY(yaw);
    g.translate(wx, wy, wz);
    const nonIdx = g.toNonIndexed();
    g.dispose();
    glowParts.push(nonIdx);
  }

  function lbox(w, h, d, e, s, y, color, finish = 0, extraYaw = 0) {
    const [wx, wy, wz] = pt(e, s, y);
    m.box(w, h, d, wx, wy, wz, color, finish, fieldYaw + extraYaw);
  }

  // --- A. STEPPED HORSESHOE BOWL SEATING (WEST, EAST, & NORTH CURVE) ---
  const tiers = 11;
  const sSouth = 56.0;
  const sCurve = -48.5;
  const sideLen = sSouth - sCurve; // 104.5m straight sidelines
  const sideMid = (sSouth + sCurve) * 0.5;

  // Inner field retaining walls (West, East, and North curve)
  lbox(1.1, 2.3, sideLen, -33.2, sideMid, 0.95, P.brickDeep, 1);
  lbox(1.3, 0.32, sideLen + 0.6, -33.2, sideMid, 2.15, P.gold, 3);
  lbox(1.1, 2.3, sideLen, 31.8, sideMid, 0.95, P.brickDeep, 1);
  lbox(1.3, 0.32, sideLen + 0.6, 31.8, sideMid, 2.15, P.gold, 3);

  // West & East stepped risers
  for (let t = 0; t < tiers; t++) {
    const frac = t / (tiers - 1);
    const stepW = 3.85;
    const stepH = 1.82;
    const yTop = 2.2 + (t + 1) * stepH;
    const eWest = -34.2 - (t + 0.5) * stepW;
    const eEast = 32.6 + (t + 0.5) * stepW;
    // Lower riser base sits on preceding tier or descends to ground on outer rings
    const riserH = t === tiers - 1 ? 3.2 : 2.35;
    const yMid = yTop - riserH * 0.5;
    // Alternate Boilermaker concrete, Old Gold upper/lower bands, and charcoal seating rows
    const seatCol =
      t === 4 || t === 5
        ? P.concrete
        : t % 2 === 0
          ? P.gold
          : P.black;
    const seatFin = t === 4 || t === 5 ? 4 : 0;

    // West sideline tier
    lbox(stepW + 0.25, riserH, sideLen, eWest, sideMid, yMid, P.concrete, 4);
    lbox(stepW * 0.72, 0.34, sideLen - 0.6, eWest + 0.25, sideMid, yTop + 0.12, seatCol, seatFin);

    // East sideline tier
    lbox(stepW + 0.25, riserH, sideLen, eEast, sideMid, yMid, P.concrete, 4);
    lbox(stepW * 0.72, 0.34, sideLen - 0.6, eEast - 0.25, sideMid, yTop + 0.12, seatCol, seatFin);
  }

  // Mid-bowl concourse vomitory portals + vertical aisle stair bands along West & East
  for (let s = -40; s <= 48; s += 14.5) {
    // West & East vomitory dark portals at mid-tier (t=4)
    lbox(1.6, 2.5, 4.4, -50.6, s, 11.4, P.black, 0);
    lbox(1.9, 0.45, 5.2, -50.4, s, 12.8, P.limestone, 3);
    lbox(1.6, 2.5, 4.4, 49.0, s, 11.4, P.black, 0);
    lbox(1.9, 0.45, 5.2, 48.8, s, 12.8, P.limestone, 3);
    // Crisp concrete stair aisles running up the stands (angled strips)
    for (const side of [-1, 1]) {
      const eMid = side < 0 ? -55.0 : 53.5;
      const g = new T.BoxGeometry(43.0, 0.28, 1.35);
      g.rotateZ(side < 0 ? -0.44 : 0.44);
      g.rotateY(fieldYaw);
      const [wx, wy, wz] = pt(eMid, s + 7.2, 12.4);
      g.translate(wx, wy, wz);
      m.add(g, P.limestone, 4);
    }
  }

  // North Horseshoe Curved Bowl (12 radial segments sweeping from West to East)
  const curveSegs = 12;
  const northCenterE = -0.7;
  const rInner = 32.5;
  const rOuter = 74.5;
  const dr = (rOuter - rInner) / tiers;
  for (let seg = 0; seg < curveSegs; seg++) {
    const a0 = Math.PI + (seg / curveSegs) * Math.PI;
    const a1 = Math.PI + ((seg + 1) / curveSegs) * Math.PI;
    const am = (a0 + a1) * 0.5;
    const segYaw = -(am - Math.PI * 1.5);
    // Inner field wall segment
    const chordIn = 2 * rInner * Math.sin(Math.PI / (2 * curveSegs)) + 0.5;
    const weIn = northCenterE + Math.cos(am) * rInner;
    const wsIn = sCurve + Math.sin(am) * rInner;
    lbox(chordIn, 2.3, 1.1, weIn, wsIn, 0.95, P.brickDeep, 1, segYaw);
    lbox(chordIn + 0.2, 0.32, 1.3, weIn, wsIn, 2.15, P.gold, 3, segYaw);

    // 11 stepped tiers around the north horseshoe curve
    for (let t = 0; t < tiers; t++) {
      const rMid = rInner + (t + 0.5) * dr;
      const chord = 2 * rMid * Math.sin(Math.PI / (2 * curveSegs)) + 0.55;
      const yTop = 2.2 + (t + 1) * 1.82;
      const riserH = t === tiers - 1 ? 3.2 : 2.35;
      const ce = northCenterE + Math.cos(am) * rMid;
      const cs = sCurve + Math.sin(am) * rMid;
      const seatCol =
        t === 4 || t === 5 ? P.concrete : t % 2 === 0 ? P.gold : P.black;
      lbox(chord, riserH, dr + 0.35, ce, cs, yTop - riserH * 0.5, P.concrete, 4, segYaw);
      lbox(chord * 0.96, 0.32, dr * 0.72, ce, cs, yTop + 0.12, seatCol, t === 4 || t === 5 ? 4 : 0, segYaw);
    }

    // Outer exterior horseshoe brick facade wall dropping cleanly into sloped hillside
    const rWall = rOuter + 1.1;
    const chordOut = 2 * rWall * Math.sin(Math.PI / (2 * curveSegs)) + 1.0;
    const oe = northCenterE + Math.cos(am) * rWall;
    const os = sCurve + Math.sin(am) * rWall;
    const [gwx, gwz] = worldXZ(oe, os);
    const localG = world.ground(gwx, gwz) - fieldY;
    const wallBot = Math.min(0, localG - 2.2);
    const wallTop = 22.8;
    const wallH = wallTop - wallBot;
    lbox(chordOut, wallH, 2.6, oe, os, wallBot + wallH * 0.5, P.brick, 1, segYaw);
    // Exterior limestone cornice + belt course + brick pilaster + arched concourse bay
    lbox(chordOut + 0.3, 0.75, 3.1, oe, os, wallTop + 0.35, P.limestone, 3, segYaw);
    lbox(chordOut + 0.2, 0.55, 2.9, oe, os, 14.5, P.stoneTrim, 3, segYaw);
    if (seg % 2 === 0) {
      lbox(chordOut * 0.58, 3.2, 0.3, northCenterE + Math.cos(am) * (rWall + 1.32), sCurve + Math.sin(am) * (rWall + 1.32), 17.6, P.glassWarm, 5, segYaw);
    }
    // Structural brick buttress pier at segment join
    const pe = northCenterE + Math.cos(a0) * (rWall + 0.9);
    const ps = sCurve + Math.sin(a0) * (rWall + 0.9);
    lbox(1.9, wallH + 0.6, 2.1, pe, ps, wallBot + wallH * 0.5 + 0.2, P.brickDeep, 1, -(a0 - Math.PI * 1.5));
  }

  // Exterior straight East & West brick concourse facade walls + colonnade piers + south return walls
  for (const side of [-1, 1]) {
    const eWall = side < 0 ? -77.6 : 76.2;
    const [gwx, gwz] = worldXZ(eWall, sideMid);
    const wallBot = Math.min(-0.5, world.ground(gwx, gwz) - fieldY - 2.0);
    const wallTop = 22.8;
    const wallH = wallTop - wallBot;
    lbox(2.8, wallH, sideLen + 4.0, eWall, sideMid, wallBot + wallH * 0.5, P.brick, 1);
    lbox(3.3, 0.78, sideLen + 4.8, eWall, sideMid, wallTop + 0.35, P.limestone, 3);
    lbox(3.1, 0.55, sideLen + 4.4, eWall, sideMid, 12.2, P.stoneTrim, 3);
    // Upper rim gold banner & dark steel railing
    lbox(0.55, 1.15, sideLen + 2.0, eWall - side * 1.1, sideMid, wallTop + 1.25, P.steel, 0);
    // Rhythmic exterior brick piers & lit concourse bays
    for (let s = -46; s <= 54; s += 10) {
      lbox(1.5, wallH + 0.4, 1.8, eWall + side * 1.3, s, wallBot + wallH * 0.5, P.brickDeep, 1);
      if (s < 50) {
        lbox(0.28, 3.6, 6.2, eWall + side * 1.48, s + 5, 16.5, s % 20 === 0 ? P.glassWarm : P.glassCool, s % 20 === 0 ? 5 : 6);
        lbox(0.35, 3.2, 6.2, eWall + side * 1.48, s + 5, 6.8, P.glassDark, 6);
      }
    }
    // South bowl end-cap brick wall connecting inner edge to outer facade (closes hollow side profile)
    const capCenter = side < 0 ? -55.4 : 54.0;
    lbox(43.0, 12.5, 2.2, capCenter, sSouth + 1.2, 5.5, P.brick, 1);
    lbox(43.4, 0.6, 2.6, capCenter, sSouth + 1.2, 12.0, P.limestone, 3);
    // Stepped angled top coping along south end wall
    const gCap = new T.BoxGeometry(44.5, 1.4, 2.4);
    gCap.rotateZ(side < 0 ? -0.44 : 0.44);
    gCap.rotateY(fieldYaw);
    const [cwx, cwy, cwz] = pt(capCenter, sSouth + 1.2, 12.6);
    gCap.translate(cwx, cwy, cwz);
    m.add(gCap, P.limestone, 3);
  }

  // --- B. WEST PAVILION / SHIVELY CLUB & PRESS BOX TOWER (1193765873) ---
  // Spans E: -102..-77, S: -58..+52, rises proudly above West stands to y = 33.8m
  const pavE = -89.5;
  const pavS = -3.0;
  const pavLen = 108.0;
  const pavW = 22.5;
  lbox(pavW, 29.0, pavLen, pavE, pavS, 14.0, P.brick, 1);
  // Limestone plinth & intermediate belt courses
  lbox(pavW + 1.0, 2.6, pavLen + 1.0, pavE, pavS, 1.0, P.limestone, 3);
  for (const by of [14.5, 21.8, 28.4]) {
    lbox(pavW + 1.2, 0.72, pavLen + 1.2, pavE, pavS, by, P.limestone, 3);
  }
  // Upper Press Box / Shively Club cantilevered glass crown (E: -97..-74, y: 22.4..33.4)
  lbox(20.5, 10.6, 94.0, -84.2, pavS, 28.1, P.steel, 0);
  // 3 stacked panoramic luxury-suite & broadcast glass tiers facing the field (+E) & street (-E)
  for (const [gy, gh, fin] of [
    [24.4, 2.5, 5],
    [27.8, 2.6, 5],
    [31.1, 2.2, 6],
  ]) {
    lbox(0.28, gh, 90.0, -73.85, pavS, gy, fin === 5 ? P.glassWarm : P.glassCool, fin);
    lbox(0.28, gh, 84.0, -100.85, pavS, gy - 6.8, fin === 5 ? P.glassWarm : P.glassCool, fin);
    // Horizontal limestone spandrel bands
    lbox(21.4, 0.52, 95.0, -84.2, pavS, gy - gh * 0.5 - 0.26, P.limestone, 3);
  }
  // Vertical mullions & twin brick corner elevator/stair towers framing the Pavilion
  for (let s = -45; s <= 39; s += 9.5) {
    lbox(0.45, 10.8, 0.55, -73.7, s, 28.1, P.bronze, 0);
  }
  for (const ts of [-53.0, 47.0]) {
    lbox(23.8, 34.0, 12.5, pavE, ts, 16.5, P.brickDeep, 1);
    lbox(24.6, 0.9, 13.3, pavE, ts, 33.8, P.limestone, 3);
    lbox(0.35, 14.0, 4.6, pavE + 11.95, ts, 22.0, P.glassWarm, 5);
  }
  // Cantilevered Pavilion roof canopy + rooftop broadcast deck
  lbox(26.5, 1.15, 99.0, -83.2, pavS, 33.8, P.roofSlate, 2);
  lbox(27.2, 0.42, 99.8, -83.2, pavS, 34.45, P.gold, 3);
  lbox(8.0, 2.8, 28.0, -84.0, pavS, 35.8, P.steelLight, 2);

  // --- C. 2023 SOUTH END ZONE COMPLEX: RAIL YARD, TILLER TUNNEL & MONSTER HDR SCOREBOARD (1122575972) ---
  // Main South Concourse brick podium (E: -38..+35, S: +63..+92)
  const seE = -1.5;
  const seW = 73.0;
  lbox(seW, 13.5, 24.5, seE, 79.5, 6.2, P.brick, 1);
  lbox(seW + 1.0, 0.78, 25.4, seE, 79.5, 13.2, P.limestone, 3);
  // Tyler Trent Student Entrance south-facing glazed archway & limestone pediment
  lbox(22.0, 11.5, 3.2, seE, 92.2, 5.8, P.limestone, 3);
  lbox(16.0, 7.6, 1.2, seE, 93.4, 3.8, P.glassWarm, 5);
  lbox(24.0, 1.1, 4.6, seE, 92.6, 11.9, P.steel, 0);
  // Terraced "Rail Yard" Student Standing Deck (5 crisp stepped standing tiers facing field)
  for (let r = 0; r < 5; r++) {
    const ry = 2.4 + r * 1.45;
    const rs = 62.0 + r * 2.55;
    lbox(64.0, 1.6, 2.65, seE, rs, ry - 0.8, P.concrete, 4);
    lbox(63.6, 0.16, 0.16, seE, rs - 1.15, ry + 0.95, P.steel, 0); // standing drink rail
    lbox(63.6, 0.25, 0.25, seE, rs - 1.22, ry + 0.12, r % 2 === 0 ? P.gold : P.black, 0);
  }
  // Tiller Tunnel (arched brick & Old Gold team entry portal at SE field corner)
  lbox(10.5, 5.6, 5.5, 25.5, 60.8, 2.8, P.brickDeep, 1);
  lbox(11.1, 0.65, 6.0, 25.5, 60.8, 5.8, P.gold, 3);
  lbox(5.6, 4.2, 1.4, 25.5, 58.2, 2.1, P.black, 0);

  // MONSTER 150ft x 56ft HDR VIDEO SCOREBOARD (46m wide x 16.8m tall housing at S=77.5, y: 13.4..30.6)
  const sbW = 48.0;
  const sbH = 17.6;
  const sbY = 22.4;
  const sbS = 77.5;
  // Twin sturdy architectural brick & limestone flanking support pylons
  for (const px of [-27.8, 24.8]) {
    lbox(5.2, 20.5, 5.4, px, sbS, 19.6, P.brickDeep, 1);
    lbox(5.8, 0.85, 6.0, px, sbS, 30.1, P.limestone, 3);
    lbox(4.2, 12.0, 0.3, px, sbS - 2.75, 21.5, P.gold, 3);
  }
  // Architectural charcoal climate-controlled scoreboard cabinet + gold Purdue header crown
  lbox(sbW, sbH, 4.4, seE, sbS, sbY, P.black, 0);
  lbox(sbW + 2.2, 2.4, 4.8, seE, sbS, sbY + sbH * 0.5 + 1.15, P.gold, 3);
  lbox(sbW + 1.4, 0.55, 4.7, seE, sbS, sbY - sbH * 0.5 - 0.28, P.limestone, 3);

  // Live HDR Video Scoreboard Display Canvas (North-facing into the stadium bowl)
  const jumbotron = makeBannerMesh(
    (ctx, w, h) => {
      // Deep charcoal HDR screen frame
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#13161b');
      grad.addColorStop(0.5, '#1d222a');
      grad.addColorStop(1, '#101216');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Gold perimeter trim & top header bar
      ctx.fillStyle = '#cfb991';
      ctx.fillRect(0, 0, w, 58);
      ctx.fillStyle = '#181a1f';
      ctx.font = '900 32px "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ROSS-ADE STADIUM   ·   HOME OF THE BOILERMAKERS', w / 2, 30);

      // Subtle golden stadium spotlight flare behind Motion P
      const rad = ctx.createRadialGradient(w * 0.5, h * 0.56, 12, w * 0.5, h * 0.56, 210);
      rad.addColorStop(0, 'rgba(207, 185, 145, 0.42)');
      rad.addColorStop(1, 'rgba(207, 185, 145, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 58, w, h - 58);

      // Center Purdue Motion P
      drawMotionP(ctx, w * 0.5, h * 0.54, 155, '#dfc68c', '#0e1013');

      // Left score panel: PURDUE
      ctx.fillStyle = 'rgba(207, 185, 145, 0.14)';
      ctx.fillRect(36, 92, 290, 210);
      ctx.strokeStyle = '#cfb991';
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 92, 290, 210);
      ctx.fillStyle = '#cfb991';
      ctx.font = '800 38px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('PURDUE', 181, 138);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 108px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('28', 181, 236);

      // Right score panel: VISITOR
      ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.fillRect(w - 326, 92, 290, 210);
      ctx.strokeStyle = '#7c8590';
      ctx.lineWidth = 3;
      ctx.strokeRect(w - 326, 92, 290, 210);
      ctx.fillStyle = '#c8d0d8';
      ctx.font = '800 36px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('GUEST', w - 181, 138);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 108px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('14', w - 181, 236);

      // Bottom game clock & down-and-distance strip
      ctx.fillStyle = '#090b0e';
      ctx.fillRect(24, h - 64, w - 48, 48);
      ctx.fillStyle = '#f2c96d';
      ctx.font = '800 28px monospace';
      ctx.fillText('Q4   02:14      ·      1ST & 10      ·      BOILER UP!', w / 2, h - 39);
    },
    1024,
    384,
    sbW - 2.4,
    sbH - 1.6,
    { emissive: true, emissiveIntensity: 0.45, name: 'Ross-Ade HDR Scoreboard' }
  );
  if (jumbotron) {
    const [jx, jy, jz] = pt(seE, sbS - 2.35, sbY);
    jumbotron.mesh.position.set(jx, jy, jz);
    jumbotron.mesh.rotation.y = fieldYaw + Math.PI;
    group.add(jumbotron.mesh);
    glowMaterials.push({ mat: jumbotron.mat, day: 0.36, night: 1.05 });
  }

  // South-facing rear architectural signage ("PURDUE" + Motion P facing Cary Quad / campus)
  const rearSign = makeBannerMesh(
    (ctx, w, h) => {
      ctx.fillStyle = '#1b1e23';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#cfb991';
      ctx.fillRect(0, 0, w, 18);
      ctx.fillRect(0, h - 18, w, 18);
      drawMotionP(ctx, 185, h * 0.52, 175, '#cfb991', '#0e1013');
      ctx.fillStyle = '#f2eadb';
      ctx.font = '900 112px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('ROSS-ADE', 310, h * 0.40);
      ctx.fillStyle = '#cfb991';
      ctx.font = '800 54px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('STADIUM  ·  PURDUE FOOTBALL', 314, h * 0.72);
    },
    1024,
    320,
    sbW - 4.0,
    sbH - 2.8,
    { emissive: true, emissiveIntensity: 0.25, name: 'Ross-Ade South Facade Sign' }
  );
  if (rearSign) {
    const [rx, ry, rz] = pt(seE, sbS + 2.35, sbY);
    rearSign.mesh.position.set(rx, ry, rz);
    rearSign.mesh.rotation.y = fieldYaw;
    group.add(rearSign.mesh);
    glowMaterials.push({ mat: rearSign.mat, day: 0.14, night: 0.75 });
  }

  // Pavilion & Tyler Trent Entrance crisp frieze signs
  const pavSign = makeBannerMesh(
    drawFriezeSign('ROSS-ADE PAVILION', '#21252b', '#f2ead8', '#cfb991'),
    768,
    128,
    34.0,
    2.4,
    { emissive: true, emissiveIntensity: 0.18, name: 'Ross-Ade Pavilion Sign' }
  );
  if (pavSign) {
    const [px, py, pz] = pt(-73.5, pavS, 33.9);
    pavSign.mesh.position.set(px, py, pz);
    pavSign.mesh.rotation.y = fieldYaw + Math.PI * 0.5;
    group.add(pavSign.mesh);
    glowMaterials.push({ mat: pavSign.mat, day: 0.1, night: 0.65 });
  }

  const trentSign = makeBannerMesh(
    drawFriezeSign('TYLER TRENT STUDENT ENTRANCE', '#23262b', '#cfb991', '#d4cbb8'),
    768,
    112,
    20.0,
    1.6,
    { name: 'Tyler Trent Student Entrance Sign' }
  );
  if (trentSign) {
    const [tx, ty, tz] = pt(seE, 94.6, 11.9);
    trentSign.mesh.position.set(tx, ty, tz);
    trentSign.mesh.rotation.y = fieldYaw;
    group.add(trentSign.mesh);
  }

  // --- D. FOUR TOWERING BIG TEN STADIUM FLOODLIGHT MASTS ---
  const lightTowers = [
    [-77.0, 44.0, Math.PI * 0.35],
    [75.5, 44.0, -Math.PI * 0.35],
    [-68.0, -76.0, Math.PI * 0.68],
    [66.5, -76.0, -Math.PI * 0.68],
  ];
  for (const [le, ls, aimOffset] of lightTowers) {
    // Tapered twin-leg steel tower rising from upper rim (y=22) to y=41.5m
    const [wx, wy, wz] = pt(le, ls, 31.8);
    m.cyl(0.45, 0.88, 19.5, wx, wy, wz, P.steelLight, 0, 6);
    // Horizontal steel luminaire cross-arm rack angled toward the 50-yard line
    const rackYaw = fieldYaw + aimOffset;
    const [rx, ry, rz] = pt(le, ls, 41.2);
    m.box(10.5, 3.8, 0.9, rx, ry, rz, P.steel, 0, rackYaw);
    // Glowing white stadium LED floodlight face
    addGlowBox(9.8, 3.1, 0.35, le + Math.sin(aimOffset) * 0.55, ls + Math.cos(aimOffset) * 0.55, 41.2, rackYaw);
  }

  group.add(m.build(material, 'Ross-Ade Stadium Structure', true));

  // Emissive stadium floodlight banks
  if (glowParts.length) {
    const glowGeo = mergeGeometries(glowParts);
    for (const g of glowParts) g.dispose();
    const lampMat = new T.MeshStandardMaterial({
      color: '#dce4ee',
      emissive: new T.Color('#fff6e4'),
      emissiveIntensity: 0.12,
      roughness: 0.3,
    });
    const lamps = new T.Mesh(glowGeo, lampMat);
    lamps.name = 'Ross-Ade Floodlights';
    lamps.matrixAutoUpdate = false;
    lamps.updateMatrix();
    group.add(lamps);
    glowMaterials.push({ mat: lampMat, day: 0.12, night: 2.2 });
  }

  scene.add(group);
  return { group, x: cx, z: cz, radius: 740 };
}

// ============================================================================
// 2. WARD L. LAMBERT FIELDHOUSE & GYMNASIUM (128488701)
// ============================================================================
function buildLambertFieldhouse(scene, world, material) {
  const b = world.buildings.find((r) => r.id === LAMBERT_ID);
  if (!b) return null;

  const group = new T.Group();
  group.name = 'Lambert Fieldhouse';
  const m = makeBatch();
  const y = b.y;
  const cx = -181.1, cz = -396.5;

  // Limestone water table / plinth, brick wall stacked strictly above plinth, and upper parapet coping (zero coplanar Z-fighting)
  m.extrude(b.ring, y - 1.5, 3.2, P.limestone, 3);
  m.extrude(b.ring, y + 1.7, 10.05, P.brick, 1);
  m.extrude(b.ring, y + 11.75, 0.52, P.limestone, 3);

  // Signature 1937 PWA Monumental Barrel-Vault Arched Steel Roof over main north fieldhouse hall
  // Main hall spans x: -226.5..-135.2 (width 91.3m), z: -442.5..-391.2 (depth 51.3m)
  const hallCx = -180.9, hallCz = -416.8;
  const hallW = 90.0, hallD = 50.0;
  const eaveY = y + 12.1;
  const archRise = 6.9; // crown at y + 19.0m
  const archSegs = 8;

  // Curved barrel-vault arch segments (spanning N-S arch, running full E-W 90m length)
  for (let i = 0; i < archSegs; i++) {
    const t0 = -1 + (2 * i) / archSegs;
    const t1 = -1 + (2 * (i + 1)) / archSegs;
    const z0 = hallCz + t0 * (hallD * 0.5);
    const z1 = hallCz + t1 * (hallD * 0.5);
    const y0 = eaveY + Math.cos(t0 * Math.PI * 0.5) * archRise;
    const y1 = eaveY + Math.cos(t1 * Math.PI * 0.5) * archRise;
    const slopeLen = Math.hypot(z1 - z0, y1 - y0) + 0.18;
    const slopeAng = Math.atan2(y1 - y0, z1 - z0);
    const g = new T.BoxGeometry(hallW, 0.45, slopeLen);
    g.rotateX(-slopeAng);
    g.translate(hallCx, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    m.add(g, i === 3 || i === 4 ? P.roofMetal : P.roofSlate, 2);
  }
  // Curved structural roof ribs & end-wall brick/glass semicircular lunette gables (East & West ends)
  for (const gx of [hallCx - hallW * 0.5 + 0.5, hallCx + hallW * 0.5 - 0.5]) {
    const gableShape = new T.Shape();
    gableShape.moveTo(-hallD * 0.5, 0);
    for (let i = 0; i <= archSegs; i++) {
      const t = -1 + (2 * i) / archSegs;
      gableShape.lineTo(t * hallD * 0.5, Math.cos(t * Math.PI * 0.5) * archRise);
    }
    gableShape.closePath();
    const gEnd = new T.ExtrudeGeometry(gableShape, { depth: 1.2, bevelEnabled: false })
      .rotateY(Math.PI * 0.5)
      .translate(gx - 0.6, eaveY, hallCz);
    m.add(gEnd, P.brickDeep, 1);
    // Clerestory glass lunette band across arched end gable
    m.box(0.45, 3.2, 30.0, gx + (gx < hallCx ? -0.75 : 0.75), eaveY + 2.3, hallCz, P.glassWarm, 5);
  }
  // Subtle roof ridge clerestory monitor skylight
  m.box(64.0, 1.2, 6.2, hallCx, eaveY + archRise + 0.35, hallCz, P.steel, 0);
  m.box(62.0, 0.75, 6.45, hallCx, eaveY + archRise + 0.42, hallCz, P.glassCool, 6);

  // Rhythmic Art-Deco vertical brick pilasters & tall recessed gym windows along North, East, West
  for (let x = -221; x <= -141; x += 8.0) {
    // North facade (z = -443.1)
    m.box(1.25, 11.4, 0.9, x, y + 6.4, -443.1, P.brickDeep, 1);
    if (x < -144) {
      m.box(4.8, 7.2, 0.25, x + 4.0, y + 6.6, -443.15, P.glassCool, 6);
      m.box(5.2, 0.35, 0.45, x + 4.0, y + 2.9, -443.2, P.limestone, 3);
      m.box(5.2, 0.38, 0.45, x + 4.0, y + 10.35, -443.2, P.limestone, 3);
    }
  }
  // South Stadium Ave facade (z = -356.7) + monumental Art-Deco limestone entrance pavilion (z = -350)
  for (let x = -210; x <= -152; x += 7.2) {
    if (Math.abs(x - -181.5) < 9.5) continue;
    m.box(1.1, 11.4, 0.85, x, y + 6.4, -356.8, P.brickDeep, 1);
    m.box(4.2, 6.6, 0.25, x + 3.4, y + 6.5, -356.7, P.glassWarm, 5);
  }
  // Monumental central limestone Art-Deco entry portal facing Stadium Ave
  m.box(17.5, 14.2, 7.6, -181.5, y + 7.1, -353.2, P.limestone, 3);
  m.box(18.2, 0.85, 8.2, -181.5, y + 14.3, -353.2, P.stoneTrim, 3);
  m.box(9.6, 4.4, 0.45, -181.5, y + 2.6, -349.3, P.glassWarm, 5);
  m.box(9.6, 4.0, 0.45, -181.5, y + 8.6, -349.3, P.glassCool, 6);
  // 4 fluted limestone entry piers terminating cleanly beneath the incised frieze band
  for (const dx of [-6.8, -3.4, 3.4, 6.8]) {
    m.box(0.85, 10.6, 0.7, -181.5 + dx, y + 5.7, -349.25, P.limestone, 3);
  }
  // Projecting limestone entablature frieze band
  m.box(17.9, 2.2, 0.55, -181.5, y + 12.45, -349.22, P.limestone, 3);

  group.add(m.build(material, 'Lambert Fieldhouse Structure', true));

  const frieze = makeBannerMesh(
    drawFriezeSign('LAMBERT FIELDHOUSE', '#d2c9b6', '#2a2622', '#884a3d'),
    768,
    112,
    16.2,
    1.62,
    { name: 'Lambert Fieldhouse Sign' }
  );
  if (frieze) {
    frieze.mesh.position.set(-181.5, y + 12.48, -348.92);
    group.add(frieze.mesh);
  }

  scene.add(group);
  return { group, x: cx, z: cz, radius: 560 };
}

// ============================================================================
// 3. PURDUE FOOTBALL PERFORMANCE COMPLEX & MOLLENKOPF FACILITY (128488700)
// ============================================================================
function buildFootballComplex(scene, world, material) {
  const b = world.buildings.find((r) => r.id === FOOTBALL_COMPLEX_ID);
  if (!b) return null;

  const group = new T.Group();
  group.name = 'Purdue Football Performance Complex';
  const m = makeBatch();
  const y = b.y;
  const cx = -253.5, cz = -776.8;

  // Grounded limestone plinth, brick wall stacked strictly above plinth, and upper coping (zero coplanar Z-fighting)
  m.extrude(b.ring, y - 2.0, 3.4, P.limestone, 3);
  m.extrude(b.ring, y + 1.4, 10.8, P.brick, 1);
  m.extrude(b.ring, y + 12.2, 0.55, P.limestone, 3);

  // North Wing: Mollenkopf Indoor Football Practice Fieldhouse (approx E-W box: x -340..-166, z -874..-820)
  const molCx = -253.5, molCz = -846.5;
  const molW = 171.0, molD = 51.0;
  const molYaw = 0.045; // matches slight tilt of OSM north wing
  const archSegs = 6;
  const eaveY = y + 12.5;
  const archRise = 8.6;

  // Sweeping curved standing-seam metal barrel roof over full-length indoor practice field
  for (let i = 0; i < archSegs; i++) {
    const t0 = -1 + (2 * i) / archSegs;
    const t1 = -1 + (2 * (i + 1)) / archSegs;
    const dz0 = t0 * (molD * 0.5);
    const dz1 = t1 * (molD * 0.5);
    const y0 = eaveY + Math.cos(t0 * Math.PI * 0.5) * archRise;
    const y1 = eaveY + Math.cos(t1 * Math.PI * 0.5) * archRise;
    const slopeLen = Math.hypot(dz1 - dz0, y1 - y0) + 0.25;
    const slopeAng = Math.atan2(y1 - y0, dz1 - dz0);
    const g = new T.BoxGeometry(molW, 0.5, slopeLen);
    g.rotateX(-slopeAng);
    g.translate(0, (y0 + y1) * 0.5, (dz0 + dz1) * 0.5);
    g.rotateY(molYaw);
    g.translate(molCx, 0, molCz);
    m.add(g, i === 2 || i === 3 ? P.roofMetal : P.roofSlate, 2);
  }
  // Translucent clerestory daylight ribbon along Mollenkopf north & south walls
  for (const side of [-1, 1]) {
    const g = new T.BoxGeometry(molW - 8, 2.8, 0.35);
    g.translate(0, y + 10.6, side * (molD * 0.5 + 1.2));
    g.rotateY(molYaw);
    g.translate(molCx, 0, molCz);
    m.add(g, P.glassCool, 6);
  }

  // South Wing: Kozuch Football Performance Complex (x -282..-214, z -818..-680)
  // Modern 3-story brick, limestone & dramatic West-facing glass atrium facing Ross-Ade & John R. Wooden Dr.
  m.box(64.0, 5.2, 128.0, -248.5, y + 14.8, -748.0, P.brickDeep, 1, 0.045);
  m.box(65.2, 0.72, 129.2, -248.5, y + 17.6, -748.0, P.limestone, 3, 0.045);
  // West-facing sweeping glass curtain wall & vertical Purdue Old Gold architectural fins
  m.box(0.45, 13.5, 92.0, -281.5, y + 9.2, -752.0, P.glassWarm, 5, 0.045);
  for (let z = -796; z <= -708; z += 9.5) {
    m.box(1.1, 14.2, 0.55, -282.0, y + 9.4, z, P.gold, 3, 0.045);
  }
  // Cantilevered dark-metal entry canopy at SW corner facing Ross-Ade
  m.box(14.0, 0.75, 22.0, -284.0, y + 5.6, -722.0, P.steel, 0, 0.045);
  m.box(14.4, 0.28, 22.4, -284.0, y + 6.08, -722.0, P.gold, 3, 0.045);

  group.add(m.build(material, 'Football Performance Complex Structure', true));

  const sign = makeBannerMesh(
    drawFriezeSign('PURDUE FOOTBALL PERFORMANCE COMPLEX', '#1f2329', '#cfb991', '#d4cbb8'),
    1024,
    128,
    36.0,
    2.4,
    { name: 'Football Performance Complex Sign' }
  );
  if (sign) {
    sign.mesh.position.set(-283.2, y + 16.5, -748.0);
    sign.mesh.rotation.y = -Math.PI * 0.5 + 0.045;
    group.add(sign.mesh);
  }

  scene.add(group);
  return { group, x: cx, z: cz, radius: 640 };
}

// ============================================================================
// 4. DREW & BRITTANY BREES STUDENT-ATHLETIC ACADEMIC CENTER (128488702)
// ============================================================================
function buildBreesCenter(scene, world, material) {
  const b = world.buildings.find((r) => r.id === BREES_ID);
  if (!b) return null;

  const group = new T.Group();
  group.name = 'Brees Athletic Center';
  const m = makeBatch();
  const y = b.y;
  const cx = -234.8, cz = -610.4;

  // Limestone plinth, brick wall stacked strictly above plinth, and upper cornice (zero coplanar Z-fighting)
  m.extrude(b.ring, y - 1.5, 3.1, P.limestone, 3);
  m.extrude(b.ring, y + 1.6, 14.5, P.brick, 1);
  m.extrude(b.ring, y + 16.1, 0.72, P.limestone, 3);
  // Overhanging cantilevered dark-metal architectural roofline fascia
  m.box(68.0, 0.9, 64.0, cx, y + 17.4, cz, P.steel, 0, 0.05);
  m.box(68.6, 0.3, 64.6, cx, y + 17.95, cz, P.gold, 3, 0.05);

  // West-facing (John R. Wooden Dr. / Boilermaker Statue side) 3-story glazed study atrium
  m.box(0.42, 12.6, 46.0, -269.6, y + 8.8, -610.5, P.glassWarm, 5, 0.05);
  // Horizontal dark-bronze sun-shading louvers & vertical limestone piers
  for (const ly of [5.4, 9.2, 13.0]) {
    m.box(1.1, 0.25, 48.0, -270.0, y + ly, -610.5, P.bronze, 0, 0.05);
  }
  for (let z = -632; z <= -588; z += 7.4) {
    m.box(0.85, 13.8, 0.8, -269.8, y + 8.8, z, P.limestone, 3, 0.05);
  }
  // North & South rhythmic brick-and-glass academic windows
  for (let x = -260; x <= -206; x += 8.5) {
    m.box(5.2, 10.5, 0.35, x, y + 8.8, -644.6, P.glassCool, 6, 0.05);
    m.box(5.2, 10.5, 0.35, x, y + 8.8, -576.6, P.glassWarm, 5, 0.05);
  }
  // Entry canopy facing West toward Boilermaker Statue
  m.box(5.5, 0.55, 14.0, -272.2, y + 4.4, -611.0, P.steel, 0, 0.05);

  group.add(m.build(material, 'Brees Athletic Center Structure', true));

  const sign = makeBannerMesh(
    drawFriezeSign('BREES ACADEMIC CENTER', '#22262c', '#f0e7d5', '#cfb991'),
    768,
    112,
    22.0,
    1.7,
    { name: 'Brees Academic Center Sign' }
  );
  if (sign) {
    sign.mesh.position.set(-270.6, y + 15.8, -610.5);
    sign.mesh.rotation.y = -Math.PI * 0.5 + 0.05;
    group.add(sign.mesh);
  }

  scene.add(group);
  return { group, x: cx, z: cz, radius: 560 };
}

// ============================================================================
// ENTRY POINT + DISTANCE CULLING & EVENING FLOODLIGHT ANIMATION
// ============================================================================
export function buildAthletics(scene, world, material) {
  const glowMaterials = [];
  const clusters = [
    buildRossAde(scene, world, material, glowMaterials),
    buildLambertFieldhouse(scene, world, material),
    buildFootballComplex(scene, world, material),
    buildBreesCenter(scene, world, material),
  ].filter(Boolean);

  let lastX = Infinity, lastZ = Infinity, lastTier = -1, lastEvening = -1;

  return function updateAthletics(camera, tier = 1) {
    const evening = world.evening?.value ?? 0;
    if (Math.abs(evening - lastEvening) > 0.015) {
      lastEvening = evening;
      const dusk = T.MathUtils.smoothstep(evening, 0.2, 0.72);
      for (const item of glowMaterials) {
        item.mat.emissiveIntensity = item.day + (item.night - item.day) * dusk;
      }
    }
    if (!camera) return;
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 14) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const scale = tier === 0 ? 0.55 : tier === 1 ? 0.72 : 1.28;
    for (const c of clusters) {
      const r = c.radius * scale;
      const dx = c.x - x, dz = c.z - z;
      c.group.visible = dx * dx + dz * dz < r * r;
    }
  };
}
