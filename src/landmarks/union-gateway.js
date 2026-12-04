import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// ============================================================================
// PURDUE MEMORIAL UNION EXTERIOR SIGNATURE LANDMARKS
// 1. Purdue University Gateway Arch (NW corner of State St & Grant St, 2019)
//    - Designed by Ayers Saint Gross + MKSK for Purdue's 150th Anniversary
//    - Monumental red-brick & Indiana limestone piers, flanking side portals
//      with integrated limestone benches, welded charcoal-black steel arch
//      truss with exposed bolts, double-sided illuminated "PURDUE UNIVERSITY"
//      nameplate, and inlaid bronze/granite Purdue Griffin seal medallion.
// 2. "PURDUE" Sculpted Topiary Hedge (PMU South Front Entrance Lawn)
//    - Exact OSM garden bed (x: 222.4..234.4, z: 462.2..466.1) directly south
//      of the PMU main steps, facing State Street.
//    - Beveled 3D sheared evergreen boxwood P-U-R-D-U-E letterforms with live
//      snow frost shader + sculpted 3D snow-cap pillows that accumulate and
//      rest visibly on top of the letters whenever it snows.
// ============================================================================

const GATEWAY = {
  x: 272.4,
  z: 489.3,
  // Diagonal walkway enters from (278.1, 495.4) toward PMU (257.7, 473.6) -> face SE toward State & Grant
  yaw: Math.atan2(278.1 - 257.7, 495.4 - 473.6),
};

const HEDGE = {
  x: 228.4,
  z: 464.15,
};

export const unionGatewayLandmarks = [
  [
    'Purdue University Gateway',
    'Purdue University Gateway',
    GATEWAY.x,
    GATEWAY.z,
    [280.6, 498.2, 0.09],
    'State St. & Grant St. (PMU Corner)',
    [278.4, 495.8],
    [GATEWAY.x, GATEWAY.z],
  ],
  [
    'PURDUE Hedge (PMU)',
    'PURDUE Hedge (PMU)',
    HEDGE.x,
    HEDGE.z,
    [228.4, 474.5, -0.04],
    'Purdue Memorial Union South Lawn',
    [228.4, 471.5],
    [HEDGE.x, HEDGE.z],
  ],
];

const C = {
  brick: '#7f4f42',
  brickDeep: '#684036',
  brickPaver: '#895b4c',
  limestone: '#b8b0a1',
  limestoneLight: '#ccc4b5',
  limestoneDark: '#928a7d',
  granite: '#414549',
  steel: '#23262b',
  steelMid: '#343940',
  steelBolt: '#585f68',
  gold: '#ceb174',
  goldBright: '#e5ca8c',
  mulch: '#3a2b20',
  warmLed: '#f7d188',
};

function freezeStatic(root) {
  root.traverse(obj => {
    obj.updateMatrix();
    obj.matrixAutoUpdate = false;
  });
  return root;
}

