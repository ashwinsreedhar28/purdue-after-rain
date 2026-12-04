import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

const MSEE_PHYS = 1033674918;
const MSEE_BHEE = 1033674919;
const RAWLS_DANIELS = 942369305;
const HOVDE_ELLIOTT = 1033674920;
const BIRCK_BINDLEY = 941664819;

export const skybridgeIds = [MSEE_PHYS, MSEE_BHEE, RAWLS_DANIELS, HOVDE_ELLIOTT, BIRCK_BINDLEY];
export const skybridgeHeights = {
  [MSEE_PHYS]: 8.7,
  [MSEE_BHEE]: 8.7,
  [RAWLS_DANIELS]: 10.6,
  [HOVDE_ELLIOTT]: 8.7,
  [BIRCK_BINDLEY]: 9.2,
};

const CLEARANCE = {
  [MSEE_PHYS]: 4.5,
  [MSEE_BHEE]: 4.5,
  [RAWLS_DANIELS]: 5.7,
  [HOVDE_ELLIOTT]: 4.35,
  [BIRCK_BINDLEY]: 4.6,
};

export function belowSkybridge(building, x, y, z) {
  if (!building || typeof y !== 'number') return false;
  const clearance = CLEARANCE[building.id];
  return clearance !== undefined && y < building.y + clearance;
}

// Shared Purdue skybridge architectural palette
const P = {
  steelDark: '#2f3539',
  steelMid: '#41484d',
  bronzeDark: '#36322f',
  bronzeMullion: '#453f3a',
  roofDark: '#384045',
  roofSeam: '#4c555b',
  soffitLight: '#b8b1a4',
  soffitShade: '#968f83',
  brick: '#885648',
  brickDeep: '#76493d',
  limestone: '#c5b89e',
  limestoneShade: '#a79b84',
  glassCool: '#4d6878',
  glassSky: '#5c7888',
  glassDeep: '#3d5462',
  glassWarm: '#e0b872',
  glassWarmSoft: '#d2a866',
  soffitGlow: '#ecd29a',
  corridorCeil: '#c9c2b4',
};

// Compute exact oriented bridge frame (u along long span, v across width) from a 4-point OSM ring.
function bridgeFrame(m, b) {
  const ring = b.ring;
  const p0 = ring[0], p1 = ring[1], p2 = ring[2], p3 = ring[3];
  const len01 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const len12 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);

  let a0, a1, b0, b1;
  if (len01 >= len12) {
    a0 = p0; a1 = p3;
    b0 = p1; b1 = p2;
  } else {
    a0 = p0; a1 = p1;
    b0 = p3; b1 = p2;
  }

  const midAx = (a0[0] + a1[0]) * 0.5, midAz = (a0[1] + a1[1]) * 0.5;
  const midBx = (b0[0] + b1[0]) * 0.5, midBz = (b0[1] + b1[1]) * 0.5;
  const cx = (midAx + midBx) * 0.5, cz = (midAz + midBz) * 0.5;
  const dx = midBx - midAx, dz = midBz - midAz;
  const span = Math.hypot(dx, dz) || 1;
  const ux = dx / span, uz = dz / span;
  const vx = -uz, vz = ux;
  const yaw = Math.atan2(-uz, ux);

  const wA = Math.abs((a1[0] - a0[0]) * vx + (a1[1] - a0[1]) * vz);
  const wB = Math.abs((b1[0] - b0[0]) * vx + (b1[1] - b0[1]) * vz);
  const width = (wA + wB) * 0.5;

  const ox = cx - b.x;
  const oz = cz - b.z;

  function toLocal(s, t) {
    return [ox + s * ux + t * vx, oz + s * uz + t * vz];
  }

  function box(len, h, dep, s, y, t, color, finish = 0) {
    const [wx, wz] = toLocal(s, t);
    m.box(len, h, dep, wx, y, wz, color, finish, yaw);
  }

  // Steel diagonal member strictly in the facade (s, y) plane at offset t
  function diagonal(s1, y1, s2, y2, t, thickness, depth, color, finish = 0) {
    const ds = s2 - s1, dy = y2 - y1;
    const len = Math.hypot(ds, dy);
    if (len < 0.05) return;
    const tilt = Math.atan2(dy, ds);
    const [wx, wz] = toLocal((s1 + s2) * 0.5, t);
    const geo = new T.BoxGeometry(len, thickness, depth)
      .rotateZ(tilt)
      .rotateY(yaw)
      .translate(wx, (y1 + y2) * 0.5, wz);
    m.add(geo, color, finish);
  }

  // Pitched longitudinal roof facet tilted in the cross-section (y, t) plane
  function roofSlope(len, thickness, slopeWidth, s, y, t, tiltX, color, finish = 2) {
    const [wx, wz] = toLocal(s, t);
    const geo = new T.BoxGeometry(len, thickness, slopeWidth)
      .rotateX(tiltX)
      .rotateY(yaw)
      .translate(wx, y, wz);
    m.add(geo, color, finish);
  }

  return { span, width, box, diagonal, roofSlope };
}

