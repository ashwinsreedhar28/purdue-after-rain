import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkMaterial } from '../facades.js';

// Shop names whose generic flat storefront panels in storefronts.js are superseded
// by full 3D architectural corner entrances (preserving fast-travel arrival coordinates).
export const cornerModeledShopNames = new Set([
  'University Book Store',
  'Strings',
  'Noodles & Company',
]);

// Helper: merge vertex-colored geometry cleanly with zero stray UVs/indices
function makeKit(evening) {
  const parts = [];
  const glowParts = [];
  const signs = [];

  function pushColored(target, shape, color) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    if (geo !== shape) shape.dispose();
    geo.deleteAttribute('uv');
    const c = new T.Color(color);
    const attr = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < attr.length; i += 3) c.toArray(attr, i);
    geo.setAttribute('color', new T.BufferAttribute(attr, 3));
    target.push(geo);
  }

  function add(shape, color) {
    pushColored(parts, shape, color);
  }

  function addGlow(shape, color) {
    pushColored(glowParts, shape, color);
  }

  function box(x, y, z, w, h, d, color, yaw = 0, tilt = 0) {
    add(new T.BoxGeometry(w, h, d).rotateX(tilt).rotateY(yaw).translate(x, y, z), color);
  }

  function glowBox(x, y, z, w, h, d, color, yaw = 0) {
    addGlow(new T.BoxGeometry(w, h, d).rotateY(yaw).translate(x, y, z), color);
  }

  function sign(x, y, z, w, h, yaw, paint) {
    signs.push([x, y, z, w, h, yaw, paint]);
  }

  function wall(x, y, z, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const pt = (u, v, d) => [x + c * u + s * d, y + v, z - s * u + c * d];
    return {
      pt,
      box(u, v, d, w, h, depth, color, tilt = 0) {
        box(...pt(u, v, d), w, h, depth, color, yaw, tilt);
      },
      glow(u, v, d, w, h, depth, color) {
        glowBox(...pt(u, v, d), w, h, depth, color, yaw);
      },
      sign(u, v, d, w, h, paint) {
        sign(...pt(u, v, d), w, h, yaw, paint);
      },
    };
  }

  // Reusable architectural recessed double-door portal with transom, mullions, pull handles,
  // threshold mat, warm interior backing, and optional side sidelights.
  function portal(w, width, height, opts = {}) {
    const {
      frame = '#23262a',
      kick = '#1a1d21',
      glass = '#495b65',
      interior = '#df9e4d',
      handle = '#d9c6a0',
      recess = 0.34,
      sidelights = false,
      doubleDoor = true,
      stripe = null,
    } = opts;
    const doorH = Math.min(2.38, height - 0.62);
    const transomH = Math.max(0.42, height - doorH - 0.14);
    const doorW = sidelights ? Math.min(2.15, width * 0.56) : Math.min(2.25, width - 0.34);

    // Outer recessed surround jambs, header & grounded dark sill threshold
    w.box(-width * 0.5 + 0.08, height * 0.5, recess * 0.55, 0.16, height, recess + 0.14, frame);
    w.box(width * 0.5 - 0.08, height * 0.5, recess * 0.55, 0.16, height, recess + 0.14, frame);
    w.box(0, height - 0.08, recess * 0.55, width, 0.16, recess + 0.16, frame);
    w.box(0, 0.03, recess * 0.72, width + 0.12, 0.06, recess + 0.58, '#393734'); // concrete threshold
    w.box(0, 0.045, recess + 0.22, doorW + 0.25, 0.03, 0.68, '#232528');        // walk-off entry mat

    // Recessed warm backlit glass & glowing interior depth (proud of backing wall at d <= 0.01)
    const paneD = recess * 0.38;
    const mullD = recess * 0.50;
    const handleD = recess * 0.62;
    w.glow(0, height * 0.5, paneD - 0.03, width - 0.22, height - 0.18, 0.04, interior);

    // Door frame + glowing glass leaves + horizontal push rails + vertical handles
    w.box(0, doorH + 0.04, mullD, width - 0.18, 0.09, 0.10, frame); // transom bar
    if (doubleDoor) {
      w.box(0, doorH * 0.5, mullD, 0.065, doorH, 0.08, frame); // center meeting stile
      for (const s of [-1, 1]) {
        const cx = s * doorW * 0.25;
        const leafW = doorW * 0.48;
        w.box(cx, 0.15, mullD, leafW, 0.30, 0.08, kick);
        w.glow(cx, doorH * 0.54, paneD, leafW - 0.08, doorH - 0.36, 0.03, interior);
        w.box(cx, 1.06, handleD, leafW - 0.10, 0.055, 0.04, handle); // push bar
        w.box(s * 0.11, 1.08, handleD + 0.04, 0.038, 0.34, 0.045, handle); // pull handle
        if (stripe) w.box(cx, 1.24, mullD + 0.02, leafW - 0.08, 0.07, 0.025, stripe);
      }
    } else {
      w.box(0, 0.15, mullD, doorW, 0.30, 0.08, kick);
      w.glow(0, doorH * 0.54, paneD, doorW - 0.10, doorH - 0.36, 0.03, interior);
      w.box(doorW * 0.36, 1.06, handleD + 0.02, 0.04, 0.32, 0.05, handle);
      if (stripe) w.box(0, 1.24, mullD + 0.02, doorW - 0.10, 0.07, 0.025, stripe);
    }

    // Sidelights flanking the doors when the corner face is wide (>= 3.4m)
    if (sidelights && width - doorW > 0.7) {
      const sideW = (width - doorW - 0.36) * 0.5;
      for (const s of [-1, 1]) {
        const sx = s * (doorW * 0.5 + sideW * 0.5 + 0.06);
        w.box(s * (doorW * 0.5 + 0.03), doorH * 0.5, mullD, 0.075, doorH, 0.09, frame);
        w.box(sx, 0.28, mullD, sideW, 0.56, 0.09, kick);
        w.glow(sx, 0.56 + (doorH - 0.56) * 0.5, paneD, sideW - 0.06, doorH - 0.60, 0.03, interior);
        // Subtle horizontal mid-mullion across sidelight glass
        w.box(sx, 1.52, mullD, sideW, 0.045, 0.05, frame);
      }
    }

    // Transom glass & mullions above doors
    const transY = doorH + 0.08 + transomH * 0.5;
    w.glow(0, transY, paneD, width - 0.24, transomH - 0.06, 0.03, interior);
    if (width > 2.6) {
      for (const s of [-1, 1]) {
        w.box(s * width * 0.22, transY, mullD, 0.055, transomH, 0.07, frame);
      }
    }
  }

  // Reusable cantilevered architectural corner marquee canopy with soffit downlights
  function canopy(w, width, yBottom, depth, thickness, color, trimColor, downlights = 2) {
    const cy = yBottom + thickness * 0.5;
    w.box(0, cy, depth * 0.5 + 0.10, width, thickness, depth, color);
    w.box(0, yBottom + thickness + 0.035, depth * 0.5 + 0.12, width + 0.08, 0.07, depth + 0.06, trimColor);
    w.box(0, yBottom + 0.025, depth * 0.5 + 0.08, width - 0.10, 0.05, depth - 0.10, '#2a2826'); // dark under-soffit
    // Tension tie-rods anchoring the cantilevered canopy back into the facade
    for (const s of [-1, 1]) {
      const rx = s * Math.max(0.65, width * 0.36);
      w.box(rx, yBottom + thickness + 0.36, depth * 0.48, 0.045, 0.045, depth * 0.92, '#24272b', -0.46);
    }
    // Recessed warm soffit downlights
    for (let i = 0; i < downlights; i++) {
      const lx = downlights === 1 ? 0 : ((i / (downlights - 1)) - 0.5) * (width * 0.56);
      w.glow(lx, yBottom - 0.005, depth * 0.54, 0.24, 0.03, 0.24, '#ffe0a3');
    }
  }

  // Tall display window bay wrapping the flanking street walls of a corner building
  function cornerBayWindow(w, u, width, yBase, height, frame = '#24272b', kick = '#2f2b28', interior = '#d6994c') {
    const cy = yBase + height * 0.5;
    // Perimeter frame rails (keeps center glass open so warm interior glow shines cleanly!)
    w.box(u - width * 0.5 - 0.04, cy, 0.14, 0.10, height + 0.14, 0.14, frame);
    w.box(u + width * 0.5 + 0.04, cy, 0.14, 0.10, height + 0.14, 0.14, frame);
    w.box(u, yBase + height + 0.04, 0.14, width + 0.16, 0.10, 0.14, frame);
    w.box(u, 0.28, 0.15, width + 0.16, 0.56, 0.16, kick);
    w.glow(u, cy + 0.16, 0.12, width - 0.04, height - 0.38, 0.04, interior);
    w.box(u, cy + height * 0.22, 0.17, width, 0.055, 0.05, frame);
    if (width > 2.2) w.box(u, cy + 0.16, 0.17, 0.055, height - 0.36, 0.05, frame);
  }

  function finish(group, name) {
    const bodyMat = landmarkMaterial(evening);
    const body = new T.Mesh(mergeGeometries(parts, false), bodyMat);
    body.name = name + ' architecture';
    body.castShadow = true;
    body.receiveShadow = true;
    body.matrixAutoUpdate = false;
    body.updateMatrix();
    group.add(body);
    for (const g of parts) g.dispose();

    let glowMat = null;
    if (glowParts.length) {
      glowMat = new T.MeshBasicMaterial({ vertexColors: true, color: '#ffffff' });
      const glow = new T.Mesh(mergeGeometries(glowParts, false), glowMat);
      glow.name = name + ' warm glow';
      glow.matrixAutoUpdate = false;
      glow.updateMatrix();
      group.add(glow);
      for (const g of glowParts) g.dispose();
    }

    let signMat = null;
    if (signs.length) {
      const row = 128;
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = row * signs.length;
      const ctx = canvas.getContext('2d');
      const geos = signs.map(([x, y, z, w, h, yaw, paint], i) => {
        ctx.save();
        ctx.translate(0, i * row);
        paint(ctx, 512, row);
        ctx.restore();
        const plane = new T.PlaneGeometry(w, h).rotateY(yaw).translate(x, y, z);
        const uv = plane.attributes.uv;
        for (let v = 0; v < uv.count; v++) {
          uv.setY(v, 1 - (i + (1 - uv.getY(v))) / signs.length);
        }
        return plane;
      });
      const tex = new T.CanvasTexture(canvas);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      signMat = new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.12 });
      const signMesh = new T.Mesh(mergeGeometries(geos, false), signMat);
      signMesh.name = name + ' signage';
      signMesh.matrixAutoUpdate = false;
      signMesh.updateMatrix();
      group.add(signMesh);
      for (const g of geos) g.dispose();
    }

    return { glowMat, signMat };
  }

  return { add, addGlow, box, glowBox, sign, wall, portal, canopy, cornerBayWindow, finish };
}