// Crisp high-contrast double-sided laser-cut steel arch nameplate ("PURDUE UNIVERSITY")
function makeArchNameplateTexture(lit = false) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  if (!lit) {
    // Matte charcoal-black structural steel plate with subtle industrial flange shadow & bolt rivets
    const bg = ctx.createLinearGradient(0, 0, 0, 176);
    bg.addColorStop(0, '#1e2126');
    bg.addColorStop(0.5, '#262a30');
    bg.addColorStop(1, '#1a1d22');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 176);

    // Top & bottom subtle steel flange trim
    ctx.fillStyle = '#3b4048';
    ctx.fillRect(0, 0, 1024, 9);
    ctx.fillRect(0, 167, 1024, 9);

    // Subtle Old Gold hairline inset
    ctx.strokeStyle = 'rgba(206, 177, 116, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 16, 988, 144);

    // Exposed structural bolt heads at left/right gusset ends
    ctx.fillStyle = '#4e545d';
    for (const bx of [38, 986]) {
      for (const by of [44, 88, 132]) {
        ctx.beginPath();
        ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp laser-cut uppercase serif/industrial lettering
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 72px "Trebuchet MS", "Arial Black", sans-serif';
    ctx.fillStyle = '#0e1013';
    ctx.fillText('PURDUE UNIVERSITY', 514, 93, 890);
    ctx.fillStyle = '#ece3cc';
    ctx.fillText('PURDUE UNIVERSITY', 512, 90, 890);
  } else {
    // Pure emissive mask for dusk/night warm backlit laser-cut letters + subtle Old Gold hairline frame
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 1024, 176);
    ctx.strokeStyle = 'rgba(218, 178, 102, 0.36)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 16, 988, 144);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 74px "Trebuchet MS", "Arial Black", sans-serif';
    ctx.shadowColor = '#ffd582';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffecc0';
    ctx.fillText('PURDUE UNIVERSITY', 512, 90, 880);
  }

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Circular bronze & granite Purdue Seal / Griffin medallion inlaid in the corner gateway plaza
function makeSealMedallionTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Honed dark granite background disc
  ctx.fillStyle = '#3c4044';
  ctx.fillRect(0, 0, 512, 512);

  // Outer & inner burnished bronze rings
  const cx = 256, cy = 256;
  ctx.strokeStyle = '#c9ab6b';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#9b814c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.stroke();

  // Inner dark bronze medallion core
  const inner = ctx.createRadialGradient(cx, cy, 18, cx, cy, 174);
  inner.addColorStop(0, '#5a4a35');
  inner.addColorStop(1, '#362d22');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.arc(cx, cy, 174, 0, Math.PI * 2);
  ctx.fill();

  // Stylized Purdue shield + griffin silhouette / Block P crest centerpiece
  ctx.strokeStyle = '#d4b572';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx - 72, cy - 82);
  ctx.lineTo(cx + 72, cy - 82);
  ctx.lineTo(cx + 72, cy + 12);
  ctx.quadraticCurveTo(cx + 68, cy + 78, cx, cy + 108);
  ctx.quadraticCurveTo(cx - 68, cy + 78, cx - 72, cy + 12);
  ctx.closePath();
  ctx.fillStyle = '#2a241d';
  ctx.fill();
  ctx.stroke();

  // Bold gold Block P + 1869 motto inside shield
  ctx.fillStyle = '#e0c27e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 108px Georgia, serif';
  ctx.fillText('P', cx, cy - 8);
  ctx.font = '700 28px Georgia, serif';
  ctx.fillStyle = '#d2b472';
  ctx.fillText('1869', cx, cy + 62);

  // Curved circular inscriptions top & bottom
  const drawArcText = (text, radius, startAngle, step, flip = false) => {
    ctx.save();
    ctx.font = '700 26px Georgia, serif';
    ctx.fillStyle = '#dfd0a8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < text.length; i++) {
      const a = startAngle + i * step;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2));
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };
  const topStr = 'PURDUE UNIVERSITY';
  drawArcText(topStr, 205, -Math.PI / 2 - (topStr.length - 1) * 0.055, 0.11, false);
  const botStr = 'WEST LAFAYETTE · INDIANA';
  drawArcText(botStr, 205, Math.PI / 2 + (botStr.length - 1) * 0.045, -0.09, true);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ============================================================================