// Late-1980s MSEE elevated steel-and-glass enclosed skyway (MSEE<->PHYS and MSEE<->BHEE).
// Clearance: 4.6m open passage underneath; roof coping at 8.7m.
function buildMseeSkybridge(scene, b, material, label) {
  const m = landmarkBuilder(scene, b, material);
  const f = bridgeFrame(m, b);
  const { span, width } = f;
  const halfS = span * 0.5;
  const halfW = width * 0.5;
  const embed = 0.72; // penetrates cleanly into host walls so there are zero gaps
  const fullSpan = span + embed * 2;

  // 1. Structural steel underside I-beams, cross girders, ribbed soffit & subtle dusk downlight
  const girderOff = halfW - 0.24;
  for (const side of [-1, 1]) {
    const t = side * girderOff;
    f.box(fullSpan, 0.08, 0.26, 0, 4.64, t, P.steelDark);          // bottom flange
    f.box(fullSpan, 0.30, 0.10, 0, 4.82, t, P.steelMid);           // girder web
    f.box(fullSpan, 0.08, 0.26, 0, 5.00, t, P.steelDark);          // top flange
  }
  const joistCount = Math.max(4, Math.round(span / 2.2));
  const joistStep = (span - 1.6) / joistCount;
  for (let i = 0; i <= joistCount; i++) {
    const s = -halfS + 0.8 + i * joistStep;
    f.box(0.14, 0.22, width - 0.58, s, 4.82, 0, P.steelMid);       // transverse floor girder
  }
  // Ribbed concrete/panel soffit & structural floor slab
  f.box(fullSpan, 0.14, width - 0.18, 0, 5.04, 0, P.soffitLight, 4);
  f.box(fullSpan, 0.26, width - 0.08, 0, 5.24, 0, P.soffitShade, 4);
  // Subtle recessed underside downlight strip for after-rain glow on the walkway below
  f.box(span - 2.6, 0.03, 0.22, 0, 4.96, 0, P.soffitGlow, 5);

  // Exterior dark-bronze deck spandrel band & drip trim along both long faces
  for (const side of [-1, 1]) {
    const t = side * (halfW + 0.03);
    f.box(fullSpan - 0.3, 0.44, 0.12, 0, 5.24, t, P.bronzeDark);
    f.box(fullSpan - 0.2, 0.08, 0.16, 0, 5.47, side * (halfW + 0.05), P.limestoneShade, 3);
  }

  // 2. Continuous mullioned panoramic glazed corridor (y = 5.51 .. 7.98)
  const collarLen = 0.86;
  const glazedSpan = span - collarLen * 2;
  const bays = Math.max(5, Math.round(glazedSpan / 2.0));
  const bayLen = glazedSpan / bays;

  // Interior corridor core slightly recessed so glass & mullions read with real depth
  f.box(fullSpan - 0.4, 2.48, width - 0.46, 0, 6.75, 0, '#2a3034');
  f.box(fullSpan - 0.6, 0.10, width - 0.52, 0, 7.88, 0, P.corridorCeil, 4);

  for (const side of [-1, 1]) {
    const glassT = side * (halfW - 0.06);
    const mullionT = side * (halfW + 0.02);

    // Horizontal glazing transoms (sill, handrail bar, upper transom, head)
    f.box(glazedSpan + 0.12, 0.09, 0.14, 0, 6.18, mullionT, P.bronzeMullion);
    f.box(glazedSpan + 0.12, 0.09, 0.14, 0, 7.46, mullionT, P.bronzeMullion);
    f.box(glazedSpan + 0.12, 0.11, 0.16, 0, 7.96, mullionT, P.bronzeDark);

    // Bay-by-bay mullions + cool sky-reflective & warm backlit corridor glazing
    for (let i = 0; i <= bays; i++) {
      const sEdge = -glazedSpan * 0.5 + i * bayLen;
      f.box(0.11, 2.52, 0.18, sEdge, 6.74, mullionT, P.bronzeDark);
      if (i < bays) {
        const sMid = sEdge + bayLen * 0.5;
        const paneW = bayLen - 0.13;
        // Center divider fin inside each bay
        f.box(0.055, 2.44, 0.11, sMid, 6.74, side * (halfW - 0.01), P.bronzeMullion);

        // Lower tinted reflective spandrel/vision strip (y = 5.51 .. 6.13)
        f.box(paneW, 0.60, 0.06, sMid, 5.83, glassT, P.glassDeep, 6);

        // Main vision glazing (y = 6.23 .. 7.41): mix warm evening corridor bays with cool sky-reflective glass
        const warmLit = (i % 3 !== 0) || i === Math.floor(bays / 2);
        const mainColor = warmLit ? (i % 2 === 0 ? P.glassWarm : P.glassWarmSoft) : (i % 2 === 0 ? P.glassCool : P.glassSky);
        const mainFinish = warmLit ? 5 : 6;
        f.box(paneW, 1.18, 0.06, sMid, 6.82, glassT, mainColor, mainFinish);

        // Upper clerestory transom ribbon (y = 7.51 .. 7.90): alternating backlit corridor glow & sky reflection
        const topWarm = i % 2 === 0;
        f.box(paneW, 0.38, 0.06, sMid, 7.71, glassT, topWarm ? P.glassWarmSoft : P.glassSky, topWarm ? 5 : 6);
      }
    }
  }

  // 3. Standing metal roof fascia, limestone reveal & parapet coping (y = 7.98 .. 8.70)
  f.box(fullSpan, 0.44, width + 0.24, 0, 8.22, 0, P.roofDark, 2);
  f.box(fullSpan + 0.04, 0.08, width + 0.30, 0, 8.02, 0, P.limestone, 3);
  f.box(fullSpan + 0.04, 0.16, width + 0.30, 0, 8.50, 0, P.roofSeam, 2);
  // Roof parapet walls & walkable standing-seam roof deck (top exactly 8.70m)
  for (const side of [-1, 1]) {
    f.box(fullSpan, 0.16, 0.16, 0, 8.62, side * (halfW + 0.05), P.roofDark, 2);
  }
  f.box(fullSpan - 0.1, 0.12, width - 0.06, 0, 8.58, 0, P.roofSeam, 2);
  // Longitudinal standing-seam metal ribs on roof deck
  for (const t of [-halfW * 0.55, 0, halfW * 0.55]) {
    f.box(span - 0.6, 0.05, 0.07, 0, 8.66, t, P.steelMid, 2);
  }

  // 4. Purdue red-brown brick & Indiana limestone end-collar portals anchoring into host walls
  // Strictly at the very ends above y = 4.35m so ground passage stays 100% open!
  for (const end of [-1, 1]) {
    const collarCenter = end * (halfS - collarLen * 0.5 + embed * 0.5);
    const collarDepth = collarLen + embed;
    // Brick cheek walls wrapping both sides of the bridge ends
    f.box(collarDepth, 3.86, width + 0.28, collarCenter, 6.55, 0, P.brick, 1);
    // Indiana limestone collar banding (base lintel, mid belt, upper cornice)
    f.box(collarDepth + 0.08, 0.26, width + 0.40, collarCenter, 4.74, 0, P.limestone, 3);
    f.box(collarDepth + 0.08, 0.22, width + 0.38, collarCenter, 5.46, 0, P.limestoneShade, 3);
    f.box(collarDepth + 0.10, 0.28, width + 0.42, collarCenter, 8.56, 0, P.limestone, 3);
    // High wall-mounted stepped limestone corbel brackets right against the host building face (y = 4.35..4.64)
    const corbelS = end * (halfS - 0.12 + embed * 0.35);
    f.box(0.55 + embed * 0.7, 0.28, width + 0.18, corbelS, 4.49, 0, P.limestoneShade, 3);
  }

  m.finish(label);
}