function paintText(ctx, text, x, y, size, color, family = 'system-ui', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y, 476);
}

// Build all architectural street-corner entrances across Chauncey Village, W State St,
// Northwestern Ave, Grant St & Pierce St (cleanly skipping Harry's, Rise/Hub/The Tap,
// Where Else, Panda Express, Jimmy John's, Chipotle, and AM:PM's interactive doorway).
export function buildCornerEntrances(scene, world) {
  const groundAt = (x, z) => world.ground(x, z) + 0.28;
  const clusters = [];

  // ---------------------------------------------------------------------------
  // CLUSTER 1: Chauncey Core (Greyhouse/100 Northwestern, Mad Mushroom,
  // Chauncey Hill/Strings SE, Chauncey Square/Noodles SW & NW lobby, Chase prow,
  // Potbelly SE corner, Granite SE corner, Campus Edge NW corner)
  // ---------------------------------------------------------------------------
  const chaunceyGroup = new T.Group();
  chaunceyGroup.name = 'Chauncey Corner Entrances';
  const k = makeKit(world.evening);

  // 1. RAMBLER RIVERFRONT LEASING OFFICE (100 Northwestern Ave, ID 71497514 — NE corner of State & Northwestern)
  // Verified from Mar 2026 Street View: deep sage-green vertical board-and-batten cladding wrapping
  // the SW corner pier, recessed main glass door with brass pull handle immediately north of the corner
  // on Northwestern Ave, continuous wraparound black-and-white vertical-striped sloped awning,
  // twin dark-navy "RAMBLER ✦ RIVERFRONT ✦" fascia signs over limestone lintels, warm pendant-lit
  // leasing-lounge bays ("Ramble On" gold script), limestone archway & second striped awning on State St.
  {
    const y = groundAt(499.6, 504.8);
    const sageCol = '#42574c';
    const sageRib = '#314239';
    const frameCol = '#1c1f24';
    const navySign = '#1b2029';
    const limeCol = '#d2c3aa';
    const brassCol = '#d8b46a';

    // Helper: pitched black-and-white vertical-striped awning with solid dark inner soffit & optional end caps
    const addStripedAwning = (wallObj, uStart, uEnd, yBottom = 2.48, yTop = 3.46, dWall = 0.34, dOut = 1.62, capStart = true, capEnd = true) => {
      const span = uEnd - uStart;
      const uMid = (uStart + uEnd) * 0.5;
      const rise = yTop - yBottom;
      const run = dOut - dWall;
      const slopeLen = Math.hypot(rise, run);
      const tilt = Math.atan2(rise, run); // positive rotateX tilts top edge back (-d) & bottom edge forward (+d)
      const cy = (yBottom + yTop) * 0.5;
      const cd = (dWall + dOut) * 0.5;
      // Solid dark inner backing & drip rail so awning reads crisp from underneath
      wallObj.box(uMid, cy - 0.03, cd - 0.02, span, 0.05, slopeLen - 0.04, '#181b20', tilt);
      wallObj.box(uMid, yBottom + 0.02, dOut - 0.02, span, 0.06, 0.06, '#1c1e23');
      // Crisp alternating black & off-white vertical canvas stripes
      const stripeW = 0.23;
      const count = Math.max(4, Math.round(span / stripeW));
      const actualW = span / count;
      for (let i = 0; i < count; i++) {
        const su = uStart + (i + 0.5) * actualW;
        const col = i % 2 === 0 ? '#1b1d22' : '#eeece4';
        wallObj.box(su, cy, cd, actualW + 0.004, 0.055, slopeLen, col, tilt);
      }
      // Enclosed triangular-stepped dark charcoal end returns (skipped on mitered corner ends)
      const endCaps = [];
      if (capStart) endCaps.push(uStart + 0.03);
      if (capEnd) endCaps.push(uEnd - 0.03);
      for (const eu of endCaps) {
        wallObj.box(eu, yBottom + rise * 0.25, dWall + run * 0.42, 0.06, rise * 0.50, run * 0.84, '#202328');
        wallObj.box(eu, yBottom + rise * 0.68, dWall + run * 0.20, 0.06, rise * 0.46, run * 0.40, '#202328');
      }
    };

    // Helper: paint rich warm Edison-pendant leasing-lounge interior inside aspect-corrected window pane
    const paintRamblerGlass = (ctx, W, H, pw, ph, drawOverlay = null) => {
      const sx = (W / H) / (pw / ph);
      ctx.save();
      ctx.scale(sx, 1);
      const LW = W / sx;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1e1b18');
      g.addColorStop(0.24, '#3a2d21');
      g.addColorStop(0.58, '#5a4430');
      g.addColorStop(0.86, '#2b231c');
      g.addColorStop(1, '#181411');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, LW, H);
      // Hanging warm Edison pendant bulbs & soft golden halos
      const bulbCount = pw > 3.2 ? 3 : 2;
      for (let b = 0; b < bulbCount; b++) {
        const bx = LW * ((b + 0.5) / bulbCount);
        ctx.fillStyle = '#141210';
        ctx.fillRect(bx - 0.8, 0, 1.6, H * 0.24);
        const halo = ctx.createRadialGradient(bx, H * 0.27, 1, bx, H * 0.27, 26);
        halo.addColorStop(0, 'rgba(255, 224, 152, 0.92)');
        halo.addColorStop(0.35, 'rgba(244, 186, 98, 0.36)');
        halo.addColorStop(1, 'rgba(244, 186, 98, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(bx - 26, 0, 52, H * 0.55);
        ctx.fillStyle = '#fff0c4';
        ctx.beginPath();
        ctx.arc(bx, H * 0.27, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle modern lounge sofa & table silhouette along lower interior
      ctx.fillStyle = 'rgba(20, 17, 15, 0.52)';
      ctx.fillRect(0, H * 0.72, LW, H * 0.28);
      ctx.fillStyle = 'rgba(138, 114, 86, 0.34)';
      ctx.fillRect(LW * 0.14, H * 0.64, LW * 0.72, H * 0.12);
      // Subtle glass diagonal reflection sheen
      ctx.fillStyle = 'rgba(220, 232, 240, 0.08)';
      ctx.beginPath();
      ctx.moveTo(LW * 0.06, 0); ctx.lineTo(LW * 0.28, 0);
      ctx.lineTo(LW * 0.10, H); ctx.lineTo(0, H);
      ctx.closePath(); ctx.fill();
      if (drawOverlay) drawOverlay(ctx, LW, H);
      ctx.restore();
    };

    const paintRamblerSign = (ctx, W, H) => {
      ctx.fillStyle = navySign;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(235, 226, 206, 0.28)';
      ctx.lineWidth = 3;
      ctx.strokeRect(7, 7, W - 14, H - 14);
      paintText(ctx, 'RAMBLER', W / 2, H * 0.43, 56, '#f4efe4', 'Georgia', 'bold');
      paintText(ctx, '✦   R I V E R F R O N T   ✦', W / 2, H * 0.80, 20, '#dfd4be', 'system-ui', '700');
    };

    // --- WEST FACE ALONG NORTHWESTERN AVE (z = 492.70..504.40, flush south of Greyhouse) ---
    const westFace = k.wall(500.20, y, 498.55, -1.6079);
    const southFace = k.wall(508.30, y, 504.54, -0.0192);
    // Split sage-green backing around recessed entrance (u = 1.35..3.65 stays completely open!)
    westFace.box(-2.25, 1.72, 0.22, 7.20, 4.14, 0.24, sageCol); // north bridge & window bay (-5.85..+1.35)
    westFace.box(2.50, 3.36, 0.22, 2.34, 0.92, 0.24, sageCol);  // sage header band above door alcove
    // Vertical batten ribs across solid sage sections (north bridge, door pier, & proud SW corner pier)
    for (const bu of [-5.70, -5.42, -5.14, -4.86, -4.58, -4.30, 1.32]) {
      westFace.box(bu, 1.76, 0.355, 0.045, 3.88, 0.04, sageRib);
    }
    // Proud square sage-green SW corner pier wrapping cleanly across the building chamfer
    westFace.box(4.82, 1.76, 0.28, 2.28, 4.12, 0.44, sageCol);
    for (const bu of [3.84, 4.12, 4.40, 4.68, 4.96, 5.24, 5.52, 5.78]) {
      westFace.box(bu, 1.76, 0.505, 0.045, 3.88, 0.035, sageRib);
    }
    westFace.box(4.82, 0.08, 0.34, 2.34, 0.34, 0.50, '#33453c'); // grounded plinth base

    // West wide display window bay (u = -4.05..+1.15, width = 5.20 m)
    westFace.box(-1.45, 0.20, 0.35, 5.34, 0.94, 0.12, sageCol);   // low sage bulkhead
    westFace.box(-1.45, 0.68, 0.37, 5.36, 0.06, 0.14, frameCol);  // black window sill
    westFace.box(-1.45, 2.66, 0.37, 5.36, 0.08, 0.14, frameCol);  // black window head
    westFace.box(-4.08, 1.67, 0.37, 0.10, 2.04, 0.14, frameCol);  // north jamb
    westFace.box(1.18, 1.67, 0.37, 0.10, 2.04, 0.14, frameCol);   // south jamb
    westFace.box(-1.45, 1.67, 0.37, 0.08, 2.00, 0.10, frameCol);  // center black mullion
    westFace.sign(-2.76, 1.67, 0.345, 2.54, 1.90, (ctx, W, H) => {
      paintRamblerGlass(ctx, W, H, 2.54, 1.90);
    });
    westFace.sign(-0.14, 1.67, 0.345, 2.54, 1.90, (ctx, W, H) => {
      paintRamblerGlass(ctx, W, H, 2.54, 1.90, (c, LW, LH) => {
        // Signature gold cursive "Ramble On" decal in lower right of west window
        c.fillStyle = '#e5c47c';
        c.font = 'italic 700 22px Georgia, serif';
        c.textAlign = 'right';
        c.textBaseline = 'middle';
        c.fillText('Ramble On', LW * 0.90, LH * 0.78);
      });
    });

    // Recessed main entrance immediately north of SW corner pier (u = +1.35..+3.65)
    westFace.box(2.50, 1.56, 0.12, 2.30, 3.12, 0.16, '#17191d');  // deep recessed alcove backing
    westFace.box(1.38, 1.48, 0.34, 0.16, 2.96, 0.38, sageCol);    // north alcove return cheek
    westFace.box(3.62, 1.48, 0.34, 0.16, 2.96, 0.38, sageCol);    // south alcove return cheek
    westFace.box(2.50, 2.86, 0.34, 2.36, 0.20, 0.38, frameCol);   // alcove header soffit
    westFace.glow(2.50, 2.75, 0.38, 0.42, 0.03, 0.22, '#ffe0a3'); // subtle recessed entry downlight
    westFace.box(2.50, 0.03, 0.38, 2.32, 0.06, 0.64, '#363432');  // concrete threshold
    westFace.box(2.50, 0.05, 0.46, 1.42, 0.025, 0.56, '#1f2125'); // black entry mat
    // Card-reader / intercom box on sage pier just left of doorway
    westFace.box(1.36, 1.32, 0.54, 0.11, 0.16, 0.05, '#191b1f');
    westFace.glow(1.36, 1.37, 0.57, 0.025, 0.025, 0.01, '#68d486');
    // Recessed single black-framed full-lite glass door (u = 1.55..2.85) + narrow right sidelight (u = 2.90..3.50)
    westFace.box(2.50, 2.36, 0.25, 2.16, 0.07, 0.08, frameCol);   // door transom rail
    westFace.box(1.54, 1.38, 0.25, 0.08, 2.74, 0.08, frameCol);   // left hinge jamb
    westFace.box(2.86, 1.38, 0.25, 0.08, 2.74, 0.08, frameCol);   // latch/sidelight mullion
    westFace.box(3.48, 1.38, 0.25, 0.08, 2.74, 0.08, frameCol);   // right sidelight jamb
    westFace.box(2.20, 0.17, 0.25, 1.28, 0.34, 0.08, frameCol);   // wide black bottom rail
    westFace.box(3.17, 0.17, 0.25, 0.58, 0.34, 0.08, frameCol);
    // Tall brass/gold pull handle on rectangular brass backplate (left stile)
    westFace.box(1.74, 1.14, 0.295, 0.09, 0.42, 0.025, brassCol);
    westFace.box(1.74, 1.14, 0.34, 0.032, 0.48, 0.045, '#e8c77b');
    // Recessed warm glass door & sidelight interior with gold RAMBLER lettering
    westFace.sign(2.50, 1.50, 0.228, 1.94, 2.28, (ctx, W, H) => {
      paintRamblerGlass(ctx, W, H, 1.94, 2.28, (c, LW, LH) => {
        c.fillStyle = '#e5c47c';
        c.font = 'bold 12px Georgia, serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('RAMBLER', LW * 0.34, LH * 0.46, LW * 0.56);
        // Subtle gold circular seal on right sidelight
        c.strokeStyle = 'rgba(229, 196, 124, 0.72)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(LW * 0.83, LH * 0.48, 10, 0, Math.PI * 2);
        c.stroke();
      });
    });

    // West black-and-white vertical-striped sloped awning stopping cleanly at the SW corner miter line
    addStripedAwning(westFace, -4.25, 5.95, 2.48, 3.46, 0.34, 1.62, true, false);
    // True geometric 45° mitered striped corner hip connecting west & south awnings with zero overlap
    {
      const cTop = westFace.pt(5.95, 3.46, 0.34);
      const wOut = westFace.pt(5.95, 2.48, 1.62);
      const sOut = southFace.pt(-8.30, 2.48, 1.62);
      const dOut = [wOut[0], y + 2.48, sOut[2]];
      const addTri = (a, b, c, col) => {
        const g = new T.BufferGeometry();
        // Double-sided by emitting both front and dark-soffit back faces cleanly
        g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c], 3));
        g.computeVertexNormals();
        k.add(g, col);
      };
      const addHipStripes = (apex, p0, p1, slices, flipParity) => {
        for (let i = 0; i < slices; i++) {
          const t0 = i / slices, t1 = (i + 1) / slices;
          const q0 = [p0[0] + (p1[0] - p0[0]) * t0, p0[1], p0[2] + (p1[2] - p0[2]) * t0];
          const q1 = [p0[0] + (p1[0] - p0[0]) * t1, p0[1], p0[2] + (p1[2] - p0[2]) * t1];
          const col = (i + flipParity) % 2 === 0 ? '#1b1d22' : '#eeece4';
          addTri(apex, q0, q1, col);
          // Dark underside soffit triangle (reverse winding, offset 0.03m lower)
          addTri([apex[0], apex[1] - 0.03, apex[2]], [q1[0], q1[1] - 0.03, q1[2]], [q0[0], q0[1] - 0.03, q0[2]], '#181b20');
        }
      };
      addHipStripes(cTop, wOut, dOut, 6, 0); // West-facing mitered hip continuation
      addHipStripes(cTop, dOut, sOut, 6, 1); // South-facing mitered hip continuation
    }
    // West dressed tan limestone lintel & "RAMBLER ✦ RIVERFRONT ✦" fascia sign above awning
    westFace.box(3.05, 3.53, 0.40, 3.46, 0.14, 0.24, limeCol);
    westFace.box(3.05, 3.92, 0.39, 3.26, 0.68, 0.14, navySign);
    westFace.sign(3.05, 3.92, 0.468, 3.20, 0.64, paintRamblerSign);

    // Sidewalk details along west bay: black slatted bench + leafy potted plant beside corner pier
    westFace.box(-2.65, 0.44, 0.86, 1.65, 0.06, 0.44, '#1e2024'); // bench seat
    westFace.box(-2.65, 0.74, 0.66, 1.65, 0.34, 0.06, '#1e2024'); // bench backrest
    for (const bl of [-3.35, -1.95]) {
      westFace.box(bl, 0.22, 0.86, 0.06, 0.44, 0.44, '#181a1d');
    }
    // Potted green shrub tucked cleanly at base of corner pier by the door
    westFace.box(3.98, 0.22, 0.72, 0.44, 0.44, 0.44, '#24272b');
    westFace.box(3.98, 0.56, 0.72, 0.54, 0.38, 0.52, '#3b5e3c');
    westFace.box(3.96, 0.74, 0.70, 0.38, 0.24, 0.38, '#4d7649');

    // --- SOUTH FACE ALONG W STATE ST (x = 500.0..516.1, yaw = -0.0192) ---
    // (declared earlier so corner hip miter can share exact coordinates)
    // Grounded sage-green cladding across corner pier & south display bay (u = -8.30..-1.65)
    southFace.box(-4.98, 1.72, 0.22, 6.65, 4.14, 0.24, sageCol);
    for (const bu of [-8.12, -7.84, -7.56, -7.28, -7.00, -6.72, -1.82]) {
      southFace.box(bu, 1.76, 0.355, 0.045, 3.88, 0.04, sageRib);
    }
    // South Rambler display window bay (u = -6.45..-1.95, width = 4.50 m)
    southFace.box(-4.20, 0.20, 0.35, 4.64, 0.94, 0.12, sageCol);
    southFace.box(-4.20, 0.68, 0.37, 4.66, 0.06, 0.14, frameCol);
    southFace.box(-4.20, 2.66, 0.37, 4.66, 0.08, 0.14, frameCol);
    southFace.box(-6.48, 1.67, 0.37, 0.10, 2.04, 0.14, frameCol);
    southFace.box(-1.92, 1.67, 0.37, 0.10, 2.04, 0.14, frameCol);
    southFace.box(-4.20, 1.67, 0.37, 0.08, 2.00, 0.10, frameCol);
    southFace.sign(-5.34, 1.67, 0.345, 2.20, 1.90, (ctx, W, H) => {
      paintRamblerGlass(ctx, W, H, 2.20, 1.90);
    });
    southFace.sign(-3.06, 1.67, 0.345, 2.20, 1.90, (ctx, W, H) => {
      paintRamblerGlass(ctx, W, H, 2.20, 1.90);
    });
    // South wraparound black-and-white vertical-striped awning (meeting mitered corner hip cleanly at u = -8.30)
    addStripedAwning(southFace, -8.30, -1.55, 2.48, 3.46, 0.34, 1.62, false, true);
    // South dressed tan limestone lintel & matching "RAMBLER ✦ RIVERFRONT ✦" fascia sign
    southFace.box(-5.55, 3.53, 0.40, 3.26, 0.14, 0.24, limeCol);
    southFace.box(-5.55, 3.92, 0.39, 3.06, 0.68, 0.14, navySign);
    southFace.sign(-5.55, 3.92, 0.468, 3.00, 0.64, paintRamblerSign);

    // Rusticated tan limestone archway entrance east of Rambler corner bay (u = -1.65..+1.25)
    southFace.box(-0.20, 1.88, 0.26, 2.90, 3.84, 0.28, limeCol);
    southFace.box(-1.38, 1.84, 0.42, 0.46, 3.74, 0.22, '#c4b397'); // left rusticated pier
    southFace.box(0.98, 1.84, 0.42, 0.46, 3.74, 0.22, '#c4b397');  // right rusticated pier
    southFace.box(-0.20, 3.56, 0.44, 2.96, 0.34, 0.26, '#c4b397'); // limestone arch crown lintel
    southFace.box(-0.20, 1.56, 0.32, 1.86, 2.86, 0.12, '#1c1f24'); // recessed dark glass vestibule
    southFace.glow(-0.20, 1.56, 0.39, 1.48, 2.44, 0.03, '#4c555f');
    southFace.box(-0.20, 2.38, 0.42, 1.64, 0.07, 0.08, frameCol);
    southFace.box(-0.20, 1.24, 0.42, 0.07, 2.32, 0.08, frameCol);
    southFace.box(-0.08, 1.12, 0.47, 0.03, 0.34, 0.04, brassCol);  // brass door pulls
    southFace.box(-0.32, 1.12, 0.47, 0.03, 0.34, 0.04, brassCol);
    southFace.box(-0.20, 0.03, 0.46, 2.10, 0.06, 0.40, '#363432'); // threshold step

    // East sage-green bay & second black-and-white striped awning (u = +1.25..+7.55)
    southFace.box(4.40, 1.72, 0.22, 6.30, 4.14, 0.24, sageCol);
    for (const bu of [1.46, 1.74, 7.06, 7.34]) {
      southFace.box(bu, 1.76, 0.355, 0.045, 3.88, 0.04, sageRib);
    }
    southFace.box(4.40, 0.20, 0.35, 5.10, 0.94, 0.12, sageCol);
    southFace.box(4.40, 0.68, 0.37, 5.14, 0.06, 0.14, frameCol);
    southFace.box(4.40, 2.66, 0.37, 5.14, 0.08, 0.14, frameCol);
    southFace.box(1.88, 1.67, 0.37, 0.10, 2.04, 0.14, frameCol);
    southFace.box(6.92, 1.67, 0.37, 0.10, 2.04, 0.14, frameCol);
    southFace.box(4.40, 1.67, 0.37, 0.08, 2.00, 0.10, frameCol);
    southFace.sign(3.14, 1.67, 0.345, 2.44, 1.90, (ctx, W, H) => {
      paintRamblerGlass(ctx, W, H, 2.44, 1.90);
    });
    southFace.sign(5.66, 1.67, 0.345, 2.44, 1.90, (ctx, W, H) => {
      paintRamblerGlass(ctx, W, H, 2.44, 1.90);
    });
    addStripedAwning(southFace, 1.45, 7.45, 2.48, 3.46, 0.34, 1.62);
  }

  // 1b. HUB CHAUNCEY LEASING OFFICE (108 Northwestern Ave — north west-facing bay of ID 71497514,
  // directly north of Greyhouse Coffee along Northwestern Ave: z = 466.9..486.1, yaw = -1.6079).
  // Verified from Mar 2026 Street View: dark slate-blue horizontal clapboard frieze (no awning),
  // black textured block bulkhead, silver-aluminum mullions, left 2-pane bay, recessed entry alcove,
  // and 4-pane display bank with periwinkle-blue & white leasing vinyls.
  {
    const cx = 501.014, cz = 476.50, yaw = -1.6079;
    const y = groundAt(cx - 1.0, cz);
    const w = k.wall(cx, y, cz, yaw);
    const totalW = 19.2; // u = -9.6 (north alley pier) to +9.6 (0.26 m north of Greyhouse frame)
    const friezeCol = '#2a3e4d';
    const battenCol = '#21323f';
    const bulkCol = '#1b1e23';
    const frameCol = '#c5ccd3';
    const periCol = '#6c86d6';
    const transomGlow = '#8b8378';

    // Helper: draw rich modern leasing-office interior glass backdrop inside aspect-corrected coords
    const paintPaneInterior = (ctx, W, H, pw, ph, drawOverlay) => {
      const sx = (W / H) / (pw / ph);
      ctx.save();
      ctx.scale(sx, 1);
      const LW = W / sx;
      // Tinted architectural glass looking into warm modern leasing lounge
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1c2530');
      g.addColorStop(0.22, '#2d3b49');
      g.addColorStop(0.55, '#464d52');
      g.addColorStop(0.84, '#2a3038');
      g.addColorStop(1, '#181d23');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, LW, H);
      // Warm interior recessed ceiling wash & modern pendant globe accents
      const wash = ctx.createLinearGradient(0, 0, 0, H * 0.45);
      wash.addColorStop(0, 'rgba(255, 224, 178, 0.24)');
      wash.addColorStop(1, 'rgba(255, 224, 178, 0.0)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, LW, H * 0.45);
      // Subtle interior lounge table / architectural wall silhouette
      ctx.fillStyle = 'rgba(18, 22, 28, 0.42)';
      ctx.fillRect(0, H * 0.74, LW, H * 0.26);
      ctx.fillStyle = 'rgba(255, 232, 198, 0.14)';
      ctx.fillRect(LW * 0.12, H * 0.18, LW * 0.76, 3);
      // Subtle diagonal glass sky reflection sheen
      ctx.fillStyle = 'rgba(195, 218, 240, 0.08)';
      ctx.beginPath();
      ctx.moveTo(LW * 0.08, 0); ctx.lineTo(LW * 0.34, 0);
      ctx.lineTo(LW * 0.14, H); ctx.lineTo(0, H);
      ctx.closePath(); ctx.fill();
      drawOverlay(ctx, LW, H);
      ctx.restore();
    };

    const paintFitted = (ctx, text, x, yPos, size, color, maxW, weight = '800') => {
      ctx.fillStyle = color;
      ctx.font = `${weight} ${size}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, yPos, maxW);
    };

    // Grounded backing cabinets (extending down to v = -0.35 to seal sidewalk slope cleanly)
    w.box(-6.8, 1.62, 0.20, 5.6, 3.96, 0.22, '#1c2229'); // north wing backing (-9.6..-4.0)
    w.box(-2.5, 1.62, 0.14, 3.0, 3.96, 0.14, '#181e25'); // recessed alcove backing (-4.0..-1.0)
    w.box(4.3, 1.62, 0.20, 10.6, 3.96, 0.22, '#1c2229'); // south 4-pane wing backing (-1.0..+9.6)

    // Full-width dark slate-blue horizontal clapboard frieze above windows (no awning)
    w.box(0, 3.27, 0.36, totalW + 0.08, 0.66, 0.14, friezeCol);
    for (const bv of [3.04, 3.19, 3.34, 3.49]) {
      w.box(0, bv, 0.432, totalW + 0.08, 0.024, 0.018, battenCol);
    }
    w.box(0, 3.62, 0.39, totalW + 0.14, 0.06, 0.18, '#aeb7c0'); // aluminum drip cap
    w.box(0, 2.93, 0.38, totalW + 0.10, 0.06, 0.16, frameCol);  // continuous silver transom lintel

    // Black painted brick/block bulkhead below display windows (interrupted at service door & alcove)
    w.box(-6.1, 0.16, 0.35, 4.2, 0.94, 0.10, bulkCol);  // left 2-pane bulkhead (-8.2..-4.0)
    w.box(4.3, 0.16, 0.35, 10.6, 0.94, 0.10, bulkCol);  // right 4-pane bulkhead (-1.0..+9.6)
    w.box(-6.1, 0.64, 0.37, 4.24, 0.055, 0.12, frameCol); // silver window sill
    w.box(4.3, 0.64, 0.37, 10.64, 0.055, 0.12, frameCol);

    // Far-left dark charcoal alley service door (u = -9.6..-8.2)
    w.box(-8.9, 1.46, 0.34, 1.38, 2.92, 0.08, '#23272d');
    w.box(-8.9, 1.24, 0.37, 1.04, 2.42, 0.06, '#1c2025');
    w.box(-9.56, 1.46, 0.37, 0.09, 2.92, 0.08, frameCol);
    w.box(-8.24, 1.46, 0.37, 0.09, 2.92, 0.08, frameCol);
    w.box(-8.52, 1.08, 0.42, 0.04, 0.24, 0.05, frameCol);

    // Left 2-pane display window bank (u = -8.2..-4.0): warm transom glow + mullions
    w.glow(-6.1, 2.69, 0.325, 4.02, 0.40, 0.03, transomGlow);
    w.box(-6.1, 1.78, 0.365, 0.07, 2.26, 0.07, frameCol);  // center vertical mullion
    w.box(-6.1, 2.48, 0.365, 4.18, 0.06, 0.07, frameCol);  // upper transom bar
    w.box(-4.04, 1.46, 0.38, 0.12, 2.92, 0.18, frameCol);  // north alcove corner post

    // Recessed entry alcove (u = -4.0..-1.0)
    w.box(-1.04, 1.46, 0.38, 0.12, 2.92, 0.18, frameCol);  // south alcove corner post
    w.box(-2.5, 0.02, 0.36, 2.96, 0.08, 0.56, '#393734');  // concrete threshold slab
    w.box(-2.5, 0.045, 0.44, 1.75, 0.03, 0.62, '#22252a'); // dark walk-off entry mat
    w.glow(-2.5, 2.90, 0.38, 0.52, 0.03, 0.24, '#ffe3ab'); // recessed soffit downlight
    // Recessed aluminum-framed glass door & sidelights (d = 0.25..0.30)
    w.glow(-2.5, 2.69, 0.24, 2.74, 0.40, 0.03, '#a9957a'); // warm alcove transom glow
    w.box(-2.5, 2.48, 0.28, 2.86, 0.08, 0.08, frameCol);   // door transom bar
    w.box(-3.16, 1.24, 0.28, 0.08, 2.48, 0.08, frameCol);  // left sidelight stile
    w.box(-1.84, 1.24, 0.28, 0.08, 2.48, 0.08, frameCol);  // right sidelight stile
    w.box(-2.5, 0.16, 0.28, 1.28, 0.30, 0.08, '#9aa3ac');  // aluminum door kickplate
    w.box(-2.5, 1.06, 0.33, 1.16, 0.055, 0.04, '#e3e8ed'); // horizontal push bar
    w.box(-2.00, 1.12, 0.36, 0.04, 0.38, 0.05, '#e3e8ed'); // vertical pull handle

    // Right 4-pane continuous display window bank (u = -1.0..+9.6)
    w.glow(4.3, 2.69, 0.325, 10.36, 0.40, 0.03, transomGlow);
    w.box(4.3, 2.48, 0.365, 10.52, 0.06, 0.07, frameCol);  // upper transom bar
    for (const mu of [1.65, 4.30, 6.95]) {
      w.box(mu, 1.78, 0.365, 0.07, 2.26, 0.07, frameCol);  // vertical mullions dividing 4 bays
    }
    w.box(9.55, 1.46, 0.37, 0.12, 2.92, 0.14, frameCol);   // south end jamb clear of Greyhouse

    // Mounted fascia signboards proud of clapboard battens (d = 0.46, clean backing trim at d = 0.45)
    w.box(-2.5, 3.27, 0.448, 3.08, 0.56, 0.025, '#1e2e3a');
    w.sign(-2.5, 3.27, 0.464, 3.02, 0.52, (ctx, W, H) => {
      ctx.fillStyle = friezeCol;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = periCol;
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, W - 16, H - 16);
      paintText(ctx, 'HUB CHAUNCEY', W / 2, H * 0.41, 44, '#f5f8fc', 'system-ui', '900');
      paintText(ctx, 'LEASING OFFICE  ·  108 NORTHWESTERN', W / 2, H * 0.78, 20, '#c0cff4', 'system-ui', '700');
    });
    w.box(4.3, 3.27, 0.448, 3.36, 0.50, 0.025, '#1e2e3a');
    w.sign(4.3, 3.27, 0.464, 3.30, 0.46, (ctx, W, H) => {
      ctx.fillStyle = friezeCol;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(180, 198, 240, 0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 8, W - 16, H - 16);
      paintText(ctx, 'HUB ON CAMPUS  ·  WEST LAFAYETTE', W / 2, H * 0.52, 25, '#eef3fa', 'system-ui', '800');
    });

    // Left 2-pane glass interiors + periwinkle corner decals (no mullions crossing text!)
    w.sign(-7.17, 1.56, 0.34, 2.02, 1.78, (ctx, W, H) => {
      paintPaneInterior(ctx, W, H, 2.02, 1.78, (c, LW, LH) => {
        c.fillStyle = periCol;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(44, 0); c.quadraticCurveTo(18, 18, 0, 44); c.closePath(); c.fill();
        paintFitted(c, 'HUB', LW * 0.52, LH * 0.44, 34, '#ffffff', LW * 0.84, '900');
        paintFitted(c, 'CHAUNCEY', LW * 0.52, LH * 0.67, 13, '#cad8ff', LW * 0.84, '700');
      });
    });
    w.sign(-5.08, 1.56, 0.34, 1.94, 1.78, (ctx, W, H) => {
      paintPaneInterior(ctx, W, H, 1.94, 1.78, (c, LW, LH) => {
        c.fillStyle = periCol;
        c.beginPath(); c.moveTo(LW, LH); c.lineTo(LW - 44, LH); c.quadraticCurveTo(LW - 18, LH - 18, LW, LH - 44); c.closePath(); c.fill();
        paintFitted(c, 'LIVE NEW', LW * 0.48, LH * 0.44, 22, '#ffffff', LW * 0.84, '900');
        paintFitted(c, 'NOW LEASING', LW * 0.48, LH * 0.66, 13, '#cad8ff', LW * 0.84, '700');
      });
    });

    // Recessed entry alcove glass door & sidelights (clean aspect-corrected vinyls)
    w.sign(-2.5, 1.38, 0.258, 2.74, 2.12, (ctx, W, H) => {
      paintPaneInterior(ctx, W, H, 2.74, 2.12, (c, LW, LH) => {
        // Left sidelight stacked HUB outline
        c.strokeStyle = 'rgba(255,255,255,0.72)';
        c.lineWidth = 1.6;
        c.font = '900 18px system-ui';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        for (const ry of [0.24, 0.44, 0.64]) c.strokeText('HUB', LW * 0.13, LH * ry);
        // Center door shield & leasing hours
        c.strokeStyle = '#ffffff';
        c.lineWidth = 2.4;
        c.strokeRect(LW * 0.32, LH * 0.16, LW * 0.36, LH * 0.46);
        paintFitted(c, 'HUB', LW * 0.50, LH * 0.31, 20, '#ffffff', LW * 0.32, '900');
        paintFitted(c, 'LEASING OFFICE', LW * 0.50, LH * 0.48, 8.5, '#cad8ff', LW * 0.32, '700');
        paintFitted(c, 'M-F 10-7 · SAT 10-5', LW * 0.50, LH * 0.57, 7, '#eef3fa', LW * 0.32, '600');
        // Right sidelight periwinkle corner accent
        c.fillStyle = periCol;
        c.beginPath(); c.moveTo(LW, 0); c.lineTo(LW - 26, 0); c.lineTo(LW, 26); c.closePath(); c.fill();
      });
    });

    // Right 4-pane window bank — 4 individual panes, zero mullions crossing text!
    w.sign(0.32, 1.56, 0.34, 2.54, 1.78, (ctx, W, H) => {
      paintPaneInterior(ctx, W, H, 2.54, 1.78, (c, LW, LH) => {
        c.fillStyle = periCol;
        c.fillRect(8, 18, 5, LH - 36);
        paintFitted(c, 'NEW APARTMENTS', LW * 0.53, LH * 0.38, 17, '#ffffff', LW * 0.86, '900');
        paintFitted(c, 'FALL 2027', LW * 0.53, LH * 0.58, 22, '#cad8ff', LW * 0.86, '900');
      });
    });
    w.sign(2.98, 1.56, 0.34, 2.54, 1.78, (ctx, W, H) => {
      paintPaneInterior(ctx, W, H, 2.54, 1.78, (c, LW, LH) => {
        paintFitted(c, 'FOLLOW ALONG', LW * 0.50, LH * 0.40, 14, '#cad8ff', LW * 0.86, '700');
        paintFitted(c, '@hubchauncey', LW * 0.50, LH * 0.58, 20, '#ffffff', LW * 0.86, '800');
      });
    });
    w.sign(5.62, 1.56, 0.34, 2.54, 1.78, (ctx, W, H) => {
      paintPaneInterior(ctx, W, H, 2.54, 1.78, (c, LW, LH) => {
        paintFitted(c, 'LIVE LIKE', LW * 0.50, LH * 0.36, 19, '#ffffff', LW * 0.86, '900');
        paintFitted(c, 'A CLASSIC', LW * 0.50, LH * 0.56, 21, '#ffffff', LW * 0.86, '900');
        paintFitted(c, 'hubchauncey.com', LW * 0.50, LH * 0.76, 13, '#cad8ff', LW * 0.86, '700');
      });
    });
    w.sign(8.24, 1.56, 0.34, 2.48, 1.78, (ctx, W, H) => {
      paintPaneInterior(ctx, W, H, 2.48, 1.78, (c, LW, LH) => {
        // Signature periwinkle-blue Hub shield crest in right pane (matches Mar 2026 Street View)
        const sx0 = LW * 0.50;
        c.fillStyle = periCol;
        c.beginPath();
        c.moveTo(sx0 - 28, 22); c.lineTo(sx0 + 28, 22); c.lineTo(sx0 + 28, 66);
        c.quadraticCurveTo(sx0, 98, sx0 - 28, 66); c.closePath(); c.fill();
        paintFitted(c, 'H', sx0, 56, 30, '#ffffff', 44, '900');
        paintFitted(c, 'TOUR TODAY', sx0, 108, 13, '#e4ecff', LW * 0.84, '800');
      });
    });
  }

  // 2. MAD MUSHROOM PIZZA (320 W State St, ID 116427224) is now modeled in full by
  // src/landmarks/state-street-commons.js (covered SW arcade, gooseneck signs, patio & balconies).

  // 3. CHAUNCEY HILL MALL / STRINGS RAMEN SE CORNER (135 S Chauncey Ave, ID 116427239)
  // Exact OSM 3.54m chamfered SE corner: [570.7, 504.0] -> [568.3, 506.6], mid = (569.50, 505.30), yaw = 0.825.
  // Located 14+ meters east of AM:PM (x = 554.9) — leaves AM:PM completely untouched!
  {
    const cx = 569.50, cz = 505.30, yaw = 0.825;
    const y = groundAt(cx + 0.8, cz + 0.7);
    const w = k.wall(cx, y, cz, yaw);
    // Backing surround cleanly BEHIND the recessed portal (front face d = 0.01) so warm interior shines out!
    w.box(0, 1.98, -0.07, 3.84, 3.96, 0.16, '#231e1c');
    // Flanking limestone architectural corner piers with warm Japanese cedar-slat inner reveals
    for (const s of [-1, 1]) {
      w.box(s * 1.84, 1.98, 0.16, 0.30, 3.96, 0.34, '#c8bba7');
      w.box(s * 1.66, 1.68, 0.22, 0.12, 3.36, 0.28, '#9e6b3f'); // warm natural cedar vertical trim
      // Warm brass architectural wall sconce on each pier
      w.box(s * 1.84, 2.32, 0.36, 0.12, 0.24, 0.10, '#2b2420');
      w.glow(s * 1.84, 2.32, 0.42, 0.08, 0.16, 0.03, '#ffd285');
    }
    // Warm cedar transom frieze strip above the glowing doors
    w.box(0, 3.24, 0.24, 3.44, 0.16, 0.24, '#8d5b34');
    // Glowing recessed double glass entry doors, sidelights & warm interior ramen-bar backdrop
    k.portal(w, 3.26, 3.22, {
      frame: '#231c19',
      kick: '#3a281d',
      glass: '#f2b866',
      interior: '#f2ae58',
      handle: '#e5c17a',
      recess: 0.36,
      sidelights: true,
      doubleDoor: true,
      stripe: '#b8322a',
    });
    // Traditional dark-cedar Japanese shoji transom lattice & crisp illuminated RAMEN sign inside the transom
    w.box(0, 0.96, 0.16, 2.86, 0.06, 0.04, '#362319');
    w.sign(0, 2.82, 0.20, 1.32, 0.34, (ctx, W, H) => {
      ctx.fillStyle = '#261815';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#ff6a4a';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      paintText(ctx, 'OPEN  ·  RAMEN  ·  麺', W / 2, H * 0.53, 40, '#ff8e6b', 'system-ui', '900');
    });
    // Illuminated wooden wall-mounted menu box on the right pier with crisp printed ramen menu header
    w.box(1.78, 1.48, 0.36, 0.56, 0.72, 0.09, '#3b2619');
    w.sign(1.78, 1.48, 0.415, 0.46, 0.60, (ctx, W, H) => {
      ctx.fillStyle = '#fbf0d9';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#b82e26';
      ctx.fillRect(0, 0, W, 32);
      paintText(ctx, 'RAMEN MENU', W / 2, 17, 20, '#fff7e8', 'system-ui', '900');
      ctx.fillStyle = '#3a2a20';
      for (let r = 0; r < 5; r++) {
        ctx.fillRect(34, 44 + r * 15, W - 110, 5);
        ctx.fillRect(W - 60, 44 + r * 15, 28, 5);
      }
    });
    // Cantilevered dark-timber & gold-trimmed canopy with warm cedar soffit & 3 downlights
    k.canopy(w, 4.02, 3.34, 1.54, 0.50, '#231c1a', '#d8a056', 3);
    w.box(0, 3.35, 0.84, 3.84, 0.04, 1.38, '#9c683d'); // warm cedar wood soffit ceiling
    // Two glowing hanging Japanese chochin paper lanterns suspended beneath the canopy!
    for (const s of [-1, 1]) {
      const lx = s * 1.42, lz = 1.06;
      w.box(lx, 3.16, lz, 0.025, 0.36, 0.025, '#1d1918');       // lantern cord
      w.box(lx, 2.97, lz, 0.22, 0.045, 0.22, '#1f1a18');        // black lacquered top cap
      w.glow(lx, 2.75, lz, 0.28, 0.38, 0.28, s < 0 ? '#ff6f48' : '#ffd280'); // glowing crimson & cream chochin
      w.box(lx, 2.75, lz, 0.295, 0.025, 0.295, '#3b1c18');      // center bamboo rib
      w.box(lx, 2.54, lz, 0.20, 0.045, 0.20, '#1f1a18');        // black bottom ring
    }
    w.sign(0, 3.59, 1.68, 3.78, 0.44, (ctx, W, H) => {
      ctx.fillStyle = '#201816';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#e6af62';
      ctx.lineWidth = 5;
      ctx.strokeRect(8, 8, W - 16, H - 16);
      // Red Japanese hanko stamp badge on left
      ctx.fillStyle = '#c83228';
      ctx.fillRect(28, 28, 64, 72);
      paintText(ctx, '麺', 60, 66, 44, '#fff4df', 'serif', 'bold');
      paintText(ctx, 'STRINGS RAMEN', W * 0.56, H * 0.43, 40, '#fff2db', 'system-ui', '900');
      paintText(ctx, 'AUTHENTIC JAPANESE RAMEN SHOP', W * 0.56, H * 0.76, 17, '#e6b873', 'system-ui', '700');
    });
  }

  // 4. CHAUNCEY SQUARE / NOODLES & COMPANY SW CORNER (102 N Chauncey Ave, ID 302408404)
  // Exact OSM 7.29m grand chamfered SW corner: [590.6, 502.1] -> [595.5, 507.5], mid = (593.05, 504.80), yaw = -0.834.
  {
    const cx = 593.05, cz = 504.80, yaw = -0.834;
    const y = groundAt(cx - 0.8, cz + 0.8);
    const w = k.wall(cx, y, cz, yaw);
    w.box(0, 2.08, -0.07, 7.18, 4.16, 0.16, '#3b2b20');
    for (const px of [-3.46, -1.78, 1.78, 3.46]) {
      w.box(px, 2.08, 0.16, 0.32, 4.16, 0.34, '#c7b8a2');
    }
    w.box(0, 4.18, 0.22, 7.42, 0.22, 0.46, '#d1c3ae');
    // Central recessed double-door portal + flanking illuminated display bays
    k.portal(w, 3.24, 3.38, {
      frame: '#2b201a',
      kick: '#3c2618',
      glass: '#4c5b63',
      interior: '#e3a24c',
      handle: '#e5c17a',
      recess: 0.38,
      sidelights: true,
      doubleDoor: true,
    });
    k.cornerBayWindow(w, -2.62, 1.38, 0.42, 2.84, '#2b201a', '#3a2519', '#df9b47');
    k.cornerBayWindow(w, 2.62, 1.38, 0.42, 2.84, '#2b201a', '#3a2519', '#df9b47');
    k.canopy(w, 7.26, 3.44, 1.56, 0.56, '#4c2e1c', '#e8be59', 3);
    w.sign(0, 3.72, 1.70, 6.60, 0.48, (ctx, W, H) => {
      ctx.fillStyle = '#4c2e1c';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#edc45f';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, W - 16, H - 16);
      paintText(ctx, 'NOODLES & COMPANY', W / 2, H * 0.52, 42, '#f5cf6e', 'system-ui', '900');
    });

    // 4b. Chauncey Square NW Residential Lobby Corner (Columbia St & N Chauncey Ave)
    // Exact OSM 5.09m chamfered NW corner: [595.5, 426.4] -> [591.9, 430.0], mid = (593.70, 428.20), yaw = -2.356.
    const lcx = 593.70, lcz = 428.20, lyaw = -2.356;
    const ly = groundAt(lcx - 0.8, lcz - 0.8);
    const lw = k.wall(lcx, ly, lcz, lyaw);
    lw.box(0, 1.98, -0.07, 4.90, 3.96, 0.16, '#282c31');
    k.portal(lw, 4.30, 3.28, {
      frame: '#23272c',
      kick: '#2c3138',
      glass: '#536874',
      interior: '#dfad64',
      handle: '#d8d2c6',
      recess: 0.34,
      sidelights: true,
      doubleDoor: true,
    });
    k.canopy(lw, 4.96, 3.34, 1.38, 0.38, '#262b30', '#c7baa5', 2);
    lw.sign(0, 3.53, 1.50, 4.20, 0.32, (ctx, W, H) => {
      ctx.fillStyle = '#262b30';
      ctx.fillRect(0, 0, W, H);
      paintText(ctx, 'CHAUNCEY SQUARE  ·  102 N CHAUNCEY', W / 2, H * 0.52, 24, '#ede2cc', 'Georgia', 'bold');
    });
  }

  // 5. CHASE BANK FLATIRON PROW & WALK-UP ATM (100 S Chauncey Ave, ID 116427263 — SE island facing Chauncey Plaza)
  // Exact OSM west prow: [508.3, 523.7] -> [508.2, 526.4], mid = (508.25, 525.05), yaw = -1.608.
  {
    const cx = 508.25, cz = 525.05, yaw = -1.608;
    const y = groundAt(cx - 1.0, cz);
    const w = k.wall(cx, y, cz, yaw);

    // Helper: draw iconic 4-wedge Chase octagon mark centered at (ox, oy) with radius r
    const drawChaseOctagon = (ctx, ox, oy, r, col = '#ffffff', sx = 1) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(sx, 1);
      ctx.fillStyle = col;
      // 4 crisp trapezoidal bars around a hollow center square (Chase logo geometry)
      const ir = r * 0.34;
      const drawBar = (rot) => {
        ctx.save();
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(-ir, -r);
        ctx.lineTo(r * 0.42, -r);
        ctx.lineTo(r * 0.86, -r * 0.56);
        ctx.lineTo(ir, -ir);
        ctx.lineTo(-ir, -ir);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      for (let q = 0; q < 4; q++) drawBar(q * Math.PI * 0.5);
      ctx.restore();
    };

    // Architectural limestone surround backdrop kept cleanly BEHIND the ATM fascia (front face d = +0.14)
    w.box(0, 1.96, 0.02, 2.86, 3.92, 0.24, '#cfc9be');
    w.box(0, 0.16, 0.06, 2.90, 0.32, 0.28, '#4a4e54'); // dark granite base plinth
    for (const s of [-1, 1]) {
      w.box(s * 1.34, 1.66, 0.14, 0.18, 3.32, 0.24, '#1b2b3d'); // navy-anodized vertical framing piers
    }
    // Grounded concrete standing pad & dark anti-slip walk-up mat
    w.box(0, 0.025, 0.56, 2.20, 0.05, 0.92, '#7d7a74');
    w.box(0, 0.048, 0.62, 1.46, 0.02, 0.68, '#24282e');

    // --- WALK-UP CHASE THROUGH-THE-WALL ATM KIOSK (proud at d = +0.14..+0.58) ---
    // Royal Chase Blue outer surround cabinet & angled protective glare/rain hood
    w.box(0, 1.24, 0.23, 1.46, 2.40, 0.20, '#124b92');
    w.box(0, 2.38, 0.40, 1.50, 0.14, 0.40, '#0f3f7c');         // overhanging blue top glare hood
    w.box(0, 2.46, 0.41, 1.54, 0.04, 0.42, '#cfd9e4');         // brushed-silver hood trim cap
    for (const s of [-1, 1]) {
      w.box(s * 0.72, 1.96, 0.38, 0.06, 0.76, 0.30, '#0f3f7c'); // upper side glare/privacy cheek wings
    }
    // Overhead bright LED task downlight bar under the ATM hood lighting up screen & keypad
    w.glow(0, 2.30, 0.42, 0.94, 0.028, 0.10, '#f2f8ff');

    // Illuminated Chase 24-Hour ATM header panel (above the stainless fascia)
    w.box(0, 2.16, 0.335, 1.24, 0.24, 0.03, '#0b2d59');
    w.sign(0, 2.16, 0.355, 1.20, 0.22, (ctx, W, H) => {
      ctx.fillStyle = '#0e4180';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#7bb8f5';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, W - 8, H - 8);
      drawChaseOctagon(ctx, 64, H * 0.5, 34, '#ffffff', 0.74);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 37px system-ui';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('CHASE  24-HR ATM', 112, H * 0.52, W - 130);
    });

    // Brushed stainless-steel upper ATM fascia plate + lower heavy-duty vault body
    w.box(0, 1.38, 0.34, 1.22, 1.30, 0.07, '#c2c8cf');         // upper stainless bezel plate
    w.box(0, 0.38, 0.29, 1.24, 0.70, 0.22, '#3a414a');         // lower charcoal-steel vault base
    w.box(0, 0.69, 0.35, 1.24, 0.055, 0.14, '#144c8f');        // Chase blue lower trim bar
    w.box(0, 0.06, 0.26, 1.20, 0.12, 0.18, '#1e2228');         // recessed toe-kick

    // Recessed anti-glare LCD monitor frame + glowing backlit Chase ATM Touchscreen UI
    w.box(-0.10, 1.56, 0.385, 0.66, 0.50, 0.04, '#1c2128');    // black screen bezel
    w.glow(-0.10, 1.56, 0.398, 0.57, 0.41, 0.014, '#7bd0ff');  // ambient backlit glow halo
    // Aspect-corrected 4:3 Chase ATM touchscreen sign (virtual 172x128 mapped cleanly into 512x128 slot)
    w.sign(-0.10, 1.56, 0.412, 0.56, 0.40, (ctx, W, H) => {
      const sx = W / 172;
      ctx.save();
      ctx.scale(sx, 1);
      // Bright backlit Chase blue-to-ice-white LCD gradient
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0f56a8');
      g.addColorStop(0.32, '#1a75d2');
      g.addColorStop(0.33, '#eef6ff');
      g.addColorStop(1, '#dcebf9');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 172, H);
      // Top blue Chase banner with octagon
      drawChaseOctagon(ctx, 24, 21, 11, '#ffffff', 1);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 13px system-ui';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('CHASE', 40, 22);
      ctx.fillStyle = '#bfe0ff';
      ctx.font = '600 8px system-ui';
      ctx.textAlign = 'right';
      ctx.fillText('24/7 ATM', 162, 22);
      // Main welcome prompt
      ctx.fillStyle = '#102a46';
      ctx.font = '800 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('Insert or Tap Card', 86, 56);
      // 4 Fast-Cash on-screen button pills flanking left & right edges
      const pills = [
        [6, 70, '$20'], [6, 96, '$60'],
        [124, 70, '$40'], [124, 96, '$100'],
      ];
      for (const [px, py, txt] of pills) {
        ctx.fillStyle = '#1560b4';
        ctx.fillRect(px, py, 42, 18);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 10px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(txt, px + 21, py + 10);
      }
      ctx.fillStyle = '#2d5882';
      ctx.font = '600 8px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('FAST CASH', 86, 92);
      ctx.restore();
    });

    // 4 tactile metallic soft-keys along BOTH left & right sides of the touchscreen
    for (const side of [-1, 1]) {
      const kx = -0.10 + side * 0.375;
      for (let b = 0; b < 4; b++) {
        w.box(kx, 1.41 + b * 0.095, 0.388, 0.048, 0.032, 0.025, '#8f98a3');
      }
    }

    // Right-side Contactless Tap-to-Pay Reader + Illuminated Green Card Reader Slot + Receipt Slot
    w.box(0.41, 1.72, 0.388, 0.15, 0.17, 0.032, '#1c222a');    // NFC contactless tap pad
    w.glow(0.41, 1.73, 0.408, 0.08, 0.06, 0.01, '#68d4ff');    // glowing contactless wave icon
    w.box(0.41, 1.50, 0.394, 0.16, 0.075, 0.045, '#1a2026');   // card reader housing
    w.glow(0.41, 1.50, 0.420, 0.12, 0.028, 0.014, '#38f28e');  // iconic glowing emerald-green card slot LED
    w.box(0.41, 1.31, 0.386, 0.15, 0.055, 0.03, '#222830');    // receipt dispenser bezel
    w.box(0.41, 1.30, 0.405, 0.085, 0.012, 0.025, '#f2f4f7');  // white receipt slot lip

    // Wide-angle stainless overhead privacy mirror & pinhole security camera dome
    w.box(0.38, 1.92, 0.385, 0.18, 0.09, 0.028, '#b9c6d4');    // convex mirror panel
    w.box(-0.10, 1.92, 0.388, 0.055, 0.055, 0.03, '#171b20');  // security camera pinhole housing

    // Slanted Stainless-Steel PIN Keypad Console Shelf + Privacy Shield + Color-Coded Keys
    w.box(0, 1.07, 0.45, 1.20, 0.14, 0.24, '#aeb5be', 0.24);   // sloped console shelf
    w.box(0, 1.00, 0.44, 1.20, 0.04, 0.22, '#4a525c');         // dark underside support lip
    // Recessed numeric stainless PIN keypad + raised privacy hood wings
    w.box(-0.10, 1.135, 0.455, 0.34, 0.032, 0.17, '#272e36', 0.24);
    for (const s of [-1, 1]) {
      w.box(-0.10 + s * 0.185, 1.165, 0.455, 0.024, 0.09, 0.17, '#1d232b', 0.24); // PIN privacy wings
    }
    w.box(-0.15, 1.155, 0.458, 0.16, 0.018, 0.12, '#cfd6de', 0.24); // 3x4 metallic number grid
    // Color-coded Red CANCEL / Yellow CLEAR / Green ENTER function keys
    w.box(0.01, 1.168, 0.422, 0.058, 0.020, 0.030, '#d9383a', 0.24);
    w.box(0.01, 1.158, 0.460, 0.058, 0.020, 0.030, '#e5b82e', 0.24);
    w.box(0.01, 1.148, 0.498, 0.058, 0.020, 0.030, '#2bb85c', 0.24);

    // Lower Recessed Cash Dispenser Tray & Check/Cash Deposit Slot
    w.box(-0.12, 0.85, 0.385, 0.38, 0.11, 0.045, '#191e24');   // cash dispenser pocket
    w.box(-0.12, 0.80, 0.405, 0.38, 0.024, 0.06, '#8b949f');   // stainless cash catch lip
    w.glow(-0.12, 0.915, 0.408, 0.18, 0.014, 0.01, '#4df096'); // cash ready status bar
    w.box(0.32, 0.85, 0.385, 0.26, 0.085, 0.04, '#1b2028');    // envelope-free deposit slot

    // Flanking Stainless-Steel Protective Security Bollards + Compact Receipt Trash Bin (left, clear of right lamppost)
    for (const s of [-1, 1]) {
      w.box(s * 0.92, 0.44, 0.68, 0.12, 0.88, 0.12, '#9fa8b2');
      w.box(s * 0.92, 0.90, 0.68, 0.13, 0.05, 0.13, '#144c8f'); // Chase blue bollard cap ring
    }
    w.box(-1.02, 0.36, 0.34, 0.26, 0.72, 0.26, '#2a3038');     // receipt bin next to ATM
    w.box(-1.02, 0.74, 0.34, 0.28, 0.04, 0.28, '#8d96a0');

    // Cantilevered Blue Chase Canopy & Crisp CHASE · ATM Marquee Sign
    k.canopy(w, 3.16, 3.30, 1.38, 0.44, '#144c8f', '#dce8f5', 2);
    w.sign(0, 3.52, 1.50, 2.84, 0.38, (ctx, W, H) => {
      ctx.fillStyle = '#144c8f';
      ctx.fillRect(0, 0, W, H);
      drawChaseOctagon(ctx, 92, H * 0.52, 34, '#ffffff', 0.56);
      paintText(ctx, 'CHASE  ·  ATM', W * 0.55, H * 0.52, 42, '#f5faff', 'system-ui', '900');
    });
  }

  // 6. POTBELLY SANDWICH SHOP SE CORNER (117 Northwestern Ave, ID 107141384 — east Northwestern Ave entry)
  // Building SE corner at [482.9, 452.8] under green fascia & brown mansard roof.
  {
    const cx = 482.96, cz = 448.8, yaw = 1.562;
    const y = groundAt(cx + 0.9, cz);
    const w = k.wall(cx, y, cz, yaw);
    k.portal(w, 2.86, 3.12, {
      frame: '#2f241b',
      kick: '#3b2a1e',
      glass: '#4b5a5f',
      interior: '#e39e4c',
      handle: '#deb97a',
      recess: 0.30,
      sidelights: true,
      doubleDoor: false,
    });
    k.canopy(w, 3.26, 3.16, 1.15, 0.28, '#285b42', '#e8c19a', 2);
  }

  // 7. GRANITE STUDENT LIVING SE CORNER LOBBY (Northwestern Ave & Fowler Ave, ID 301838019)
  {
    const cx = 481.25, cz = 367.85, yaw = 0.78;
    const y = groundAt(cx + 0.9, cz + 0.9);
    const w = k.wall(cx, y, cz, yaw);
    w.box(0, 1.98, -0.07, 3.20, 3.96, 0.16, '#262b30');
    k.portal(w, 2.74, 3.24, {
      frame: '#21262b',
      kick: '#2a3036',
      glass: '#536874',
      interior: '#dfad62',
      handle: '#d4ccc0',
      recess: 0.32,
      doubleDoor: true,
    });
    k.canopy(w, 3.36, 3.30, 1.32, 0.36, '#23282e', '#d6c8b2', 2);
    w.sign(0, 3.48, 1.44, 2.90, 0.30, (ctx, W, H) => {
      ctx.fillStyle = '#23282e';
      ctx.fillRect(0, 0, W, H);
      paintText(ctx, 'GRANITE STUDENT LIVING', W / 2, H * 0.52, 30, '#f2e8d6', 'system-ui', '800');
    });
  }

  // 8. CAMPUS EDGE ON PIERCE (134 Pierce St, ID 886359911)
  // Full recessed architectural lobby vestibule, canopy, signage & courtyard are now
  // modeled natively inside src/landmarks/edge.js aligned to the true recessed Pierce St podium.

  const chaunceyMats = k.finish(chaunceyGroup, 'Chauncey Corner Entrances');
  scene.add(chaunceyGroup);
  clusters.push({ group: chaunceyGroup, x: 505, z: 495, ...chaunceyMats });

  // ---------------------------------------------------------------------------
  // CLUSTER 2: Grant & State St Corner — UNIVERSITY BOOK STORE (360 W State St, ID 117396621)
  // Exact OSM 3.61m 45° chamfered SW corner: [300.9, 496.6] -> [303.5, 499.1],
  // mid = (302.20, 497.85), n = (-0.69, 0.72), yaw = -0.766, right across from PMU & Rawls Hall!
  // ---------------------------------------------------------------------------
  const ubsGroup = new T.Group();
  ubsGroup.name = 'University Book Store Corner Entrance';
  const ku = makeKit(world.evening);
  {
    const cx = 302.20, cz = 497.85, yaw = -0.766;
    const y = groundAt(cx - 0.8, cz + 0.8);
    const w = ku.wall(cx, y, cz, yaw);
    // Warm limestone & bronze corner surround cleanly behind portal glazing
    w.box(0, 1.98, -0.07, 3.85, 3.96, 0.16, '#242220');
    w.box(-1.90, 1.98, 0.16, 0.30, 3.96, 0.34, '#c7b8a3');
    w.box(1.90, 1.98, 0.16, 0.30, 3.96, 0.34, '#c7b8a3');
    ku.portal(w, 3.46, 3.30, {
      frame: '#1d1c1a',
      kick: '#292622',
      glass: '#4b5b63',
      interior: '#e3ac5e',
      handle: '#dfbe78',
      recess: 0.38,
      sidelights: true,
      doubleDoor: true,
      stripe: '#cfb991',
    });
    // Sloped tan standing-seam corner canopy mitering seamlessly into State St & Grant St mansards
    w.box(0, 4.18, 0.82, 4.35, 0.16, 2.25, '#b8a58c', 0.62);
    ku.canopy(w, 4.24, 3.36, 1.54, 0.50, '#191a1c', '#cfb991', 2);
    w.sign(0, 3.61, 1.68, 3.94, 0.44, (ctx, W, H) => {
      ctx.fillStyle = '#18191b';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#cfb991';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, W - 16, H - 16);
      paintText(ctx, 'UNIVERSITY BOOK STORE', W / 2, H * 0.52, 34, '#e6c98e', 'Georgia', 'bold');
    });
    // Flanking corner display windows along Grant St (west) & W State St (south)
    const grantFace = ku.wall(300.62, y, 493.8, -1.554);
    ku.cornerBayWindow(grantFace, 0, 3.4, 0.42, 2.86, '#1f1e1c', '#2a2622', '#e0a85b');
    const stateFace = ku.wall(306.4, y, 499.18, -0.023);
    ku.cornerBayWindow(stateFace, 0, 3.4, 0.42, 2.86, '#1f1e1c', '#2a2622', '#e0a85b');
  }
  const ubsMats = ku.finish(ubsGroup, 'University Book Store Corner');
  scene.add(ubsGroup);
  clusters.push({ group: ubsGroup, x: 302.2, z: 497.8, ...ubsMats });

  // Distance-culled updater (0 tris / 0 draw calls at Engineering Fountain & occluded 210 W Wood St on Low & Medium!)
  let lastEvening = -1;
  return function updateCornerEntrances(px, pz, quality = 1, active = true) {
    const radius = quality === 0 ? 185 : quality === 1 ? 210 : 420;
    const ev = world.evening?.value ?? 0.5;
    const dusk = Math.max(0, Math.min(1, (ev - 0.16) / 0.56));
    const tintDirty = Math.abs(ev - lastEvening) > 0.02;
    if (tintDirty) lastEvening = ev;

    for (const c of clusters) {
      const vis = active && Math.hypot(c.x - px, c.z - pz) < radius;
      c.group.visible = vis;
      if (vis && tintDirty) {
        if (c.glowMat) {
          // Daytime: subtle shaded interior depth; dusk/night: warm inviting architectural glow
          const kGlow = 0.46 + dusk * 0.64;
          c.glowMat.color.setRGB(kGlow, kGlow * (0.98 - dusk * 0.03), kGlow * (0.95 - dusk * 0.08));
        }
        if (c.signMat) {
          const kSign = 0.88 + dusk * 0.22;
          c.signMat.color.setRGB(kSign, kSign * (0.99 - dusk * 0.02), kSign * (0.97 - dusk * 0.05));
        }
      }
    }
  };
}
