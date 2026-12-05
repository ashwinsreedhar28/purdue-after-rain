import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { isTouchDevice } from '../mobile-profile.js';

export const RISE_ID = 604071163;
export const HUB_ID = 843163261;
export const chaunceyPodiumIds = new Set([RISE_ID, HUB_ID]);

// Unobstructed sidewalk/terrace fast-travel viewpoints looking straight at each flagship storefront.
export const chaunceyPodiumArrivals = {
  'The Tap': { arrival: [580.2, 610.4, .04], lookAt: [589.5, 618.4] },
  'YGF Malatang': { arrival: [613.8, 613.2, .05], lookAt: [611.2, 623.5] },
  "Raising Cane's": { arrival: [631.5, 623.6, .05], lookAt: [626.4, 631.8] },
  'Bibibop': { arrival: [661.2, 650.2, .05], lookAt: [656.5, 663.2] },
  'Pizza Uncommon': { arrival: [677.5, 657.2, .05], lookAt: [674.8, 668.2] },
};

// Keep synthetic trees & grass tufts off the paved Rise and Hub retail terraces / colonnade.
export function isChaunceyPodiumZone(x, z) {
  if (x > 570 && x < 636 && z > 604 && z < 652) {
    // Rise Chauncey & State St terraced retail frontage
    if (z > 604 + (x - 570) * 0.42 && z < 652) return true;
  }
  if (x > 636 && x < 695 && z > 635 && z < 706) {
    // Hub W State St colonnade & S Salisbury St corner terrace
    if (z > 636 + (x - 636) * 0.46) return true;
  }
  return false;
}

// Keep Rise's upper apartment wall visible while upgrading Hub's podium/upper palette in facades.js if desired.
function createPodiumKit() {
  const parts = [];
  const signs = [];

  function add(source, color, finish = 0) {
    const geo = source.index ? source.toNonIndexed() : source;
    if (geo !== source) source.dispose();
    geo.deleteAttribute('uv');
    const count = geo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tags = new Uint8Array(count).fill(finish);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    geo.setAttribute('finish', new T.BufferAttribute(tags, 1));
    parts.push(geo);
  }

  function box(w, h, d, x, y, z, color, finish = 0, yaw = 0, pitch = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (pitch) g.rotateX(pitch);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function cyl(rt, rb, h, segs, x, y, z, color, finish = 0) {
    add(new T.CylinderGeometry(rt, rb, h, segs).translate(x, y, z), color, finish);
  }

  function cone(r, h, segs, x, y, z, color, finish = 0) {
    add(new T.ConeGeometry(r, h, segs).translate(x, y, z), color, finish);
  }

  function foliage(r, sx, sy, sz, x, y, z, color, yaw = 0) {
    const g = new T.IcosahedronGeometry(r, 0);
    g.scale(sx, sy, sz);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, 0);
  }

  function slab(ring, yBase, height, color, finish = 4) {
    const shape = new T.Shape(ring.map(([px, pz]) => new T.Vector2(px, -pz)));
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, yBase, 0);
    add(g, color, finish);
  }

  function sign(x, y, z, w, h, yaw, painter, roll = 0, opts = null) {
    signs.push([x, y, z, w, h, yaw, painter, roll, opts]);
  }

  // Local wall coordinate frame:
  // a -> b along CW perimeter; outward normal n = (tz, -tx); yaw = atan2(nx, nz).
  // Local +u = (cos(yaw), -sin(yaw)) = (nz, -nx) = viewer's RIGHT when facing wall from street!
  // Local +d = (nx, nz) = outward toward street; v = world Y (or relative to yRef).
  function wallFrame(a, b, yRef) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len, tz = dz / len;
    const nx = tz, nz = -tx;
    const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
    const yaw = Math.atan2(nx, nz);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw); // local +u = viewer's RIGHT
    const pt = (u, v, d) => [mx + rx * u + nx * d, yRef + v, mz + rz * u + nz * d];
    return {
      len, mx, mz, nx, nz, rx, rz, yaw, yRef, pt,
      box(u, v, d, w, h, depth, color, finish = 0, pitch = 0) {
        const [px, py, pz] = pt(u, v, d);
        box(w, h, depth, px, py, pz, color, finish, yaw, pitch);
      },
      // Oriented perpendicular to wall (blade sign / side rail)
      sideBox(u, v, d, w, h, depth, color, finish = 0) {
        const [px, py, pz] = pt(u, v, d);
        box(w, h, depth, px, py, pz, color, finish, yaw + Math.PI / 2);
      },
      sign(u, v, d, w, h, painter, roll = 0, opts = null) {
        const [px, py, pz] = pt(u, v, d);
        sign(px, py, pz, w, h, yaw, painter, roll, opts);
      },
      bladeSign(u, v, d, w, h, painter, roll = 0, opts = null) {
        const [px, py, pz] = pt(u, v, d);
        sign(px + rx * 0.045, py, pz + rz * 0.045, w, h, yaw + Math.PI / 2, painter, roll, opts);
        sign(px - rx * 0.045, py, pz - rz * 0.045, w, h, yaw - Math.PI / 2, painter, roll, opts);
      },
      // Floor-to-ceiling black aluminum curtain wall bays
      curtainWall(u0, u1, vBot, vTop, dBase, bays, doorIdx = -1, warmSeed = 0, glassStyle = 'default') {
        const span = u1 - u0, bw = span / bays, mid = (u0 + u1) * 0.5;
        const h = vTop - vBot, vMid = (vBot + vTop) * 0.5;
        // Backing dark interior recess + top/bottom mullions
        this.box(mid, vTop - 0.06, dBase + 0.08, span + 0.06, 0.12, 0.14, '#1b1e21', 0);
        this.box(mid, vBot + 0.05, dBase + 0.08, span + 0.06, 0.10, 0.14, '#1b1e21', 0);
        this.box(mid, vBot + h * 0.78, dBase + 0.09, span, 0.07, 0.10, '#1b1e21', 0); // transom rail
        for (let i = 0; i <= bays; i++) {
          const u = u0 + i * bw;
          this.box(u, vMid, dBase + 0.09, 0.09, h, 0.14, '#1c1f23', 0);
        }
        for (let i = 0; i < bays; i++) {
          const uc = u0 + (i + 0.5) * bw;
          const isDoor = i === doorIdx;
          let glassCol, glassFin;
          if (glassStyle === 'pub') {
            // Cozy warm amber tavern interior — never blinding white or dead cold grey behind dense window vinyl
            glassCol = isDoor ? '#a87036' : ((i + warmSeed) % 2 === 0 ? '#9e6830' : '#845526');
            glassFin = 5;
          } else {
            glassCol = isDoor ? '#d8a257' : ((i + warmSeed) % 3 === 1 ? '#5b727a' : '#dda75a');
            glassFin = isDoor || (i + warmSeed) % 3 !== 1 ? 5 : 6;
          }
          this.box(uc, vMid, dBase + 0.03, bw - 0.10, h - 0.14, 0.06, glassCol, glassFin);
          if (isDoor) {
            // Double glass door vertical center stile & brushed chrome pulls
            this.box(uc, vBot + h * 0.39, dBase + 0.10, 0.08, h * 0.78, 0.10, '#181a1d', 0);
            this.box(uc - 0.12, vBot + 1.08, dBase + 0.14, 0.04, 0.48, 0.06, '#d2d6da', 0);
            this.box(uc + 0.12, vBot + 1.08, dBase + 0.14, 0.04, 0.48, 0.06, '#d2d6da', 0);
          }
        }
      },
      // Warm Edison bulb string lights draped cleanly between two points in wall coords
      stringLights(u0, v0, d0, u1, v1, d1, count = 7, sag = 0.16) {
        for (let i = 1; i < count; i++) {
          const t = i / count;
          const u = u0 + (u1 - u0) * t;
          const d = d0 + (d1 - d0) * t;
          const v = v0 + (v1 - v0) * t - Math.sin(t * Math.PI) * sag;
          this.box(u, v, d, 0.07, 0.10, 0.07, '#ffe29c', 7);
        }
      },
      // Cast-concrete stairs with brushed stainless-steel or black pipe handrails
      stairs(uCenter, vTop, vBot, dTop, width, run, railCol = '#cfd5db') {
        const drop = Math.max(0.4, vTop - vBot);
        const steps = Math.max(3, Math.min(15, Math.round(drop / 0.19)));
        const stepH = drop / steps;
        const stepD = run / steps;
        for (let s = 0; s < steps; s++) {
          const topY = vTop - s * stepH;
          const h = Math.max(0.25, topY - (vBot - 0.6));
          const dCenter = dTop + (s + 0.5) * stepD;
          this.box(uCenter, topY - h * 0.5, dCenter, width, h, stepD + 0.02, '#c5c1b8', 4);
        }
        // Sloped pipe handrails on both sides
        const slopeLen = Math.hypot(run, drop);
        const slopePitch = Math.atan2(drop, run);
        for (const side of [-1, 1]) {
          const ru = uCenter + side * (width * 0.46);
          this.box(ru, vTop + 0.46, dTop + 0.08, 0.05, 0.92, 0.05, railCol, 0);
          this.box(ru, vBot + 0.46, dTop + run - 0.08, 0.05, 0.92, 0.05, railCol, 0);
          this.box(ru, (vTop + vBot) * 0.5 + 0.90, dTop + run * 0.5, 0.055, 0.055, slopeLen, railCol, 0, slopePitch);
          this.box(ru, (vTop + vBot) * 0.5 + 0.48, dTop + run * 0.5, 0.04, 0.04, slopeLen, railCol, 0, slopePitch);
        }
      },
      // Black vertical-picket patio fence segment (lean: top/bottom rails + evenly spaced pickets)
      picketFence(u0, u1, vBase, d, h = 1.02) {
        const span = Math.abs(u1 - u0), mid = (u0 + u1) * 0.5;
        this.box(mid, vBase + h, d, span + 0.05, 0.05, 0.05, '#1d2024', 0);
        this.box(mid, vBase + 0.12, d, span + 0.05, 0.04, 0.04, '#1d2024', 0);
        const posts = Math.max(2, Math.round(span / 1.15));
        for (let i = 0; i <= posts; i++) {
          const u = u0 + (u1 - u0) * (i / posts);
          this.box(u, vBase + h * 0.5, d, 0.055, h, 0.055, '#1d2024', 0);
        }
        const pickets = Math.max(4, Math.round(span / 0.36));
        for (let i = 1; i < pickets; i++) {
          const u = u0 + (u1 - u0) * (i / pickets);
          this.box(u, vBase + h * 0.55, d, 0.024, h * 0.86, 0.024, '#23262b', 0);
        }
      },
      // Patio dining table + 2 chairs + optional umbrella (all merged into main mesh!)
      patioSet(u, vBase, d, umbrellaCol = null) {
        const [px, py, pz] = pt(u, vBase, d);
        box(0.92, 0.05, 0.92, px, py + 0.74, pz, '#4e3c2f', 0, yaw);
        box(0.08, 0.72, 0.08, px, py + 0.36, pz, '#202225', 0, yaw);
        box(0.44, 0.04, 0.44, px, py + 0.02, pz, '#202225', 0, yaw);
        for (const s of [-0.66, 0.66]) {
          const [cx, cy, cz] = pt(u + s, vBase, d);
          box(0.38, 0.045, 0.38, cx, cy + 0.45, cz, '#222428', 0, yaw);
          box(0.04, 0.42, 0.36, cx + rx * (s > 0 ? 0.17 : -0.17), cy + 0.66, cz + rz * (s > 0 ? 0.17 : -0.17), '#222428', 0, yaw);
          box(0.05, 0.44, 0.05, cx, cy + 0.22, cz, '#222428', 0, yaw);
        }
        if (umbrellaCol) {
          cyl(0.028, 0.032, 2.38, 5, px, py + 1.20, pz, '#232528', 0);
          cone(1.48, 0.42, 6, px, py + 2.42, pz, umbrellaCol, 0);
        }
      },
      // Low stylized organic shrub bush mound (faceted foliage lobes, +0 draw calls)
      shrub(u, vBase, d, w = 1.1, h = 0.68, depth = 0.95, col = '#3d5c33') {
        const lobes = Math.max(2, Math.min(4, Math.round(w / 0.85)));
        const cols = [col, '#486c3b', '#325329'];
        for (let i = 0; i < lobes; i++) {
          const t = lobes === 1 ? 0 : (i / (lobes - 1) - 0.5);
          const lu = u + t * (w * 0.68);
          const [px, py, pz] = pt(lu, vBase + h * (0.42 + (i % 2) * 0.08), d + (i % 2 ? 0.04 : -0.04));
          foliage(0.46, (w / lobes) * 1.18, h * (0.95 + (i % 2) * 0.14), depth * 1.04, px, py, pz, cols[i % cols.length], yaw + i * 0.9);
        }
      },
    };
  }

  function finish(scene, finishMaterial, name) {
    const group = new T.Group();
    group.name = name;

    const merged = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    const archMesh = new T.Mesh(merged, finishMaterial);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    archMesh.matrixAutoUpdate = false;
    archMesh.updateMatrix();
    archMesh.name = name + ' architecture';
    group.add(archMesh);

    let signMat = null;
    if (signs.length && typeof document !== 'undefined') {
      // 2D shelf-packed high-DPI atlas (single <=4096x4096 texture on desktop, <=1024x1024 on touch/iPhone to protect mobile VRAM/IOSurface quota)
      const mobile = isTouchDevice;
      const atlasScale = mobile ? 0.25 : 1;
      const atlasW = mobile ? 1024 : 4096;
      const pad = mobile ? 2 : 4;
      const legacyW = mobile ? 340 : 1360;
      const legacyH = mobile ? 64 : 255; // exact 1024:192 aspect ratio
      const uniqueEntries = [];
      const entryBySign = new Array(signs.length);
      for (let i = 0; i < signs.length; i++) {
        const [, , , , , , paint, , opts] = signs[i];
        const custom = !!(opts && opts.texW && opts.texH);
        const paintW = custom ? opts.texW : 1024;
        const paintH = custom ? opts.texH : 192;
        const texW = custom ? Math.max(64, Math.round(opts.texW * atlasScale)) : legacyW;
        const texH = custom ? Math.max(32, Math.round(opts.texH * atlasScale)) : legacyH;
        let entry = uniqueEntries.find(e => e.paint === paint && e.texW === texW && e.texH === texH && e.custom === custom);
        if (!entry) {
          entry = { paint, texW, texH, paintW, paintH, custom, rx: 0, ry: 0 };
          uniqueEntries.push(entry);
        }
        entryBySign[i] = entry;
      }
      // Pack tallest shelves first so high-res window bays and legacy fascias pack tightly under atlasW height
      const sorted = [...uniqueEntries].sort((a, b) => b.texH - a.texH || b.texW - a.texW);
      let curX = pad, curY = pad, shelfH = 0;
      for (const e of sorted) {
        if (curX + e.texW + pad > atlasW) {
          curX = pad;
          curY += shelfH + pad;
          shelfH = 0;
        }
        e.rx = curX;
        e.ry = curY;
        curX += e.texW + pad;
        if (e.texH > shelfH) shelfH = e.texH;
      }
      const atlasH = Math.min(atlasW, Math.ceil((curY + shelfH + pad) / 64) * 64);
      const canvas = document.createElement('canvas');
      canvas.width = atlasW;
      canvas.height = atlasH;
      const ctx = canvas.getContext('2d');
      for (const e of sorted) {
        ctx.save();
        ctx.translate(e.rx, e.ry);
        ctx.beginPath();
        ctx.rect(0, 0, e.texW, e.texH);
        ctx.clip();
        if (e.custom && !mobile) {
          e.paint(ctx, e.texW, e.texH);
        } else {
          ctx.scale(e.texW / e.paintW, e.texH / e.paintH);
          e.paint(ctx, e.paintW, e.paintH);
        }
        ctx.restore();
      }
      const geos = signs.map(([x, y, z, w, h, yaw, , roll], i) => {
        const e = entryBySign[i];
        const plane = new T.PlaneGeometry(w, h);
        if (roll) plane.rotateZ(roll);
        plane.rotateY(yaw).translate(x, y, z);
        const uv = plane.attributes.uv;
        const uMin = (e.rx + 0.5) / atlasW;
        const uMax = (e.rx + e.texW - 0.5) / atlasW;
        const vTop = 1 - (e.ry + 0.5) / atlasH;
        const vBot = 1 - (e.ry + e.texH - 0.5) / atlasH;
        for (let k = 0; k < uv.count; k++) {
          uv.setXY(k, uMin + uv.getX(k) * (uMax - uMin), vBot + uv.getY(k) * (vTop - vBot));
        }
        return plane;
      });
      const tex = new T.CanvasTexture(canvas);
      tex.colorSpace = T.SRGBColorSpace;
      if (mobile) {
        tex.generateMipmaps = false;
        tex.minFilter = T.LinearFilter;
        tex.anisotropy = 1;
        tex.userData.noMobileCompact = true;
      } else {
        tex.anisotropy = 8;
      }
      signMat = new T.MeshLambertMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new T.Color('#ffe9c8'),
        emissiveIntensity: 0.26,
        transparent: true,
        alphaTest: 0.10,
      });
      const signMesh = new T.Mesh(mergeGeometries(geos), signMat);
      for (const g of geos) g.dispose();
      signMesh.matrixAutoUpdate = false;
      signMesh.updateMatrix();
      signMesh.name = name + ' signage';
      group.add(signMesh);
    }

    scene.add(group);
    return { group, signMat };
  }

  return { add, box, cyl, cone, foliage, slab, sign, wallFrame, finish };
}