// 2003 Rawls Hall <-> Krannert / Mitch Daniels School of Business skywalk over S. Grant Street.
// Exposed dark-steel Pratt diagonal truss, multi-bay curtain wall, deep box girder with recessed
// warm soffit downlight strips, cantilevered crowned dark-metal roof canopy.
// Clearance: 5.8m clear road/bus passage underneath; roof ridge at 10.6m.
function buildRawlsDanielsSkywalk(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const f = bridgeFrame(m, b);
  const { span, width } = f;
  const halfS = span * 0.5;
  const halfW = width * 0.5;
  const embed = 0.75; // extends cleanly into Krannert (west) and Rawls (east)
  const fullSpan = span + embed * 2;

  // 1. Deep structural box-girder underside & recessed warm soffit downlight strips (y = 5.80 .. 6.62)
  f.box(fullSpan, 0.44, width - 0.62, 0, 6.02, 0, P.steelDark);          // deep central box girder
  f.box(fullSpan, 0.28, width + 0.08, 0, 6.38, 0, P.soffitShade, 4);     // cantilevered deck soffit slab
  // Underside architectural soffit fascia panel & transverse steel ribs
  f.box(span - 1.8, 0.05, width - 0.90, 0, 5.80, 0, P.soffitLight, 4);
  const ribCount = 8;
  const ribSpan = span - 1.9;
  for (let i = 0; i <= ribCount; i++) {
    const s = -ribSpan * 0.5 + (i / ribCount) * ribSpan;
    f.box(0.14, 0.14, width - 0.12, s, 6.22, 0, P.steelMid);
    f.box(0.12, 0.07, width - 0.66, s, 5.79, 0, P.steelDark);
  }
  // Twin recessed warm soffit downlight strips glowing over S. Grant Street at dusk
  for (const side of [-1, 1]) {
    f.box(span - 3.0, 0.035, 0.18, 0, 5.78, side * (halfW - 0.78), P.soffitGlow, 5);
  }
  // Outer steel & limestone spandrel fascia band
  for (const side of [-1, 1]) {
    f.box(fullSpan - 0.2, 0.24, 0.16, 0, 6.38, side * (halfW + 0.02), P.limestone, 3);
    f.box(fullSpan - 0.1, 0.26, 0.20, 0, 6.62, side * (halfW + 0.06), P.steelDark);
  }

  // 2. Multi-bay glazed pedestrian gallery & exposed Pratt steel diagonal truss (y = 6.72 .. 9.68)
  const collarLen = 0.92;
  const trussSpan = span - collarLen * 2;
  const bays = 8;
  const bayLen = trussSpan / bays;
  const chordLowY = 6.74;
  const chordHighY = 9.58;

  // Interior gallery dark core + luminous upper ceiling soffit
  f.box(fullSpan - 0.5, 2.86, width - 0.56, 0, 8.15, 0, '#2a3138');
  f.box(fullSpan - 0.7, 0.12, width - 0.64, 0, 9.48, 0, P.corridorCeil, 4);

  for (const side of [-1, 1]) {
    const glassT = side * (halfW - 0.07);
    const mullionT = side * (halfW - 0.01);
    const trussT = side * (halfW + 0.10);

    // Heavy exposed steel upper & lower truss chords
    f.box(trussSpan + 0.26, 0.20, 0.22, 0, chordLowY, trussT, P.steelDark);
    f.box(trussSpan + 0.26, 0.20, 0.22, 0, chordHighY, trussT, P.steelDark);
    // Mid safety rail & upper transom bar behind the truss
    f.box(trussSpan + 0.10, 0.08, 0.11, 0, 7.68, mullionT, P.steelMid);
    f.box(trussSpan + 0.10, 0.09, 0.12, 0, 8.94, mullionT, P.steelMid);

    for (let i = 0; i <= bays; i++) {
      const sNode = -trussSpan * 0.5 + i * bayLen;
      // Heavy exposed vertical truss post + gusset node plates
      f.box(0.15, chordHighY - chordLowY, 0.20, sNode, (chordLowY + chordHighY) * 0.5, trussT, P.steelDark);
      f.box(0.28, 0.28, 0.24, sNode, chordLowY + 0.06, trussT, P.steelMid);
      f.box(0.28, 0.28, 0.24, sNode, chordHighY - 0.06, trussT, P.steelMid);

      if (i < bays) {
        const sNext = sNode + bayLen;
        const sMid = (sNode + sNext) * 0.5;
        const paneW = bayLen - 0.10;

        // Exposed Pratt truss diagonal sloping downward toward the center of the bridge
        const leftHalf = i < bays / 2;
        if (leftHalf) {
          f.diagonal(sNode + 0.06, chordHighY - 0.06, sNext - 0.06, chordLowY + 0.06, trussT, 0.13, 0.15, P.steelDark);
        } else {
          f.diagonal(sNode + 0.06, chordLowY + 0.06, sNext - 0.06, chordHighY - 0.06, trussT, 0.13, 0.15, P.steelDark);
        }

        // Secondary vertical glass mullion at bay center
        f.box(0.06, 2.74, 0.09, sMid, 8.16, mullionT, P.steelMid);

        // Curtain-wall glass panels (zero Z-fighting with truss plane):
        // Lower reflective blue-grey vision band (y = 6.84 .. 7.64)
        f.box(paneW, 0.80, 0.06, sMid, 7.24, glassT, i % 2 === 0 ? P.glassCool : P.glassDeep, 6);

        // Middle panoramic pedestrian gallery band (y = 7.72 .. 8.89): glowing warm backlit corridor + reflective outer bays
        const isWarmCore = i >= 1 && i <= bays - 2;
        f.box(paneW, 1.17, 0.06, sMid, 8.31, glassT,
          isWarmCore ? (i % 2 === 0 ? P.glassWarm : P.glassWarmSoft) : P.glassSky,
          isWarmCore ? 5 : 6);

        // Upper clerestory band (y = 8.99 .. 9.48): bright warm ceiling glow across center, cool sky-glass at ends
        const topGlow = i >= 1 && i <= bays - 2;
        f.box(paneW, 0.49, 0.06, sMid, 9.24, glassT, topGlow ? P.soffitGlow : P.glassSky, topGlow ? 5 : 6);
      }
    }
  }

  // 3. Sleek cantilevered stepped/crowned dark-metal roof canopy (y = 9.68 .. 10.60)
  const canopyLen = fullSpan + 0.18;
  const canopyHalfW = halfW + 0.56;
  // Cantilevered eave underside reveal & dark fascia edge beams
  f.box(canopyLen, 0.14, width + 0.48, 0, 9.76, 0, P.limestoneShade, 3);
  for (const side of [-1, 1]) {
    // Wing-like overhanging eave fascia
    f.box(canopyLen, 0.16, 0.22, 0, 9.86, side * canopyHalfW, P.roofDark, 2);
    // Outrigger steel roof purlins supporting the cantilevered eaves
    for (let i = 0; i <= bays; i++) {
      const sNode = -trussSpan * 0.5 + i * bayLen;
      f.box(0.11, 0.14, 0.62, sNode, 9.74, side * (halfW + 0.26), P.steelDark);
    }
    // Sloped outer metal roof wings rising gently from eave (y = 9.94) toward crown (y = 10.42)
    f.roofSlope(canopyLen, 0.12, canopyHalfW * 0.72, 0, 10.18, side * (canopyHalfW * 0.62), side * 0.24, P.roofDark, 2);
  }
  // Crowned central standing-seam roof cap & ridge spine (top exactly 10.60m)
  f.box(canopyLen - 0.1, 0.22, width * 0.46, 0, 10.44, 0, P.roofSeam, 2);
  f.box(canopyLen - 0.2, 0.10, 0.36, 0, 10.55, 0, P.roofDark, 2);
  // Crisp transverse standing-seam roof ribs along the crown
  for (let i = 0; i <= bays; i++) {
    const sNode = -trussSpan * 0.5 + i * bayLen;
    f.box(0.08, 0.06, width * 0.44, sNode, 10.56, 0, P.steelMid, 2);
  }

  // 4. Brick & Indiana limestone end-portal anchor frames strictly at Krannert & Rawls faces
  // Anchored above y = 5.45m right against the building walls so Grant St & sidewalks remain 100% open!
  for (const end of [-1, 1]) {
    const portalCenter = end * (halfS - collarLen * 0.5 + embed * 0.5);
    const portalDepth = collarLen + embed;
    // Brick masonry end-portal mass framing the skywalk junction into the host building
    f.box(portalDepth, 4.35, width + 0.42, portalCenter, 8.12, 0, P.brickDeep, 1);
    // Indiana limestone base lintel, intermediate cornice bands, and portal cap
    f.box(portalDepth + 0.10, 0.30, width + 0.56, portalCenter, 5.95, 0, P.limestone, 3);
    f.box(portalDepth + 0.08, 0.24, width + 0.52, portalCenter, 6.64, 0, P.limestoneShade, 3);
    f.box(portalDepth + 0.12, 0.30, width + 0.58, portalCenter, 9.72, 0, P.limestone, 3);
    f.box(portalDepth + 0.08, 0.22, width + 0.50, portalCenter, 10.36, 0, P.limestoneShade, 3);
    // Flush cantilevered limestone haunch brackets hugging the host building face (y = 5.45 .. 5.82)
    const haunchS = end * (halfS - 0.10 + embed * 0.35);
    f.box(0.54 + embed * 0.7, 0.36, width + 0.24, haunchS, 5.63, 0, P.limestoneShade, 3);
  }

  m.finish('Rawls–Daniels Grant St Skywalk');
}