// 1. PURDUE UNIVERSITY GATEWAY ARCH (STATE ST & GRANT ST CORNER)
// ============================================================================
function buildCornerGateway(scene, world, material) {
  const { x: cx, z: cz, yaw } = GATEWAY;
  const baseGround = world.ground(cx, cz) + 0.295;
  const b = landmarkBuilder(scene, { x: cx, y: baseGround, z: cz }, material);
  b.model.rotation.y = yaw;

  const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
  // Convert local (lx, lz) -> world ground offset relative to baseGround so sloped corner piers never float
  const localGroundOffset = (lx, lz) => {
    const wx = cx + lx * cosY + lz * sinY;
    const wz = cz - lx * sinY + lz * cosY;
    return world.ground(wx, wz) + 0.295 - baseGround;
  };

  const snowParts = [];
  const addSnowBox = (w, h, d, lx, ly, lz, ry = 0, rz = 0) => {
    const g = new T.BoxGeometry(w, h, d);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(lx, ly, lz);
    snowParts.push(g);
  };

  // --- Corner Gateway Plaza Apron & Inlaid Seal Ring ---
  b.add(new T.CylinderGeometry(5.55, 5.65, 0.036, 24).translate(0, 0.004, 0), C.limestoneLight, 3);
  b.add(new T.CylinderGeometry(5.26, 5.28, 0.040, 24).translate(0, 0.006, 0), C.brickPaver, 1);
  b.add(new T.CylinderGeometry(2.08, 2.12, 0.048, 24).translate(0, 0.010, 0), C.limestone, 3);
  b.add(new T.CylinderGeometry(1.78, 1.80, 0.054, 24).translate(0, 0.012, 0), C.granite, 4);

  const mainSpanHalf = 4.35; // 7.1m clear central diagonal pedestrian span

  // --- Twin Monumental Brick & Limestone Main Piers + Flanking Side Portals & Benches ---
  for (const side of [-1, 1]) {
    const px = side * mainSpanHalf;
    const gOff = localGroundOffset(px, 0);

    // Stepped Indiana limestone plinth base (sunk -0.25m into slope for airtight grounding)
    b.box(1.94, 0.68, 1.94, px, gOff + 0.14, 0, C.limestoneDark, 3);
    b.box(1.80, 0.15, 1.80, px, gOff + 0.55, 0, C.limestoneLight, 3);

    // Main Purdue red-brick masonry pier shaft (y = 0.62 .. 5.82)
    b.box(1.58, 5.20, 1.58, px, gOff + 3.22, 0, C.brick, 1);

    // Three crisp Indiana limestone horizontal reveal bands
    for (const by of [1.72, 3.56, 5.06]) {
      b.box(1.68, 0.17, 1.68, px, gOff + by, 0, C.limestoneLight, 3);
    }

    // Recessed darker-brick vertical accent panels on front & back pier faces
    for (const fz of [-0.80, 0.80]) {
      b.box(0.68, 1.48, 0.045, px, gOff + 2.64, fz, C.brickDeep, 1);
      b.box(0.68, 1.16, 0.045, px, gOff + 4.31, fz, C.brickDeep, 1);
    }

    // Stepped classical Indiana limestone cornice capital
    b.box(1.72, 0.16, 1.72, px, gOff + 5.88, 0, C.limestone, 3);
    b.box(1.94, 0.22, 1.94, px, gOff + 6.07, 0, C.limestoneLight, 3);
    b.box(1.66, 0.14, 1.66, px, gOff + 6.25, 0, C.limestoneDark, 3);
    addSnowBox(1.86, 0.08, 1.86, px, gOff + 6.21, 0);

    // Heavy bolted dark-steel arch saddle & exposed industrial gusset plates atop each main pier
    b.box(1.22, 0.14, 1.22, px, gOff + 6.38, 0, C.steel);
    b.box(0.92, 0.42, 0.92, px, gOff + 6.64, 0, C.steelMid);
    // Warm dusk pier architectural cornice uplights on front, back & inner faces (finish=5)
    for (const fz of [-0.76, 0.76]) {
      b.box(0.86, 0.07, 0.14, px, gOff + 5.76, fz, C.warmLed, 5);
    }
    b.box(0.14, 0.07, 0.86, px - side * 0.76, gOff + 5.76, 0, C.warmLed, 5);

    // --- Flanking Angled Side Portal + Secondary Pier + Low Brick/Limestone Seat Wall ---
    // Angles gracefully away from the corner (NE wing hugs Grant St edge; SW wing hugs State St edge)
    const wingYaw = -side * 0.44;
    const wc = Math.cos(wingYaw), ws = Math.sin(wingYaw);
    // Pivot point just outside main pier
    const ox = px + side * 0.78, oz = -0.08;
    const placeWing = (dist, w, h, d, yBase, col, fin = 0, snowTop = false) => {
      const lx = ox + side * dist * wc;
      const lz = oz - side * dist * ws;
      const gy = localGroundOffset(lx, lz);
      b.box(w, h, d, lx, gy + yBase + h * 0.5, lz, col, fin, wingYaw);
      if (snowTop) addSnowBox(w - 0.06, 0.065, d - 0.06, lx, gy + yBase + h + 0.03, lz, wingYaw);
    };

    // Bolted charcoal steel lintel beam spanning the 2.15m flanking side pedestrian portal
    placeWing(1.12, 2.38, 0.30, 0.54, 3.28, C.steel, 0, true);
    placeWing(1.12, 2.32, 0.07, 0.58, 3.58, C.gold, 0);
    // Vertical steel framing posts tucked against inner side of the side portal
    placeWing(0.10, 0.14, 3.30, 0.42, 0.0, C.steelMid, 0);
    placeWing(2.14, 0.14, 3.30, 0.42, 0.0, C.steelMid, 0);

    // Secondary brick & limestone portal end pier (3.85m tall)
    placeWing(2.68, 1.18, 0.52, 1.18, -0.14, C.limestoneDark, 3);
    placeWing(1.06 + 1.62, 1.04, 3.16, 1.04, 0.38, C.brick, 1);
    placeWing(2.68, 1.12, 0.14, 1.12, 1.88, C.limestoneLight, 3);
    placeWing(2.68, 1.24, 0.20, 1.24, 3.54, C.limestoneLight, 3, true);

    // Low brick-and-limestone seat wall extending along State St / Grant St approach (bench height 0.54m)
    placeWing(4.45, 2.48, 0.62, 0.68, -0.18, C.brick, 1);
    placeWing(4.45, 2.58, 0.12, 0.78, 0.44, C.limestoneLight, 3, true);
    // End bollard cap
    placeWing(5.84, 0.52, 0.88, 0.74, -0.16, C.limestone, 3, true);
  }

  // --- Iconic 2019 Welded Charcoal-Black Structural Steel Arch (Smooth Parabolic Profile) ---
  // Uses a smooth segmental parabola so pier shoulders join gracefully with zero vertical cliff,
  // and curves the proud double-sided nameplate along the exact same profile so zero truss bars clip text.
  const archSegs = 16;
  const span = mainSpanHalf - 0.52; // embeds cleanly ~0.27m into both main brick piers (inner face at +-3.56)
  const lowerY = u => 5.88 + 1.02 * (1 - u * u);
  const upperY = u => 6.94 + 1.18 * (1 - u * u);

  for (let i = 0; i < archSegs; i++) {
    const u0 = -1 + (2 * i) / archSegs;
    const u1 = -1 + (2 * (i + 1)) / archSegs;
    const um = (u0 + u1) * 0.5;
    const x0 = u0 * span, x1 = u1 * span;
    const xm = (x0 + x1) * 0.5;

    const ly0 = lowerY(u0), ly1 = lowerY(u1);
    const lLen = Math.hypot(x1 - x0, ly1 - ly0) + 0.04;
    const lAng = Math.atan2(ly1 - ly0, x1 - x0);
    const lym = (ly0 + ly1) * 0.5;

    const uy0 = upperY(u0), uy1 = upperY(u1);
    const uLen = Math.hypot(x1 - x0, uy1 - uy0) + 0.04;
    const uAng = Math.atan2(uy1 - uy0, x1 - x0);
    const uym = (uy0 + uy1) * 0.5;

    // Continuous curved lower & upper wide-flange steel arch chords (z in [-0.38, +0.38])
    b.add(new T.BoxGeometry(lLen, 0.18, 0.76).rotateZ(lAng).translate(xm, lym, 0), C.steel);
    b.add(new T.BoxGeometry(uLen, 0.20, 0.76).rotateZ(uAng).translate(xm, uym, 0), C.steel);
    // Subtle Old Gold crown edge bead & cap along top chord (z in [-0.40, +0.40], strictly above nameplate)
    b.add(new T.BoxGeometry(uLen, 0.065, 0.80).rotateZ(uAng).translate(xm, uym + 0.125, 0), C.gold);
    b.add(new T.BoxGeometry(lLen, 0.045, 0.79).rotateZ(lAng).translate(xm, lym - 0.105, 0), C.steelMid);
    addSnowBox(uLen * 0.96, 0.075, 0.74, xm, uym + 0.185, 0, 0, uAng);

    // Central solid curved steel web housing (|um| <= 0.76) vs open industrial shoulder truss struts (|um| > 0.76)
    const webH = Math.max(0.24, uym - lym - 0.16);
    if (Math.abs(um) <= 0.76) {
      b.add(new T.BoxGeometry(Math.max(lLen, uLen), webH, 0.72).rotateZ((lAng + uAng) * 0.5).translate(xm, (lym + uym) * 0.5, 0), C.steel);
    } else {
      for (const fz of [-0.26, 0.26]) {
        b.box(0.085, webH, 0.085, xm, (lym + uym) * 0.5, fz, C.steelMid);
      }
      b.box(0.08, 0.08, 0.58, xm, lym + 0.12, 0, C.steelBolt);
    }
  }

  const model = b.finish('Purdue University Gateway');

  // Curved double-sided "PURDUE UNIVERSITY" nameplate mounted strictly proud at z = +-0.405
  // (follows exact arch curvature with ZERO vertical struts or flange girders clipping the lettering)
  const signTex = makeArchNameplateTexture(false);
  const signGlowTex = makeArchNameplateTexture(true);
  let signMat = null;
  let ledStripMat = null;
  let ledMesh = null;
  if (signTex) {
    signMat = new T.MeshStandardMaterial({
      map: signTex,
      emissive: new T.Color('#ffd484'),
      emissiveMap: signGlowTex,
      emissiveIntensity: 0.0,
      roughness: 0.48,
      metalness: 0.22,
    });
    const buildCurvedSign = (zOff, flip) => {
      const segs = 14;
      const uMax = 0.74;
      const pos = [], norm = [], uv = [], idx = [];
      for (let i = 0; i <= segs; i++) {
        const f = i / segs;
        const u = flip ? (uMax - 2 * uMax * f) : (-uMax + 2 * uMax * f);
        const lx = u * span;
        const yb = lowerY(u) + 0.14;
        const yt = upperY(u) - 0.14;
        const nz = flip ? -1 : 1;
        pos.push(lx, yb, zOff, lx, yt, zOff);
        norm.push(0, 0, nz, 0, 0, nz);
        uv.push(f, 0, f, 1);
        if (i < segs) {
          const k = i * 2;
          idx.push(k, k + 2, k + 3, k, k + 3, k + 1);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    };
    const signGeoF = buildCurvedSign(0.405, false);
    const signGeoB = buildCurvedSign(-0.405, true);
    const mergedSignGeo = mergeGeometries([signGeoF, signGeoB]);
    signGeoF.dispose();
    signGeoB.dispose();
    const signMesh = new T.Mesh(mergedSignGeo, signMat);
    signMesh.name = 'Purdue Gateway Nameplate';
    model.add(signMesh);

    // Concealed warm LED light strip curved cleanly along the underside of the arch crown
    ledStripMat = new T.MeshBasicMaterial({ color: '#ffdfa0', transparent: true, opacity: 0.0 });
    const ledPos = [], ledIdx = [];
    const ledSegs = 12, ledU = 0.72, ledHalfW = 0.08;
    for (let i = 0; i <= ledSegs; i++) {
      const u = -ledU + (2 * ledU * i) / ledSegs;
      const lx = u * span;
      const ly = lowerY(u) - 0.135;
      ledPos.push(lx, ly, -ledHalfW, lx, ly, ledHalfW);
      if (i < ledSegs) {
        const k = i * 2;
        ledIdx.push(k, k + 2, k + 3, k, k + 3, k + 1);
      }
    }
    const ledGeo = new T.BufferGeometry();
    ledGeo.setAttribute('position', new T.Float32BufferAttribute(ledPos, 3));
    ledGeo.setIndex(ledIdx);
    ledGeo.computeVertexNormals();
    ledMesh = new T.Mesh(ledGeo, ledStripMat);
    ledMesh.visible = false;
    model.add(ledMesh);
  }

  // Inlaid circular Purdue Griffin / University Seal medallion in the plaza pavement
  const sealTex = makeSealMedallionTexture();
  if (sealTex) {
    const sealMesh = new T.Mesh(
      new T.CircleGeometry(1.74, 28).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({
        map: sealTex,
        roughness: 0.62,
        metalness: 0.28,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    sealMesh.position.set(0, 0.048, 0);
    sealMesh.receiveShadow = true;
    sealMesh.name = 'Purdue Gateway Plaza Seal';
    model.add(sealMesh);
  }

  // Optional snow caps on pier cornices, benches & top arch flange (hidden unless snowing)
  let archSnowMesh = null;
  let archSnowMat = null;
  if (snowParts.length) {
    const snowGeo = mergeGeometries(snowParts);
    snowParts.forEach(p => p.dispose());
    archSnowMat = new T.MeshStandardMaterial({
      color: '#eef4fa',
      roughness: 0.88,
      metalness: 0.0,
      transparent: true,
      opacity: 0.0,
    });
    archSnowMesh = new T.Mesh(snowGeo, archSnowMat);
    archSnowMesh.visible = false;
    archSnowMesh.receiveShadow = true;
    model.add(archSnowMesh);
  }

  freezeStatic(model);

  return {
    group: model,
    x: cx,
    z: cz,
    radius: 280,
    updateLook(evening, snow) {
      const dusk = T.MathUtils.smoothstep(evening, 0.18, 0.72);
      if (signMat) signMat.emissiveIntensity = dusk * 1.35;
      if (ledStripMat && ledMesh) {
        ledStripMat.opacity = dusk * 0.92;
        ledMesh.visible = dusk > 0.03;
      }
      if (archSnowMesh && archSnowMat) {
        archSnowMesh.visible = snow > 0.02;
        archSnowMat.opacity = T.MathUtils.smoothstep(snow, 0.02, 0.55);
      }
    },
  };
}

// ============================================================================
// 2. "PURDUE" SCULPTED TOPIARY HEDGE (PMU FRONT SOUTH ENTRANCE + SNOW ON LETTERS)
// ============================================================================

// Clean uppercase vector letter shapes (x: 0..w left-to-right, y: 0..H bottom-to-top)
function createLetterShape(ch, w, h, t) {
  const s = new T.Shape();
  const hole = pts => {
    const p = new T.Path();
    pts.forEach(([px, py], i) => (i === 0 ? p.moveTo(px, py) : p.lineTo(px, py)));
    p.closePath();
    s.holes.push(p);
  };
  const poly = pts => {
    pts.forEach(([px, py], i) => (i === 0 ? s.moveTo(px, py) : s.lineTo(px, py)));
    s.closePath();
  };

  if (ch === 'P') {
    const mid = h * 0.44;
    const chm = 0.22;
    poly([
      [0, 0], [t, 0], [t, mid],
      [w - chm, mid], [w, mid + chm],
      [w, h - chm], [w - chm, h],
      [0, h],
    ]);
    hole([
      [t, mid + t * 0.76], [w - t * 0.88, mid + t * 0.76],
      [w - t * 0.88, h - t * 0.76], [t, h - t * 0.76],
    ]);
  } else if (ch === 'U') {
    const chm = 0.24;
    poly([
      [chm, 0], [w - chm, 0], [w, chm], [w, h],
      [w - t, h], [w - t, t * 0.92],
      [t, t * 0.92], [t, h], [0, h], [0, chm],
    ]);
  } else if (ch === 'R') {
    const mid = h * 0.44;
    const chm = 0.22;
    poly([
      [0, 0], [t, 0], [t, mid],
      [t + (w - t) * 0.28, mid],
      [w - t * 0.96, 0], [w, 0],
      [w - (w - t) * 0.26, mid + 0.04],
      [w, mid + chm + 0.04], [w, h - chm], [w - chm, h],
      [0, h],
    ]);
    hole([
      [t, mid + t * 0.76], [w - t * 0.90, mid + t * 0.76],
      [w - t * 0.90, h - t * 0.76], [t, h - t * 0.76],
    ]);
  } else if (ch === 'D') {
    const chm = 0.30;
    poly([
      [0, 0], [w - chm, 0], [w, chm],
      [w, h - chm], [w - chm, h], [0, h],
    ]);
    hole([
      [t, t * 0.86], [w - t * 0.96, t * 0.86],
      [w - t * 0.96, h - t * 0.86], [t, h - t * 0.86],
    ]);
  } else if (ch === 'E') {
    const midB = h * 0.5 - t * 0.42;
    const midT = h * 0.5 + t * 0.42;
    const midR = w * 0.88;
    poly([
      [0, 0], [w, 0], [w, t * 0.86],
      [t, t * 0.86], [t, midB],
      [midR, midB], [midR, midT],
      [t, midT], [t, h - t * 0.86],
      [w, h - t * 0.86], [w, h], [0, h],
    ]);
  }
  return s;
}

// Deterministic organic foliage / snow surface perturbation so sheared hedges feel plush & alive
function perturbOrganically(geometry, ampXY, ampY, seed = 1, minY = 0.04, maxY = 0.24) {
  const geo = geometry.index ? geometry.toNonIndexed() : geometry;
  if (geo !== geometry) geometry.dispose();
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // Keep bottom rim anchored flush
    const lift = T.MathUtils.smoothstep(y, minY, maxY);
    if (lift <= 0) continue;
    const n1 = Math.sin(x * 11.7 + z * 9.3 + y * 13.1 + seed * 1.9);
    const n2 = Math.cos(x * 23.4 - z * 19.7 + y * 17.3 + seed * 3.7);
    const d = (n1 * 0.62 + n2 * 0.38) * lift;
    pos.setXYZ(
      i,
      x + norm.getX(i) * d * ampXY,
      y + norm.getY(i) * d * ampY + Math.abs(n2) * ampY * 0.35 * lift,
      z + norm.getZ(i) * d * ampXY
    );
  }
  geo.computeVertexNormals();
  return geo;
}

function makeBoxwoodHedgeMaterial(snowUniform) {
  const mat = new T.MeshStandardMaterial({
    color: '#3c6734',
    roughness: 0.90,
    metalness: 0.0,
  });
  mat.onBeforeCompile = shader => {
    shader.uniforms.uHedgeSnow = snowUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHedgeWorldPos, vHedgeWorldNorm;\nvarying float vHedgeLocalY;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vHedgeWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vHedgeWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
        vHedgeLocalY = transformed.y;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uHedgeSnow;
        varying vec3 vHedgeWorldPos, vHedgeWorldNorm;
        varying float vHedgeLocalY;
        float hedgeHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wn = normalize(vHedgeWorldNorm);
        // Fine boxwood leaf-cluster dapple & sheared topiary depth
        float leafA = sin(vHedgeWorldPos.x * 24.0 + vHedgeWorldPos.z * 21.0) * cos(vHedgeWorldPos.y * 28.0 + vHedgeWorldPos.x * 16.0);
        float leafB = hedgeHash(floor(vHedgeWorldPos * 16.0)) - 0.5;
        float leafVar = leafA * 0.16 + leafB * 0.24;
        float crownAO = smoothstep(0.02, 0.56, vHedgeLocalY);
        vec3 deepPine = vec3(0.085, 0.165, 0.082);
        vec3 midBoxwood = vec3(0.155, 0.295, 0.125);
        vec3 freshTip = vec3(0.265, 0.425, 0.175);
        vec3 green = mix(deepPine, midBoxwood, clamp(crownAO * 0.78 + wn.y * 0.28 + leafVar, 0.0, 1.0));
        green = mix(green, freshTip, clamp(smoothstep(0.42, 0.92, wn.y) * 0.55 + max(0.0, leafVar) * 0.65, 0.0, 1.0));

        // Snow resting on top of the boxwood letters as uHedgeSnow rises (leaves green sides peeking underneath!)
        float snowAmt = clamp(uHedgeSnow, 0.0, 1.0);
        float topCatch = smoothstep(0.34 - snowAmt * 0.14, 0.76 - snowAmt * 0.10, wn.y + leafVar * 0.24);
        float sideFrost = smoothstep(0.08, 0.42, wn.y + leafB * 0.38) * snowAmt * 0.26;
        float snowMask = clamp(topCatch * smoothstep(0.02, 0.42, snowAmt) + sideFrost, 0.0, 1.0);
        float sparkle = step(0.955, hedgeHash(floor(vHedgeWorldPos * 34.0))) * snowMask * 0.14;
        vec3 snowCol = mix(vec3(0.78, 0.85, 0.92), vec3(0.94, 0.96, 0.99), smoothstep(0.35, 0.95, wn.y)) + sparkle;
        diffuseColor.rgb = mix(green, snowCol, snowMask * 0.94);
      `);
  };
  return mat;
}

function buildPurdueHedge(scene, world, material) {
  const { x: cx, z: cz } = HEDGE;
  // Base ground sampled cleanly at the center of the OSM garden bed (222.4..234.4, 462.2..466.1)
  const gyCenter = world.ground(cx, cz) + 0.286;
  const b = landmarkBuilder(scene, { x: cx, y: gyCenter, z: cz }, material);

  // Measure gentle terrain tilt across the 11.8m x 3.7m bed
  const gyN = world.ground(cx, cz - 1.85) + 0.286 - gyCenter;
  const gyS = world.ground(cx, cz + 1.85) + 0.286 - gyCenter;
  const bedW = 11.76, bedD = 3.68;

  // --- Dressed Indiana Limestone Border Curb framing the OSM garden bed ---
  const curbH = 0.24, curbT = 0.20;
  // North, South, West, East curbs sunk slightly (-0.08m) so they stay grounded on slopes
  b.box(bedW + curbT, curbH + 0.10, curbT, 0, gyN + curbH * 0.5 - 0.05, -bedD * 0.5, C.limestone, 3);
  b.box(bedW + curbT, curbH + 0.10, curbT, 0, gyS + curbH * 0.5 - 0.05, bedD * 0.5, C.limestone, 3);
  b.box(curbT, curbH + 0.10, bedD, -bedW * 0.5, (gyN + gyS) * 0.5 + curbH * 0.5 - 0.05, 0, C.limestone, 3);
  b.box(curbT, curbH + 0.10, bedD, bedW * 0.5, (gyN + gyS) * 0.5 + curbH * 0.5 - 0.05, 0, C.limestone, 3);

  // Sloped rich dark-mulch soil bed inside the curb (gently pitched ~7° south toward State Street!)
  const tilt = 0.125; // ~7.2° display slope facing State St
  const bedY = (gyN + gyS) * 0.5 + 0.17;
  const mulchGeo = new T.BoxGeometry(bedW - curbT * 0.8, 0.22, bedD - curbT * 0.8);
  mulchGeo.rotateX(tilt);
  mulchGeo.translate(0, bedY - 0.04, 0);
  b.add(mulchGeo, C.mulch, 0);

  const model = b.finish('PURDUE Hedge (PMU)');

  // --- Sculpted 3D Boxwood Letters: P U R D U E ---
  const specs = [
    ['P', 1.32],
    ['U', 1.38],
    ['R', 1.38],
    ['D', 1.38],
    ['U', 1.38],
    ['E', 1.28],
  ];
  const letterH = 2.08;
  const stroke = 0.37;
  const gap = 0.36;
  const totalW = specs.reduce((sum, [, w]) => sum + w, 0) + gap * (specs.length - 1);

  const hedgeParts = [];
  const snowCapParts = [];
  let cursorX = -totalW * 0.5;

  for (let i = 0; i < specs.length; i++) {
    const [ch, lw] = specs[i];
    const shape = createLetterShape(ch, lw, letterH, stroke);

    // Evergreen sculpted boxwood body (extruded upward after rotateX(-PI/2))
    const rawBody = new T.ExtrudeGeometry(shape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.13,
      bevelSize: 0.075,
      bevelSegments: 2,
      curveSegments: 4,
    });
    // Map (sx, sy, sz) -> (sx + cursorX, sz + 0.06, -(sy - letterH/2)) so P..E reads left-to-right facing State St!
    rawBody.rotateX(-Math.PI / 2);
    rawBody.translate(cursorX, 0.06, letterH * 0.5);
    const organicBody = perturbOrganically(rawBody, 0.026, 0.024, i + 1);
    hedgeParts.push(organicBody);

    // Dedicated plush 3D snow-cap cushion built around local y=0 so vertical scale puffs cleanly upward on top of each letter
    const rawCap = new T.ExtrudeGeometry(shape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.052,
      bevelSegments: 2,
      curveSegments: 4,
    });
    rawCap.rotateX(-Math.PI / 2);
    rawCap.translate(cursorX, 0.0, letterH * 0.5);
    const organicCap = perturbOrganically(rawCap, 0.020, 0.024, i + 19, -0.06, 0.11);
    snowCapParts.push(organicCap);

    cursorX += lw + gap;
  }

  // Group tilted to match the sloped PMU display mulch bed
  const letterPivot = new T.Group();
  letterPivot.position.set(0, bedY + 0.04, 0.05);
  letterPivot.rotation.x = tilt;

  const mergedHedgeGeo = mergeGeometries(hedgeParts);
  hedgeParts.forEach(p => p.dispose());
  const hedgeMat = makeBoxwoodHedgeMaterial(world.snowCover);
  const hedgeMesh = new T.Mesh(mergedHedgeGeo, hedgeMat);
  hedgeMesh.castShadow = hedgeMesh.receiveShadow = true;
  hedgeMesh.name = 'PURDUE Topiary Letters';
  letterPivot.add(hedgeMesh);

  // Sculpted snow pillow mesh resting cleanly on top of the P-U-R-D-U-E letters (only visible during snow!)
  const mergedSnowGeo = mergeGeometries(snowCapParts);
  snowCapParts.forEach(p => p.dispose());
  const snowCapMat = new T.MeshStandardMaterial({
    color: '#f2f6fb',
    roughness: 0.82,
    metalness: 0.0,
    transparent: true,
    opacity: 0.0,
  });
  snowCapMat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCapWorldNorm, vCapWorldPos;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCapWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vCapWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCapWorldNorm, vCapWorldPos;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float topLight = smoothstep(-0.2, 0.9, normalize(vCapWorldNorm).y);
        float glint = step(0.96, fract(sin(dot(floor(vCapWorldPos * 36.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453)) * 0.12;
        diffuseColor.rgb = mix(vec3(0.75, 0.83, 0.92), vec3(0.97, 0.985, 1.0), topLight) + glint;
      `);
  };
  const snowCapMesh = new T.Mesh(mergedSnowGeo, snowCapMat);
  snowCapMesh.position.set(0, 0.545, 0);
  snowCapMesh.castShadow = false;
  snowCapMesh.receiveShadow = true;
  snowCapMesh.visible = false;
  snowCapMesh.name = 'PURDUE Hedge Letter Snow Caps';
  letterPivot.add(snowCapMesh);

  // Soft snow blanket over the mulch bed between the letters during snowfall (keeps letters popping!)
  const bedSnowMat = new T.MeshStandardMaterial({
    color: '#e8eff7',
    roughness: 0.90,
    metalness: 0.0,
    transparent: true,
    opacity: 0.0,
  });
  const bedSnowMesh = new T.Mesh(
    new T.BoxGeometry(bedW - curbT * 0.9, 0.055, bedD - curbT * 0.9),
    bedSnowMat
  );
  bedSnowMesh.position.set(0, 0.035, 0);
  bedSnowMesh.receiveShadow = true;
  bedSnowMesh.visible = false;
  letterPivot.add(bedSnowMesh);

  model.add(letterPivot);
  freezeStatic(model);
  // Allow dynamic scale/visibility updates on snowCapMesh
  snowCapMesh.matrixAutoUpdate = true;

  return {
    group: model,
    x: cx,
    z: cz,
    radius: 260,
    updateLook(_evening, snow) {
      const show = snow > 0.015;
      snowCapMesh.visible = show;
      bedSnowMesh.visible = show;
      if (show) {
        const t = T.MathUtils.smoothstep(snow, 0.015, 0.85);
        // Snow pillows puff organically upward right on top of the P-U-R-D-U-E boxwood crowns
        const sy = 0.28 + t * 0.92;
        snowCapMesh.scale.set(1, sy, 1);
        snowCapMesh.position.y = 0.545 + t * 0.02;
        snowCapMat.opacity = T.MathUtils.smoothstep(snow, 0.015, 0.30);
        bedSnowMat.opacity = T.MathUtils.smoothstep(snow, 0.05, 0.65) * 0.92;
      }
    },
  };
}

// ============================================================================
// ENTRY POINT + DISTANCE CULLING & LIVE SNOW / DUSK UPDATES
// ============================================================================
export function buildUnionGateway(scene, world, material) {
  if (!world.buildings.some(b => b.id === 117146490)) {
    return () => {};
  }
  const items = [
    buildCornerGateway(scene, world, material),
    buildPurdueHedge(scene, world, material),
  ];

  let lastX = Infinity, lastZ = Infinity, lastTier = -1;
  let lastEvening = -1, lastSnow = -1;

  return function updateUnionGateway(camera, tier = 1) {
    const evening = world.evening?.value ?? 0;
    const snow = world.snowCover?.value ?? 0;
    if (Math.abs(evening - lastEvening) > 0.012 || Math.abs(snow - lastSnow) > 0.01) {
      lastEvening = evening;
      lastSnow = snow;
      for (const item of items) item.updateLook(evening, snow);
    }
    if (!camera) return;
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 12) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const scale = tier === 0 ? 0.52 : tier === 1 ? 0.68 : 1.38;
    for (const item of items) {
      const r = item.radius * scale;
      const dx = item.x - x, dz = item.z - z;
      item.group.visible = dx * dx + dz * dz < r * r;
    }
  };
}
