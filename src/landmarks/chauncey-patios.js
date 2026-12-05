import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { enhanceCharacterMaterial } from '../character-lighting.js';
import { isStoreOpen } from '../store-hours.js';

// Authentic Chauncey Village outdoor seating patios verified against Tippecanoe Spring 2025 aerials:
// 1. Noodles & Company (102 N Chauncey Ave, Building 302408404):
//    Polygonal black ornamental metal-railed south sidewalk patio east of the SW chamfered entrance
//    and ornamental tree bed (x 595.7..606.6, z 507.8..511.7) with café tables, chairs, branded
//    espresso/gold umbrellas, planters, warm dusk festoon string lights, and seated diners.
// 2. Vienna Espresso Bar & Bakery (208 South St, Building 116427239):
//    Main sheltered European brick-courtyard patio tucked in Vienna's west-side alcove
//    (x 518.3..523.5, z 498.4..507.6) with dense bistro tables, burgundy/forest striped café
//    umbrellas, terracotta planters, criss-crossing warm festoon string lights, and seated coffee
//    drinkers, plus a couple of intimate sidewalk bistro tables flanking the front South St doorway
//    (x 524.5..533.5, z 506.0..508.8), chalkboard A-frame menu sign, zigzag South St planter beds,
//    and the Chauncey Hill Mall concrete terrace ramp & twin-bar steel handrail (strictly west of
//    x = 547 so AM:PM at x = 554.9 stays untouched).
//
// Performance: merged into 4 total draw calls (~4k tris) and distance-culled outside Chauncey
// (0 draw calls & 0 tris at Engineering Fountain, Bell Tower, WALC, PMU, and Mackey).

function tierRangeSq(tier) {
  if (tier === 0 || tier === 'Low') return 150 * 150;
  if (tier === 2 || tier === 'High') return 260 * 260;
  return 195 * 195;
}

function makeCollector() {
  const parts = [];
  function push(geo, color) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const c = new T.Color(color);
    const arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    push(g, color);
  }
  function cyl(rt, rb, h, segs, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    push(g, color);
  }
  function cone(r, h, segs, x, y, z, color, ry = 0) {
    const g = new T.ConeGeometry(r, h, segs);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    push(g, color);
  }
  function sphere(r, segsW, segsH, x, y, z, color) {
    const g = new T.SphereGeometry(r, segsW, segsH);
    g.translate(x, y, z);
    push(g, color);
  }
  function railSpan(ax, az, bx, bz, groundAt, h = 0.94, color = '#22262b', pickets = true) {
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.15) return;
    const yaw = Math.atan2(dx, dz);
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    const ya = groundAt(ax, az), yb = groundAt(bx, bz);
    const ym = (ya + yb) * 0.5;
    const slope = Math.atan2(yb - ya, len);

    // End & intermediate square posts
    const postCount = Math.max(2, Math.round(len / 1.45) + 1);
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1);
      const px = ax + dx * t, pz = az + dz * t;
      const py = groundAt(px, pz);
      box(0.055, h + 0.04, 0.055, px, py + h * 0.5 + 0.02, pz, color);
      box(0.082, 0.032, 0.082, px, py + h + 0.048, pz, color);
    }
    // Top & bottom horizontal rails
    box(0.048, 0.042, len, mx, ym + h - 0.02, mz, color, -slope, yaw, 0);
    box(0.040, 0.034, len, mx, ym + 0.13, mz, color, -slope, yaw, 0);
    if (pickets) {
      const balCount = Math.max(2, Math.floor(len / 0.24));
      for (let i = 1; i < balCount; i++) {
        const t = i / balCount;
        const px = ax + dx * t, pz = az + dz * t;
        const py = groundAt(px, pz);
        box(0.018, h - 0.17, 0.018, px, py + 0.13 + (h - 0.17) * 0.5, pz, color);
      }
    } else {
      // Mid bar for sleek tubular terrace handrail
      box(0.036, 0.032, len, mx, ym + h * 0.53, mz, color, -slope, yaw, 0);
    }
  }
  function merge() {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts);
    for (let i = 0; i < parts.length; i++) parts[i].dispose();
    parts.length = 0;
    return merged;
  }
  return { box, cyl, cone, sphere, railSpan, merge };
}

function makeChalkboardTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 360;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  // Warm walnut frame & matte charcoal slate
  ctx.fillStyle = '#5c3c27';
  ctx.fillRect(0, 0, 256, 360);
  ctx.fillStyle = '#23272b';
  ctx.fillRect(14, 14, 228, 332);
  ctx.strokeStyle = '#d9c49d';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, 212, 316);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f5e4c3';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('VIENNA', 128, 66);
  ctx.fillStyle = '#e0b773';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('ESPRESSO BAR & BAKERY', 128, 102);

  // Chalk divider
  ctx.strokeStyle = '#a88f6a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 124);
  ctx.lineTo(210, 124);
  ctx.stroke();

  ctx.fillStyle = '#f3eee2';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Fresh Pastries', 128, 162);
  ctx.fillText('Iced Lattes & Chai', 128, 196);
  ctx.fillText('Gelato & Espresso', 128, 230);

  ctx.fillStyle = '#d8b26e';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('PATIO SEATING OPEN', 128, 282);
  ctx.fillStyle = '#cfc7b7';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('208 SOUTH ST · CHAUNCEY', 128, 312);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildChaunceyPatios(scene, world) {
  const groundAt = (x, z) => world.ground(x, z) + 0.288;
  const staticCol = makeCollector();
  const noodlesPatronCol = makeCollector();
  const viennaPatronCol = makeCollector();
  const noodlesBulbCol = makeCollector();
  const viennaBulbCol = makeCollector();
  const viennaSmokers = [];

  const group = new T.Group();
  group.name = 'Chauncey outdoor patios';

  function addChair(x, z, yaw, seatColor, frameColor = '#25292e') {
    const y = groundAt(x, z);
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const toWorld = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];

    // 4 slender chair legs
    for (const lx of [-0.19, 0.19]) {
      for (const lz of [-0.19, 0.19]) {
        const [wx, wz] = toWorld(lx, lz);
        staticCol.box(0.032, 0.45, 0.032, wx, y + 0.225, wz, frameColor, 0, yaw);
      }
    }
    // Seat pan + cushion accent
    staticCol.box(0.43, 0.042, 0.43, x, y + 0.46, z, frameColor, 0, yaw);
    staticCol.box(0.38, 0.032, 0.38, x, y + 0.49, z, seatColor, 0, yaw);
    // Backrest posts & curved horizontal slat
    const [bx, bz] = toWorld(0, -0.20);
    staticCol.box(0.42, 0.18, 0.036, bx, y + 0.77, bz, seatColor, 0, yaw);
    for (const lx of [-0.19, 0.19]) {
      const [px, pz] = toWorld(lx, -0.20);
      staticCol.box(0.032, 0.41, 0.032, px, y + 0.67, pz, frameColor, 0, yaw);
    }
  }

  function addSeatedPatron(col, x, z, yaw, jacketColor, skinColor, pantsColor, hairColor, laptop = false, smoker = false) {
    const y = groundAt(x, z);
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const toWorld = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];

    // Seated torso leaning slightly forward toward table
    const [tx, tz] = toWorld(0, -0.04);
    col.box(0.34, 0.44, 0.20, tx, y + 0.76, tz, jacketColor, 0.09, yaw);
    // Head + hair crown
    const [hx, hz] = toWorld(0, -0.01);
    col.sphere(0.125, 6, 5, hx, y + 1.11, hz, skinColor);
    col.cyl(0.126, 0.132, 0.09, 6, hx, y + 1.17, hz, hairColor, -0.08, yaw);
    // Seated thighs & lower legs
    for (const lx of [-0.095, 0.095]) {
      const [ux, uz] = toWorld(lx, 0.14);
      col.box(0.11, 0.11, 0.34, ux, y + 0.54, uz, pantsColor, 0, yaw);
      const [kx, kz] = toWorld(lx, 0.29);
      col.box(0.10, 0.43, 0.10, kx, y + 0.28, kz, pantsColor, 0, yaw);
      col.box(0.11, 0.06, 0.20, kx + s * 0.04, y + 0.05, kz + c * 0.04, '#24292e', 0, yaw);
    }
    // Forearms resting on / reaching toward table (smokers hold right hand slightly elevated)
    for (const lx of [-0.19, 0.19]) {
      const raised = smoker && lx < 0;
      const [ax, az] = toWorld(raised ? -0.21 : lx, raised ? 0.19 : 0.14);
      col.box(0.085, 0.085, 0.32, ax, y + (raised ? 0.85 : 0.78), az, jacketColor, raised ? -0.28 : 0.22, yaw);
      if (raised) {
        const [handX, handZ] = toWorld(-0.22, 0.31);
        col.sphere(0.042, 5, 4, handX, y + 0.90, handZ, skinColor);
      }
    }
    if (laptop) {
      const [lx, lz] = toWorld(0, 0.44);
      col.box(0.32, 0.018, 0.22, lx, y + 0.77, lz, '#cfd4da', 0, yaw);
      const [sx, sz] = toWorld(0, 0.53);
      col.box(0.32, 0.20, 0.016, sx, y + 0.87, sz, '#c5cbd2', -0.22, yaw);
    }
    if (smoker) {
      const [handX, handZ] = toWorld(-0.22, 0.33);
      const [mouthX, mouthZ] = toWorld(-0.02, 0.13);
      const idx = viennaSmokers.length;
      viennaSmokers.push({
        handX, handY: y + 0.915, handZ,
        mouthX, mouthY: y + 1.055, mouthZ,
        yaw,
        period: 6.4 + (idx % 4) * 1.15,
        offset: idx * 2.17,
      });
    }
  }

  function addCafeTable(x, z, opts = {}) {
    const {
      round = true,
      radius = 0.46,
      size = 0.86,
      topColor = '#3a3430',
      rimColor = '#25292e',
      umbrella = null,
      umbrellaTrim = null,
      chairs = [],
      items = 'cafe',
      patronTarget = viennaPatronCol,
      ashtray = false,
    } = opts;
    const y = groundAt(x, z);

    // Weighted cast-iron pedestal base & column
    staticCol.cyl(0.24, 0.27, 0.04, 8, x, y + 0.025, z, '#1f2328');
    staticCol.cyl(0.040, 0.044, 0.72, 6, x, y + 0.38, z, '#23282e');
    if (round) {
      staticCol.cyl(radius, radius, 0.045, 10, x, y + 0.745, z, topColor);
      staticCol.cyl(radius + 0.018, radius + 0.018, 0.032, 10, x, y + 0.735, z, rimColor);
    } else {
      staticCol.box(size, 0.048, size, x, y + 0.745, z, topColor);
      staticCol.box(size + 0.03, 0.032, size + 0.03, x, y + 0.735, z, rimColor);
    }

    // Tabletop dishes / cups
    if (items === 'noodles') {
      staticCol.cyl(0.11, 0.075, 0.075, 7, x - 0.14, y + 0.805, z + 0.08, '#f0eadc');
      staticCol.cyl(0.095, 0.095, 0.02, 7, x - 0.14, y + 0.84, z + 0.08, '#d9a44b');
      staticCol.cyl(0.042, 0.034, 0.13, 6, x + 0.16, y + 0.83, z - 0.07, '#c73a2d');
      staticCol.box(0.09, 0.10, 0.05, x + 0.02, y + 0.815, z - 0.14, '#24282d');
    } else if (items === 'cafe') {
      staticCol.cyl(0.042, 0.036, 0.095, 6, x - 0.12, y + 0.815, z + 0.07, '#f4efe4');
      staticCol.cyl(0.042, 0.036, 0.095, 6, x + 0.14, y + 0.815, z - 0.05, '#7e3b38');
      staticCol.cyl(0.095, 0.085, 0.022, 7, x + 0.03, y + 0.78, z + 0.12, '#efe7d6');
      staticCol.box(0.08, 0.04, 0.07, x + 0.03, y + 0.808, z + 0.12, '#c8924d');
    }
    if (ashtray) {
      staticCol.cyl(0.056, 0.048, 0.024, 8, x - 0.19, y + 0.78, z - 0.13, '#3c3a39');
      staticCol.cyl(0.040, 0.036, 0.008, 8, x - 0.19, y + 0.793, z - 0.13, '#6d6965');
    }

    // Optional patio umbrella
    if (umbrella) {
      staticCol.cyl(0.024, 0.026, 2.38, 6, x, y + 1.21, z, '#2c2927');
      staticCol.cone(1.16, 0.42, 8, x, y + 2.46, z, umbrella, Math.PI / 8);
      if (umbrellaTrim) {
        staticCol.cyl(1.16, 1.18, 0.10, 8, x, y + 2.22, z, umbrellaTrim, 0, Math.PI / 8);
      }
      staticCol.sphere(0.055, 5, 4, x, y + 2.69, z, '#d5b77a');
    }

    // Surrounding café chairs (+ optional seated patrons)
    for (let i = 0; i < chairs.length; i++) {
      const ch = chairs[i];
      const ang = ch.ang;
      const dist = ch.dist ?? (round ? radius + 0.34 : size * 0.5 + 0.34);
      const cx = x + Math.sin(ang) * dist;
      const cz = z + Math.cos(ang) * dist;
      const faceYaw = ang + Math.PI;
      addChair(cx, cz, faceYaw, ch.seat || '#5c3c2e');
      if (ch.patron) {
        addSeatedPatron(
          patronTarget,
          cx, cz, faceYaw,
          ch.patron.jacket, ch.patron.skin, ch.patron.pants, ch.patron.hair,
          Boolean(ch.patron.laptop),
          Boolean(ch.patron.smoker)
        );
      }
    }
  }

  function addPlanterBox(x, z, w, d, h = 0.56, boxColor = '#7d6c5d', shrubColor = '#466942', flowerColor = null, yaw = 0) {
    const y = groundAt(x, z);
    staticCol.box(w, h, d, x, y + h * 0.5, z, boxColor, 0, yaw);
    staticCol.box(w + 0.06, 0.06, d + 0.06, x, y + h + 0.02, z, '#b9ae9c', 0, yaw);
    staticCol.box(w - 0.10, 0.08, d - 0.10, x, y + h + 0.01, z, '#3b2e24', 0, yaw);
    const count = Math.max(1, Math.round(w / 0.55));
    const s = Math.sin(yaw), c = Math.cos(yaw);
    for (let i = 0; i < count; i++) {
      const lx = count === 1 ? 0 : (-w * 0.34 + (i / (count - 1)) * w * 0.68);
      const sx = x + lx * c, sz = z - lx * s;
      const r = 0.22 + (i % 2) * 0.05;
      staticCol.sphere(r, 6, 5, sx, y + h + r * 0.72, sz, shrubColor);
      if (flowerColor) {
        staticCol.sphere(0.065, 5, 4, sx + 0.08, y + h + r * 1.25, sz + 0.06, flowerColor);
        staticCol.sphere(0.06, 5, 4, sx - 0.09, y + h + r * 1.15, sz - 0.05, flowerColor);
      }
    }
  }

  function addStringLights(bulbTarget, ax, az, bx, bz, yOffset = 3.15, sag = 0.32, bulbs = 7) {
    const ya = groundAt(ax, az) + yOffset;
    const yb = groundAt(bx, bz) + yOffset;
    // Subtle dark catenary wire segments
    const steps = bulbs + 1;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps, t1 = (i + 1) / steps;
      const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0;
      const x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
      const y0 = ya + (yb - ya) * t0 - Math.sin(t0 * Math.PI) * sag;
      const y1 = ya + (yb - ya) * t1 - Math.sin(t1 * Math.PI) * sag;
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
      const len = Math.hypot(dx, dy, dz);
      const yaw = Math.atan2(dx, dz);
      const pitch = Math.atan2(dy, Math.hypot(dx, dz));
      staticCol.box(0.016, 0.016, len, (x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5, '#25262a', -pitch, yaw);
    }
    for (let i = 1; i <= bulbs; i++) {
      const t = i / (bulbs + 1);
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const y = ya + (yb - ya) * t - Math.sin(t * Math.PI) * sag - 0.06;
      bulbTarget.sphere(0.048, 5, 4, x, y, z, '#ffd68a');
    }
  }

  // =========================================================================
  // 1. NOODLES & COMPANY OUTDOOR PATIO (102 N Chauncey Ave, Building 302408404)
  //    Verified against Spring 2025 aerial: south fenced terrace east of SW corner
  //    entrance (593.05, 504.80) and real tree (594.4, 510.7), west of 860916350.
  // =========================================================================
  {
    const baseY = groundAt(600.2, 509.8);
    // Warm gray-terracotta concrete patio paving pad & low curb apron (skirted cleanly below sidewalk grade)
    staticCol.box(8.8, 0.34, 3.85, 600.1, baseY - 0.14, 509.75, '#b6aea2');
    // East chamfered extension wedge matching aerial patio corner
    staticCol.box(2.5, 0.34, 2.3, 605.0, baseY - 0.14, 509.3, '#b6aea2', 0, -Math.PI / 4);

    // Exact polygonal black ornamental steel perimeter railing (from 2025 aerial)
    staticCol.railSpan(595.75, 508.25, 595.75, 511.65, groundAt, 0.94, '#1f2328', true);
    staticCol.railSpan(595.75, 511.65, 604.25, 511.72, groundAt, 0.94, '#1f2328', true);
    staticCol.railSpan(604.25, 511.72, 606.45, 509.55, groundAt, 0.94, '#1f2328', true);
    staticCol.railSpan(606.45, 509.55, 606.45, 508.45, groundAt, 0.94, '#1f2328', true);

    // Ornamental grass & mulch bed framing the real SW corner tree (594.4, 510.7)
    const treeY = groundAt(594.4, 510.7);
    staticCol.box(2.15, 0.42, 1.85, 594.45, treeY - 0.07, 510.75, '#594231');
    staticCol.box(2.26, 0.44, 0.10, 594.45, treeY - 0.06, 511.68, '#b8b0a1');
    staticCol.box(2.26, 0.44, 0.10, 594.45, treeY - 0.06, 509.82, '#b8b0a1');
    staticCol.sphere(0.32, 6, 5, 593.75, treeY + 0.28, 510.95, '#4e6f45');
    staticCol.sphere(0.28, 6, 5, 595.10, treeY + 0.25, 511.15, '#58784a');
    staticCol.sphere(0.24, 6, 5, 594.15, treeY + 0.24, 510.15, '#637f4b');

    // Patio trash & tray receptacle inside west patio entry
    const trY = groundAt(596.35, 508.45);
    staticCol.box(0.54, 0.96, 0.54, 596.35, trY + 0.48, 508.45, '#2b2624');
    staticCol.box(0.58, 0.09, 0.58, 596.35, trY + 0.98, 508.45, '#4c3222');

    // Planter boxes inside patio corners
    addPlanterBox(605.35, 508.95, 0.82, 0.44, 0.54, '#5a4333', '#496e43', '#e5b84b', -0.78);
    addPlanterBox(596.35, 511.10, 0.84, 0.42, 0.52, '#5a4333', '#496e43', '#d65a42', 0);

    // 4 patio tables along the south enclosure (matching the dark round tables seen in 2025 aerial)
    addCafeTable(597.45, 509.95, {
      round: true, radius: 0.48, topColor: '#373230',
      umbrella: '#4e301e', umbrellaTrim: '#e8be59',
      items: 'noodles',
      patronTarget: noodlesPatronCol,
      chairs: [
        { ang: -1.45, seat: '#7a3326', patron: { jacket: '#c9a65d', skin: '#d2a486', pants: '#34414f', hair: '#2c221e' } },
        { ang: 1.55, seat: '#7a3326', patron: { jacket: '#3b4a5c', skin: '#9c6c52', pants: '#2d333b', hair: '#1d1a19' } },
        { ang: 0.15, seat: '#7a3326' },
      ],
    });
    addCafeTable(599.85, 509.85, {
      round: true, radius: 0.48, topColor: '#373230',
      items: 'noodles',
      patronTarget: noodlesPatronCol,
      chairs: [
        { ang: -1.65, seat: '#7a3326' },
        { ang: 1.45, seat: '#7a3326', patron: { jacket: '#8d4c52', skin: '#dca98c', pants: '#434b54', hair: '#5d3e2d' } },
        { ang: 3.05, seat: '#7a3326' },
      ],
    });
    addCafeTable(602.25, 510.05, {
      round: true, radius: 0.48, topColor: '#373230',
      umbrella: '#4e301e', umbrellaTrim: '#e8be59',
      items: 'noodles',
      patronTarget: noodlesPatronCol,
      chairs: [
        { ang: -1.40, seat: '#7a3326', patron: { jacket: '#4d6c63', skin: '#b88668', pants: '#363b42', hair: '#24201f' } },
        { ang: 1.65, seat: '#7a3326' },
        { ang: 0.10, seat: '#7a3326' },
      ],
    });
    addCafeTable(604.30, 509.65, {
      round: true, radius: 0.44, topColor: '#373230',
      items: 'noodles',
      patronTarget: noodlesPatronCol,
      chairs: [
        { ang: -1.90, seat: '#7a3326' },
        { ang: 1.15, seat: '#7a3326' },
      ],
    });

    // Black patio string-light posts at fence corners + warm festoon strands
    for (const [px, pz] of [[595.75, 511.65], [600.10, 511.68], [604.25, 511.72]]) {
      const py = groundAt(px, pz);
      staticCol.cyl(0.032, 0.036, 3.10, 5, px, py + 1.55, pz, '#22262b');
    }
    addStringLights(noodlesBulbCol, 595.75, 508.20, 595.75, 511.65, 3.05, 0.22, 4);
    addStringLights(noodlesBulbCol, 595.75, 511.65, 600.10, 511.68, 3.05, 0.26, 6);
    addStringLights(noodlesBulbCol, 600.10, 511.68, 604.25, 511.72, 3.05, 0.26, 6);
    addStringLights(noodlesBulbCol, 604.25, 511.72, 605.20, 508.25, 3.05, 0.24, 5);
  }

  // =========================================================================
  // 2. VIENNA ESPRESSO BAR & BAKERY OUTDOOR SEATING (208 South St, ID 116427239)
  //    Main sheltered outdoor patio sits in the west-side brick courtyard alcove
  //    (x 518.3..523.5, z 498.4..507.6, leaving a walkable pass-through along Greyhouse's
  //    east wall at x 516.4..518.2), paired with a couple of light sidewalk bistro tables
  //    flanking the front South St doorway (x 524.5..533.5), zigzag South St planter border,
  //    and the Chauncey Hill Mall concrete ramp & pipe railing (x 536.6..546.2).
  // =========================================================================
  {
    // A. Main west courtyard patio paving (sheltered L-shaped brick nook west of Vienna)
    const cY = groundAt(520.9, 503.0);
    staticCol.box(5.25, 0.10, 9.25, 520.9, cY - 0.02, 502.95, '#c2b9aa');

    // Compact front sidewalk accent paving right outside Vienna's south doorway
    const vY = groundAt(528.8, 507.35);
    staticCol.box(9.2, 0.10, 3.25, 528.8, vY - 0.02, 507.35, '#c2b9aa');

    // Sawtooth / zigzag South St raised concrete planter boxes (x 522..536, z ~511.55)
    for (const zx of [523.6, 527.2, 530.8, 534.4]) {
      const zy = groundAt(zx, 511.55);
      staticCol.box(1.88, 0.36, 1.28, zx, zy + 0.12, 511.55, '#c8c0b2', 0, Math.PI / 4);
      staticCol.box(1.68, 0.06, 1.08, zx, zy + 0.29, 511.55, '#594638', 0, Math.PI / 4);
      staticCol.sphere(0.28, 6, 5, zx, zy + 0.46, 511.55, '#4b6c44');
      staticCol.sphere(0.18, 5, 4, zx + 0.34, zy + 0.41, 511.45, '#5b7a4c');
    }

    // Terracotta flower planters framing the west courtyard nook & Vienna's front doorway
    addPlanterBox(520.30, 498.45, 0.72, 0.46, 0.56, '#9a543c', '#3f673f', '#f0cf65');
    addPlanterBox(523.00, 498.45, 0.72, 0.46, 0.56, '#8f4f38', '#456b41', '#e06c64');
    addPlanterBox(518.45, 501.65, 0.52, 0.74, 0.54, '#9a543c', '#3f673f', '#f3dfb6');
    addPlanterBox(518.45, 505.25, 0.52, 0.74, 0.54, '#8f4f38', '#466a42', '#e7c36a');
    addPlanterBox(523.15, 505.95, 0.62, 0.46, 0.54, '#9a543c', '#3f673f', '#f0cf65');
    addPlanterBox(527.15, 506.15, 0.56, 0.44, 0.54, '#9a543c', '#3f673f', '#f0cf65');
    addPlanterBox(529.85, 506.15, 0.56, 0.44, 0.54, '#9a543c', '#3f673f', '#e06c64');

    // Main Vienna outdoor seating cluster — 6 cozy European café tables in the west courtyard alcove
    addCafeTable(522.15, 499.85, {
      round: true, radius: 0.44, topColor: '#7a5438', rimColor: '#262422',
      items: 'cafe',
      chairs: [
        { ang: -1.55, seat: '#5a3a29', patron: { jacket: '#557084', skin: '#d8a688', pants: '#363f4b', hair: '#4d3326', laptop: true } },
        { ang: 1.65, seat: '#5a3a29' },
      ],
    });
    addCafeTable(519.65, 500.45, {
      round: true, radius: 0.44, topColor: '#7a5438', rimColor: '#262422',
      umbrella: '#2f4f3c', umbrellaTrim: '#f2e7d2',
      items: 'cafe', ashtray: true,
      chairs: [
        { ang: -1.55, seat: '#3f5a46' },
        { ang: 1.50, seat: '#3f5a46', patron: { jacket: '#b78950', skin: '#b58468', pants: '#2f353d', hair: '#211c1a', smoker: true } },
      ],
    });
    addCafeTable(522.10, 502.55, {
      round: true, radius: 0.45, topColor: '#7a5438', rimColor: '#262422',
      umbrella: '#7a2f32', umbrellaTrim: '#f2e7d2',
      items: 'cafe', ashtray: true,
      chairs: [
        { ang: 0.05, seat: '#5a3a29', patron: { jacket: '#70586d', skin: '#dfac8e', pants: '#3e4752', hair: '#694732' } },
        { ang: Math.PI - 0.05, seat: '#5a3a29', patron: { jacket: '#394048', skin: '#8d5f4a', pants: '#45484f', hair: '#1a1818', smoker: true } },
      ],
    });
    addCafeTable(519.65, 503.35, {
      round: false, size: 0.84, topColor: '#7a5438', rimColor: '#262422',
      umbrella: '#7a2f32', umbrellaTrim: '#f2e7d2',
      items: 'cafe', ashtray: true,
      chairs: [
        { ang: -1.55, seat: '#7a3b34', patron: { jacket: '#4d6552', skin: '#cf9e80', pants: '#333b44', hair: '#38271e', laptop: true } },
        { ang: 0.05, seat: '#7a3b34' },
        { ang: 1.55, seat: '#7a3b34', patron: { jacket: '#c8b99c', skin: '#c49375', pants: '#2f3842', hair: '#2e221b', smoker: true } },
      ],
    });
    addCafeTable(521.85, 505.45, {
      round: true, radius: 0.44, topColor: '#7a5438', rimColor: '#262422',
      umbrella: '#2f4f3c', umbrellaTrim: '#f2e7d2',
      items: 'cafe',
      chairs: [
        { ang: -1.55, seat: '#5a3a29', patron: { jacket: '#68798a', skin: '#dfb192', pants: '#343b44', hair: '#4a3123', laptop: true } },
        { ang: 1.55, seat: '#5a3a29' },
      ],
    });
    addCafeTable(519.55, 506.35, {
      round: true, radius: 0.43, topColor: '#7a5438', rimColor: '#262422',
      items: 'cafe', ashtray: true,
      chairs: [
        { ang: -1.40, seat: '#3f5a46', patron: { jacket: '#5e4338', skin: '#d4a182', pants: '#2f3640', hair: '#241d19', smoker: true } },
        { ang: 1.65, seat: '#3f5a46' },
      ],
    });

    // A couple of light sidewalk bistro tables & chairs right in front of Vienna's South St doorway
    addCafeTable(525.55, 507.35, {
      round: true, radius: 0.42, topColor: '#7a5438', rimColor: '#262422',
      items: 'cafe', ashtray: true,
      chairs: [
        { ang: -1.55, seat: '#5a3a29', patron: { jacket: '#7e5c4a', skin: '#d6a485', pants: '#323942', hair: '#2a1f19', smoker: true } },
        { ang: 1.55, seat: '#5a3a29' },
      ],
    });
    addCafeTable(531.65, 507.45, {
      round: true, radius: 0.42, topColor: '#7a5438', rimColor: '#262422',
      umbrella: '#7a2f32', umbrellaTrim: '#f2e7d2',
      items: 'cafe',
      chairs: [
        { ang: -1.50, seat: '#5a3a29' },
        { ang: 1.55, seat: '#5a3a29', patron: { jacket: '#485c6b', skin: '#bc8a6d', pants: '#2f353d', hair: '#1d1a18' } },
      ],
    });

    // Vienna sidewalk chalkboard A-frame easel at the corner bridging the courtyard & front entrance
    const sX = 523.75, sZ = 507.45, sY = groundAt(sX, sZ);
    staticCol.box(0.62, 0.92, 0.05, sX, sY + 0.46, sZ - 0.14, '#5a3b26', -0.18, 0.28);
    staticCol.box(0.62, 0.92, 0.05, sX, sY + 0.46, sZ + 0.14, '#5a3b26', 0.18, 0.28);

    const chalkTex = makeChalkboardTexture();
    if (chalkTex) {
      const signMat = new T.MeshLambertMaterial({ map: chalkTex });
      const signPlane = new T.Mesh(new T.PlaneGeometry(0.54, 0.78), signMat);
      signPlane.position.set(sX + 0.05, sY + 0.48, sZ + 0.18);
      signPlane.rotation.set(-0.18, 0.28, 0, 'YXZ');
      group.add(signPlane);
    }

    // Chauncey Hill Mall elevated concrete terrace & accessibility ramp with twin-bar steel pipe handrail
    // Visible immediately east of Vienna in 2025 aerial (x 536.6..546.2, z 506.0..508.1 — stops well west of AM:PM!)
    const rY = groundAt(541.4, 507.1);
    staticCol.box(9.6, 0.32, 1.75, 541.4, rY + 0.02, 506.95, '#c5beb2');
    staticCol.box(9.6, 0.06, 0.14, 541.4, rY + 0.20, 507.82, '#aba497');
    staticCol.railSpan(536.65, 507.84, 546.15, 507.84, groundAt, 0.96, '#2f353b', false);
    staticCol.railSpan(536.65, 506.35, 536.65, 507.84, groundAt, 0.96, '#2f353b', false);
    addPlanterBox(545.60, 508.75, 0.72, 0.46, 0.56, '#8f4f38', '#466a42', '#e7c36a');

    // Warm festoon cafe string lights criss-crossing Vienna's west courtyard & framing the front entrance
    addStringLights(viennaBulbCol, 518.5, 498.6, 523.5, 500.6, 3.15, 0.24, 6);
    addStringLights(viennaBulbCol, 523.5, 500.6, 518.5, 503.4, 3.15, 0.24, 6);
    addStringLights(viennaBulbCol, 518.5, 503.4, 523.5, 505.6, 3.15, 0.24, 6);
    addStringLights(viennaBulbCol, 523.5, 505.6, 518.7, 507.2, 3.10, 0.22, 5);
    addStringLights(viennaBulbCol, 523.9, 506.0, 533.4, 506.1, 3.10, 0.26, 8);
  }

  // Build final merged meshes (strictly distance-culled outside Chauncey)
  const staticGeo = staticCol.merge();
  const staticMat = new T.MeshLambertMaterial({ vertexColors: true });
  const staticMesh = new T.Mesh(staticGeo, staticMat);
  staticMesh.castShadow = false;
  staticMesh.receiveShadow = true;
  group.add(staticMesh);

  const patronMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));
  const noodlesPatronMesh = new T.Mesh(noodlesPatronCol.merge(), patronMat);
  noodlesPatronMesh.castShadow = false;
  noodlesPatronMesh.receiveShadow = true;
  group.add(noodlesPatronMesh);

  const viennaPatronMesh = new T.Mesh(viennaPatronCol.merge(), patronMat);
  viennaPatronMesh.castShadow = false;
  viennaPatronMesh.receiveShadow = true;
  group.add(viennaPatronMesh);

  const noodlesBulbMat = new T.MeshBasicMaterial({ color: '#ffd991', vertexColors: true });
  const noodlesBulbMesh = new T.Mesh(noodlesBulbCol.merge(), noodlesBulbMat);
  group.add(noodlesBulbMesh);

  const viennaBulbMat = new T.MeshBasicMaterial({ color: '#ffd991', vertexColors: true });
  const viennaBulbMesh = new T.Mesh(viennaBulbCol.merge(), viennaBulbMat);
  group.add(viennaBulbMesh);

  // Vienna afternoon/evening/sunset seated smokers (12:00–21:30):
  // GPU-instanced lit cigarettes, pulsing cherry-orange embers, and gently curling smoke wisps
  const PUFFS_PER_SMOKER = 7;
  const smokerCount = viennaSmokers.length;
  const cigCol = makeCollector();
  cigCol.box(0.011, 0.011, 0.028, 0, 0, 0.014, '#c78c49'); // cork filter
  cigCol.box(0.010, 0.010, 0.064, 0, 0, 0.060, '#f3efe6'); // white paper body
  cigCol.box(0.010, 0.010, 0.011, 0, 0, 0.096, '#5c5855'); // ash collar
  const cigMesh = new T.InstancedMesh(cigCol.merge(), new T.MeshLambertMaterial({ vertexColors: true }), smokerCount);
  cigMesh.frustumCulled = false;
  cigMesh.raycast = () => {};
  cigMesh.visible = false;
  group.add(cigMesh);

  const emberGeo = new T.IcosahedronGeometry(0.0125, 0);
  const emberMat = new T.MeshBasicMaterial({ color: '#ff6a1f' });
  const emberMesh = new T.InstancedMesh(emberGeo, emberMat, smokerCount);
  emberMesh.frustumCulled = false;
  emberMesh.raycast = () => {};
  emberMesh.visible = false;
  group.add(emberMesh);

  const smokeGeo = new T.IcosahedronGeometry(0.048, 1);
  const smokeMat = new T.MeshBasicMaterial({
    color: '#ebe6dc',
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
  });
  const smokeMesh = new T.InstancedMesh(smokeGeo, smokeMat, smokerCount * PUFFS_PER_SMOKER);
  smokeMesh.frustumCulled = false;
  smokeMesh.raycast = () => {};
  smokeMesh.visible = false;
  group.add(smokeMesh);

  scene.add(group);

  // Midpoint between Vienna (522, 504) and Noodles (600, 510)
  const anchorX = 566.0;
  const anchorZ = 509.0;
  const viennaX = 522.0;
  const viennaZ = 504.0;
  const dummy = new T.Object3D();
  const emberColor = new T.Color();
  const vStart = performance.now() * 0.001;

  return function updateChaunceyPatios(px, pz, tier = 1, active = true, hour = 13, weather = null) {
    if (!active) {
      group.visible = false;
      return;
    }
    const dx = px - anchorX;
    const dz = pz - anchorZ;
    const inRange = dx * dx + dz * dz < tierRangeSq(tier);
    group.visible = inRange;
    if (!inRange) return;

    // Hide outdoor seated diners in active rain/snow or outside each venue's real operating hours
    const wKind = weather?.kind ?? 'clear';
    const wStr = Number.isFinite(weather?.strength) ? weather.strength : (wKind === 'clear' ? 0 : 1);
    const badWeather = (wKind === 'rain' || wKind === 'snow') && wStr > 0.22;
    const h = ((Number.isFinite(hour) ? hour : 13) % 24 + 24) % 24;
    const noodlesOpen = isStoreOpen('Noodles & Company', h);
    const viennaOpen = isStoreOpen('Vienna Coffee House & Bakery', h);

    noodlesPatronMesh.visible = !badWeather && noodlesOpen;
    viennaPatronMesh.visible = !badWeather && viennaOpen;

    // Warm festoon café bulbs glow at golden hour / evening while each patio is open
    const dusk = h >= 17.0 || h < 6.5;
    noodlesBulbMesh.visible = dusk && noodlesOpen;
    viennaBulbMesh.visible = dusk && viennaOpen;
    if (dusk) {
      const intensity = h >= 19.0 || h < 5.5 ? 1.0 : 0.82;
      noodlesBulbMat.color.setRGB(1.0 * intensity, 0.85 * intensity, 0.56 * intensity);
      viennaBulbMat.color.setRGB(1.0 * intensity, 0.85 * intensity, 0.56 * intensity);
    }

    // Vienna seated smokers active during afternoon / evening / sunset (12:00–21:30)
    const vdx = px - viennaX;
    const vdz = pz - viennaZ;
    const showSmokers = !badWeather && viennaOpen && h >= 12.0 && h <= 21.5 && (vdx * vdx + vdz * vdz < 95 * 95);
    cigMesh.visible = showSmokers;
    emberMesh.visible = showSmokers;
    smokeMesh.visible = showSmokers;
    if (!showSmokers) return;

    const now = performance.now() * 0.001 - vStart;
    // Slightly warmer, more luminous golden-hour smoke tint during sunset (16:30–20:30)
    const sunsetWarmth = (h >= 16.5 && h <= 20.5) ? 1 : 0;
    smokeMat.color.setRGB(0.92 + sunsetWarmth * 0.06, 0.89 + sunsetWarmth * 0.02, 0.85 - sunsetWarmth * 0.05);
    smokeMat.opacity = h >= 17.0 ? 0.34 : 0.27;

    let puffIdx = 0;
    for (let i = 0; i < smokerCount; i++) {
      const sm = viennaSmokers[i];
      const phase = ((now + sm.offset) % sm.period) / sm.period;
      // Smooth drag curve: raise cigarette to mouth for ~18% of cycle, pause, lower back to casual rest
      let drag = 0;
      if (phase < 0.09) drag = Math.sin((phase / 0.09) * Math.PI * 0.5);
      else if (phase < 0.17) drag = 1;
      else if (phase < 0.26) drag = Math.cos(((phase - 0.17) / 0.09) * Math.PI * 0.5);

      const cx = sm.handX + (sm.mouthX - sm.handX) * drag;
      const cy = sm.handY + (sm.mouthY - sm.handY) * drag;
      const cz = sm.handZ + (sm.mouthZ - sm.handZ) * drag;
      const cigYaw = sm.yaw + (1 - drag) * 0.38;
      const cigPitch = -0.14 - drag * 0.06;

      dummy.position.set(cx, cy, cz);
      dummy.rotation.set(cigPitch, cigYaw, 0, 'YXZ');
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      cigMesh.setMatrixAt(i, dummy.matrix);

      // Glowing ember at the lit tip (+0.101 along rotated cigarette forward)
      const tipDist = 0.101;
      const cp = Math.cos(cigPitch);
      const tx = cx + Math.sin(cigYaw) * cp * tipDist;
      const ty = cy - Math.sin(cigPitch) * tipDist;
      const tz = cz + Math.cos(cigYaw) * cp * tipDist;
      const glow = 0.72 + drag * 0.65 + 0.14 * Math.sin(now * 4.2 + i * 1.9);
      dummy.position.set(tx, ty, tz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(0.85 + drag * 0.45);
      dummy.updateMatrix();
      emberMesh.setMatrixAt(i, dummy.matrix);
      emberColor.setRGB(
        Math.min(1, 0.92 + drag * 0.08),
        Math.min(1, 0.24 + drag * 0.42 * glow),
        0.04 + drag * 0.06
      );
      emberMesh.setColorAt(i, emberColor);

      // 4 ambient wisps curling up from the lit tip + 3 soft exhale plumes after a drag
      const fx = Math.sin(sm.yaw), fz = Math.cos(sm.yaw);
      for (let p = 0; p < PUFFS_PER_SMOKER; p++) {
        if (p < 4) {
          const life = ((now * 0.42 + sm.offset * 0.37 + p * 0.25) % 1);
          const rise = 0.04 + life * 0.68;
          const sway = Math.sin(life * 5.2 + now * 1.3 + i + p) * (0.04 + life * 0.09);
          const driftX = life * 0.22 + sway;
          const driftZ = life * 0.10 - sway * 0.55;
          const sz = Math.sin(life * Math.PI) * (0.45 + life * 1.25);
          dummy.position.set(tx + driftX, ty + rise, tz + driftZ);
          dummy.rotation.set(life * 1.8, life * 2.1 + p, 0);
          dummy.scale.set(sz * 1.15, sz * 0.95, sz * 1.15);
        } else {
          // Exhale window right after lowering the cigarette (phase 0.22..0.68)
          const exIndex = p - 4;
          const exRaw = (phase - 0.22 - exIndex * 0.07) / 0.36;
          if (exRaw > 0 && exRaw < 1) {
            const out = 0.10 + exRaw * 0.58;
            const rise = 0.04 + exRaw * 0.62;
            const spread = Math.sin(exRaw * 4.0 + i + exIndex) * 0.08;
            const sz = Math.sin(exRaw * Math.PI) * (0.75 + exRaw * 1.65);
            dummy.position.set(
              sm.mouthX + fx * out + exRaw * 0.14 + spread,
              sm.mouthY + rise,
              sm.mouthZ + fz * out + exRaw * 0.08 - spread * 0.6
            );
            dummy.rotation.set(exRaw * 1.4, exRaw * 2.4 + exIndex, 0);
            dummy.scale.set(sz * 1.25, sz * 0.95, sz * 1.25);
          } else {
            dummy.position.set(0, -100, 0);
            dummy.scale.setScalar(0.0001);
          }
        }
        dummy.updateMatrix();
        smokeMesh.setMatrixAt(puffIdx++, dummy.matrix);
      }
    }
    cigMesh.instanceMatrix.needsUpdate = true;
    emberMesh.instanceMatrix.needsUpdate = true;
    if (emberMesh.instanceColor) emberMesh.instanceColor.needsUpdate = true;
    smokeMesh.instanceMatrix.needsUpdate = true;
  };
}