function drawText(ctx, text, x, y, size, color, family = 'system-ui, sans-serif', weight = '800', maxW = null) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (maxW) ctx.fillText(text, x, y, maxW);
  else ctx.fillText(text, x, y);
}

// High-contrast storefront window vinyl text: crisp dark outline + soft drop shadow + opaque bright pigment
// so letters remain razor-sharp over BOTH glowing backlit bar windows at night and sky-reflective glass in daylight.
function drawVinylText(ctx, text, x, y, size, color, family = 'system-ui, -apple-system, sans-serif', weight = '900', maxW = null, strokeScale = 0.13) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.shadowColor = 'rgba(8, 6, 5, 0.85)';
  ctx.shadowBlur = Math.max(2, size * 0.10);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.max(1.5, size * 0.05);
  ctx.strokeStyle = 'rgba(14, 11, 9, 0.96)';
  ctx.lineWidth = Math.max(3, size * strokeScale);
  if (maxW) ctx.strokeText(text, x, y, maxW);
  else ctx.strokeText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = color;
  if (maxW) ctx.fillText(text, x, y, maxW);
  else ctx.fillText(text, x, y);
  ctx.restore();
}

// Signature vertical red beer-tap handle icon (vector-scaled cleanly for both fascia and window bays)
function drawTapHandleIcon(ctx, cx, cy, h, withOutline = true) {
  const s = h / 160;
  ctx.save();
  ctx.translate(cx, cy - h * 0.5);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(14, 4);
  ctx.lineTo(9, 108);
  ctx.lineTo(20, 124);
  ctx.lineTo(20, 144);
  ctx.lineTo(-20, 144);
  ctx.lineTo(-20, 124);
  ctx.lineTo(-9, 108);
  ctx.closePath();
  if (withOutline) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(14, 11, 10, 0.96)';
    ctx.lineWidth = 10;
    ctx.stroke();
  }
  const grad = ctx.createLinearGradient(-16, 0, 16, 0);
  grad.addColorStop(0, '#9c1f24');
  grad.addColorStop(0.38, '#df3c42');
  grad.addColorStop(0.75, '#c42b31');
  grad.addColorStop(1, '#7f181c');
  ctx.fillStyle = grad;
  ctx.fill();
  // Specular highlight along handle shaft
  ctx.fillStyle = 'rgba(255, 224, 218, 0.35)';
  ctx.fillRect(-5, 10, 4, 94);
  // Chrome collar & spout nozzle
  ctx.fillStyle = '#e7dfd5';
  ctx.strokeStyle = 'rgba(14, 11, 10, 0.92)';
  ctx.lineWidth = 4;
  ctx.fillRect(-8, 138, 16, 20);
  ctx.strokeRect(-8, 138, 16, 20);
  ctx.restore();
}

// Warm-smoked pub-glass backdrop + crisp gold/cream hairline vinyl border strictly inset inside each curtainWall bay.
// Alpha (~0.52) dims blinding night glass to rich backlit tavern amber while preserving warm interior glow and daytime depth.
function drawTapBayFrame(ctx, x0, bw, H, opts = {}) {
  const { transomRatio = 0.22, isDoor = false, framed = true } = opts;
  const padX = Math.max(16, bw * 0.048);
  const transomY = H * transomRatio;
  const innerX = x0 + padX;
  const innerW = bw - padX * 2;
  // Smoked tavern glass scrim across transom and main pane (leaves mullion/transom strips untouched)
  const gTop = ctx.createLinearGradient(0, H * 0.02, 0, transomY - 8);
  gTop.addColorStop(0, 'rgba(16, 11, 8, 0.64)');
  gTop.addColorStop(1, 'rgba(22, 15, 10, 0.54)');
  ctx.fillStyle = gTop;
  ctx.fillRect(x0 + 6, H * 0.02, bw - 12, transomY - H * 0.02 - 8);

  const gMain = ctx.createLinearGradient(0, transomY + 10, 0, H * 0.97);
  gMain.addColorStop(0, 'rgba(18, 13, 9, 0.58)');
  gMain.addColorStop(0.45, 'rgba(22, 15, 10, 0.46)');
  gMain.addColorStop(1, 'rgba(15, 10, 8, 0.62)');
  ctx.fillStyle = gMain;
  ctx.fillRect(x0 + 6, transomY + 10, bw - 12, H * 0.97 - (transomY + 10));

  if (!framed) return { innerX, innerW, cx: x0 + bw * 0.5, transomY };

  // Fine cream-gold craft-pub vinyl border inset inside the pane (split cleanly for double doors)
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 198, 132, 0.78)';
  ctx.lineWidth = 2.5;
  if (isDoor) {
    const gap = Math.max(18, bw * 0.055);
    const leafW = (innerW - gap) * 0.5;
    ctx.strokeRect(innerX, transomY + 22, leafW, H * 0.66);
    ctx.strokeRect(innerX + leafW + gap, transomY + 22, leafW, H * 0.66);
  } else {
    ctx.strokeRect(innerX, transomY + 22, innerW, H * 0.68);
    // Subtle corner diamond/tick accents
    ctx.strokeStyle = 'rgba(244, 224, 180, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(innerX + 8, transomY + 30, innerW - 16, H * 0.68 - 16);
  }
  ctx.restore();
  return { innerX, innerW, cx: x0 + bw * 0.5, transomY };
}

function drawRule(ctx, cx, y, halfW, color = 'rgba(236, 200, 126, 0.88)', width = 3) {
  ctx.save();
  ctx.strokeStyle = 'rgba(14, 10, 8, 0.92)';
  ctx.lineWidth = width + 3;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, y);
  ctx.lineTo(cx + halfW, y);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(cx - halfW, y);
  ctx.lineTo(cx + halfW, y);
  ctx.stroke();
  ctx.restore();
}

// === SIGN ARTWORK PAINTERS (100% matched to May/Mar 2026 Google Street View) ===

function paintTheTapFascia(ctx, W, H) {
  // High-DPI (2048x384) dimensional white channel letters "THE  [red beer tap handle]  TAP"
  ctx.clearRect(0, 0, W, H);
  const s = W / 1024;
  ctx.save();
  ctx.shadowColor = 'rgba(8, 7, 6, 0.90)';
  ctx.shadowBlur = 10 * s;
  ctx.shadowOffsetX = 4 * s;
  ctx.shadowOffsetY = 6 * s;
  drawVinylText(ctx, 'THE', W * 0.30, H * 0.55, 118 * s, '#fbf9f4', 'system-ui, -apple-system, sans-serif', '900', W * 0.34, 0.08);
  drawVinylText(ctx, 'TAP', W * 0.70, H * 0.55, 118 * s, '#fbf9f4', 'system-ui, -apple-system, sans-serif', '900', W * 0.34, 0.08);
  drawTapHandleIcon(ctx, W * 0.50, H * 0.50, H * 0.88, true);
  ctx.restore();
}

