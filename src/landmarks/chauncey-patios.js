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
  if (tier === 0 || tier === 'Low') return 165 * 165;
  if (tier === 2 || tier === 'High') return 260 * 260;
  return 205 * 205;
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

function makeSouthStSignAtlas() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // Top half (y 0..128): AM:PM 208 South St iconic 3D channel-letter sign (coral-red AM + white clock + bright blue PM)
  ctx.fillStyle = '#2c2926';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#383430';
  ctx.fillRect(6, 6, 500, 116);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  // Drop shadow for 3D channel letter depth
  ctx.font = '900 84px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText('AM', 124, 68);
  ctx.fillText('PM', 392, 68);
  // Coral-red AM
  ctx.fillStyle = '#e85d3c';
  ctx.fillText('AM', 120, 64);
  // Bright blue PM
  ctx.fillStyle = '#2d8ef0';
  ctx.fillText('PM', 388, 64);
  // White circular clock emblem in the middle
  ctx.beginPath();
  ctx.arc(256, 64, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#f6f8fa';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#2d8ef0';
  ctx.stroke();
  // Clock hands (10:10 classic)
  ctx.strokeStyle = '#1b2430';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(256, 64);
  ctx.lineTo(240, 48);
  ctx.moveTo(256, 64);
  ctx.lineTo(274, 46);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 64, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#e85d3c';
  ctx.fill();

  // Bottom half (y 128..256): Brushed-metal rear Chipotle wall plaque (matching 204 South St 180° Street View)
  ctx.fillStyle = '#6c392c';
  ctx.fillRect(0, 128, 512, 128);
  ctx.fillStyle = '#5a2f24';
  ctx.fillRect(10, 138, 492, 108);
  ctx.fillStyle = '#d8d6d0';
  ctx.font = '700 66px Georgia, serif';
  ctx.fillText('Chipotle', 256, 194);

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
  const viennaAfternoonPatronCol = makeCollector();
  const pandaPatronCol = makeCollector();
  const noodlesBulbCol = makeCollector();
  const viennaBulbCol = makeCollector();
  const pandaBulbCol = makeCollector();
  const southStGlowCol = makeCollector();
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
    } else if (items === 'panda') {
      // White Panda Express clamshell plate + orange chicken & chow mein
      staticCol.box(0.22, 0.045, 0.16, x - 0.11, y + 0.79, z + 0.06, '#f5f2ea', 0, 0.18);
      staticCol.box(0.09, 0.022, 0.08, x - 0.15, y + 0.818, z + 0.05, '#d96c27', 0, 0.18);
      staticCol.box(0.09, 0.020, 0.08, x - 0.06, y + 0.816, z + 0.07, '#cfa052', 0, 0.18);
      // Iconic red-and-white folded takeout box
      staticCol.box(0.095, 0.105, 0.085, x + 0.11, y + 0.82, z - 0.08, '#f6f2e9', 0, -0.24);
      staticCol.box(0.098, 0.032, 0.088, x + 0.11, y + 0.822, z - 0.08, '#c2252c', 0, -0.24);
      // Red Panda Express fountain cup + white lid & straw
      staticCol.cyl(0.042, 0.033, 0.135, 6, x + 0.14, y + 0.835, z + 0.11, '#b52028');
      staticCol.cyl(0.045, 0.045, 0.014, 6, x + 0.14, y + 0.905, z + 0.11, '#f5f2ea');
      staticCol.cyl(0.006, 0.006, 0.075, 4, x + 0.14, y + 0.945, z + 0.11, '#d83238', 0.12, 0, 0);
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
        const targetCol = (patronTarget === viennaPatronCol && (ch.patron.afternoon || ch.patron.smoker))
          ? viennaAfternoonPatronCol
          : patronTarget;
        addSeatedPatron(
          targetCol,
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
    // Morning regulars (7am–2pm) sit in viennaPatronCol; afternoon-to-night crowd & smokers (2pm–1am) fill every table!
    addCafeTable(522.15, 499.85, {
      round: true, radius: 0.44, topColor: '#7a5438', rimColor: '#262422',
      items: 'cafe',
      chairs: [
        { ang: -1.55, seat: '#5a3a29', patron: { jacket: '#557084', skin: '#d8a688', pants: '#363f4b', hair: '#4d3326', laptop: true } },
        { ang: 1.65, seat: '#5a3a29', patron: { jacket: '#8c4b3f', skin: '#c99779', pants: '#2c333c', hair: '#2a1d17', afternoon: true } },
      ],
    });
    addCafeTable(519.65, 500.45, {
      round: true, radius: 0.44, topColor: '#7a5438', rimColor: '#262422',
      umbrella: '#2f4f3c', umbrellaTrim: '#f2e7d2',
      items: 'cafe', ashtray: true,
      chairs: [
        { ang: -1.55, seat: '#3f5a46', patron: { jacket: '#3b4e43', skin: '#dfb092', pants: '#2f353f', hair: '#493022', afternoon: true } },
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
        { ang: 0.05, seat: '#7a3b34', patron: { jacket: '#2d3a4b', skin: '#9a684e', pants: '#272c34', hair: '#1c1918', afternoon: true } },
        { ang: 1.55, seat: '#7a3b34', patron: { jacket: '#c8b99c', skin: '#c49375', pants: '#2f3842', hair: '#2e221b', smoker: true } },
      ],
    });
    addCafeTable(521.85, 505.45, {
      round: true, radius: 0.44, topColor: '#7a5438', rimColor: '#262422',
      umbrella: '#2f4f3c', umbrellaTrim: '#f2e7d2',
      items: 'cafe', ashtray: true,
      chairs: [
        { ang: -1.55, seat: '#5a3a29', patron: { jacket: '#68798a', skin: '#dfb192', pants: '#343b44', hair: '#4a3123', laptop: true } },
        { ang: 1.55, seat: '#5a3a29', patron: { jacket: '#4a3c35', skin: '#d19e7e', pants: '#2b313a', hair: '#221a16', smoker: true } },
      ],
    });
    addCafeTable(519.55, 506.35, {
      round: true, radius: 0.43, topColor: '#7a5438', rimColor: '#262422',
      items: 'cafe', ashtray: true,
      chairs: [
        { ang: -1.40, seat: '#3f5a46', patron: { jacket: '#5e4338', skin: '#d4a182', pants: '#2f3640', hair: '#241d19', smoker: true } },
        { ang: 1.65, seat: '#3f5a46', patron: { jacket: '#c39c62', skin: '#ba886b', pants: '#343b44', hair: '#2f2119', afternoon: true } },
      ],
    });

    // A couple of light sidewalk bistro tables & chairs right in front of Vienna's South St doorway
    addCafeTable(525.55, 507.35, {
      round: true, radius: 0.42, topColor: '#7a5438', rimColor: '#262422',
      items: 'cafe', ashtray: true,
      chairs: [
        { ang: -1.55, seat: '#5a3a29', patron: { jacket: '#7e5c4a', skin: '#d6a485', pants: '#323942', hair: '#2a1f19', smoker: true } },
        { ang: 1.55, seat: '#5a3a29', patron: { jacket: '#313a45', skin: '#dca98c', pants: '#2c3138', hair: '#563928', smoker: true } },
      ],
    });
    addCafeTable(531.65, 507.45, {
      round: true, radius: 0.42, topColor: '#7a5438', rimColor: '#262422',
      umbrella: '#7a2f32', umbrellaTrim: '#f2e7d2',
      items: 'cafe',
      chairs: [
        { ang: -1.50, seat: '#5a3a29', patron: { jacket: '#6b4752', skin: '#c89477', pants: '#2e353e', hair: '#251d1a', afternoon: true } },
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

  // =========================================================================
  // 3. CHAUNCEY SQUARE / CHASE BANK PEDESTRIAN PLAZA SEATING
  //    Public outdoor seating across the wide State St / Northwestern / South St
  //    pedestrian plaza (x 498..538, z 508..522, between Greyhouse, Vienna, and
  //    Chase Bank): architectural limestone-and-cedar seat-wall planters, West
  //    Lafayette black-steel & cedar benches, perforated-steel café tables with
  //    chairs, and plaza bollards separating the pedestrian square from South St.
  //    Merged into staticCol (+0 extra draw calls, +0 textures).
  // =========================================================================
  {
    function addPlazaBench(x, z, yaw, len = 1.95) {
      const y = groundAt(x, z);
      const s = Math.sin(yaw), c = Math.cos(yaw);
      const toW = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
      // 3 cast-iron leg frames & end armrests
      for (const lx of [-len * 0.42, 0, len * 0.42]) {
        const [fx, fz] = toW(lx, 0.18);
        const [bx, bz] = toW(lx, -0.20);
        staticCol.box(0.055, 0.45, 0.055, fx, y + 0.225, fz, '#1f2328', 0, yaw);
        staticCol.box(0.055, 0.84, 0.055, bx, y + 0.42, bz, '#1f2328', 0, yaw);
        const [mx, mz] = toW(lx, -0.01);
        staticCol.box(0.05, 0.05, 0.44, mx, y + 0.44, mz, '#1f2328', 0, yaw);
        if (lx !== 0) {
          staticCol.box(0.055, 0.045, 0.42, mx, y + 0.64, mz, '#1f2328', 0, yaw);
          staticCol.box(0.048, 0.21, 0.048, fx, y + 0.54, fz, '#1f2328', 0, yaw);
        }
      }
      // Warm cedar-slat seat deck (3 horizontal slats) & slatted backrest
      for (const lz of [-0.14, 0.0, 0.14]) {
        const [sx, sz] = toW(0, lz);
        staticCol.box(len, 0.042, 0.11, sx, y + 0.48, sz, '#8a5d3b', 0, yaw);
      }
      for (const [ly, lz] of [[0.67, -0.21], [0.80, -0.23]]) {
        const [rx, rz] = toW(0, lz);
        staticCol.box(len, 0.10, 0.038, rx, y + ly, rz, '#7c5334', -0.14, yaw);
      }
    }

    function addSeatWallPlanter(x, z, w, d, yaw) {
      const y = groundAt(x, z);
      const s = Math.sin(yaw), c = Math.cos(yaw);
      const toW = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
      // Indiana limestone base plinth & ashlar planter body
      staticCol.box(w + 0.12, 0.12, d + 0.12, x, y + 0.05, z, '#9e9789', 0, yaw);
      staticCol.box(w, 0.50, d, x, y + 0.34, z, '#c7bfb0', 0, yaw);
      // Limestone coping rim
      staticCol.box(w + 0.14, 0.08, d + 0.14, x, y + 0.61, z, '#d6cfc0', 0, yaw);
      // Dark damp mulch + lush ornamental boxwood & Purdue grasses
      staticCol.box(w - 0.34, 0.05, d - 0.34, x, y + 0.635, z, '#4a3a2e', 0, yaw);
      for (const lx of [-w * 0.28, 0, w * 0.28]) {
        const [gx, gz] = toW(lx, 0);
        staticCol.sphere(0.34, 6, 5, gx, y + 0.84, gz, lx === 0 ? '#4d6f42' : '#3d5e37');
      }
      // Cantilevered warm cedar-slat bench decks integrated on BOTH long sides (z = +/- (d/2 + 0.25))
      for (const side of [-1, 1]) {
        const benchZ = side * (d * 0.5 + 0.26);
        const [bx, bz] = toW(0, benchZ);
        staticCol.box(w - 0.24, 0.052, 0.44, bx, y + 0.46, bz, '#8a5d3b', 0, yaw);
        // Dark-bronze steel support brackets & divider armrests
        for (const lx of [-w * 0.34, 0, w * 0.34]) {
          const [kx, kz] = toW(lx, benchZ - side * 0.04);
          staticCol.box(0.05, 0.38, 0.36, kx, y + 0.25, kz, '#23272c', 0, yaw);
          if (lx === 0) {
            staticCol.box(0.045, 0.16, 0.40, kx, y + 0.56, kz, '#23272c', 0, yaw);
          }
        }
      }
    }

    // 1. Two signature limestone-and-cedar integrated seat-wall planter islands in Chauncey Plaza
    addSeatWallPlanter(504.8, 516.6, 3.1, 1.05, 0.16);
    addSeatWallPlanter(515.8, 517.8, 3.1, 1.05, -0.08);

    // 2. Four West Lafayette black-steel & cedar street benches framing the plaza edges
    addPlazaBench(503.0, 509.4, 0.04);            // South-facing outside Greyhouse
    addPlazaBench(511.2, 509.8, 0.06);            // South-facing toward Chauncey Plaza center
    addPlazaBench(511.8, 520.8, Math.PI + 0.04);  // North-facing along Chase Bank plaza front
    addPlazaBench(526.8, 520.8, Math.PI - 0.04);  // North-facing east of Chase plaza tree

    // 3. Three Chauncey Square public perforated-steel café hangout tables with chairs
    addCafeTable(509.6, 514.9, {
      round: true, radius: 0.46, topColor: '#2d3238', rimColor: '#1d2126',
      items: 'cafe',
      chairs: [
        { ang: -1.35, seat: '#353c44', patron: { jacket: '#68798a', skin: '#d8a688', pants: '#2f3640', hair: '#38271e', laptop: true } },
        { ang: 0.75, seat: '#353c44' },
        { ang: 2.65, seat: '#353c44', patron: { jacket: '#9a5848', skin: '#c49375', pants: '#343b44', hair: '#211c1a' } },
      ],
    });
    addCafeTable(526.6, 515.6, {
      round: true, radius: 0.46, topColor: '#2d3238', rimColor: '#1d2126',
      umbrella: '#2b3e4c', umbrellaTrim: '#cfb991',
      items: 'cafe',
      chairs: [
        { ang: -1.50, seat: '#353c44' },
        { ang: 0.65, seat: '#353c44', patron: { jacket: '#4d6552', skin: '#dfac8e', pants: '#2e353d', hair: '#4a3123', laptop: true } },
        { ang: 2.55, seat: '#353c44' },
      ],
    });
    addCafeTable(532.4, 516.0, {
      round: true, radius: 0.44, topColor: '#2d3238', rimColor: '#1d2126',
      items: 'cafe',
      chairs: [
        { ang: -1.25, seat: '#353c44', patron: { jacket: '#b78950', skin: '#8d5f4a', pants: '#323942', hair: '#1a1818' } },
        { ang: 1.85, seat: '#353c44' },
      ],
    });

    // 4. Four black architectural bollards separating pedestrian Chauncey Plaza from South St / AM:PM parking
    for (const bz of [514.2, 516.2, 518.2, 520.2]) {
      const by = groundAt(537.5, bz);
      staticCol.cyl(0.085, 0.095, 0.92, 8, 537.5, by + 0.46, bz, '#1e2228');
      staticCol.cyl(0.092, 0.092, 0.05, 8, 537.5, by + 0.80, bz, '#cfb991'); // Purdue Old Gold reflective band
      staticCol.sphere(0.085, 6, 5, 537.5, by + 0.93, bz, '#1e2228');
    }
  }

  // =========================================================================
  // 4. AM:PM GENERAL STORE (208 SOUTH ST) & STRINGS RAMEN STREETSCAPE
  //    Street-View verified (Mar 2026 + Jul 2023):
  //    - Raised concrete-curbed herringbone brick terrace west of AM:PM door
  //    - Signature black steel decorative railing w/ colorful stained-glass band
  //    - 2 red-brick steps going up to AM:PM's recessed entrance landing
  //    - Coral-red AM / clock / bright-blue PM sign + 24hr neon OPEN/TOBACCO glow
  //    - Low angled red-brick planter bed + black pedestal outdoor café tables
  //    - Stepped/zig-zag light-gray poured concrete raised corner tree planter
  //      with wide flat concrete seating ledge (where the sleeping man rests)
  // =========================================================================
  {
    const zWall = x => 505.5 + (x - 523.7) * 0.02466;
    const brickRed = '#8a4636';
    const brickPaver = '#a57a67';
    const concreteCurb = '#c3bcb0';
    const concreteCap = '#d3cdc1';
    const ironBlack = '#1c2026';

    // 4A. Raised concrete-curbed terrace west of AM:PM entrance (x = 546.8..552.5)
    {
      const tx0 = 546.8, tx1 = 552.5, tcx = (tx0 + tx1) * 0.5, tw = tx1 - tx0;
      const zw = zWall(tcx);
      const yBase = groundAt(tcx, zw + 2.2);
      // Light-gray poured concrete retaining curb + herringbone brick-paver deck (+0.36m)
      staticCol.box(tw + 0.14, 0.40, 0.24, tcx, yBase + 0.18, zw + 2.15, concreteCurb);
      staticCol.box(tw, 0.36, 2.08, tcx, yBase + 0.17, zw + 1.04, brickPaver);
      // Signature black metal decorative railing with colorful stained-glass mosaic upper band
      const rZ = zw + 2.12;
      const railY = yBase + 0.38;
      const stainedCols = ['#2b7be0', '#e88228', '#f0c438', '#3ba65b', '#d9443c', '#3c9be2', '#e99a32'];
      const posts = 5;
      for (let i = 0; i < posts; i++) {
        const px = tx0 + 0.12 + (tw - 0.24) * (i / (posts - 1));
        staticCol.box(0.055, 0.88, 0.055, px, railY + 0.44, rZ, ironBlack);
        staticCol.box(0.085, 0.03, 0.085, px, railY + 0.015, rZ, ironBlack);
      }
      // Top, upper-band-bottom, and lower horizontal steel rails
      staticCol.box(tw - 0.18, 0.044, 0.048, tcx, railY + 0.86, rZ, ironBlack);
      staticCol.box(tw - 0.18, 0.036, 0.042, tcx, railY + 0.62, rZ, ironBlack);
      staticCol.box(tw - 0.18, 0.038, 0.042, tcx, railY + 0.14, rZ, ironBlack);
      // Colorful stained-glass mosaic band panels & diagonal iron dividers
      const panes = 14;
      const paneW = (tw - 0.32) / panes;
      for (let i = 0; i < panes; i++) {
        const px = tx0 + 0.16 + (i + 0.5) * paneW;
        staticCol.box(paneW * 0.82, 0.19, 0.018, px, railY + 0.74, rZ, stainedCols[i % stainedCols.length]);
        staticCol.box(0.022, 0.25, 0.032, px + paneW * 0.44, railY + 0.74, rZ, ironBlack, 0, 0, (i % 2 ? 0.32 : -0.32));
      }
      // Black fluted metal street lamppost just outside the concrete curb (matching Street View)
      const lx = 550.9, lz = 509.5, ly = groundAt(lx, lz);
      staticCol.cyl(0.16, 0.22, 0.36, 10, lx, ly + 0.18, lz, '#1a1e24');
      staticCol.cyl(0.065, 0.095, 3.85, 8, lx, ly + 2.25, lz, '#1d2228');
      staticCol.cyl(0.11, 0.08, 0.14, 8, lx, ly + 4.18, lz, '#232830');
      southStGlowCol.sphere(0.19, 8, 6, lx, ly + 4.38, lz, '#fff0cc');
    }

    // 4B. AM:PM 2 Red-Brick Steps & Raised Entry Landing (x = 552.5..557.8)
    {
      const sx0 = 552.5, sx1 = 557.4, scx = (sx0 + sx1) * 0.5, sw = sx1 - sx0;
      const zw = zWall(scx);
      const yBase = groundAt(scx, zw + 2.6);
      // Upper brick landing deck flush with AM:PM doorway threshold (+0.36m)
      staticCol.box(sw, 0.38, 1.56, scx, yBase + 0.17, zw + 0.78, brickPaver);
      staticCol.box(sw + 0.08, 0.12, 0.16, scx, yBase + 0.31, zw + 1.52, brickRed);
      // Step 2 (middle brick tread at +0.24m)
      staticCol.box(sw + 0.30, 0.26, 0.54, scx + 0.12, yBase + 0.11, zw + 1.82, brickPaver);
      staticCol.box(sw + 0.34, 0.12, 0.12, scx + 0.14, yBase + 0.19, zw + 2.06, brickRed);
      // Step 1 (bottom brick tread at +0.12m)
      staticCol.box(sw + 0.60, 0.14, 0.52, scx + 0.24, yBase + 0.05, zw + 2.34, brickPaver);
      staticCol.box(sw + 0.64, 0.12, 0.12, scx + 0.26, yBase + 0.07, zw + 2.57, brickRed);
      // Flanking red-brick architectural piers framing AM:PM's recessed storefront opening
      for (const px of [552.55, 557.30]) {
        const pzw = zWall(px);
        staticCol.box(0.56, 3.30, 0.56, px, yBase + 2.00, pzw + 0.36, brickRed);
        staticCol.box(0.64, 0.24, 0.64, px, yBase + 0.48, pzw + 0.36, concreteCap);
      }
      // Red-brick storefront kneewall & dark-bronze recessed aluminum door/window frame
      staticCol.box(2.15, 0.76, 0.22, 555.85, yBase + 0.74, zw + 0.16, brickRed);
      staticCol.box(4.20, 2.55, 0.10, scx, yBase + 1.65, zw + 0.08, '#20242a');
      // Glowing 24-hour AM:PM window neon accents: blue OPEN diamond, green/red TOBACCO, cool blue ZYN
      southStGlowCol.box(0.56, 0.24, 0.04, 555.75, yBase + 2.38, zw + 0.16, '#36b7ff');
      southStGlowCol.box(0.72, 0.16, 0.04, 553.75, yBase + 2.40, zw + 0.16, '#48e878');
      southStGlowCol.box(0.52, 0.22, 0.04, 555.75, yBase + 1.72, zw + 0.16, '#4fa8ff');
      southStGlowCol.box(0.40, 0.12, 0.04, 553.75, yBase + 2.18, zw + 0.16, '#ff5946');
    }

    // 4C. Low Red-Brick Planter Bed (in front of Majé Sushi / Strings) & Outdoor Black Pedestal Café Tables
    {
      const px = 561.4, pz = zWall(px) + 0.85, py = groundAt(px, pz);
      staticCol.box(4.2, 0.36, 1.32, px, py + 0.16, pz, brickRed, 0, -0.04);
      staticCol.box(4.32, 0.07, 1.44, px, py + 0.35, pz, '#9a5442', 0, -0.04);
      staticCol.box(3.86, 0.06, 1.02, px, py + 0.36, pz, '#453528', 0, -0.04);
      for (const lx of [-1.4, -0.5, 0.45, 1.35]) {
        staticCol.sphere(0.28, 6, 5, px + lx, py + 0.56, pz, lx > 0 ? '#44683b' : '#3a5c34');
      }
      // Two round black-painted steel single-pedestal outdoor tables (right in front of AM:PM / Strings)
      for (const [tx, tz] of [[560.4, 509.4], [563.0, 509.5]]) {
        const ty = groundAt(tx, tz);
        staticCol.cyl(0.46, 0.46, 0.036, 14, tx, ty + 0.76, tz, '#1d2127');
        staticCol.cyl(0.48, 0.48, 0.046, 14, tx, ty + 0.75, tz, '#15181d');
        staticCol.cyl(0.042, 0.048, 0.74, 8, tx, ty + 0.37, tz, '#1a1e24');
        staticCol.cyl(0.25, 0.28, 0.032, 12, tx, ty + 0.016, tz, '#15181d');
        // Matching dark perforated-steel café chairs flanking each table
        addChair(tx - 0.66, tz + 0.10, 1.38, '#282d34', '#181c21');
        addChair(tx + 0.66, tz - 0.08, -1.45, '#282d34', '#181c21');
      }
    }

    // 4D. Raised Stepped/Zig-Zag Poured Concrete Corner Tree Planter Terrace (x = 564.8..572.4, z = 508.4..513.0)
    //     Framing the existing trees at [566, 511] and [570.2, 511.7] with a wide flat concrete seating ledge!
    {
      const baseY = groundAt(568.2, 510.8);
      const wallH = 0.58;
      // Stepped multi-wing concrete planter body (2 overlapping rectangular wings forming the iconic zig-zag step)
      const wings = [
        { cx: 566.9, cz: 510.3, w: 4.1, d: 3.1, ry: 0.04 },
        { cx: 570.1, cz: 511.2, w: 4.2, d: 3.2, ry: -0.06 },
      ];
      for (const wg of wings) {
        staticCol.box(wg.w, wallH, wg.d, wg.cx, baseY + wallH * 0.5 - 0.02, wg.cz, concreteCurb, 0, wg.ry);
        // Smooth overhanging wide flat concrete coping ledge (bench height ~22 in)
        staticCol.box(wg.w + 0.24, 0.09, wg.d + 0.24, wg.cx, baseY + wallH + 0.02, wg.cz, concreteCap, 0, wg.ry);
        // Rich dark damp mulch bed inset cleanly inside the concrete coping rim
        staticCol.box(wg.w - 0.48, 0.06, wg.d - 0.48, wg.cx, baseY + wallH + 0.045, wg.cz, '#3e2f23', 0, wg.ry);
      }
      // Subtle low ornamental groundcover tufts & dormant stems inside the raised tree bed (keeping sleeping spot clear!)
      for (const [gx, gz, r] of [[567.8, 511.3, 0.34], [569.2, 510.4, 0.36], [571.2, 511.8, 0.32], [570.8, 510.2, 0.28]]) {
        staticCol.sphere(r, 6, 5, gx, baseY + wallH + r * 0.62, gz, '#3b5934');
      }
      // Signature black ribbed cylindrical West Lafayette trash can beside the raised concrete planter
      const tcx = 564.4, tcz = 510.8, tcy = groundAt(tcx, tcz);
      staticCol.box(0.76, 0.05, 0.76, tcx, tcy + 0.025, tcz, concreteCap);
      staticCol.cyl(0.28, 0.26, 0.96, 12, tcx, tcy + 0.50, tcz, '#191d22');
      staticCol.cyl(0.30, 0.30, 0.08, 12, tcx, tcy + 0.99, tcz, '#14171c');
      for (const ryOff of [0.24, 0.44, 0.64, 0.82]) {
        staticCol.cyl(0.292, 0.292, 0.032, 12, tcx, tcy + ryOff, tcz, '#232830');
      }
      // Green-and-white parking sign on steel channel post along South St curb
      const psx = 563.5, psz = 511.1, psy = groundAt(psx, psz);
      staticCol.box(0.05, 2.25, 0.05, psx, psy + 1.12, psz, '#7a8086');
      staticCol.box(0.34, 0.46, 0.025, psx, psy + 2.02, psz, '#e9ece8');
      staticCol.box(0.28, 0.12, 0.030, psx, psy + 2.14, psz, '#236e42');
    }
  }

  // =========================================================================
  // 5. BEHIND CHIPOTLE (200 W STATE ST / SOUTH SIDE OF SOUTH ST)
  //    Street-View verified 180° reverse view (Mar 2026):
  //    - Yellow-painted South St sidewalk curb, black ribbed trash can, utility pole
  //    - Stepped tan/brown split-face masonry block retaining wall dropping into
  //      the sunken rear parking lot pit (~1.5m visual drop)
  //    - Reddish-brown / rust 3-rail steel guardrail along the top of the wall
  //    - Mulched evergreen shrub bed tucked inside the retaining wall
  //    - Red-brick dumpster enclosure w/ open grey corrugated double gates &
  //      bright red sloped-lid commercial dumpster + grease bin + trash bags
  //    - Chipotle north rear brick service door, conduit/meters, wall-pack lamp
  //      & brushed-metal rear "Chipotle" sign
  //    - White-striped two-row sunken asphalt parking lot, wheel stops & 5 cars
  // =========================================================================
  {
    const wallTanA = '#9c8369';
    const wallTanB = '#876e55';
    const wallCap = '#b9a58e';
    const rustRail = '#8f3a32';
    const brickEnc = '#7f4034';
    const concreteCap = '#c8c0b3';
    const asphalt = '#373c42';

    // 5A. Yellow-painted South St curb, black ribbed trash can & weathered wood utility pole
    {
      const ycY = groundAt(562.0, 521.0);
      staticCol.box(18.6, 0.14, 0.24, 562.2, ycY + 0.05, 521.0, '#d8aa2c');
      // Black ribbed cylindrical trash can on concrete pad (prominent in Street View foreground)
      const tx = 556.8, tz = 522.4, ty = groundAt(tx, tz);
      staticCol.box(0.84, 0.06, 0.84, tx, ty + 0.03, tz, '#cbc5b9');
      staticCol.cyl(0.29, 0.27, 0.98, 12, tx, ty + 0.52, tz, '#191d22');
      staticCol.cyl(0.31, 0.31, 0.08, 12, tx, ty + 1.02, tz, '#14171c');
      for (const ryOff of [0.25, 0.45, 0.65, 0.84]) {
        staticCol.cyl(0.302, 0.302, 0.032, 12, tx, ty + ryOff, tz, '#252a32');
      }
      // Tall wood utility pole w/ crossarm & twin transformers at NW corner of pit
      const ux = 553.2, uz = 522.7, uy = groundAt(ux, uz);
      staticCol.cyl(0.14, 0.18, 9.6, 8, ux, uy + 4.8, uz, '#6a5b4d');
      staticCol.box(2.1, 0.12, 0.12, ux, uy + 8.75, uz, '#5e5044', 0, 0.12);
      staticCol.cyl(0.20, 0.20, 0.78, 8, ux + 0.32, uy + 8.15, uz + 0.08, '#7e868d');
      staticCol.cyl(0.18, 0.18, 0.70, 8, ux - 0.30, uy + 8.18, uz - 0.06, '#7e868d');
    }

    // 5B. Stepped tan/brown split-face masonry block retaining wall + rust-red 3-rail steel guardrail
    {
      // North retaining wall running along South St rim (x = 553.4..571.2, z = 524.0) in 4 stepped sections
      const segs = 4;
      const x0 = 553.4, x1 = 571.2, segW = (x1 - x0) / segs;
      for (let i = 0; i < segs; i++) {
        const sx = x0 + (i + 0.5) * segW;
        const topY = groundAt(sx, 522.8) + 0.40 - i * 0.04;
        const botY = groundAt(sx, 527.5) - 0.45;
        const h = Math.max(0.95, topY - botY);
        const cy = botY + h * 0.5;
        staticCol.box(segW + 0.04, h, 0.46, sx, cy, 524.05, i % 2 ? wallTanB : wallTanA);
        // Horizontal masonry block course shadow lines
        for (let k = 1; k <= 3; k++) {
          const ly = topY - k * 0.24;
          if (ly > botY + 0.12) staticCol.box(segW + 0.06, 0.025, 0.49, sx, ly, 524.05, '#6d5743');
        }
        // Concrete coping cap along wall crest
        staticCol.box(segW + 0.08, 0.08, 0.54, sx, topY + 0.04, 524.05, wallCap);
      }
      // West return retaining wall descending along the west driveway side (x = 553.4, z = 524.0..536.2)
      for (let i = 0; i < 3; i++) {
        const sz = 526.0 + i * 4.0;
        const topY = groundAt(553.4, sz) + 0.38 - i * 0.10;
        const botY = groundAt(555.0, sz) - 0.45;
        const h = Math.max(0.75, topY - botY);
        staticCol.box(0.46, h, 4.04, 553.4, botY + h * 0.5, sz, i % 2 ? wallTanB : wallTanA);
        staticCol.box(0.54, 0.08, 4.08, 553.4, topY + 0.04, sz, wallCap);
      }

      // Reddish-brown / rust 3-rail steel safety guardrail on top of the retaining wall
      const wallTopAt = (rx, rz) => groundAt(rx, Math.min(rz, 523.4)) + 0.44 - Math.max(0, rx - 553.4) * 0.008;
      const addRustRail = (ax, az, bx, bz) => {
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        const yaw = Math.atan2(dx, dz);
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        const ya = wallTopAt(ax, az), yb = wallTopAt(bx, bz), ym = (ya + yb) * 0.5;
        const slope = Math.atan2(yb - ya, len);
        const postN = Math.max(2, Math.round(len / 1.85) + 1);
        for (let i = 0; i < postN; i++) {
          const t = i / (postN - 1);
          const px = ax + dx * t, pz = az + dz * t, py = wallTopAt(px, pz);
          staticCol.box(0.052, 0.96, 0.052, px, py + 0.48, pz, rustRail);
        }
        // 3 horizontal square rails (top, mid, bottom) matching Street View
        for (const ryOff of [0.94, 0.56, 0.18]) {
          staticCol.box(0.046, 0.044, len, mx, ym + ryOff, mz, rustRail, -slope, yaw, 0);
        }
      };
      addRustRail(553.45, 524.05, 571.15, 524.05);
      addRustRail(553.45, 524.05, 553.45, 529.60);

      // Narrow mulched evergreen shrub bed tucked inside the north retaining wall
      const bedY = groundAt(562.2, 525.3);
      staticCol.box(16.6, 0.16, 1.45, 562.2, bedY + 0.06, 525.1, '#443326');
      for (const sx of [555.2, 556.8, 559.4, 561.2, 563.1, 565.0, 566.8, 568.8, 570.2]) {
        const sy = groundAt(sx, 525.2);
        staticCol.sphere(0.44 + (Math.round(sx) % 3) * 0.06, 6, 5, sx, sy + 0.40, 525.15, Math.round(sx) % 2 ? '#3e6237' : '#4a6e3e');
      }
    }

    // 5C. Sunken Rear Asphalt Parking Lot, White Stall Stripes, Concrete Wheel Stops & 5 Parked Cars
    {
      // Clean sloped asphalt lot mesh across the rear pit (follows Chauncey Hill downhill slope smoothly)
      const lotCols = 4, lotRows = 4;
      const lx0 = 553.7, lx1 = 570.8, lz0 = 526.0, lz1 = 542.0;
      const dx = (lx1 - lx0) / lotCols, dz = (lz1 - lz0) / lotRows;
      for (let r = 0; r < lotRows; r++) {
        for (let c = 0; c < lotCols; c++) {
          const cx = lx0 + (c + 0.5) * dx, cz = lz0 + (r + 0.5) * dz;
          const cy = groundAt(cx, cz);
          staticCol.box(dx + 0.08, 0.08, dz + 0.08, cx, cy - 0.015, cz, asphalt);
        }
      }
      // White stall stripes & precast concrete wheel stops — North row (against retaining wall)
      const northStalls = [555.4, 558.2, 561.0, 563.8, 566.6, 569.4];
      for (let i = 0; i < northStalls.length; i++) {
        const sx = northStalls[i];
        const sy = groundAt(sx, 528.8);
        staticCol.box(0.11, 0.02, 4.6, sx, sy + 0.032, 528.8, '#dce0e4');
        if (i < northStalls.length - 1) {
          const wx = sx + 1.4, wy = groundAt(wx, 526.75);
          staticCol.box(1.75, 0.13, 0.18, wx, wy + 0.085, 526.75, '#bfb9ae');
        }
      }
      // South row (nose-in against Chipotle's north brick wall, east of the dumpster enclosure)
      const southStalls = [561.2, 564.0, 566.8, 569.6];
      for (let i = 0; i < southStalls.length; i++) {
        const sx = southStalls[i];
        const sy = groundAt(sx, 539.3);
        staticCol.box(0.11, 0.02, 4.4, sx, sy + 0.032, 539.3, '#dce0e4');
        if (i < southStalls.length - 1) {
          const wx = sx + 1.4, wy = groundAt(wx, 541.25);
          staticCol.box(1.75, 0.13, 0.18, wx, wy + 0.085, 541.25, '#bfb9ae');
        }
      }

      // Compact realistic parked cars helper (nose-in sedans & hatchbacks, merged into staticCol = +0 draw calls)
      function addParkedCar(cx, cz, yaw, bodyColor, cabinTint = '#28333e') {
        const y = groundAt(cx, cz) + 0.03;
        const s = Math.sin(yaw), c = Math.cos(yaw);
        const toW = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
        // Lower body & bumpers
        staticCol.box(1.74, 0.56, 4.18, cx, y + 0.52, cz, bodyColor, 0, yaw);
        // Cabin greenhouse
        const [gx, gz] = toW(0, -0.18);
        staticCol.box(1.52, 0.54, 2.08, gx, y + 1.04, gz, bodyColor, 0, yaw);
        staticCol.box(1.56, 0.42, 1.88, gx, y + 1.04, gz, cabinTint, 0, yaw);
        // Headlights & taillights
        for (const lx of [-0.62, 0.62]) {
          const [hx, hz] = toW(lx, 2.09);
          staticCol.box(0.32, 0.14, 0.06, hx, y + 0.58, hz, '#ece8d8', 0, yaw);
          const [tx2, tz2] = toW(lx, -2.09);
          staticCol.box(0.34, 0.14, 0.06, tx2, y + 0.60, tz2, '#a82824', 0, yaw);
        }
        // 4 dark rubber wheels with alloy rims
        for (const [lx, lz] of [[-0.86, 1.28], [0.86, 1.28], [-0.86, -1.28], [0.86, -1.28]]) {
          const [wx, wz] = toW(lx, lz);
          staticCol.cyl(0.31, 0.31, 0.22, 10, wx, y + 0.31, wz, '#1c2025', 0, yaw, Math.PI * 0.5);
          staticCol.cyl(0.16, 0.16, 0.24, 8, wx, y + 0.31, wz, '#adb4bc', 0, yaw, Math.PI * 0.5);
        }
      }
      // Keep 2 clean rear-wall employee cars nose-in against Chipotle's north brick wall (avoiding parking-lots.js stalls)
      addParkedCar(563.4, 539.3, 0.03, '#d6dade');           // silver hatchback
      addParkedCar(568.2, 539.3, -0.04, '#e7eaee');          // pearl white sedan
    }

    // 5D. Red-Brick Dumpster Enclosure w/ Open Grey Corrugated Metal Double Gates & Bright Red Sloped-Lid Dumpster
    {
      const ex = 557.1, ez = 539.5;
      const ey = groundAt(ex, ez);
      const ew = 4.6, ed = 4.2, eh = 2.18, t = 0.26;
      // Back wall (flush near Chipotle north wall), West wall, East wall
      staticCol.box(ew, eh, t, ex, ey + eh * 0.5, ez + ed * 0.5 - t * 0.5, brickEnc);
      staticCol.box(t, eh, ed, ex - ew * 0.5 + t * 0.5, ey + eh * 0.5, ez, brickEnc);
      staticCol.box(t, eh, ed, ex + ew * 0.5 - t * 0.5, ey + eh * 0.5, ez, brickEnc);
      // Cream limestone coping caps along all 3 masonry walls
      staticCol.box(ew + 0.10, 0.08, t + 0.08, ex, ey + eh + 0.04, ez + ed * 0.5 - t * 0.5, concreteCap);
      staticCol.box(t + 0.08, 0.08, ed + 0.08, ex - ew * 0.5 + t * 0.5, ey + eh + 0.04, ez, concreteCap);
      staticCol.box(t + 0.08, 0.08, ed + 0.08, ex + ew * 0.5 - t * 0.5, ey + eh + 0.04, ez, concreteCap);
      // Grey corrugated steel double gates on north opening (left closed, right swung open ~58°)
      const gateZ = ez - ed * 0.5 + 0.14;
      // Left closed gate
      staticCol.box(1.96, 1.98, 0.07, ex - 1.04, ey + 1.02, gateZ, '#6d747c');
      staticCol.box(2.02, 0.07, 0.09, ex - 1.04, ey + 1.98, gateZ, '#3c4248');
      staticCol.box(2.02, 0.07, 0.09, ex - 1.04, ey + 0.12, gateZ, '#3c4248');
      // Right gate swung open outward toward lot
      const hingeX = ex + ew * 0.5 - t;
      const openAng = 1.02;
      const gx = hingeX - Math.cos(openAng) * 0.98;
      const gz = gateZ - Math.sin(openAng) * 0.98;
      staticCol.box(1.96, 1.98, 0.07, gx, ey + 1.02, gz, '#747c85', 0, openAng);
      staticCol.box(2.02, 0.07, 0.09, gx, ey + 1.98, gz, '#3c4248', 0, openAng);
      staticCol.box(2.02, 0.07, 0.09, gx, ey + 0.12, gz, '#3c4248', 0, openAng);
      // Bright red sloped-lid commercial dumpster inside enclosure (exact match to Street View!)
      const dx = ex - 0.55, dz = ez + 0.25;
      staticCol.box(1.95, 1.38, 1.55, dx, ey + 0.72, dz, '#b82d25');
      // Sloped upper collar & dual dark charcoal hinged plastic lids
      staticCol.box(1.95, 0.34, 1.48, dx, ey + 1.48, dz + 0.06, '#a5261f', 0.24, 0, 0);
      staticCol.box(0.92, 0.08, 1.52, dx - 0.49, ey + 1.66, dz + 0.04, '#1e2228', 0.24, 0, 0);
      staticCol.box(0.92, 0.08, 1.52, dx + 0.49, ey + 1.66, dz + 0.04, '#242930', 0.24, 0, 0);
      // Forklift steel side sleeves
      for (const side of [-1, 1]) {
        staticCol.box(0.14, 0.24, 1.25, dx + side * 1.03, ey + 0.78, dz, '#8c221c');
      }
      // Secondary dark-green grease/tallow bin & tied matte-black trash bags + cardboard stack
      staticCol.box(1.05, 1.12, 0.92, ex + 1.15, ey + 0.58, ez + 0.55, '#2e5139');
      staticCol.box(1.08, 0.07, 0.96, ex + 1.15, ey + 1.16, ez + 0.55, '#1e2422');
      staticCol.sphere(0.28, 6, 5, ex + 1.10, ey + 0.26, ez - 0.65, '#1c2024');
      staticCol.sphere(0.24, 6, 5, ex + 1.42, ey + 0.22, ez - 0.52, '#22272c');
      staticCol.box(0.62, 0.32, 0.46, ex - 1.55, ey + 0.18, ez - 1.05, '#9d7c54', 0, 0.28);
      // Flanking dark evergreen shrubs on west exterior of the brick enclosure
      for (const sz of [537.8, 539.2, 540.6]) {
        staticCol.sphere(0.46, 6, 5, ex - ew * 0.5 - 0.45, ey + 0.44, sz, '#30502b');
      }
    }

    // 5E. Chipotle North Rear Brick Service Door, Secondary Door, Utility Conduit/Boxes & Wall-Pack Light
    {
      const doorY = groundAt(565.4, 541.9);
      const wallZ = 542.06;
      // Primary flush rear employee service door
      staticCol.box(1.18, 2.26, 0.14, 565.4, doorY + 1.13, wallZ, '#282d33');
      staticCol.box(1.02, 2.12, 0.08, 565.4, doorY + 1.08, wallZ - 0.06, '#4a5058');
      staticCol.box(0.74, 0.06, 0.08, 565.4, doorY + 1.02, wallZ - 0.12, '#cfd4da'); // stainless panic bar
      // Small blue ADA / delivery sign plaque to left of rear door
      staticCol.box(0.24, 0.30, 0.03, 566.25, doorY + 1.52, wallZ - 0.06, '#2664a8');
      // Secondary service door beside dumpster enclosure
      staticCol.box(1.08, 2.16, 0.12, 560.45, doorY + 1.08, wallZ, '#2b3036');
      staticCol.box(0.92, 2.02, 0.08, 560.45, doorY + 1.03, wallZ - 0.05, '#42474e');
      // Red wall-mounted fire/grease alarm boxes & galvanized steel vertical utility conduits + meters
      staticCol.box(0.56, 0.48, 0.20, 563.4, doorY + 1.42, wallZ - 0.12, '#a82c26');
      staticCol.box(0.42, 0.56, 0.18, 562.6, doorY + 1.38, wallZ - 0.11, '#7c848c');
      staticCol.cyl(0.032, 0.032, 3.1, 6, 564.15, doorY + 1.65, wallZ - 0.08, '#9098a0');
      staticCol.cyl(0.028, 0.028, 2.8, 6, 563.95, doorY + 1.50, wallZ - 0.08, '#9098a0');
      // Bright overhead commercial wall-pack security light above rear door + secondary sconce over dumpster
      staticCol.box(0.38, 0.26, 0.24, 565.4, doorY + 2.74, wallZ - 0.14, '#363b40');
      southStGlowCol.box(0.32, 0.16, 0.08, 565.4, doorY + 2.66, wallZ - 0.26, '#fff4d4');
      staticCol.box(0.32, 0.22, 0.20, 560.45, doorY + 2.62, wallZ - 0.12, '#363b40');
      southStGlowCol.box(0.24, 0.12, 0.06, 560.45, doorY + 2.56, wallZ - 0.22, '#ffe8b8');
    }

    // 5F. Single packed 512x256 canvas sign mesh for BOTH AM:PM (AM 🕒 PM) & Chipotle rear wall plaque
    const southSignTex = makeSouthStSignAtlas();
    if (southSignTex) {
      const signMat = new T.MeshBasicMaterial({ map: southSignTex, side: T.DoubleSide });
      // Positioned cleanly over the AM:PM bay fascia so it replaces the generic blue awning sign cleanly
      const ampmY = groundAt(554.9, 506.6) + 2.98;
      const ampmGeo = new T.PlaneGeometry(4.25, 1.06);
      const ampmUv = ampmGeo.attributes.uv;
      for (let i = 0; i < ampmUv.count; i++) ampmUv.setY(i, 0.5 + ampmUv.getY(i) * 0.5);
      const ampmSign = new T.Mesh(ampmGeo, signMat);
      ampmSign.position.set(554.9, ampmY, 507.18);
      ampmSign.rotation.y = -0.025;
      group.add(ampmSign);

      const chipY = groundAt(565.8, 541.9) + 3.45;
      const chipGeo = new T.PlaneGeometry(2.65, 0.68);
      const chipUv = chipGeo.attributes.uv;
      for (let i = 0; i < chipUv.count; i++) chipUv.setY(i, chipUv.getY(i) * 0.5);
      const chipSign = new T.Mesh(chipGeo, signMat);
      chipSign.position.set(565.8, chipY, 541.90);
      chipSign.rotation.y = Math.PI;
      group.add(chipSign);
    }
  }

  // =========================================================================
  // 6. PANDA EXPRESS OUTDOOR SEATING (138 Northwestern Ave, Building 71497488)
  //    A. W Columbia St north sidewalk patio terrace (x 505.8..514.5, z 420.0..423.0)
  //       leaving a 2.3m clear public walkway along the W Columbia St curb (z 417.7..420.0),
  //       with dark ornamental steel rail, crimson Panda umbrellas, warm dusk festoon bulbs,
  //       planters, trash receptacle, takeout boxes/bowls & seated diners.
  //    B. Two compact Northwestern Ave sidewalk 2-tops flanking the red entrance tower
  //       (z 428.05 north window bay & z 437.55 south window bay, clear of the doorway & curb).
  // =========================================================================
  {
    // A. Slope-following concrete accent pad flush against Panda's W Columbia St facade
    const pYW = groundAt(506.00, 421.55);
    const pYE = groundAt(514.30, 421.55);
    const pYM = (pYW + pYE) * 0.5;
    const pSlopeZ = Math.atan2(pYE - pYW, 8.30);
    staticCol.box(8.85, 0.26, 3.05, 510.15, pYM - 0.115, 421.55, '#beb8ae', 0, 0, pSlopeZ);

    // Low black ornamental steel perimeter railing along the north edge + short side returns
    staticCol.railSpan(506.00, 420.05, 514.30, 420.05, groundAt, 0.90, '#1f2328', true);
    staticCol.railSpan(506.00, 420.05, 506.00, 421.30, groundAt, 0.90, '#1f2328', true);
    staticCol.railSpan(514.30, 420.05, 514.30, 421.30, groundAt, 0.90, '#1f2328', true);

    // Corner planters & dark-steel tray/trash bin framing the terrace against the north wall
    addPlanterBox(505.95, 422.58, 0.72, 0.44, 0.54, '#36383c', '#456a41', '#d9483b');
    addPlanterBox(514.35, 422.58, 0.72, 0.44, 0.54, '#36383c', '#456a41', '#e8b948');
    const trY = groundAt(513.55, 422.68);
    staticCol.box(0.50, 0.94, 0.48, 513.55, trY + 0.47, 422.68, '#282b2f');
    staticCol.box(0.54, 0.08, 0.52, 513.55, trY + 0.96, 422.68, '#a8222a');

    // 3 outdoor dining tables along the W Columbia St patio (2 crimson umbrellas flanking center sign)
    addCafeTable(507.25, 421.38, {
      round: false, size: 0.84, topColor: '#36393e', rimColor: '#1f2226',
      umbrella: '#b52028', umbrellaTrim: '#f5eee0',
      items: 'panda',
      patronTarget: pandaPatronCol,
      chairs: [
        { ang: -Math.PI * 0.5, seat: '#8c2429', patron: { jacket: '#c9a65d', skin: '#d8a688', pants: '#2f3742', hair: '#2a1f1a' } },
        { ang: Math.PI * 0.5, seat: '#8c2429', patron: { jacket: '#394c60', skin: '#b58468', pants: '#2c3138', hair: '#1d1918' } },
        { ang: Math.PI, seat: '#8c2429' },
      ],
    });
    addCafeTable(510.15, 421.38, {
      round: true, radius: 0.45, topColor: '#36393e', rimColor: '#1f2226',
      items: 'panda',
      patronTarget: pandaPatronCol,
      chairs: [
        { ang: -Math.PI * 0.5, seat: '#8c2429', patron: { jacket: '#7d3a3f', skin: '#dfb092', pants: '#343c47', hair: '#4a3022' } },
        { ang: Math.PI * 0.5, seat: '#8c2429', patron: { jacket: '#4d6552', skin: '#c99779', pants: '#2d333b', hair: '#241d19' } },
        { ang: Math.PI, seat: '#8c2429' },
      ],
    });
    addCafeTable(513.05, 421.38, {
      round: false, size: 0.84, topColor: '#36393e', rimColor: '#1f2226',
      umbrella: '#b52028', umbrellaTrim: '#f5eee0',
      items: 'panda',
      patronTarget: pandaPatronCol,
      chairs: [
        { ang: -Math.PI * 0.5, seat: '#8c2429', patron: { jacket: '#2e343c', skin: '#9a684e', pants: '#454a52', hair: '#1c1918' } },
        { ang: Math.PI * 0.5, seat: '#8c2429' },
        { ang: Math.PI, seat: '#8c2429' },
      ],
    });

    // Slender black patio string-light posts + warm golden festoon lights above the north railing
    for (const [px, pz] of [[506.02, 420.08], [510.15, 420.08], [514.28, 420.08]]) {
      const py = groundAt(px, pz);
      staticCol.cyl(0.030, 0.034, 3.05, 5, px, py + 1.525, pz, '#22262b');
    }
    addStringLights(pandaBulbCol, 506.02, 420.08, 510.15, 420.08, 3.00, 0.22, 6);
    addStringLights(pandaBulbCol, 510.15, 420.08, 514.28, 420.08, 3.00, 0.22, 6);
    addStringLights(pandaBulbCol, 506.02, 420.08, 506.02, 423.02, 3.00, 0.16, 4);
    addStringLights(pandaBulbCol, 514.28, 420.08, 514.28, 423.02, 3.00, 0.16, 4);

    // B. Two compact sidewalk café 2-tops flanking Panda Express's Northwestern Ave entrance
    //    (positioned clear of the doorway regulars at z 428.5..435.5 and >2.3m clear of the curb)
    addCafeTable(500.85, 426.75, {
      round: true, radius: 0.41, topColor: '#36393e', rimColor: '#1f2226',
      items: 'panda',
      patronTarget: pandaPatronCol,
      chairs: [
        { ang: 0.0, seat: '#8c2429', patron: { jacket: '#5a6e82', skin: '#d6a485', pants: '#323942', hair: '#2c221e' } },
        { ang: Math.PI, seat: '#8c2429' },
      ],
    });
    addCafeTable(500.85, 437.55, {
      round: true, radius: 0.41, topColor: '#36393e', rimColor: '#1f2226',
      items: 'panda',
      patronTarget: pandaPatronCol,
      chairs: [
        { ang: 0.0, seat: '#8c2429' },
        { ang: Math.PI, seat: '#8c2429', patron: { jacket: '#b88c52', skin: '#c49375', pants: '#2f353d', hair: '#38271e' } },
      ],
    });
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

  const viennaAfternoonPatronMesh = new T.Mesh(viennaAfternoonPatronCol.merge(), patronMat);
  viennaAfternoonPatronMesh.castShadow = false;
  viennaAfternoonPatronMesh.receiveShadow = true;
  group.add(viennaAfternoonPatronMesh);

  const pandaPatronMesh = new T.Mesh(pandaPatronCol.merge(), patronMat);
  pandaPatronMesh.castShadow = false;
  pandaPatronMesh.receiveShadow = true;
  group.add(pandaPatronMesh);

  const noodlesBulbMat = new T.MeshBasicMaterial({ color: '#ffd991', vertexColors: true });
  const noodlesBulbMesh = new T.Mesh(noodlesBulbCol.merge(), noodlesBulbMat);
  group.add(noodlesBulbMesh);

  const viennaBulbMat = new T.MeshBasicMaterial({ color: '#ffd991', vertexColors: true });
  const viennaBulbMesh = new T.Mesh(viennaBulbCol.merge(), viennaBulbMat);
  group.add(viennaBulbMesh);

  const pandaBulbMat = new T.MeshBasicMaterial({ color: '#ffd991', vertexColors: true });
  const pandaBulbMesh = new T.Mesh(pandaBulbCol.merge(), pandaBulbMat);
  group.add(pandaBulbMesh);

  const southStGlowGeo = southStGlowCol.merge();
  const southStGlowMat = new T.MeshBasicMaterial({ color: '#ffffff', vertexColors: true });
  const southStGlowMesh = southStGlowGeo ? new T.Mesh(southStGlowGeo, southStGlowMat) : null;
  if (southStGlowMesh) group.add(southStGlowMesh);

  // Vienna afternoon-to-night seated smokers (14:00–01:00):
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

  // Centroid covering Panda Express (510, 421), Vienna (522, 504), and Noodles (600, 510)
  const anchorX = 550.0;
  const anchorZ = 478.0;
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
    // Vienna's sheltered brick courtyard has large patio umbrellas, so patrons stay out in light rain
    const viennaSevereWeather = (wKind === 'snow' && wStr > 0.55) || (wKind === 'rain' && wStr > 0.85);
    const h = ((Number.isFinite(hour) ? hour : 13) % 24 + 24) % 24;
    const noodlesOpen = isStoreOpen('Noodles & Company', h);
    const viennaOpen = isStoreOpen('Vienna Coffee House & Bakery', h);
    const pandaOpen = isStoreOpen('Panda Express', h);
    // Vienna patio rush & hangout smokers populate from 2:00 PM straight through night (14:00–01:00)
    const viennaAfternoonToNight = h >= 14.0 || h < 1.0;

    noodlesPatronMesh.visible = !badWeather && noodlesOpen;
    viennaPatronMesh.visible = !viennaSevereWeather && (viennaOpen || viennaAfternoonToNight);
    viennaAfternoonPatronMesh.visible = !viennaSevereWeather && viennaAfternoonToNight;
    pandaPatronMesh.visible = !badWeather && pandaOpen;

    // Warm festoon café bulbs glow at golden hour / evening while each patio is active
    const dusk = h >= 17.0 || h < 6.5;
    noodlesBulbMesh.visible = dusk && noodlesOpen;
    viennaBulbMesh.visible = dusk && (viennaOpen || viennaAfternoonToNight);
    pandaBulbMesh.visible = dusk && pandaOpen;
    if (southStGlowMesh) {
      southStGlowMesh.visible = true;
      const g = dusk ? 1.0 : 0.72;
      southStGlowMat.color.setRGB(g, g, g);
    }
    if (dusk) {
      const intensity = h >= 19.0 || h < 5.5 ? 1.0 : 0.82;
      noodlesBulbMat.color.setRGB(1.0 * intensity, 0.85 * intensity, 0.56 * intensity);
      viennaBulbMat.color.setRGB(1.0 * intensity, 0.85 * intensity, 0.56 * intensity);
      pandaBulbMat.color.setRGB(1.0 * intensity, 0.85 * intensity, 0.56 * intensity);
    }

    // Vienna seated smokers active from 2:00 PM through night (14:00–01:00)
    const vdx = px - viennaX;
    const vdz = pz - viennaZ;
    const showSmokers = !viennaSevereWeather && viennaAfternoonToNight && (vdx * vdx + vdz * vdz < 95 * 95);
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