// 1938–1940 Walter Scholer PWA Art Deco / Neo-Georgian elevated limestone-and-brick enclosed
// bridge connecting Hovde Hall (2nd floor) to Elliott Hall of Music (NE backstage/foyer wing).
// Clearance: 4.35m open walkable breezeway underneath; limestone parapet roof at 8.70m.
function buildHovdeElliottBridge(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const f = bridgeFrame(m, b);
  const { span, width } = f;
  const halfS = span * 0.5;
  const halfW = width * 0.5;
  const embed = 1.15; // seats cleanly into Hovde SW wall (v=9.95) & Elliott NE low wing
  const fullSpan = span + embed * 2;

  // 1. Open walkable breezeway underside: coffered Indiana limestone soffit + twin warm dusk strips
  f.box(fullSpan, 0.34, width + 0.08, 0, 4.54, 0, P.limestoneShade, 3);
  f.box(span - 0.6, 0.08, width - 0.36, 0, 4.36, 0, P.limestone, 3);
  for (let i = 0; i <= 4; i++) {
    const s = -halfS + 0.55 + (i / 4) * (span - 1.1);
    f.box(0.24, 0.16, width + 0.06, s, 4.36, 0, P.limestoneShade, 3);
  }
  for (const side of [-1, 1]) {
    f.box(span - 2.4, 0.03, 0.18, 0, 4.31, side * (halfW - 1.55), P.soffitGlow, 5);
  }
  // Wall-hugging stepped Indiana limestone corbel haunches strictly at the two host faces (y = 4.00..4.36)
  for (const end of [-1, 1]) {
    const haunchS = end * (halfS - 0.02 + embed * 0.45);
    f.box(0.42 + embed * 0.72, 0.34, width + 0.22, haunchS, 4.18, 0, P.limestoneShade, 3);
  }

  // 2. 2nd-story enclosed brick & Indiana limestone gallery (y = 4.70 .. 8.05)
  // Core brick enclosure slightly inset so pilasters & windows read with authentic masonry depth
  f.box(fullSpan, 3.36, width - 0.14, 0, 6.38, 0, P.brick, 1);

  // Continuous Indiana limestone lower architrave belt & upper frieze matching Hovde & Elliott
  f.box(fullSpan + 0.04, 0.46, width + 0.22, 0, 4.92, 0, P.limestone, 3);
  f.box(fullSpan + 0.04, 0.14, width + 0.30, 0, 5.18, 0, P.limestoneShade, 3);

  // Rhythmic 3-bay classical window gallery framed by 4 fluted Indiana limestone pilasters per side
  const bays = 3;
  const baySpan = span - 1.75;
  const bayLen = baySpan / bays;
  for (const side of [-1, 1]) {
    const pilT = side * (halfW + 0.05);
    const frameT = side * (halfW - 0.05);
    const glassT = side * (halfW - 0.01);
    const mullionT = side * (halfW + 0.025);

    for (let i = 0; i <= bays; i++) {
      const sPil = -baySpan * 0.5 + i * bayLen;
      f.box(0.54, 2.94, 0.24, sPil, 6.62, pilT, P.limestone, 3);
      f.box(0.28, 2.86, 0.14, sPil, 6.62, side * (halfW + 0.16), P.limestoneShade, 3);

      if (i < bays) {
        const sMid = sPil + bayLen * 0.5;
        const winW = bayLen - 0.78;
        const warmLit = i === 1;
        // Limestone sill & lintel with raised keystone
        f.box(winW + 0.22, 0.14, 0.22, sMid, 5.34, glassT, P.limestone, 3);
        f.box(winW + 0.24, 0.20, 0.20, sMid, 7.80, glassT, P.limestone, 3);
        f.box(0.24, 0.30, 0.22, sMid, 7.84, pilT, P.limestone, 3);
        // Dark bronze recessed frame, reflective daytime / warm dusk gallery glass & slim mullions
        f.box(winW + 0.12, 2.34, 0.06, sMid, 6.56, frameT, P.bronzeDark);
        f.box(winW, 2.24, 0.05, sMid, 6.56, glassT, warmLit ? P.glassWarm : P.glassCool, warmLit ? 5 : 6);
        f.box(0.055, 2.24, 0.05, sMid, 6.56, mullionT, P.bronzeMullion);
        f.box(winW, 0.055, 0.05, sMid, 6.32, mullionT, P.bronzeMullion);
        f.box(winW, 0.055, 0.05, sMid, 7.06, mullionT, P.bronzeMullion);
      }
    }
  }

  // 3. Stepped Indiana limestone crown cornice & flat roof parapet (y = 8.05 .. 8.70)
  f.box(fullSpan + 0.08, 0.34, width + 0.30, 0, 8.20, 0, P.limestone, 3);
  f.box(fullSpan + 0.16, 0.20, width + 0.44, 0, 8.46, 0, P.limestone, 3);
  for (const side of [-1, 1]) {
    f.box(fullSpan + 0.06, 0.18, 0.26, 0, 8.61, side * (halfW + 0.04), P.limestoneShade, 3);
  }
  // Recessed flat gray roof deck membrane (matches satellite flat pale roof deck)
  f.box(fullSpan - 0.12, 0.12, width - 0.18, 0, 8.50, 0, P.soffitLight, 4);

  m.finish('Hovde–Elliott Skybridge');
}