function paintTheTapStateWestWindows(ctx, W, H) {
  // Exact 4-bay alignment for tapState west corner curtainWall(0.4, 9.8, 0.04, 3.16, 0.18, 4, 3, 2, 'pub')
  // Rendered at 2048x680 (1:1 square pixels, ~218 px/m) cleanly recessed behind 3D mullions & transom bar.
  ctx.clearRect(0, 0, W, H);
  const bw = W / 4;
  const sans = 'system-ui, -apple-system, "Arial Narrow", sans-serif';
  const serif = 'Georgia, "Times New Roman", serif';
  const ivory = '#fbf6ec';
  const gold = '#f0c66c';
  const cream = '#efe0be';

  // Bay 0: DRINK GOOD BEER hero vinyl bay
  {
    const { cx, innerW, transomY } = drawTapBayFrame(ctx, 0, bw, H);
    drawVinylText(ctx, 'CRAFT BEER BAR', cx, transomY * 0.52, 30, gold, sans, '800', innerW - 20);
    drawVinylText(ctx, 'DRINK', cx, H * 0.355, 76, ivory, sans, '900', innerW - 34);
    drawVinylText(ctx, 'GOOD', cx, H * 0.475, 76, gold, sans, '900', innerW - 34);
    drawVinylText(ctx, 'BEER', cx, H * 0.595, 76, ivory, sans, '900', innerW - 34);
    drawRule(ctx, cx, H * 0.672, innerW * 0.34);
    drawVinylText(ctx, 'THE TAP BREWERY', cx, H * 0.732, 27, cream, sans, '800', innerW - 32);
    drawVinylText(ctx, 'LOCAL · REGIONAL · IMPORT', cx, H * 0.790, 22, ivory, sans, '700', innerW - 32);
    drawVinylText(ctx, 'EST. 2012  ·  INDIANA', cx, H * 0.852, 22, gold, serif, '700', innerW - 32);
  }

  // Bay 1: 90+ BEERS ON TAP + rotating drafts
  {
    const { cx, innerW, transomY } = drawTapBayFrame(ctx, bw, bw, H);
    drawVinylText(ctx, 'WEST LAFAYETTE', cx, transomY * 0.52, 30, gold, sans, '800', innerW - 20);
    drawVinylText(ctx, '90+', cx, H * 0.370, 98, gold, sans, '900', innerW - 30);
    drawVinylText(ctx, 'BEERS ON TAP', cx, H * 0.492, 42, ivory, sans, '900', innerW - 30);
    drawRule(ctx, cx, H * 0.556, innerW * 0.36);
    drawVinylText(ctx, '400+ BOTTLES & CANS', cx, H * 0.618, 28, cream, sans, '800', innerW - 30);
    drawVinylText(ctx, 'ROTATING CRAFT DRAFTS', cx, H * 0.680, 24, ivory, sans, '700', innerW - 30);
    drawVinylText(ctx, 'HOUSE-BREWED ALES & LAGERS', cx, H * 0.738, 22, ivory, sans, '700', innerW - 30);
    drawRule(ctx, cx, H * 0.790, innerW * 0.26, 'rgba(224, 62, 66, 0.90)', 3);
    drawVinylText(ctx, 'FLIGHTS · PINTS · GROWLERS', cx, H * 0.848, 22, gold, sans, '800', innerW - 30);
  }

  // Bay 2: THE [red tap] TAP + Scratch Kitchen & Weekly Events
  {
    const { cx, innerW, transomY } = drawTapBayFrame(ctx, bw * 2, bw, H);
    drawVinylText(ctx, 'SCRATCH KITCHEN', cx, transomY * 0.52, 30, gold, sans, '800', innerW - 20);
    drawVinylText(ctx, 'THE', cx - innerW * 0.25, H * 0.385, 64, ivory, sans, '900', innerW * 0.36);
    drawTapHandleIcon(ctx, cx, H * 0.380, 128, true);
    drawVinylText(ctx, 'TAP', cx + innerW * 0.25, H * 0.385, 64, ivory, sans, '900', innerW * 0.36);
    drawVinylText(ctx, 'BEER BAR & KITCHEN', cx, H * 0.510, 30, gold, sans, '800', innerW - 30);
    drawRule(ctx, cx, H * 0.566, innerW * 0.38);
    drawVinylText(ctx, 'BURGERS · ARTISAN PIZZA', cx, H * 0.628, 26, ivory, sans, '800', innerW - 30);
    drawVinylText(ctx, 'TAP FRIES · WINGS · PRETZELS', cx, H * 0.688, 23, cream, sans, '700', innerW - 30);
    drawVinylText(ctx, 'LIVE MUSIC · TRIVIA · SPORTS', cx, H * 0.752, 24, gold, sans, '800', innerW - 30);
    drawVinylText(ctx, 'PATIO BAR & DINING', cx, H * 0.842, 23, ivory, serif, '700', innerW - 30);
  }

  // Bay 3: Double Entry Doors + Transom "Suite 120" (strictly split around center door stile & chrome pulls!)
  {
    const { cx, innerX, innerW, transomY } = drawTapBayFrame(ctx, bw * 3, bw, H, { isDoor: true });
    drawVinylText(ctx, 'Suite 120', cx, transomY * 0.38, 42, ivory, serif, '700', innerW - 20);
    drawVinylText(ctx, '100 S. CHAUNCEY AVE', cx, transomY * 0.77, 22, gold, sans, '800', innerW - 20);
    const gap = Math.max(26, bw * 0.085);
    const leafW = (innerW - gap) * 0.5;
    const lx = innerX + leafW * 0.46;
    const rx = innerX + leafW + gap + leafW * 0.54;
    // Left door leaf (vertical rhythm leaves clean breathing room around chrome pull handle at y ~ 0.65*H)
    drawVinylText(ctx, 'THE TAP', lx, H * 0.330, 31, ivory, sans, '900', leafW - 22);
    drawTapHandleIcon(ctx, lx, H * 0.430, 68, true);
    drawVinylText(ctx, 'ALL AGES', lx, H * 0.538, 23, gold, sans, '800', leafW - 22);
    drawVinylText(ctx, '11AM – 8:30PM', lx, H * 0.585, 17, cream, sans, '700', leafW - 22);
    drawVinylText(ctx, '21+ ONLY', lx, H * 0.728, 25, '#ff6866', sans, '900', leafW - 22);
    drawVinylText(ctx, 'AFTER 8:30PM', lx, H * 0.776, 17, ivory, sans, '700', leafW - 22);
    drawVinylText(ctx, 'SUN–THU 11A–1A', lx, H * 0.842, 17, gold, sans, '800', leafW - 22);
    // Right door leaf
    drawVinylText(ctx, 'THE TAP', rx, H * 0.330, 31, ivory, sans, '900', leafW - 22);
    drawTapHandleIcon(ctx, rx, H * 0.430, 68, true);
    drawVinylText(ctx, 'CRAFT BEER', rx, H * 0.538, 22, gold, sans, '800', leafW - 22);
    drawVinylText(ctx, 'SCRATCH KITCHEN', rx, H * 0.585, 16, cream, sans, '700', leafW - 22);
    drawVinylText(ctx, 'FRI – SAT', rx, H * 0.728, 23, ivory, sans, '900', leafW - 22);
    drawVinylText(ctx, '11AM – 2AM', rx, H * 0.776, 19, gold, sans, '800', leafW - 22);
    drawVinylText(ctx, 'DRINK GOOD BEER', rx, H * 0.842, 16, cream, sans, '800', leafW - 22);
  }
}

function paintTheTapStateEastWindows(ctx, W, H) {
  // Exact 4-bay alignment for tapState east patio curtainWall(-9.6, -0.4, 0.04, 3.16, 0.18, 4, 1, 0, 'pub')
  // Rendered at 2048x694 (~222 px/m) so the entire W State St frontage reads as one cohesive Tap storefront.
  ctx.clearRect(0, 0, W, H);
  const bw = W / 4;
  const sans = 'system-ui, -apple-system, "Arial Narrow", sans-serif';
  const serif = 'Georgia, "Times New Roman", serif';
  const ivory = '#fbf6ec';
  const gold = '#f0c66c';
  const cream = '#efe0be';

  // Bay 0: CRAFT BEER / BREWERY
  {
    const { cx, innerW, transomY } = drawTapBayFrame(ctx, 0, bw, H);
    drawVinylText(ctx, 'THE TAP BREWERY', cx, transomY * 0.52, 27, gold, sans, '800', innerW - 36);
    drawVinylText(ctx, 'CRAFT', cx, H * 0.370, 72, ivory, sans, '900', innerW - 44);
    drawVinylText(ctx, 'BEER', cx, H * 0.495, 72, gold, sans, '900', innerW - 44);
    drawRule(ctx, cx, H * 0.576, innerW * 0.34);
    drawVinylText(ctx, '90+ ROTATING TAPS', cx, H * 0.642, 26, ivory, sans, '800', innerW - 44);
    drawVinylText(ctx, 'HOUSE-BREWED ALES', cx, H * 0.706, 23, cream, sans, '700', innerW - 44);
    drawVinylText(ctx, 'SMALL-BATCH LAGERS', cx, H * 0.768, 23, cream, sans, '700', innerW - 44);
    drawVinylText(ctx, '400+ BOTTLES & CANS', cx, H * 0.842, 22, gold, sans, '800', innerW - 44);
  }

  // Bay 1: East Side-Patio Double Doors (doorIdx = 1)
  {
    const { cx, innerX, innerW, transomY } = drawTapBayFrame(ctx, bw, bw, H, { isDoor: true });
    drawVinylText(ctx, 'PATIO DINING', cx, transomY * 0.52, 29, gold, sans, '800', innerW - 36);
    const gap = Math.max(26, bw * 0.085);
    const leafW = (innerW - gap) * 0.5;
    const lx = innerX + leafW * 0.46;
    const rx = innerX + leafW + gap + leafW * 0.54;
    drawVinylText(ctx, 'THE TAP', lx, H * 0.340, 31, ivory, sans, '900', leafW - 22);
    drawTapHandleIcon(ctx, lx, H * 0.455, 72, true);
    drawVinylText(ctx, 'OUTDOOR', lx, H * 0.568, 22, gold, sans, '800', leafW - 22);
    drawVinylText(ctx, 'PATIO BAR', lx, H * 0.742, 22, ivory, sans, '800', leafW - 22);
    drawVinylText(ctx, 'WEST LAFAYETTE', lx, H * 0.822, 16, cream, sans, '700', leafW - 22);

    drawVinylText(ctx, 'OPEN DAILY', rx, H * 0.340, 27, gold, sans, '900', leafW - 22);
    drawTapHandleIcon(ctx, rx, H * 0.455, 72, true);
    drawVinylText(ctx, '11:00 AM', rx, H * 0.568, 25, ivory, sans, '900', leafW - 22);
    drawVinylText(ctx, 'LATE NIGHT', rx, H * 0.742, 21, cream, sans, '700', leafW - 22);
    drawVinylText(ctx, 'DRINK GOOD BEER', rx, H * 0.822, 16, gold, sans, '800', leafW - 22);
  }

  // Bay 2: SCRATCH KITCHEN / PUB FARE
  {
    const { cx, innerW, transomY } = drawTapBayFrame(ctx, bw * 2, bw, H);
    drawVinylText(ctx, 'SCRATCH KITCHEN', cx, transomY * 0.52, 28, gold, sans, '800', innerW - 20);
    drawVinylText(ctx, 'FRESH', cx, H * 0.370, 68, ivory, sans, '900', innerW - 32);
    drawVinylText(ctx, 'PUB FARE', cx, H * 0.490, 60, gold, sans, '900', innerW - 32);
    drawRule(ctx, cx, H * 0.570, innerW * 0.36);
    drawVinylText(ctx, 'HAND-TOSSED PIZZA', cx, H * 0.635, 27, ivory, sans, '800', innerW - 30);
    drawVinylText(ctx, 'SIGNATURE BURGERS', cx, H * 0.698, 25, cream, sans, '700', innerW - 30);
    drawVinylText(ctx, 'TAP FRIES · WINGS · CURDS', cx, H * 0.760, 23, cream, sans, '700', innerW - 30);
    drawVinylText(ctx, 'PRETZELS & BEER CHEESE', cx, H * 0.840, 22, gold, sans, '800', innerW - 30);
  }

  // Bay 3: INDIANA LOCATIONS & SIGNATURE CREST
  {
    const { cx, innerW, transomY } = drawTapBayFrame(ctx, bw * 3, bw, H);
    drawVinylText(ctx, 'INDIANA CRAFT', cx, transomY * 0.52, 30, gold, sans, '800', innerW - 20);
    drawVinylText(ctx, 'BLOOMINGTON', cx, H * 0.350, 38, ivory, sans, '900', innerW - 32);
    drawVinylText(ctx, 'INDIANAPOLIS', cx, H * 0.435, 38, gold, sans, '900', innerW - 32);
    drawVinylText(ctx, 'WEST LAFAYETTE', cx, H * 0.520, 38, ivory, sans, '900', innerW - 32);
    drawRule(ctx, cx, H * 0.585, innerW * 0.34);
    drawTapHandleIcon(ctx, cx, H * 0.695, 96, true);
    drawVinylText(ctx, 'DRINK GOOD BEER', cx, H * 0.835, 28, gold, serif, '700', innerW - 30);
  }
}

function paintTheTapChaunceyWindows(ctx, W, H) {
  // Exact 4-bay alignment for tapChN curtainWall(-5.9, 5.7, 0.04, 3.16, 0.18, 4, -1, 1, 'pub')
  // Rendered at 2048x552 (1:1 square pixels, ~176 px/m) cleanly recessed inside mullions.
  ctx.clearRect(0, 0, W, H);
  const bw = W / 4;
  const sans = 'system-ui, -apple-system, "Arial Narrow", sans-serif';
  const serif = 'Georgia, "Times New Roman", serif';
  const ivory = '#fbf6ec';
  const gold = '#f0c66c';
  const cream = '#efe0be';

  // Bay 0 (North, nearest State St corner): 90+ BEERS ON TAP
  {
    const { cx, innerW, transomY } = drawTapBayFrame(ctx, 0, bw, H);
    drawVinylText(ctx, '100 S. CHAUNCEY AVE', cx, transomY * 0.52, 26, gold, sans, '800', innerW - 20);
    drawVinylText(ctx, '90+', cx, H * 0.375, 92, gold, sans, '900', innerW - 30);
    drawVinylText(ctx, 'BEERS ON TAP', cx, H * 0.505, 38, ivory, sans, '900', innerW - 30);
    drawRule(ctx, cx, H * 0.574, innerW * 0.36);
    drawVinylText(ctx, '400+ BOTTLES & CANS', cx, H * 0.642, 26, cream, sans, '800', innerW - 30);
    drawVinylText(ctx, 'CRAFT · LOCAL · IMPORT', cx, H * 0.720, 23, ivory, sans, '700', innerW - 30);
    drawVinylText(ctx, 'THE TAP BREWERY', cx, H * 0.818, 24, gold, serif, '700', innerW - 30);
  }

  // Bay 1: THE [red tap] TAP Crest
  {
    const { cx, innerW, transomY } = drawTapBayFrame(ctx, bw, bw, H);
    drawVinylText(ctx, 'EST. 2012', cx, transomY * 0.52, 28, gold, serif, '700', innerW - 20);
    drawVinylText(ctx, 'THE', cx - innerW * 0.25, H * 0.415, 62, ivory, sans, '900', innerW * 0.36);
    drawTapHandleIcon(ctx, cx, H * 0.410, 122, true);
    drawVinylText(ctx, 'TAP', cx + innerW * 0.25, H * 0.415, 62, ivory, sans, '900', innerW * 0.36);
    drawRule(ctx, cx, H * 0.558, innerW * 0.38);
    drawVinylText(ctx, 'CRAFT BEER BAR', cx, H * 0.630, 32, gold, sans, '900', innerW - 30);
    drawVinylText(ctx, 'WEST LAFAYETTE, IN', cx, H * 0.712, 24, cream, sans, '700', innerW - 30);
    drawVinylText(ctx, 'DRINK GOOD BEER', cx, H * 0.818, 28, ivory, sans, '900', innerW - 30);
  }

  // Bay 2: SCRATCH KITCHEN
  {
    const { cx, innerW, transomY } = drawTapBayFrame(ctx, bw * 2, bw, H);
    drawVinylText(ctx, 'SCRATCH KITCHEN', cx, transomY * 0.52, 28, gold, sans, '800', innerW - 20);
    drawVinylText(ctx, 'BURGERS', cx, H * 0.365, 56, ivory, sans, '900', innerW - 32);
    drawVinylText(ctx, 'PIZZA · WINGS', cx, H * 0.480, 44, gold, sans, '900', innerW - 32);
    drawRule(ctx, cx, H * 0.558, innerW * 0.36);
    drawVinylText(ctx, 'TAP FRIES · CHEESE CURDS', cx, H * 0.630, 24, ivory, sans, '800', innerW - 30);
    drawVinylText(ctx, 'GIANT PRETZELS · BEER CHEESE', cx, H * 0.710, 21, cream, sans, '700', innerW - 30);
    drawVinylText(ctx, 'LATE NIGHT KITCHEN', cx, H * 0.818, 24, gold, sans, '800', innerW - 30);
  }

  // Bay 3: LIVE MUSIC · TRIVIA · SPORTS
  {
    const { cx, innerW, transomY } = drawTapBayFrame(ctx, bw * 3, bw, H);
    drawVinylText(ctx, 'WEEKLY EVENTS', cx, transomY * 0.52, 28, gold, sans, '800', innerW - 20);
    drawVinylText(ctx, 'LIVE MUSIC', cx, H * 0.358, 48, ivory, sans, '900', innerW - 32);
    drawVinylText(ctx, 'TRIVIA · SPORTS', cx, H * 0.472, 40, gold, sans, '900', innerW - 32);
    drawRule(ctx, cx, H * 0.552, innerW * 0.36);
    drawVinylText(ctx, 'PATIO SEATING', cx, H * 0.625, 28, ivory, sans, '800', innerW - 30);
    drawVinylText(ctx, 'ALL AGES UNTIL 8:30PM', cx, H * 0.706, 22, cream, sans, '700', innerW - 30);
    drawVinylText(ctx, 'SUN–THU 11A–1A · FRI–SAT 2A', cx, H * 0.818, 20, gold, sans, '800', innerW - 28);
  }
}