// Discovery Park Birck <-> Bindley sleek contemporary steel-truss & glass research skybridge.
// Clearance: 4.6m open passage underneath; brushed aluminum crown at 9.2m.
function buildBirckBindleyBridge(scene, b, material) {
  const m = landmarkBuilder(scene, b, material);
  const f = bridgeFrame(m, b);
  const { span, width } = f;
  const halfS = span * 0.5;
  const halfW = width * 0.5;
  const embed = 0.72;
  const fullSpan = span + embed * 2;

  // 1. Sleek brushed-aluminum & dark steel underside deck + twin V-piers near ends
  const aluLight = '#b5bec4';
  const aluMid = '#8e989f';
  for (const side of [-1, 1]) {
    const t = side * (halfW - 0.24);
    f.box(fullSpan, 0.28, 0.24, 0, 4.86, t, P.steelDark);
    f.box(fullSpan - 0.2, 0.36, 0.14, 0, 5.18, side * (halfW + 0.03), aluMid, 2);
  }
  f.box(fullSpan, 0.20, width - 0.14, 0, 5.06, 0, P.soffitLight, 4);
  f.box(span - 2.8, 0.03, 0.24, 0, 4.94, 0, P.soffitGlow, 5);
  // Subtle paired V-struts anchored near abutment ends (leaving central walkway wide open)
  for (const endS of [-halfS + 1.3, halfS - 1.3]) {
    for (const side of [-1, 1]) {
      f.diagonal(endS, 0.0, endS + (endS < 0 ? 1.4 : -1.4), 4.78, side * (halfW - 0.35), 0.18, 0.22, P.steelMid);
      f.box(0.46, 0.42, 0.46, endS, 0.21, side * (halfW - 0.35), P.soffitShade, 4);
    }
  }

  // 2. Full-height contemporary glass curtain-wall corridor + exposed diagonal aluminum truss (y = 5.36..8.42)
  const bays = Math.max(4, Math.round(span / 2.6));
  const baySpan = span - 0.8;
  const bayLen = baySpan / bays;
  for (const side of [-1, 1]) {
    const glassT = side * (halfW - 0.03);
    const mullT = side * (halfW + 0.03);
    f.box(span - 0.6, 2.86, 0.05, 0, 6.86, glassT, P.glassSky, 6);
    f.box(span - 1.4, 1.35, 0.04, 0, 6.62, side * (halfW - 0.09), P.glassWarmSoft, 5);
    f.box(fullSpan, 0.12, 0.14, 0, 5.42, mullT, aluLight, 2);
    f.box(fullSpan, 0.12, 0.14, 0, 6.86, mullT, aluMid, 2);
    f.box(fullSpan, 0.14, 0.16, 0, 8.32, mullT, aluLight, 2);
    for (let i = 0; i <= bays; i++) {
      const s = -baySpan * 0.5 + i * bayLen;
      f.box(0.11, 2.96, 0.15, s, 6.86, mullT, aluLight, 2);
      if (i < bays) {
        const sNext = s + bayLen;
        if (i % 2 === 0) f.diagonal(s, 5.42, sNext, 8.32, side * (halfW + 0.07), 0.08, 0.08, aluMid, 2);
        else f.diagonal(s, 8.32, sNext, 5.42, side * (halfW + 0.07), 0.08, 0.08, aluMid, 2);
      }
    }
  }

  // 3. Standing-seam metal crown fascia & flat roof deck (y = 8.40..9.20)
  f.box(fullSpan + 0.12, 0.54, width + 0.28, 0, 8.68, 0, aluLight, 2);
  f.box(fullSpan + 0.18, 0.16, width + 0.36, 0, 9.04, 0, P.steelMid, 2);
  f.box(fullSpan - 0.16, 0.12, width - 0.20, 0, 9.10, 0, P.roofDark, 2);

  m.finish('Birck–Bindley Skybridge');
}

export function buildSkybridges(scene, world, finishMaterial) {
  if (!scene || !world || !Array.isArray(world.buildings)) return;
  const specs = [
    [MSEE_PHYS, (b) => buildMseeSkybridge(scene, b, finishMaterial, 'MSEE–PHYS Skybridge')],
    [MSEE_BHEE, (b) => buildMseeSkybridge(scene, b, finishMaterial, 'MSEE–BHEE Skybridge')],
    [RAWLS_DANIELS, (b) => buildRawlsDanielsSkywalk(scene, b, finishMaterial)],
    [HOVDE_ELLIOTT, (b) => buildHovdeElliottBridge(scene, b, finishMaterial)],
    [BIRCK_BINDLEY, (b) => buildBirckBindleyBridge(scene, b, finishMaterial)],
  ];
  for (const [id, build] of specs) {
    const b = world.buildings.find((item) => item.id === id);
    if (!b || !b.ring || b.ring.length < 4) continue;
    build(b);
  }
}