function paintTheTapFoodMurals(ctx, W, H) {
  // Exact 4-bay backlit pub-food window murals aligned cleanly inside tapChS curtainWall(-7.6, 2.8, 0.84, 3.22, 0.18, 4, -1, 0, 'pub')
  ctx.clearRect(0, 0, W, H);
  const panels = [
    ['#8f4225', '#f2b84b', 'SCRATCH', 'CRAFT BURGERS', 'FRESH GROUND BEEF · BRIOCHE'],
    ['#7d2d22', '#ffd27a', 'HAND-TOSSED', 'ARTISAN PIZZA', 'STONE-BAKED · CRAFT TOPPINGS'],
    ['#6e341e', '#f5a94c', 'HOUSE SAUCES', 'TAP WINGS', 'TAP FRIES · BEER CHEESE'],
    ['#4f3422', '#f7d176', 'THE TAP BREWERY', '90+ ON TAP', 'ROTATING CRAFT DRAFTS'],
  ];
  const pw = W / 4;
  const sans = 'system-ui, -apple-system, "Arial Narrow", sans-serif';
  for (let i = 0; i < 4; i++) {
    const x0 = i * pw + 14;
    const iw = pw - 28;
    const cx = x0 + iw * 0.5;
    const g = ctx.createLinearGradient(x0, 14, x0, H - 14);
    g.addColorStop(0, panels[i][0]);
    g.addColorStop(1, '#20140f');
    ctx.fillStyle = g;
    ctx.fillRect(x0, 14, iw, H - 28);
    ctx.strokeStyle = 'rgba(240, 198, 108, 0.72)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0 + 10, 24, iw - 20, H - 48);
    // Transom eyebrow above transom bar (~0.22 * H)
    drawVinylText(ctx, panels[i][2], cx, H * 0.12, 26, '#f6d27a', sans, '800', iw - 30);
    // Warm circular dish/emblem plate
    ctx.fillStyle = panels[i][1];
    ctx.beginPath();
    ctx.arc(cx, H * 0.47, H * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c1e12';
    ctx.beginPath();
    ctx.arc(cx, H * 0.47, H * 0.145, 0, Math.PI * 2);
    ctx.fill();
    if (i === 3) {
      drawTapHandleIcon(ctx, cx, H * 0.47, H * 0.24, true);
    } else {
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, H * 0.47, H * 0.11, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawVinylText(ctx, panels[i][3], cx, H * 0.76, 34, '#fff4dc', sans, '900', iw - 34);
    drawVinylText(ctx, panels[i][4], cx, H * 0.87, 20, '#f0c66c', sans, '700', iw - 34);
  }
}

function paintYgfFascia(ctx, W, H) {
  // Street View verified: green-and-white dimensional calligraphy "杨国福 麻辣烫 / MALATANG" + circular green logo on right
  ctx.clearRect(0, 0, W, H);
  // Crisp dark charcoal-green dimensional return/stroke so white & sage lettering pops against buff brick in daylight
  ctx.shadowColor = 'rgba(12,24,14,0.82)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 4;
  ctx.lineJoin = 'round';
  ctx.font = '900 112px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#1b4726';
  ctx.lineWidth = 10;
  ctx.strokeText('楊國福', 268, H * 0.54);
  drawText(ctx, '楊國福', 268, H * 0.54, 112, '#f6fbf2', 'Georgia, serif', '900');
  ctx.font = '800 58px Georgia, serif';
  ctx.strokeStyle = '#1b4726';
  ctx.lineWidth = 7;
  ctx.strokeText('麻辣烫', 562, H * 0.36);
  drawText(ctx, '麻辣烫', 562, H * 0.36, 58, '#dff2d3', 'Georgia, serif', '800');
  ctx.font = '900 38px system-ui, sans-serif';
  ctx.strokeStyle = '#1b4726';
  ctx.lineWidth = 7;
  ctx.strokeText('YGF MALATANG', 562, H * 0.74);
  drawText(ctx, 'YGF MALATANG', 562, H * 0.74, 38, '#f6fbf2', 'system-ui, sans-serif', '900');
  // Circular green YGF medallion logo on the right
  ctx.fillStyle = '#edf6e6';
  ctx.beginPath();
  ctx.arc(822, H * 0.52, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2d7a3c';
  ctx.lineWidth = 10;
  ctx.stroke();
  drawText(ctx, '杨', 822, H * 0.54, 74, '#246632', 'Georgia, serif', '900');
  ctx.shadowBlur = 0;
}

function paintYgfWindowPosters(ctx, W, H) {
  // Street View verified: bright red/orange/yellow food-bowl window posters flanking Suite 110 door (bay 2 center ~0.63*W)
  ctx.clearRect(0, 0, W, H);
  drawText(ctx, '110', W * 0.63, H * 0.16, 36, '#f8f6f0', 'system-ui, sans-serif', '800');
  for (const px of [125, 295, 730, 890]) {
    ctx.fillStyle = '#f2d99d';
    ctx.fillRect(px - 62, 22, 124, 152);
    ctx.fillStyle = '#c43b28';
    ctx.fillRect(px - 56, 28, 112, 32);
    drawText(ctx, 'HOT POT', px, 44, 16, '#fff7dc', 'system-ui, sans-serif', '900');
    ctx.fillStyle = '#e8682c';
    ctx.beginPath();
    ctx.arc(px, 112, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8c854';
    ctx.beginPath();
    ctx.arc(px, 112, 28, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintCanesOval(ctx, W, H) {
  // Street View verified: iconic red/white/yellow Raising Cane's oval emblem
  ctx.clearRect(0, 0, W, H);
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  // Outer yellow-gold trim oval
  ctx.fillStyle = '#f2bf38';
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.5, 420, 84, 0, 0, Math.PI * 2);
  ctx.fill();
  // Crimson-red oval body
  ctx.fillStyle = '#b91c28';
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.5, 404, 74, 0, 0, Math.PI * 2);
  ctx.fill();
  // Inner white hairline
  ctx.strokeStyle = '#fff5e4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.5, 386, 62, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  drawText(ctx, 'Raising', W * 0.5, H * 0.24, 30, '#ffd45c', 'Georgia, serif', 'italic bold');
  drawText(ctx, "Cane's", W * 0.5, H * 0.56, 92, '#ffffff', 'Georgia, serif', 'italic 900');
  drawText(ctx, 'CHICKEN FINGERS', W * 0.5, H * 0.84, 22, '#ffdfa0', 'system-ui, sans-serif', '800');
}

function paintCanesNeonWindows(ctx, W, H) {
  ctx.clearRect(0, 0, W, H);
  // Warm illuminated "GOLDEN CRISPY", "OPEN", "TEXAS TOAST" interior neon decals
  for (const [cx, line1, line2, col] of [
    [W * 0.18, 'GOLDEN', 'CRISPY', '#ffd35a'],
    [W * 0.50, 'OPEN', 'CHICKEN FINGERS', '#ff6454'],
    [W * 0.82, 'TEXAS', 'TOAST', '#ffd35a'],
  ]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 5;
    ctx.strokeRect(cx - 110, 42, 220, 104);
    drawText(ctx, line1, cx, 78, 38, col, 'system-ui, sans-serif', '900');
    drawText(ctx, line2, cx, 120, 22, '#fff3d4', 'system-ui, sans-serif', '800');
  }
}

function paintRiseVerticalPier(ctx, W, H) {
  // Street View verified (step_186): vertical stacked dark-metal "R I S E" on east buff-brick pier (roll = -PI/2)
  ctx.clearRect(0, 0, W, H);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 4;
  const letters = ['R', 'I', 'S', 'E'];
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(145 + i * 244, H * 0.50);
    ctx.rotate(Math.PI / 2); // upright once plane is rolled -PI/2!
    drawText(ctx, letters[i], 0, 0, 154, '#23262a', 'system-ui, sans-serif', '900');
    ctx.restore();
  }
}

function paintRiseLobbyMedallion(ctx, W, H) {
  // Aspect-compensated for 1:1 plane mapped from 1024x192 atlas row
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.scale(W / H, 1);
  ctx.fillStyle = '#252629';
  ctx.beginPath();
  ctx.arc(0, 0, 80, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#dfc06e';
  ctx.lineWidth = 8;
  ctx.stroke();
  drawText(ctx, 'R', 0, 4, 96, '#f6e1a2', 'Georgia, serif', '900');
  ctx.restore();
}

// === HUB ON CAMPUS SIGN PAINTERS ===

function paintHubLeasingWrap(ctx, W, H) {
  // Street View verified (step_188): colorful lifestyle photo panels + bright green double doors w/ white H shields + LEASE NOW
  ctx.fillStyle = '#202427';
  ctx.fillRect(0, 0, W, H);
  // Left lifestyle warm orange/teal panels
  ctx.fillStyle = '#d96e30';
  ctx.fillRect(16, 16, 175, H - 32);
  drawText(ctx, 'MADE FOR', 104, 62, 24, '#fff4e0', 'system-ui, sans-serif', '900');
  drawText(ctx, 'HOW YOU', 104, 96, 24, '#fff4e0', 'system-ui, sans-serif', '900');
  drawText(ctx, 'WORK & LIVE', 104, 130, 22, '#ffe6b8', 'system-ui, sans-serif', '800');
  ctx.fillStyle = '#2c6f78';
  ctx.fillRect(204, 16, 150, H - 32);
  // Center bright green Hub double doors with hexagonal white H logos
  ctx.fillStyle = '#339c57';
  ctx.fillRect(376, 10, 108, H - 14);
  ctx.fillRect(492, 10, 108, H - 14);
  for (const dx of [430, 546]) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(dx - 24, H * 0.36, 48, 52);
    drawText(ctx, 'H', dx, H * 0.50, 34, '#ffffff', 'system-ui, sans-serif', '900');
  }
  // Right warm amber & "LEASE NOW / RETAIL" graphic panels
  ctx.fillStyle = '#c85c28';
  ctx.fillRect(622, 16, 155, H - 32);
  ctx.fillStyle = '#e4eadc';
  ctx.fillRect(792, 16, 216, H - 32);
  ctx.fillStyle = '#2d8c4e';
  ctx.fillRect(800, 24, 200, 56);
  drawText(ctx, 'LEASE NOW', 900, 52, 26, '#ffffff', 'system-ui, sans-serif', '900');
  drawText(ctx, 'RETAIL SPACE', 900, 114, 24, '#243028', 'system-ui, sans-serif', '900');
  drawText(ctx, 'FOR LEASE', 900, 146, 22, '#3a5442', 'system-ui, sans-serif', '800');
}

function paintBibibopHeader(ctx, W, H) {
  // Street View verified (step_188 & step_190): bright tangerine-orange illuminated sign box + white bowl circle + BIBIBOP asian grill
  ctx.fillStyle = '#ea5520';
  ctx.fillRect(10, 14, W - 20, H - 28);
  ctx.strokeStyle = '#ff8752';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 18, W - 28, H - 36);
  // White circular bowl logo on left
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(124, H * 0.5, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(124, H * 0.5, 36, Math.PI * 0.15, Math.PI * 0.95);
  ctx.fill();
  drawText(ctx, 'BIBIBOP', 488, H * 0.50, 112, '#ffffff', 'system-ui, sans-serif', '900');
  drawText(ctx, 'asian grill', 844, H * 0.62, 46, '#fff1e6', 'system-ui, sans-serif', '600');
}

function paintBibibopBlade(ctx, W, H) {
  // Vertical tangerine-orange column blade banner (mapped onto vertical blade plane)
  ctx.fillStyle = '#e54f1c';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, W - 24, H - 24);
  drawText(ctx, 'BIBIBOP  ·  ASIAN GRILL', W * 0.5, H * 0.52, 68, '#ffffff', 'system-ui, sans-serif', '900');
}

function paintAuntieCinnabonCarvel(ctx, W, H) {
  // Street View verified (step_190): Auntie Anne's (orange pretzel + white text) | CINNABON (teal oval) | CARVEL (red bold + cone)
  ctx.clearRect(0, 0, W, H);
  // 1) Auntie Anne's (left)
  ctx.strokeStyle = '#f59222';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(92, H * 0.52, 34, 0, Math.PI * 2);
  ctx.stroke();
  drawText(ctx, 'Auntie', 228, H * 0.36, 48, '#ffffff', 'Georgia, serif', 'bold');
  drawText(ctx, "Anne's", 228, H * 0.72, 48, '#ffffff', 'Georgia, serif', 'bold');
  // 2) CINNABON (center teal badge)
  ctx.fillStyle = '#1f5e7a';
  ctx.beginPath();
  ctx.ellipse(542, H * 0.52, 175, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8ad3ec';
  ctx.lineWidth = 6;
  ctx.stroke();
  drawText(ctx, 'CINNABON', 542, H * 0.54, 48, '#ffffff', 'Georgia, serif', '900');
  // 3) CARVEL (right red wordmark + soft-serve icon)
  drawText(ctx, 'CARVEL', 840, H * 0.54, 58, '#e83834', 'system-ui, sans-serif', '900');
  ctx.fillStyle = '#f7e7c8';
  ctx.beginPath();
  ctx.arc(978, H * 0.42, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d48b3c';
  ctx.beginPath();
  ctx.moveTo(966, H * 0.50);
  ctx.lineTo(990, H * 0.50);
  ctx.lineTo(978, H * 0.80);
  ctx.closePath();
  ctx.fill();
}

function paintPizzaUncommonFascia(ctx, W, H) {
  // Street View verified (step_190 & step_195): crisp tall white condensed channel letters "PIZZA UNCOMMON"
  ctx.clearRect(0, 0, W, H);
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  drawText(ctx, 'PIZZA UNCOMMON', W * 0.5, H * 0.54, 96, '#f8f8f5', 'system-ui, sans-serif', '800', W - 40);
  ctx.shadowBlur = 0;
}

function paintPizzaUncommonWindow(ctx, W, H) {
  // Surfing pizza-slice circular neon badge + Suite 120 + OPEN neon (aspect-compensated for 3.6x1.35 plane)
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W * 0.5, H * 0.52);
  ctx.scale(2.0, 1);
  ctx.fillStyle = '#1b2630';
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#62d4ff';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.fillStyle = '#f2b838';
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(44, 42);
  ctx.lineTo(-44, 42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c83426';
  for (const [ox, oy] of [[0, -10], [-15, 18], [16, 16]]) {
    ctx.beginPath();
    ctx.arc(ox, oy, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawText(ctx, '120', W * 0.16, H * 0.22, 38, '#ffffff', 'system-ui, sans-serif', '800');
  drawText(ctx, 'OPEN', W * 0.84, H * 0.50, 46, '#8de8ff', 'system-ui, sans-serif', '900');
}

function paintTheVillaFascia(ctx, W, H) {
  // Street View verified (step_195): bright lime-green "THE VILLA" with stylized palm tree above "T"
  ctx.clearRect(0, 0, W, H);
  ctx.shadowColor = 'rgba(0,0,0,0.72)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  // Palm tree fronds arching above the T
  ctx.strokeStyle = '#8ee654';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (const [ex, ey] of [[126, 26], [164, 18], [234, 22], [268, 38]]) {
    ctx.beginPath();
    ctx.moveTo(196, 56);
    ctx.quadraticCurveTo((196 + ex) * 0.5, 16, ex, ey);
    ctx.stroke();
  }
  drawText(ctx, 'THE VILLA', W * 0.54, H * 0.60, 114, '#88e34e', 'system-ui, sans-serif', '900');
  ctx.shadowBlur = 0;
}

function paintTheVillaNeon(ctx, W, H) {
  // Street View verified (step_195): blue Corona neon + red CONVENIENCE STORE neon + Suite 110
  ctx.clearRect(0, 0, W, H);
  drawText(ctx, '110', W * 0.55, H * 0.18, 34, '#ffffff', 'system-ui, sans-serif', '800');
  ctx.shadowColor = '#2898ff';
  ctx.shadowBlur = 12;
  drawText(ctx, 'Corona', W * 0.22, H * 0.52, 54, '#5ec2ff', 'Georgia, serif', 'italic 900');
  ctx.shadowColor = '#ff3842';
  ctx.shadowBlur = 10;
  drawText(ctx, 'CONVENIENCE STORE', W * 0.72, H * 0.56, 36, '#ff6a64', 'system-ui, sans-serif', '900');
  ctx.shadowBlur = 0;
}

function paintHubSalisburyMural(ctx, W, H) {
  // Street View verified (step_197): vibrant blue, orange, and yellow geometric mural panels + 111 HUB lobby
  ctx.fillStyle = '#256fa8';
  ctx.fillRect(0, 0, W, H);
  // Bold angular orange & yellow geometric shards
  ctx.fillStyle = '#ea7b28';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(240, 0);
  ctx.lineTo(460, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c63b';
  ctx.beginPath();
  ctx.moveTo(280, 0);
  ctx.lineTo(560, 0);
  ctx.lineTo(420, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3398c4';
  ctx.beginPath();
  ctx.moveTo(520, H);
  ctx.lineTo(740, 0);
  ctx.lineTo(940, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e85d38';
  ctx.beginPath();
  ctx.moveTo(760, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

function paintHubLobby111(ctx, W, H) {
  ctx.clearRect(0, 0, W, H);
  drawText(ctx, '111', W * 0.30, H * 0.44, 72, '#ffffff', 'system-ui, sans-serif', '800');
  ctx.strokeStyle = '#62d17a';
  ctx.lineWidth = 6;
  ctx.strokeRect(W * 0.56, H * 0.18, 220, 118);
  drawText(ctx, 'HUB', W * 0.56 + 110, H * 0.50, 66, '#ffffff', 'system-ui, sans-serif', '900');
}

function paintGreenPBlade(ctx, W, H) {
  ctx.fillStyle = '#2c7e47';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.scale(W / H, 1);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(-76, -76, 152, 152);
  drawText(ctx, 'P', 0, 5, 118, '#ffffff', 'system-ui, sans-serif', '900');
  ctx.restore();
}

// === RISE ON CHAUNCEY 1ST-FLOOR RETAIL PODIUM ===

function buildRisePodium(kit, world) {
  const yDeck = -10.55; // Level ground-floor retail slab clearing all NW/Chauncey/YGF terrain
  const buffBrick = '#c0b19e';
  const taupeFascia = '#afa192';
  const darkMetal = '#222529';
  const concrete = '#c4bfb6';
  const copingStone = '#d4cfc6';
  const woodBench = '#594232';

  // Define all 5 RISE retail wall frames up front so terrace & podium slabs align to the millimeter
  const tapState = kit.wallFrame([585.15, 616.52], [606.25, 619.15], yDeck);
  const tapChN = kit.wallFrame([581.25, 628.92], [585.15, 616.52], yDeck);
  const tapChS = kit.wallFrame([575.65, 646.42], [581.25, 628.92], yDeck);
  const bridge = kit.wallFrame([606.1, 620.6], [623.6, 630.2], yDeck);
  const caneEast = kit.wallFrame([623.6, 630.2], [630.6, 634.9], yDeck);

  const xz = (p) => [p[0], p[2]];

  // 1) Elevated concrete terrace slab wrapping The Tap Chauncey Ave & W State St corner (trimmed cleanly behind W State St sidewalk!)
  kit.slab([
    xz(tapChS.pt(tapChS.len * 0.5 + 0.1, 0, 3.55)),
    xz(tapChN.pt(tapChN.len * 0.5, 0, 3.45)),
    xz(tapChN.pt(-tapChN.len * 0.5, 0, 3.45)),
    [582.1, 612.2],
    xz(tapState.pt(tapState.len * 0.5, 0, 4.35)),
    xz(tapState.pt(-0.6, 0, 4.35)),
    xz(tapState.pt(-1.0, 0, 3.65)),
    xz(tapState.pt(-tapState.len * 0.5 - 0.15, 0, 3.65)),
    xz(tapState.pt(-tapState.len * 0.5 - 0.15, 0, -0.35)),
    xz(tapState.pt(tapState.len * 0.5, 0, -0.35)),
    xz(tapChN.pt(tapChN.len * 0.5, 0, -0.35)),
    xz(tapChS.pt(tapChS.len * 0.5 + 0.1, 0, -0.35)),
  ], yDeck - 3.6, 3.6, concrete, 4);

  // 1a) Upper courtyard bridge landing slab (trimmed cleanly to d = 1.55 m so BOTH YGF Malatang & Raising Cane's staircases descend in full view clear of the sidewalk!)
  const bHalf = bridge.len * 0.5;
  kit.slab([
    xz(bridge.pt(bHalf + 0.25, 0, 1.55)),
    xz(bridge.pt(-bHalf - 0.05, 0, 1.55)),
    xz(bridge.pt(-bHalf - 0.05, 0, -0.40)),
    xz(bridge.pt(bHalf + 0.25, 0, -0.40)),
  ], yDeck - 3.6, 3.6, concrete, 4);
  bridge.box(0.10, -0.03, 1.52, bridge.len + 0.3, 0.10, 0.22, copingStone, 4); // crisp landing edge coping

  // 1b) Solid 1st-floor buff-brick podium volume sealing the flush Chauncey/State street wall cleanly around Rise's indented upper tower bays (pt[1..12])
  kit.slab([
    [581.25, 628.92], [585.15, 616.52], [606.25, 619.15],
    [605.8, 622.6], [587.2, 621.4], [583.4, 629.6],
  ], yDeck - 3.6, 8.36, buffBrick, 1);
  kit.slab([
    [581.20, 628.95], [585.10, 616.46], [606.30, 619.10],
    [605.8, 622.6], [587.2, 621.4], [583.4, 629.6],
  ], yDeck + 4.76, 0.16, darkMetal, 2);

  // 2) 1-Story Buff-Brick Courtyard Bridge spanning between Rise's west & east tower wings (front edge pulled cleanly behind bridge wall at d = -0.04!)
  kit.slab([
    xz(bridge.pt(bHalf + 0.35, 0, -0.04)),
    xz(bridge.pt(-bHalf - 0.35, 0, -0.04)),
    [617.0, 643.5], [599.2, 634.0],
  ], yDeck - 3.8, 8.75, buffBrick, 1);
  // Dark charcoal coping & clear glass rooftop terrace railing atop the courtyard bridge (step_184)
  bridge.box(0, 4.92, 0.16, bridge.len + 0.5, 0.24, 0.36, darkMetal, 2);
  bridge.box(0, 5.56, 0.22, bridge.len, 1.02, 0.06, '#6e8896', 6); // rooftop glass balustrade
  bridge.box(0, 6.08, 0.22, bridge.len + 0.1, 0.07, 0.10, '#cfd5db', 0); // stainless top rail
  for (let i = -4; i <= 4; i++) {
    bridge.box(i * 2.1, 5.56, 0.22, 0.07, 1.05, 0.09, '#34383d', 0);
  }

  // 3) THE TAP — W State St Frontage (flush podium line clearing protruding Rise tower bay pt[11] at 600.4, 618.6)
  // Warm taupe/buff brick 1st-floor podium fascia wrapping the west tower base (front face +0.14, cleanly behind curtain wall +0.18!)
  tapState.box(0, 2.38, -0.02, tapState.len + 0.4, 4.76, 0.32, buffBrick, 1);
  tapState.box(5.0, 4.02, 0.18, 10.8, 1.48, 0.30, taupeFascia, 1); // proud Tap corner fascia band
  tapState.box(0.1, 3.24, 0.24, 20.6, 0.14, 0.36, darkMetal, 2);   // continuous crisp dark soffit fascia across both Tap bays
  // Curtain wall across both the corner Tap bar & east Tap side-patio dining bay (warm pub interior glass)
  tapState.curtainWall(-9.6, -0.4, 0.04, 3.16, 0.18, 4, 1, 0, 'pub'); // east Tap bay under dark brick tower
  tapState.curtainWall(0.4, 9.8, 0.04, 3.16, 0.18, 4, 3, 2, 'pub');   // west Tap corner bar & angled entry
  // Iconic "THE [red tap] TAP" channel-letter fascia sign facing W State St
  tapState.sign(5.2, 4.02, 0.38, 6.4, 1.18, paintTheTapFascia, 0, { texW: 2048, texH: 384 });
  // High-DPI bay-aligned window vinyl graphics recessed cleanly at d=0.255 (behind 3D mullions at d=0.34, proud of glass at d=0.24)
  tapState.sign(-5.0, 1.60, 0.255, 9.2, 3.12, paintTheTapStateEastWindows, 0, { texW: 2048, texH: 694 });
  tapState.sign(5.1, 1.60, 0.255, 9.4, 3.12, paintTheTapStateWestWindows, 0, { texW: 2048, texH: 680 });

  // Signature Black Steel Corner Pergola over The Tap's State St patio (step_156 & step_174)
  const pOut = 3.15, pTop = 3.38;
  tapState.box(5.2, pTop, pOut, 10.2, 0.16, 0.16, darkMetal, 0);        // front perimeter beam
  tapState.box(10.2, pTop, pOut * 0.5, 0.16, 0.16, pOut, darkMetal, 0); // west return beam
  tapState.box(0.2, pTop, pOut * 0.5, 0.16, 0.16, pOut, darkMetal, 0);  // east return beam
  for (const pu of [0.3, 5.2, 10.15]) {
    tapState.box(pu, pTop * 0.5, pOut, 0.14, pTop, 0.14, darkMetal, 0); // slender steel corner posts
  }
  for (let ru = 1.3; ru <= 9.2; ru += 1.55) {
    tapState.box(ru, pTop + 0.02, pOut * 0.5, 0.08, 0.11, pOut, darkMetal, 0); // open pergola rafters
  }
  // Warm Edison string lights draped across the pergola & east side patio
  tapState.stringLights(0.4, pTop - 0.18, pOut - 0.1, 10.0, pTop - 0.18, pOut - 0.1, 9, 0.22);
  tapState.stringLights(0.4, pTop - 0.20, 1.60, 10.0, pTop - 0.20, 1.60, 8, 0.18);
  tapState.stringLights(-9.2, 3.05, 1.75, -0.4, 3.05, 1.75, 7, 0.18);

  // Long outdoor granite/concrete bar counter + black barstools + matte-black flower planter boxes (step_156)
  tapState.box(5.0, 0.52, pOut - 0.42, 6.8, 1.04, 0.52, '#282b2f', 0);
  tapState.box(5.0, 1.07, pOut - 0.42, 7.0, 0.07, 0.66, '#d2cdc4', 4); // light concrete bar top
  for (let su = 2.2; su <= 7.8; su += 0.92) {
    tapState.box(su, 0.72, pOut - 0.92, 0.34, 0.05, 0.34, '#1b1d20', 0); // barstool seat
    tapState.box(su, 0.36, pOut - 0.92, 0.06, 0.72, 0.06, '#1b1d20', 0); // stool post
  }
  // Row of matte-black steel rectangular flower planters with bright floral blooms in front of bar
  for (let fu = 1.4; fu <= 8.8; fu += 1.85) {
    tapState.box(fu, 0.44, pOut + 0.28, 1.62, 0.88, 0.44, '#1b1e22', 0);
    tapState.box(fu, 0.92, pOut + 0.28, 1.48, 0.22, 0.36, '#395c32', 0); // lush foliage
    tapState.box(fu - 0.38, 1.04, pOut + 0.30, 0.32, 0.14, 0.24, '#e64d68', 0); // pink/red blooms
    tapState.box(fu + 0.08, 1.05, pOut + 0.26, 0.30, 0.14, 0.22, '#f5d24c', 0); // yellow blooms
    tapState.box(fu + 0.46, 1.03, pOut + 0.30, 0.28, 0.13, 0.22, '#f8f2e8', 0); // white blooms
  }
  // Black picket fence, dining sets & lush shrubs fronting east Tap side patio + grounded retaining walls
  tapState.picketFence(-9.6, -0.2, 0.0, 2.35, 1.02);
  tapState.patioSet(-7.2, 0.0, 1.25);
  tapState.patioSet(-3.0, 0.0, 1.25);
  tapState.shrub(-7.2, 0.0, 2.95, 2.8, 0.82, 0.95, '#3a5d2e');
  tapState.shrub(-2.6, 0.0, 2.95, 2.6, 0.86, 0.95, '#446836');
  // Grounded concrete retaining walls along the trimmed Tap terrace edges (deeply anchored below sidewalk grade!)
  tapState.box(4.9, -1.02, 4.22, 11.2, 2.25, 0.36, concrete, 4);    // west Tap corner retaining curb
  tapState.box(4.8, 0.14, 4.22, 6.2, 0.09, 0.44, woodBench, 0);     // warm wood-slat bench ledge
  tapState.box(-5.6, -1.12, 3.55, 9.8, 2.35, 0.34, concrete, 4);    // east Tap patio retaining curb
  tapState.box(-5.6, 0.09, 3.55, 9.8, 0.08, 0.38, copingStone, 4);  // crisp coping cap
  // Black U-shaped bike racks along W State St sidewalk, accurately following sloped sidewalk elevation!
  for (let bu = -7.6; bu <= 7.2; bu += 2.4) {
    const tSlope = (9.0 - bu) / 18.0; // 0 at west (-11.28), 1 at east (-12.09)
    const vSidewalk = -0.73 - tSlope * 0.82;
    const rackD = bu < -0.5 ? 4.15 : 4.72;
    tapState.box(bu, vSidewalk + 0.36, rackD, 0.05, 0.72, 0.05, '#1d2024', 0);
    tapState.box(bu + 0.42, vSidewalk + 0.36, rackD, 0.05, 0.72, 0.05, '#1d2024', 0);
    tapState.box(bu + 0.21, vSidewalk + 0.72, rackD, 0.47, 0.05, 0.05, '#1d2024', 0);
  }

  // 4) THE TAP — S Chauncey Ave Frontage (collinear with pt[0]->pt[1]->pt[4]->pt[5] so Rise tower bay never clips through!)
  tapChN.box(0, 2.38, -0.02, tapChN.len + 0.4, 4.76, 0.32, buffBrick, 1);
  tapChN.box(-1.6, 4.02, 0.18, 9.8, 1.48, 0.30, taupeFascia, 1);
  tapChN.box(-1.6, 3.24, 0.24, 10.0, 0.14, 0.38, darkMetal, 2);
  tapChN.curtainWall(-5.9, 5.7, 0.04, 3.16, 0.18, 4, -1, 1, 'pub');
  tapChN.sign(-1.8, 4.02, 0.38, 5.8, 1.12, paintTheTapFascia, 0, { texW: 2048, texH: 384 });
  tapChN.sign(-0.1, 1.60, 0.255, 11.6, 3.12, paintTheTapChaunceyWindows, 0, { texW: 2048, texH: 552 });
  // Chauncey Ave fenced patio + retaining planter wall + wood tables & chairs + Edison string lights
  tapChN.picketFence(-6.1, 5.9, 0.0, 2.65, 1.04);
  tapChN.box(0.0, -0.75, 3.40, 13.0, 1.95, 0.50, concrete, 4);
  tapChN.box(0.0, 0.25, 3.40, 13.12, 0.08, 0.58, copingStone, 4);
  tapChN.box(-3.6, 0.30, 3.40, 4.4, 0.08, 0.54, woodBench, 0);
  tapChN.box(2.6, 0.22, 3.04, 6.2, 0.14, 0.62, '#3a2b1e', 0); // recessed cedar mulch trough
  tapChN.shrub(0.8, 0.18, 3.02, 2.6, 0.64, 0.68, '#34582d');
  tapChN.shrub(3.6, 0.18, 3.02, 2.9, 0.72, 0.70, '#416837');
  tapChN.patioSet(-3.0, 0.0, 1.42);
  tapChN.patioSet(2.2, 0.0, 1.42);
  for (const pu of [-5.9, 0.0, 5.7]) tapChN.box(pu, 1.62, 2.65, 0.09, 3.24, 0.09, darkMetal, 0);
  tapChN.stringLights(-5.9, 3.18, 2.65, 5.7, 3.18, 2.65, 9, 0.22);

  // South Chauncey Ave: 4 Tap back-dining bays (south of gold vertical strip) + RISE (R) residential lobby
  tapChS.box(0, 2.25, -0.02, tapChS.len + 0.3, 4.50, 0.30, buffBrick, 1);
  tapChS.box(0, 0.42, 0.16, tapChS.len, 0.84, 0.20, buffBrick, 1); // tan brick knee wall
  tapChS.curtainWall(-7.6, 2.8, 0.84, 3.22, 0.18, 4, -1, 0, 'pub'); // 4 back dining bays
  tapChS.sign(-2.4, 2.03, 0.255, 10.4, 2.38, paintTheTapFoodMurals, 0, { texW: 2048, texH: 468 }); // bay-aligned pizza/burger/wing murals
  tapChS.curtainWall(3.8, 8.2, 0.04, 3.22, 0.18, 2, 0, 2);         // RISE recessed residential lobby
  tapChS.sign(6.0, 3.86, 0.30, 1.15, 1.15, paintRiseLobbyMedallion);
  // Retaining planter wall & lush foundation greenery along S Chauncey Ave back-dining bays (stops clean before RISE lobby doors!)
  tapChS.box(0.0, -0.75, 3.50, tapChS.len, 1.80, 0.44, concrete, 4);
  tapChS.box(0.0, 0.18, 3.50, tapChS.len + 0.12, 0.08, 0.52, copingStone, 4);
  tapChS.box(-2.4, 0.10, 2.98, 10.4, 0.18, 0.72, '#3a2b1e', 0); // recessed mulch trough
  for (let su = -6.8; su <= 2.2; su += 2.25) {
    tapChS.shrub(su, 0.10, 2.98, 1.95, 0.58 + ((Math.abs(Math.round(su)) % 2) * 0.12), 0.68, su % 4 === 0 ? '#365a2e' : '#446b38');
  }

  // 4b) State Street Redevelopment / RISE on Chauncey Raised Architectural Concrete Planters & Lush Vegetation
  // Along the SE corner of W State St & S Chauncey Ave (wrapping street tree [579.8, 606.9]) and running south along S Chauncey Ave east curb.
  // Coordinates use exact S Chauncey Ave centerline (574.6, 598.9) -> (565.9, 624.3): +s = South, +e = East (curb at e=4.4, sidewalk at e=8.6..10.4).
  {
    const chOx = 574.6, chOz = 598.9;
    const chTx = -0.32403, chTz = 0.94605; // unit South along S Chauncey Ave
    const chEx = 0.94605, chEz = 0.32403;  // unit East toward RISE / The Tap
    const chYaw = Math.atan2(chEx, chEz);  // local +X = South (length), local +Z = East (width)
    const chPt = (s, e) => [chOx + chTx * s + chEx * e, chOz + chTz * s + chEz * e];
    const chBox = (lenS, h, widE, s, y, e, color, finish = 4, dYaw = 0, pitch = 0) => {
      const [px, pz] = chPt(s, e);
      kit.box(lenS, h, widE, px, y, pz, color, finish, chYaw + dYaw, pitch);
    };
    const grassBlades = (s, yBase, e, seed) => {
      // Feathery Karl Foerster ornamental grass clump (4 crossed slender angled blades + golden-green seed plumes)
      const bladeCols = ['#4f7039', '#618244', '#7b8d4e', '#9c955b'];
      for (let i = 0; i < 4; i++) {
        const ang = (i * 0.785) + seed * 0.37;
        const bh = 0.62 + ((seed + i) % 3) * 0.14;
        const tilt = 0.16 + ((i + seed) % 2) * 0.10;
        chBox(0.11, bh, 0.09, s + Math.cos(ang) * 0.12, yBase + bh * 0.46, e + Math.sin(ang) * 0.12, bladeCols[i], 0, ang, tilt);
      }
    };
    const shrubCluster = (s, yBase, e, lenS, h, widE, seed) => {
      const cols = ['#2f5228', '#3c6332', '#49733c', '#355a2d'];
      const [x0, z0] = chPt(s, e);
      const [x1, z1] = chPt(s + (seed % 2 ? 0.24 : -0.24), e + (seed % 2 ? -0.10 : 0.10));
      const [x2, z2] = chPt(s - (seed % 2 ? 0.22 : -0.22), e + (seed % 2 ? 0.09 : -0.09));
      kit.foliage(0.44, lenS * 1.05, h * 1.08, widE * 1.02, x0, yBase + h * 0.44, z0, cols[seed % cols.length], chYaw + seed * 0.7);
      kit.foliage(0.36, lenS * 0.84, h * 0.96, widE * 0.88, x1, yBase + h * 0.50, z1, cols[(seed + 1) % cols.length], chYaw - seed * 0.9);
      kit.foliage(0.30, lenS * 0.72, h * 0.86, widE * 0.76, x2, yBase + h * 0.40, z2, cols[(seed + 2) % cols.length], chYaw + seed * 1.3);
    };
    const addRaisedBed = (s0, s1, e0, e1, opts = {}) => {
      const len = s1 - s0, wid = e1 - e0;
      const sm = (s0 + s1) * 0.5, em = (e0 + e1) * 0.5;
      const [cx, cz] = chPt(sm, em);
      const ySurf = (world ? world.ground(cx, cz) : -10.85) + 0.285;
      const wallH = opts.wallH ?? 0.52;
      const fdnDepth = 0.55;
      const totalH = wallH + fdnDepth;
      const yWallMid = ySurf + wallH * 0.5 - fdnDepth * 0.5;
      const yCap = ySurf + wallH + 0.045;
      const yMulch = ySurf + wallH - 0.04;
      const wallT = 0.24;

      // Cast-in-place architectural concrete perimeter retaining walls (deeply grounded below sloped pavement!)
      chBox(len, totalH, wallT, sm, yWallMid, e0 + wallT * 0.5, concrete, 4);
      chBox(len, totalH, wallT, sm, yWallMid, e1 - wallT * 0.5, concrete, 4);
      chBox(wallT, totalH, wid - wallT * 2 + 0.02, s0 + wallT * 0.5, yWallMid, em, concrete, 4);
      chBox(wallT, totalH, wid - wallT * 2 + 0.02, s1 - wallT * 0.5, yWallMid, em, concrete, 4);

      // Overhanging beveled Indiana limestone / precast concrete coping seat-cap on all 4 sides
      const capT = 0.34, capH = 0.095;
      chBox(len + 0.14, capH, capT, sm, yCap, e0 + wallT * 0.5 - 0.02, copingStone, 4);
      chBox(len + 0.14, capH, capT, sm, yCap, e1 - wallT * 0.5 + 0.02, copingStone, 4);
      chBox(capT, capH, wid + 0.14, s0 + wallT * 0.5 - 0.02, yCap, em, copingStone, 4);
      chBox(capT, capH, wid + 0.14, s1 - wallT * 0.5 + 0.02, yCap, em, copingStone, 4);

      // Optional warm slatted hardwood bench ledge integrated onto the east sidewalk-facing wall
      if (opts.benchS) {
        const [bs0, bs1] = opts.benchS;
        chBox(bs1 - bs0, 0.075, 0.46, (bs0 + bs1) * 0.5, yCap + 0.08, e1 - 0.08, woodBench, 0);
      }

      // Recessed dark cedar mulch & planting soil bed
      chBox(len - wallT * 1.9, 0.26, wid - wallT * 1.9, sm, yMulch - 0.11, em, '#3a2a1e', 0);

      // Layered urban perennials: boxwood/spirea shrubs, Karl Foerster ornamental grasses & seasonal flower accents
      const treeAvoid = opts.treeSE || null;
      const step = 1.65;
      let idx = opts.seed || 1;
      for (let s = s0 + 0.88; s <= s1 - 0.82; s += step) {
        idx++;
        const eOffsets = wid > 2.5 ? [-0.68, 0.48] : [-0.28, 0.30];
        for (let k = 0; k < eOffsets.length; k++) {
          const pe = em + eOffsets[k];
          const ps = s + (k === 1 ? 0.52 : 0);
          if (ps > s1 - 0.65) continue;
          if (treeAvoid && Math.hypot(ps - treeAvoid[0], pe - treeAvoid[1]) < 1.05) continue;
          if ((idx + k) % 3 === 0) {
            grassBlades(ps, yMulch, pe, idx * 3 + k);
          } else {
            shrubCluster(ps, yMulch, pe, 1.05 + ((idx + k) % 2) * 0.28, 0.48 + ((idx + k) % 3) * 0.11, 0.82 + (k % 2) * 0.14, idx + k);
            // Warm seasonal blooms (Purdue gold black-eyed Susans, soft lavender salvia, ivory hydrangea)
            if ((idx + k) % 2 === 0) {
              const bloomCol = ['#e0b548', '#896399', '#ece6d8'][(idx + k) % 3];
              const [bx, bz] = chPt(ps + 0.14, pe - 0.05);
              kit.foliage(0.18, 1.15, 0.72, 1.05, bx, yMulch + 0.48, bz, bloomCol, chYaw + idx);
            }
          }
        }
      }
    };

    // 1) Prominent SE Corner Raised Planter Terrace wrapping existing street tree (579.8, 606.9) at s=5.88, e=7.51
    //    Trimmed at s=8.9 / e=7.92 so The Tap Suite 120 arrival promenade (s=9.6..13.0) stays 100% open & unobstructed!
    addRaisedBed(2.4, 8.9, 5.05, 7.92, { wallH: 0.54, benchS: [3.1, 8.2], treeSE: [5.88, 7.51], seed: 3 });
    // 2) S Chauncey Ave Raised Curbside Planter Bed A (outside The Tap Chauncey patio; leaves 3.4m entrance promenade at s=9.6..13.0)
    addRaisedBed(13.0, 25.5, 4.95, 7.05, { wallH: 0.48, benchS: [15.5, 22.8], seed: 11 });
    // 3) S Chauncey Ave Raised Curbside Planter Bed B (outside The Tap food murals & RISE lobby; 3.0m pedestrian crossing gap at s=25.5..28.5)
    addRaisedBed(28.5, 41.5, 4.95, 7.05, { wallH: 0.48, seed: 23 });
  }

  // 5) YGF MALATANG (Suite 110 — west half of courtyard bridge: u = +0.6..+9.2)
  // Buff-brick bridge backing wall sits cleanly at front face +0.12 m, leaving curtain wall (+0.16..+0.32) & signs (+0.22..+0.26) 100% uncovered!
  bridge.box(0, 2.40, -0.02, bridge.len + 0.4, 4.80, 0.28, buffBrick, 1);
  bridge.curtainWall(0.6, 9.2, 0.04, 3.18, 0.16, 4, 2, 1);
  bridge.box(4.9, 3.22, 0.22, 8.8, 0.12, 0.26, darkMetal, 2); // crisp black storefront header beam
  bridge.box(5.0, 3.28, 0.58, 3.8, 0.14, 0.90, darkMetal, 2); // slim black mini-canopy over Suite 110 door
  bridge.box(5.0, 3.19, 0.60, 3.2, 0.04, 0.16, '#ffe8b8', 7); // subtle warm entry soffit strip
  bridge.sign(4.9, 4.08, 0.22, 7.8, 1.28, paintYgfFascia);
  bridge.sign(4.9, 1.66, 0.26, 8.2, 2.20, paintYgfWindowPosters);
  // Wide cast-concrete staircase descending cleanly all the way to sloped W State St sidewalk (-12.62 -> vBot = -2.14, ending at d = 4.17 clear of pedestrian path!)
  bridge.stairs(4.9, 0.0, -2.14, 1.52, 4.6, 2.65, '#cfd5db');
  // Upper landing safety railings (clear of both staircases!) & grounded tiered planters/street bench
  bridge.picketFence(7.35, 10.10, 0.0, 1.50, 1.02);
  bridge.box(8.8, -1.75, 2.25, 2.9, 2.75, 1.15, concrete, 4);        // west flanking tiered planter wall (deeply grounded)
  bridge.box(8.8, -0.34, 2.25, 2.96, 0.08, 1.22, copingStone, 4);
  bridge.shrub(8.8, -0.30, 2.25, 2.4, 0.82, 0.90, '#3b5e30');

  // 6) RAISING CANE'S (Suite 100 — east half of courtyard bridge + east 2-level wing edge 17!)
  // West main entry bay on courtyard bridge (u = -9.0..-0.6)
  bridge.curtainWall(-9.0, -0.6, 0.04, 3.18, 0.16, 4, 1, 2);
  bridge.box(-4.8, 3.44, 0.94, 8.2, 0.22, 1.64, darkMetal, 2); // flat matte-black Cane's entry canopy
  bridge.box(-4.8, 3.31, 0.95, 7.4, 0.04, 0.20, '#ffe4a8', 7); // warm entry canopy soffit glow
  bridge.sign(-4.8, 3.86, 1.80, 3.8, 1.20, paintCanesOval);
  bridge.sign(-4.8, 1.82, 0.26, 7.6, 1.55, paintCanesNeonWindows);
  // Wide cast-concrete staircase descending cleanly all the way to sloped W State St sidewalk (-13.17 -> vBot = -2.68, ending at d = 4.37 clear of sidewalk & tree!)
  bridge.stairs(-4.8, 0.0, -2.68, 1.52, 4.0, 2.85, '#cfd5db');
  // Center landing safety railing + tiered planter & wood-slat street bench tucked cleanly between YGF & Cane's stairs!
  bridge.picketFence(-2.65, 2.45, 0.0, 1.50, 1.02);
  bridge.box(-0.1, -2.02, 2.08, 4.6, 2.55, 0.94, concrete, 4);       // upper planter tier (grounded to v=-3.30)
  bridge.box(-0.1, -0.71, 2.08, 4.66, 0.08, 1.00, copingStone, 4);
  bridge.shrub(-1.2, -0.67, 2.08, 2.0, 0.72, 0.78, '#3e6233');
  bridge.shrub(1.0, -0.67, 2.08, 2.0, 0.76, 0.78, '#496e3b');
  bridge.box(-0.1, -2.56, 2.84, 4.4, 1.52, 0.60, concrete, 4);       // sidewalk-height street bench base (top at v=-1.80, ~0.50 m above sidewalk!)
  bridge.box(-0.1, -1.76, 2.84, 4.2, 0.08, 0.64, woodBench, 0);      // warm wood-slat bench seat
  // East landing safety railing & grounded corner planter transitioning smoothly to Cane's east wing
  bridge.picketFence(-9.90, -6.95, 0.0, 1.50, 1.02);
  bridge.box(-8.45, -2.35, 2.18, 2.7, 2.30, 1.02, concrete, 4);
  bridge.box(-8.45, -1.16, 2.18, 2.76, 0.08, 1.08, copingStone, 4);
  bridge.shrub(-8.45, -1.12, 2.18, 2.2, 0.74, 0.82, '#3b5e30');

  // East 2-level Raising Cane's street-facing wing (edge 17: (623.6, 630.2) -> (630.6, 634.9), step_186!)
  // Tall 2-level warm buff-brick podium extending cleanly down to State St sidewalk (front face +0.21, behind curtain wall +0.26!)
  caneEast.box(0, 0.80, 0.00, caneEast.len + 1.2, 8.25, 0.42, buffBrick, 1);
  caneEast.box(0, 4.94, 0.16, caneEast.len + 1.4, 0.20, 0.46, darkMetal, 2);
  // Upper dining level: 3 huge tall black-mullioned windows with glowing interior neon
  caneEast.curtainWall(-3.3, 3.9, 0.42, 3.12, 0.26, 3, -1, 0);
  caneEast.sign(0.3, 1.80, 0.36, 6.8, 1.65, paintCanesNeonWindows);
  // Iconic large red/white/yellow oval Raising Cane's emblem centered on upper buff-brick frieze
  caneEast.sign(0.3, 4.02, 0.32, 4.4, 1.48, paintCanesOval);
  // Vertical stacked dark "R I S E" letters on far east brick pier (u = -4.05, viewer's left in step_186!)
  caneEast.sign(-4.05, 3.25, 0.32, 3.15, 0.68, paintRiseVerticalPier, -Math.PI / 2);
  // Lower street level (-3.1 to -0.1 relative to yDeck): dark exit doors, street apron, bench, trash bins, Edison string-light poles!
  for (const du of [-3.6, -2.1, 1.2]) {
    caneEast.box(du, -1.95, 0.28, 1.12, 2.28, 0.14, '#1b1e21', 0);
    caneEast.box(du, -1.60, 0.33, 0.78, 1.12, 0.06, '#566b74', 6);
  }
  caneEast.box(0.0, -3.18, 2.2, caneEast.len + 2.2, 0.55, 4.2, concrete, 4); // level street apron
  caneEast.box(-1.2, -2.62, 4.15, 6.4, 0.92, 0.58, concrete, 4);            // stepped concrete retaining bench
  caneEast.box(0.6, -2.12, 4.15, 3.2, 0.08, 0.62, woodBench, 0);
  // Two matte-black street trash cans + 3 slender black poles strung with Edison lights (step_186)
  for (const tu of [-2.4, -1.3]) {
    const [tx, ty, tz] = caneEast.pt(tu, -2.55, 3.35);
    kit.cyl(0.28, 0.24, 0.88, 6, tx, ty, tz, '#1c1f22', 0);
  }
  for (const pu of [-3.9, 0.0, 3.6]) {
    caneEast.box(pu, -0.55, 3.15, 0.11, 5.2, 0.11, '#1b1e21', 0);
  }
  caneEast.stringLights(-3.9, 1.85, 3.15, 0.0, 1.85, 3.15, 6, 0.24);
  caneEast.stringLights(0.0, 1.85, 3.15, 3.6, 1.85, 3.15, 6, 0.24);
}

// === HUB ON CAMPUS 1ST-FLOOR COLONNADE & ALL 5 RETAIL BAYS ===

function buildHubPodium(kit) {
  const yWest = -14.15;   // Hub Leasing West Wing (edge 0)
  const yUpper = -14.10;  // Hub Colonnade Upper Tier (edge 2: BIBIBOP + Auntie Anne's/Cinnabon/Carvel)
  const yLower = -16.80;  // Hub Colonnade Lower Tier (edge 4: Pizza Uncommon + The Villa + Salisbury wrap)
  const darkCharcoal = '#272a2f';
  const darkBrick = '#3a3d42';
  const herringboneBrick = '#9d4c3b';
  const concrete = '#bcb8b0';
  const brightOrange = '#ea5520';

  // 1) HUB WEST PROJECTING WING — Leasing & Amenity Lobby (edge 0: (641.6, 641.8) -> (655.9, 650.4))
  const hubW = kit.wallFrame([641.6, 641.8], [655.9, 650.4], yWest);
  hubW.box(0, 2.25, 0.06, hubW.len + 0.3, 4.50, 0.32, darkBrick, 1);
  hubW.box(0, 4.48, 0.55, hubW.len + 0.5, 0.64, 1.25, darkCharcoal, 2); // overhanging dark soffit
  hubW.curtainWall(-7.6, 7.6, 0.04, 4.10, 0.18, 7, 3, 1);
  hubW.sign(0.0, 1.38, 0.32, 14.8, 2.38, paintHubLeasingWrap);
  // Concrete retaining planter wall & trimmed shrubs stepping cleanly into sloped State St sidewalk
  hubW.box(0.0, -1.35, 1.95, hubW.len + 0.6, 3.10, 3.55, concrete, 4);
  hubW.box(0.0, 0.32, 3.45, hubW.len + 0.4, 0.65, 0.48, concrete, 4);
  for (let su = -6.0; su <= 6.0; su += 3.0) hubW.shrub(su, 0.22, 2.65, 2.3, 0.72, 1.15, '#3b5d31');

  // 2) HUB UPPER COLONNADE — BIBIBOP asian grill + Auntie Anne's / CINNABON / CARVEL (edge 2)
  const hubU = kit.wallFrame([651.1, 661.8], [668.6, 669.5], yUpper);
  const colOut = 2.65;
  const uDeckD = 6.20;
  // Architectural cast-concrete retaining substructure topped with a crisp herringbone-brick dining patio deck
  // (trimmed to d = 6.2m so it sits cleanly behind the W State St sidewalk & exposes the sculpted concrete planters!)
  const uSlabRing = [
    hubU.pt(9.65, 0, -0.35),
    hubU.pt(9.65, 0, uDeckD),
    hubU.pt(-9.65, 0, uDeckD),
    hubU.pt(-9.65, 0, -0.35),
  ].map(([x, , z]) => [x, z]);
  kit.slab(uSlabRing, yUpper - 4.4, 4.24, concrete, 4);
  kit.slab(uSlabRing, yUpper - 0.16, 0.16, herringboneBrick, 1);
  // Crisp cast-concrete patio coping edge + black picket safety railing along the raised upper terrace
  hubU.box(0, -0.06, uDeckD + 0.04, hubU.len + 0.3, 0.20, 0.24, concrete, 4);
  hubU.picketFence(-9.4, 9.4, 0.04, uDeckD - 0.06, 0.96);
  // Deep dark-charcoal 2nd-floor colonnade overhang soffit + fascia (step_188 & step_190)
  hubU.box(0, 2.25, 0.06, hubU.len + 0.4, 4.50, 0.28, darkBrick, 1);
  hubU.box(0, 4.62, colOut * 0.52, hubU.len + 0.8, 0.78, colOut + 0.45, darkCharcoal, 2);
  // Green rooftop planter shrubs above the dark colonnade fascia (visible in step_188 & step_190!)
  for (let gu = -7.8; gu <= 7.8; gu += 2.6) hubU.shrub(gu, 5.02, 0.85, 2.15, 0.68, 0.95, '#3d5f32');
  // Tall matte-black square steel structural colonnade columns + Edison string lights along soffit
  for (const cu of [-8.8, -2.8, 3.2, 8.8]) {
    hubU.box(cu, 2.28, colOut + 0.12, 0.34, 4.56, 0.34, '#1b1e22', 0);
  }
  hubU.stringLights(-8.8, 4.18, colOut + 0.10, -2.8, 4.18, colOut + 0.10, 7, 0.14);
  hubU.stringLights(-2.8, 4.18, colOut + 0.10, 3.2, 4.18, colOut + 0.10, 7, 0.14);
  hubU.stringLights(3.2, 4.18, colOut + 0.10, 8.8, 4.18, colOut + 0.10, 7, 0.14);

  // Continuous tall black-mullioned curtain wall across BIBIBOP (u > 0) & Auntie Anne's/Cinnabon/Carvel (u < 0)
  hubU.curtainWall(-9.2, 9.2, 0.04, 4.18, 0.16, 8, 2, 0);

  // BAY A (West half, u = +0.5..+9.0): BIBIBOP asian grill (bright orange fascia + vertical column blade + 2 orange umbrellas!)
  hubU.box(4.8, 4.68, colOut + 0.30, 5.8, 0.94, 0.16, brightOrange, 0);
  hubU.sign(4.8, 4.68, colOut + 0.42, 5.6, 0.90, paintBibibopHeader);
  // Vertical orange BIBIBOP blade banner on front black steel column (u = +3.2, rolled -PI/2 so text runs vertically!)
  hubU.box(3.2, 3.05, colOut + 0.62, 0.08, 2.15, 0.56, brightOrange, 0);
  hubU.bladeSign(3.2, 3.05, colOut + 0.62, 2.05, 0.54, paintBibibopBlade, -Math.PI / 2);
  // 2 iconic vibrant orange patio umbrellas + outdoor dining tables on the herringbone brick terrace!
  hubU.patioSet(2.2, 0.0, 4.35, brightOrange);
  hubU.patioSet(6.6, 0.0, 4.35, brightOrange);

  // BAY B (East half, u = -9.0..-0.2): Auntie Anne's · CINNABON · CARVEL (Suite 130)
  hubU.sign(-4.6, 4.66, colOut + 0.34, 8.2, 0.88, paintAuntieCinnabonCarvel);
  hubU.patioSet(-5.2, 0.0, 4.10, null);

  // Sculptural angular cast-concrete planter boxes stepping cleanly down the front face of the Hub upper patio
  for (const [pu, pw, vTop] of [[6.4, 4.2, -0.35], [0.6, 4.0, -0.85], [-5.2, 4.6, -1.35]]) {
    hubU.box(pu, vTop - 1.65, uDeckD + 0.72, pw, 3.30, 1.38, concrete, 4);
    hubU.shrub(pu, vTop + 0.02, uDeckD + 0.72, pw * 0.78, 0.64, 0.92, '#3d5e31');
  }

  // 3) HUB LOWER COLONNADE & CORNER WRAP — PIZZA UNCOMMON (Suite 120) + THE VILLA (Suite 110) (edge 4)
  const hubL = kit.wallFrame([669.9, 666.9], [686.4, 671.3], yLower);
  const lDeckD = 3.45;
  // Cast-concrete retaining plinth + crisp herringbone-brick colonnade terrace trimmed to d = 3.45m
  // (keeps W State St sidewalk clear and exposes the full corner stairs & sculptural planters!)
  const lSlabRing = [
    hubL.pt(8.80, 0, -0.35),
    hubL.pt(8.80, 0, lDeckD),
    hubL.pt(-8.90, 0, lDeckD),
    hubL.pt(-8.90, 0, -0.35),
  ].map(([x, , z]) => [x, z]);
  kit.slab(lSlabRing, yLower - 3.6, 3.44, concrete, 4);
  kit.slab(lSlabRing, yLower - 0.16, 0.16, herringboneBrick, 1);
  hubL.box(0, -0.06, lDeckD + 0.04, hubL.len + 0.7, 0.20, 0.22, concrete, 4);
  // Clean cast-concrete transition wall bridging Upper (-14.10) down to Lower (-16.80) at edge 3
  const stepLink = kit.wallFrame([668.6, 669.5], [669.9, 666.9], yLower);
  stepLink.box(0, 1.35, 1.6, 3.4, 2.85, 3.6, concrete, 4);

  hubL.box(0, 2.25, 0.06, hubL.len + 0.5, 4.50, 0.28, darkBrick, 1);
  // Deep overhanging dark-charcoal colonnade soffit extending cleanly past the NE Salisbury corner
  hubL.box(-0.6, 4.62, colOut * 0.52, hubL.len + 2.2, 0.78, colOut + 0.55, darkCharcoal, 2);
  for (let gu = -6.8; gu <= 6.8; gu += 2.6) hubL.shrub(gu, 5.02, 0.85, 2.1, 0.64, 0.92, '#3b5c30');
  for (const cu of [-7.9, -2.0, 3.6, 8.1]) {
    hubL.box(cu, 2.28, colOut + 0.12, 0.34, 4.56, 0.34, '#1b1e22', 0);
  }
  hubL.stringLights(-7.9, 4.18, colOut + 0.10, -2.0, 4.18, colOut + 0.10, 7, 0.14);
  hubL.stringLights(-2.0, 4.18, colOut + 0.10, 3.6, 4.18, colOut + 0.10, 7, 0.14);
  hubL.stringLights(3.6, 4.18, colOut + 0.10, 8.1, 4.18, colOut + 0.10, 6, 0.14);

  // Continuous tall black-mullioned curtain wall across Pizza Uncommon (u > 0) & The Villa (u < 0)
  hubL.curtainWall(-8.1, 8.1, 0.04, 4.18, 0.16, 7, 5, 2);

  // BAY C (West half, u = +0.4..+8.0): PIZZA UNCOMMON (Suite 120)
  hubL.sign(4.2, 4.68, colOut + 0.36, 6.8, 0.86, paintPizzaUncommonFascia);
  hubL.sign(4.2, 2.45, 0.32, 3.6, 1.35, paintPizzaUncommonWindow);
  // Street banner + black steel mounting arms attached cleanly to the Pizza Uncommon column
  hubL.box(3.6, 3.62, colOut + 0.42, 0.05, 0.05, 0.56, '#1b1e22', 0);
  hubL.box(3.6, 2.08, colOut + 0.42, 0.05, 0.05, 0.56, '#1b1e22', 0);
  hubL.box(3.6, 2.85, colOut + 0.50, 0.06, 1.56, 0.44, '#d99838', 0);

  // BAY D (East half, u = -8.0..-0.2): THE VILLA (Suite 110 — bright lime-green sign w/ palm tree + neon!)
  hubL.sign(-4.2, 4.72, colOut + 0.38, 5.4, 0.96, paintTheVillaFascia);
  hubL.sign(-4.2, 2.30, 0.32, 6.6, 1.48, paintTheVillaNeon);

  // Sculptural stepped concrete planter walls + unobstructed corner concrete stairs descending to W State St sidewalk!
  hubL.box(3.2, -1.25, lDeckD + 0.72, 10.6, 2.75, 1.35, concrete, 4);
  hubL.shrub(3.2, 0.14, lDeckD + 0.72, 8.8, 0.64, 0.88, '#3b5d30');
  hubL.stairs(-4.6, 0.0, -2.05, lDeckD, 2.8, 2.05, '#1f2226'); // iconic W State & S Salisbury corner stairs!
  hubL.box(-7.55, -1.45, lDeckD + 0.48, 2.35, 2.35, 0.92, concrete, 4);
  hubL.shrub(-7.55, -0.26, lDeckD + 0.48, 1.75, 0.56, 0.62, '#3f6233');

  // 4) HUB S SALISBURY ST WRAP (edge 5 top 31m: THE VILLA side curtain wall + geometric mural bay + 111 HUB lobby!)
  const hubS = kit.wallFrame([686.4, 671.3], [673.8, 700.2], yLower);
  // Dark charcoal overhanging 2nd-floor soffit continuing cleanly south down S Salisbury St (step_197)
  hubS.box(0, 4.62, 1.05, hubS.len + 0.8, 0.72, 2.35, darkCharcoal, 2);
  // Dark charcoal stacked-brick knee wall under the continuous curtain wall (step_197)
  hubS.box(0, 0.42, 0.14, hubS.len, 0.96, 0.28, darkBrick, 1);
  // Continuous tall black-mullioned curtain wall wrapping from The Villa south to 111 Hub Lobby
  hubS.curtainWall(-15.0, 14.8, 0.86, 4.20, 0.14, 12, 10, 1);
  // Small green "P" parking blade sign on Salisbury corner overhang (step_195)
  hubS.box(14.4, 4.42, 2.22, 0.08, 0.62, 0.56, '#2c7e47', 0);
  hubS.bladeSign(14.4, 4.42, 2.22, 0.54, 0.58, paintGreenPBlade);
  // Bright blue/orange/yellow geometric mural window bay south of The Villa (step_197)
  hubS.sign(-2.2, 2.30, 0.30, 8.8, 2.45, paintHubSalisburyMural);
  // Recessed 111 HUB Main Residential Lobby + glass revolving door drum (u = -11.5)
  hubS.box(-11.4, 2.15, 0.05, 6.2, 4.15, 0.45, '#1d2024', 0);
  const [rx, ry, rz] = hubS.pt(-11.4, 1.38, 0.32);
  kit.cyl(1.18, 1.18, 2.68, 10, rx, ry, rz, '#698492', 6); // circular glass revolving door drum
  kit.cyl(1.24, 1.24, 0.16, 10, rx, ry + 1.38, rz, '#202327', 0);
  hubS.sign(-11.4, 3.45, 0.42, 5.2, 1.05, paintHubLobby111);
  // Low concrete retaining planter wall along S Salisbury St sidewalk (step_197)
  hubS.box(4.0, -1.20, 1.95, 19.5, 2.10, 1.45, concrete, 4);
  hubS.shrub(10.0, -0.14, 1.95, 3.2, 0.68, 0.92, '#3d5e31');
}

export function buildChaunceyPodiums(scene, world, finishMaterial) {
  const hasRise = world.buildings.some(b => b.id === RISE_ID);
  const hasHub = world.buildings.some(b => b.id === HUB_ID);
  if (!hasRise && !hasHub) return () => {};

  const kit = createPodiumKit();
  if (hasRise) buildRisePodium(kit, world);
  if (hasHub) buildHubPodium(kit);

  const { group, signMat } = kit.finish(scene, finishMaterial, 'Chauncey Rise and Hub Retail Podiums');
  const cx = 635, cz = 648;
  let lastEvening = -1;

  return (x, z, active, tier = 1) => {
    const maxDist = tier === 0 ? 135 : tier === 1 ? 155 : 440;
    const vis = active && Math.hypot(cx - x, cz - z) < maxDist;
    group.visible = vis;
    if (vis && signMat) {
      const evening = world.evening?.value ?? 0.5;
      if (Math.abs(evening - lastEvening) > 0.02) {
        lastEvening = evening;
        const dusk = Math.max(0, Math.min(1, (evening - 0.16) / 0.56));
        signMat.emissiveIntensity = 0.24 + dusk * 0.78;
      }
    }
  };
}
