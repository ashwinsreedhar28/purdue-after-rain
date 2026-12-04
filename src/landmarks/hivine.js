import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Hi ViNE (302 Vine Street, West Lafayette — Weida Apartments / KJG Architecture)
// NE corner of Northwestern Ave / Vine St & E North St.
// 6-story mixed-use L-shaped building with continuous 1st-floor retail podium
// (Village Bottle Shoppe, Everbowl, AJ's Burgers & Beef, HotBox Pizza, Java House,
// 302 Vine Residential Lobby, SE garage entry), open-air 2-level NE concrete parking deck,
// hybrid Purdue brick + light/charcoal composite panels, and real 3D private balconies.
export const HI_VINE_ID = 860826644;
export const HI_VINE_HEIGHT = 18.2;

export const hiVineLandmark = [
  'Hi ViNE',
  'Hi Vine',
  508.4,
  280.5,
  [482.5, 307.0, 0.08],
  '302 Vine St.',
  [486.0, 303.5],
  [501.0, 293.0],
];

// Color palette matched to Hi ViNE real-world materials & orthophoto
const C = {
  brick: '#945542',
  brickDark: '#7b4435',
  brickPier: '#874b3a',
  panelLight: '#c2bbb0',
  panelWarm: '#b2aa9c',
  panelDark: '#3c4147',
  charcoal: '#24282e',
  trimBlack: '#1b1e23',
  stone: '#cfc8bc',
  concrete: '#bdb7ac',
  concreteDeck: '#c9c4ba',
  cedar: '#a96f44',
  roofTpo: '#d9dbd7',
  hvac: '#898e93',
  glassCoolA: '#465c69',
  glassCoolB: '#58717e',
  glassWarmA: '#dfa656',
  glassWarmB: '#e8bc72',
  glassPizza: '#ec9c44',
  glassCafe: '#e4b064',
  glassRail: '#4f6673',
  chrome: '#cfd5db',
};

function createHiVineKit() {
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

  function box(w, h, d, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function plane(w, h, x, y, z, color, finish = 0, yaw = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function slab(ring, yBase, height, color, finish = 0) {
    const shape = new T.Shape(ring.map(([px, pz]) => new T.Vector2(px, -pz)));
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, yBase, 0);
    add(g, color, finish);
  }

  function sign(x, y, z, w, h, yaw, painter) {
    signs.push([x, y, z, w, h, yaw, painter]);
  }

  // Clockwise ring edge a -> b: outward normal n = (tz, -tx), yaw = atan2(nx, nz).
  // Local +u runs from edge midpoint toward viewer's RIGHT when facing wall from street!
  // Local +u = (cos(yaw), -sin(yaw)) = (nz, -nx) = -(tx, tz) so u = +len/2 is near a, u = -len/2 is near b.
  function wallFrame(a, b, yRef) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len, tz = dz / len;
    const nx = tz, nz = -tx;
    const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
    const yaw = Math.atan2(nx, nz);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    // Point parameterized by s in [0..len] from a -> b (easier to align with exact OSM vertex spans!)
    // and out d along outward normal, wy in world Y.
    const ptS = (s, wy, d) => [a[0] + tx * s + nx * d, wy, a[1] + tz * s + nz * d];
    return {
      a, b, len, tx, tz, nx, nz, mx, mz, yaw, yRef, ptS,
      boxS(s, wy, d, w, h, depth, color, finish = 0) {
        const [px, py, pz] = ptS(s, wy, d);
        box(w, h, depth, px, py, pz, color, finish, yaw);
      },
      planeS(s, wy, d, w, h, color, finish = 0) {
        const [px, py, pz] = ptS(s, wy, d);
        plane(w, h, px, py, pz, color, finish, yaw);
      },
      signS(s, wy, d, w, h, painter) {
        const [px, py, pz] = ptS(s, wy, d);
        sign(px, py, pz, w, h, yaw, painter);
      },
      bladeSignS(s, wy, d, w, h, painter) {
        const [px, py, pz] = ptS(s, wy, d);
        sign(px + rx * 0.045, py, pz + rz * 0.045, w, h, yaw + Math.PI / 2, painter);
        sign(px - rx * 0.045, py, pz - rz * 0.045, w, h, yaw - Math.PI / 2, painter);
      },
      // Ground-floor continuous commercial curtain wall bay with brick framing piers, transom,
      // warm glowing interior glass, recessed double glass door, canopy & optional fascia sign.
      shopBay(s0, s1, yGround, podiumTop, opts = {}) {
        const span = s1 - s0;
        if (span < 1.8) return;
        const sm = (s0 + s1) * 0.5;
        const hGlass = Math.max(2.6, podiumTop - yGround - 0.52);
        const vBot = yGround + 0.36;
        const vTop = vBot + hGlass;
        const vMid = (vBot + vTop) * 0.5;
        const bays = Math.max(2, Math.round(span / 2.25));
        const bw = (span - 0.72) / bays;
        const doorIdx = opts.doorIdx ?? Math.floor(bays / 2);
        const warmCol = opts.glassColor || C.glassWarmA;
        const canopyCol = opts.canopyColor || C.trimBlack;
        const kickCol = opts.kickColor || C.charcoal;

        // Flanking warm brick structural piers + stone base plinth
        for (const ps of [s0 + 0.24, s1 - 0.24]) {
          this.boxS(ps, (yGround + podiumTop) * 0.5, 0.14, 0.56, podiumTop - yGround + 0.12, 0.36, C.brickPier, 1);
          this.boxS(ps, yGround + 0.22, 0.18, 0.62, 0.44, 0.40, C.stone, 4);
        }
        // Dark stone/charcoal storefront kickplate bulkhead & warm-toned recessed interior backdrop
        this.boxS(sm, yGround + 0.18, 0.06, span - 0.56, 0.42, 0.22, kickCol, 4);
        this.boxS(sm, vMid, -0.08, span - 0.58, hGlass + 0.08, 0.14, '#2a221c', 0);
        // Top/bottom/transom dark aluminum mullions
        this.boxS(sm, vTop, 0.09, span - 0.56, 0.11, 0.16, C.trimBlack, 0);
        this.boxS(sm, vBot, 0.09, span - 0.56, 0.09, 0.16, C.trimBlack, 0);
        this.boxS(sm, vBot + hGlass * 0.76, 0.11, span - 0.60, 0.08, 0.12, C.trimBlack, 0);

        // Vertical aluminum mullions + glowing retail panes + recessed entrance door
        for (let i = 0; i <= bays; i++) {
          const ms = s0 + 0.36 + i * bw;
          this.boxS(ms, vMid, 0.11, 0.08, hGlass, 0.14, C.trimBlack, 0);
        }
        for (let i = 0; i < bays; i++) {
          const sc = s0 + 0.36 + (i + 0.5) * bw;
          const isDoor = i === doorIdx;
          const gCol = isDoor ? C.glassWarmB : (i % 3 === 1 && !opts.allWarm ? C.glassCoolB : warmCol);
          const gFin = isDoor || i % 3 !== 1 || opts.allWarm ? 5 : 6;
          const recessD = isDoor ? 0.035 : 0.072;
          this.planeS(sc, vMid, recessD, bw - 0.09, hGlass - 0.12, gCol, gFin);
          if (isDoor) {
            // Recessed glass door frame, center stile, push bars & warm doorway threshold
            this.boxS(sc, vBot + hGlass * 0.38, 0.08, 0.07, hGlass * 0.76, 0.10, C.trimBlack, 0);
            this.boxS(sc - 0.13, vBot + 1.05, 0.13, 0.04, 0.46, 0.06, C.chrome, 0);
            this.boxS(sc + 0.13, vBot + 1.05, 0.13, 0.04, 0.46, 0.06, C.chrome, 0);
            this.boxS(sc, yGround + 0.05, 0.12, bw, 0.10, 0.36, C.stone, 4);
          } else {
            // Warm interior pendant light bar + subtle glowing shop counter horizon inside glass
            this.boxS(sc, vBot + hGlass * 0.66, 0.09, bw * 0.46, 0.06, 0.04, '#ffe5a3', 7);
            this.planeS(sc, vBot + hGlass * 0.24, 0.082, bw * 0.78, hGlass * 0.28, opts.interiorTint || '#6b533c', 0);
          }
        }

        // Architectural cantilevered flat metal retail canopy with dark steel tie rods & fascia band
        // Positioned cleanly below 2nd-floor balcony slabs (podiumTop - 0.05) so signs never clip balconies!
        const canopyY = podiumTop - 0.56;
        const canopyD = opts.canopyDepth ?? 1.20;
        this.boxS(sm, canopyY, canopyD * 0.5 + 0.08, span - 0.32, 0.22, canopyD, canopyCol, 0);
        if (opts.canopyAccent) {
          this.boxS(sm, canopyY - 0.08, canopyD + 0.09, span - 0.30, 0.07, 0.06, opts.canopyAccent, 0);
        }
        // Subtle warm canopy underside downlight strip
        this.boxS(sm, canopyY - 0.12, canopyD * 0.55, span - 1.1, 0.03, 0.12, '#ffdf9e', 7);

        // Illuminated fascia sign panel mounted proudly on canopy edge (clean clearance below 2nd-floor balconies)
        if (opts.signPainter) {
          const signW = Math.min(span - 0.9, opts.signW ?? 5.4);
          const signH = Math.min(0.64, opts.signH ?? 0.64);
          const signY = canopyY + 0.02;
          const signD = canopyD + 0.12;
          this.boxS(sm, signY, signD - 0.05, signW + 0.14, signH + 0.08, 0.10, C.trimBlack, 0);
          this.signS(sm, signY, signD + 0.02, signW, signH, opts.signPainter);
        }

        // Optional sidewalk bistro tables (lean merged geometry)
        if (opts.bistroCount) {
          const count = opts.bistroCount;
          const dOut = opts.bistroDepth ?? 2.05;
          for (let k = 0; k < count; k++) {
            const ts = s0 + (span * (k + 0.5)) / count;
            if (Math.abs(ts - (s0 + 0.36 + (doorIdx + 0.5) * bw)) < 1.35) continue;
            this.boxS(ts, yGround + 0.74, dOut, 0.78, 0.05, 0.78, '#4e3b2e', 0);
            this.boxS(ts, yGround + 0.37, dOut, 0.07, 0.72, 0.07, C.trimBlack, 0);
            this.boxS(ts, yGround + 0.03, dOut, 0.42, 0.04, 0.42, C.trimBlack, 0);
            for (const cs of [-0.55, 0.55]) {
              this.boxS(ts + cs, yGround + 0.44, dOut, 0.34, 0.04, 0.34, '#24272c', 0);
              this.boxS(ts + cs, yGround + 0.22, dOut, 0.05, 0.44, 0.05, '#24272c', 0);
            }
          }
        }
      },

      // Upper residential apartment window with crisp dark aluminum frame, mullion & night glow
      resWindow(s, wy, w, h, seed, out = 0.08) {
        const lit = ((seed * 17 + 5) % 7 + 7) % 7 < 3;
        const gCol = lit ? (seed % 2 === 0 ? C.glassWarmA : C.glassWarmB) : (seed % 2 === 0 ? C.glassCoolA : C.glassCoolB);
        const gFin = lit ? 5 : 6;
        this.boxS(s, wy, out, w + 0.14, h + 0.14, 0.10, C.trimBlack, 0);
        this.planeS(s, wy, out + 0.056, w, h, gCol, gFin);
        this.planeS(s, wy, out + 0.064, 0.055, h, C.trimBlack, 0);
        this.planeS(s, wy + h * 0.20, out + 0.064, w, 0.05, C.trimBlack, 0);
        this.boxS(s, wy - h * 0.5 - 0.08, out + 0.05, w + 0.22, 0.10, 0.18, C.stone, 4);
      },

      // Authentic 3D cantilevered private balcony (slab + dark steel railing + tinted glass panel + sliding door)
      balcony(s, yFloor, w, depth, seed, outBase = 0.06) {
        const railH = 1.04;
        const doorH = 2.18;
        const doorW = Math.min(w - 0.32, 2.10);
        const lit = ((seed * 13 + 3) % 5 + 5) % 5 < 2;
        const gCol = lit ? C.glassWarmA : C.glassCoolA;
        const gFin = lit ? 5 : 6;

        // Recessed sliding glass patio door behind balcony
        this.boxS(s, yFloor + doorH * 0.5 + 0.04, outBase + 0.02, doorW + 0.14, doorH + 0.10, 0.09, C.trimBlack, 0);
        this.planeS(s, yFloor + doorH * 0.5 + 0.04, outBase + 0.072, doorW, doorH, gCol, gFin);
        this.planeS(s, yFloor + doorH * 0.5 + 0.04, outBase + 0.082, 0.065, doorH, C.trimBlack, 0);

        // Cantilevered concrete balcony slab + crisp dark fascia edge
        this.boxS(s, yFloor - 0.09, outBase + depth * 0.5, w, 0.20, depth, C.concreteDeck, 4);
        this.boxS(s, yFloor - 0.09, outBase + depth + 0.02, w + 0.04, 0.22, 0.06, C.charcoal, 0);

        // Matte-black steel railing frame (top handrail, bottom rail, corner/mid posts + semi-sheer architectural glass panel)
        const dFront = outBase + depth - 0.05;
        this.boxS(s, yFloor + railH, dFront, w + 0.02, 0.06, 0.06, C.trimBlack, 0);
        this.boxS(s, yFloor + 0.12, dFront, w + 0.02, 0.045, 0.045, C.trimBlack, 0);
        // Side return rails (left & right ends back to building wall)
        for (const side of [-1, 1]) {
          const rs = s + side * (w * 0.5 - 0.04);
          this.boxS(rs, yFloor + railH, outBase + depth * 0.5, 0.055, 0.055, depth, C.trimBlack, 0);
          this.boxS(rs, yFloor + railH * 0.5, dFront, 0.06, railH, 0.06, C.trimBlack, 0);
          this.boxS(rs, yFloor + railH * 0.5, outBase + depth * 0.5, 0.04, railH - 0.14, depth - 0.12, C.glassRail, 6);
        }
        // Center post + crisp front railing infill panel
        this.boxS(s, yFloor + railH * 0.5, dFront, 0.05, railH, 0.05, C.trimBlack, 0);
        this.boxS(s, yFloor + railH * 0.54, dFront - 0.01, w - 0.14, railH - 0.22, 0.035, C.glassRail, 6);
      },
    };
  }

  function finish(scene, finishMaterial) {
    const group = new T.Group();
    group.name = 'Hi ViNE (302 Vine St)';

    const merged = mergeGeometries(parts);
    for (const g of parts) g.dispose();
    const bodyMesh = new T.Mesh(merged, finishMaterial);
    bodyMesh.name = 'Hi ViNE architecture';
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bodyMesh.matrixAutoUpdate = false;
    bodyMesh.updateMatrix();
    group.add(bodyMesh);

    let signMat = null;
    let signMesh = null;
    if (signs.length && typeof document !== 'undefined') {
      const rowH = 160;
      const canvas = document.createElement('canvas');
      canvas.width = 768;
      canvas.height = rowH * signs.length;
      const ctx = canvas.getContext('2d');
      const geos = signs.map(([x, y, z, w, h, yaw, paint], idx) => {
        ctx.save();
        ctx.translate(0, idx * rowH);
        paint(ctx, 768, rowH);
        ctx.restore();
        const g = new T.PlaneGeometry(w, h).rotateY(yaw).translate(x, y, z);
        const uv = g.attributes.uv;
        for (let v = 0; v < uv.count; v++) {
          uv.setY(v, 1 - (idx + (1 - uv.getY(v))) / signs.length);
        }
        return g;
      });
      const tex = new T.CanvasTexture(canvas);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 4;
      signMat = new T.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new T.Color('#fff2d8'),
        emissiveIntensity: 0.32,
        roughness: 0.42,
        metalness: 0.06,
        transparent: true,
        alphaTest: 0.12,
      });
      signMesh = new T.Mesh(mergeGeometries(geos), signMat);
      signMesh.name = 'Hi ViNE storefront signage';
      signMesh.matrixAutoUpdate = false;
      signMesh.updateMatrix();
      for (const g of geos) g.dispose();
      group.add(signMesh);
    }

    scene.add(group);
    return { group, bodyMesh, signMesh, signMat };
  }

  return { add, box, plane, slab, sign, wallFrame, finish };
}

// ============================================================================
// Crisp Storefront Sign Painters (all packed into 1 shared CanvasTexture atlas!)
// ============================================================================
function paintSignPlate(ctx, W, H, bg, border, title, subtitle, titleCol, subCol, font = 'system-ui') {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, W - 16, H - 16);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = titleCol;
  ctx.font = `900 ${subtitle ? 64 : 74}px ${font}`;
  ctx.fillText(title, W / 2, subtitle ? H * 0.40 : H * 0.52, W - 44);
  if (subtitle) {
    ctx.fillStyle = subCol || titleCol;
    ctx.font = '700 28px system-ui';
    ctx.fillText(subtitle, W / 2, H * 0.78, W - 54);
  }
}

const paintHotBox = (ctx, W, H) => {
  ctx.fillStyle = '#1b1816';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ff981a';
  ctx.fillRect(0, H - 14, W, 14);
  ctx.strokeStyle = '#ff981a';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, W - 20, H - 28);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffab26';
  ctx.font = '900 72px system-ui';
  ctx.fillText('HOTBOX', W / 2, H * 0.40, W - 40);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '800 30px system-ui';
  ctx.fillText('PIZZA  ·  STIX  ·  COLD DRINKS', W / 2, H * 0.76, W - 48);
};

const paintAJs = (ctx, W, H) =>
  paintSignPlate(ctx, W, H, '#242922', '#e8c474', "AJ'S", 'BURGERS  ·  BEEF  ·  FRIES', '#f5e2b0', '#e3c072', 'Georgia, serif');

const paintEverbowl = (ctx, W, H) =>
  paintSignPlate(ctx, W, H, '#292c22', '#c8d67a', 'EVERBOWL', 'CRAFT SUPERFOOD  ·  ACAI BOWLS', '#fff9e6', '#d8e68c');

const paintVillageBottle = (ctx, W, H) =>
  paintSignPlate(ctx, W, H, '#32202b', '#e7b97c', 'VILLAGE BOTTLE SHOPPE', 'FINE WINE  ·  CRAFT BEER  ·  SPIRITS', '#f8d5a2', '#f2e4cc', 'Georgia, serif');

const paintJavaHouse = (ctx, W, H) =>
  paintSignPlate(ctx, W, H, '#1e323b', '#e5cba0', 'JAVA HOUSE', 'COLD BREW COFFEE BAR', '#faf1df', '#d9c095');

const paintHiVineLobby = (ctx, W, H) => {
  ctx.fillStyle = '#24282e';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#c89e5c';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f6ecd8';
  ctx.font = '800 66px system-ui';
  ctx.fillText('Hi ViNE', W / 2, H * 0.40);
  ctx.fillStyle = '#d4ae6d';
  ctx.font = '700 26px system-ui';
  ctx.fillText('302 VINE STREET  ·  RESIDENTIAL LOBBY', W / 2, H * 0.78);
};

const paintGarageP = (ctx, W, H) => {
  ctx.fillStyle = '#216e3f';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 104px system-ui';
  ctx.fillText('P', W / 2, H * 0.54);
};

export function buildHiVine(scene, world, finishMaterial) {
  const building = world.buildings.find(b => b.id === HI_VINE_ID);
  if (!building) return () => {};

  const ring = building.ring;
  const minGround = Math.min(...ring.map(([x, z]) => world.ground(x, z)));
  const swGround = world.ground(495.5, 301.5);
  const nwGround = world.ground(490.4, 224.0);
  const seGround = world.ground(532.0, 302.8);
  const baseBottom = minGround - 0.9;
  const podiumTop = swGround + 4.45;
  const upperFloors = 5;
  const floorH = 2.75;
  const roofY = podiumTop + upperFloors * floorH; // ~swGround + 18.2m
  const parapetH = 0.65;

  const kit = createHiVineKit();

  // =========================================================================
  // 1) ACCURATE L-SHAPED RESIDENTIAL MASSING + OPEN-AIR NE 2-LEVEL PARKING DECK
  //    Matched directly to hivine_aerial.jpg!
  // =========================================================================
  // Carve the exact residential L-wing footprint (excluding NE open parking deck x=510.5..521.4, z=224.6..263.1)
  const lRing = [
    ring[0],          // (490.3, 222.4) NW corner
    ring[1],          // (502.5, 222.3)
    ring[2],          // (502.5, 224.7)
    [510.6, 224.6],   // inner NE residential wing east face
    [510.8, 263.0],   // inner courtyard corner
    ring[5],          // (532.9, 263.1) SE wing NE corner
    ...ring.slice(6), // full stepped South E North St + SW corner + West Vine St perimeter
  ];

  // Ground-floor podium core (warm brick masonry) + Upper 5-story residential core (light composite/brick base)
  kit.slab(lRing, baseBottom, podiumTop - baseBottom, C.brick, 1);
  kit.slab(lRing, podiumTop, roofY - podiumTop, C.panelLight, 2);
  // Crisp white TPO membrane roof + dark perimeter parapet cap
  kit.slab(lRing, roofY, 0.14, C.roofTpo, 4);

  // Subtle horizontal floor belt trim around the L-building at podiumTop
  kit.slab(lRing, podiumTop - 0.14, 0.24, C.charcoal, 0);

  // Open-air 2-Level Concrete Parking Deck in the NE Inner Courtyard (visible in hivine_aerial.jpg!)
  const deckTopY = nwGround + 6.45;
  const deckRing = [
    [510.6, 224.6],
    ring[3],          // (521.1, 224.6)
    ring[4],          // (521.4, 262.5)
    [532.9, 263.1],
    [510.8, 263.0],
  ];
  // Concrete parking structure base + upper deck surface + perimeter concrete guardrails
  kit.slab(deckRing, baseBottom, deckTopY - baseBottom, C.concrete, 4);
  // Concrete guardrail walls around exposed NE parking deck edges
  kit.box(10.7, 1.15, 0.34, 515.9, deckTopY + 0.58, 224.75, C.concreteDeck, 4);
  kit.box(0.34, 1.15, 38.0, 521.15, deckTopY + 0.58, 243.6, C.concreteDeck, 4);
  kit.box(11.6, 1.15, 0.34, 527.1, deckTopY + 0.58, 263.0, C.concreteDeck, 4);
  // 2nd-level parking deck floor strip & parked cars (exact neat row seen on hivine_aerial.jpg!)
  const carColors = ['#d8d9d6', '#333840', '#8d9299', '#c83e36', '#e6e4de', '#2b3e56'];
  for (let i = 0; i < 6; i++) {
    const cz = 229.0 + i * 4.4;
    const cx = 518.0;
    kit.box(4.1, 0.68, 1.82, cx, deckTopY + 0.44, cz, carColors[i], 0);
    kit.box(2.1, 0.52, 1.56, cx + 0.15, deckTopY + 0.98, cz, '#2d3740', 6);
  }
  // Structural exterior piers & garage openings on east parking deck face
  for (let z = 227; z <= 260; z += 5.5) {
    kit.box(0.45, deckTopY - nwGround, 0.45, 521.35, (nwGround + deckTopY) * 0.5, z, C.stone, 4);
  }

  // Helper to build wall frames for all edges of the OSM ring
  const walls = ring.map((a, i) => kit.wallFrame(a, ring[(i + 1) % ring.length], swGround));

  // Helper to clad an upper 5-story facade bay with alternating Brick / Light Panel / Dark Accent + Windows + Balconies
  function cladUpperBay(wf, s0, s1, style, seedBase, opts = {}) {
    const span = s1 - s0;
    if (span < 1.2) return;
    const sm = (s0 + s1) * 0.5;
    const wallH = upperFloors * floorH;
    const midY = podiumTop + wallH * 0.5;
    const col = style === 'brick' ? C.brick : style === 'dark' ? C.panelDark : C.panelLight;
    const fin = style === 'brick' ? 1 : 2;
    const out = opts.out ?? (style === 'brick' ? 0.14 : 0.06);

    // Cladding volume + parapet coping
    wf.boxS(sm, midY, out * 0.5, span, wallH, out + 0.12, col, fin);
    wf.boxS(sm, roofY + parapetH * 0.5, out * 0.5 + 0.04, span + 0.08, parapetH, 0.34, style === 'brick' ? C.brickDark : C.charcoal, fin);
    wf.boxS(sm, roofY + parapetH + 0.05, out * 0.5 + 0.05, span + 0.14, 0.10, 0.40, C.trimBlack, 0);

    // Subtle horizontal floor stringcourse bands
    for (let f = 1; f < upperFloors; f++) {
      wf.boxS(sm, podiumTop + f * floorH, out + 0.05, span, 0.11, 0.10, style === 'brick' ? C.stone : C.charcoal, 4);
    }

    // Balcony bay OR standard residential windows
    if (opts.balcony) {
      const bW = Math.min(span - 0.45, opts.balconyW ?? 3.6);
      const bD = opts.balconyD ?? 1.38;
      for (let f = 0; f < upperFloors; f++) {
        const yF = podiumTop + f * floorH + 0.05;
        wf.balcony(sm, yF, bW, bD, seedBase + f * 11, out + 0.04);
      }
      // Side window if wide bay
      if (span > bW + 2.4) {
        const sideOff = (bW * 0.5 + span * 0.5) * 0.5;
        for (const side of [-1, 1]) {
          for (let f = 0; f < upperFloors; f++) {
            wf.resWindow(sm + side * sideOff, podiumTop + (f + 0.54) * floorH, 1.15, 1.65, seedBase + f * 7 + (side > 0 ? 3 : 1), out + 0.05);
          }
        }
      }
    } else {
      const cols = Math.max(1, Math.round(span / (opts.bayStep ?? 3.35)));
      const step = span / cols;
      for (let c = 0; c < cols; c++) {
        const sc = s0 + (c + 0.5) * step;
        const ww = Math.min(step * 0.60, 1.75);
        for (let f = 0; f < upperFloors; f++) {
          wf.resWindow(sc, podiumTop + (f + 0.54) * floorH, ww, 1.68, seedBase + c * 13 + f * 7, out + 0.05);
        }
      }
    }
  }

  // =========================================================================
  // 2) WEST FACADE ALONG VINE ST / NORTHWESTERN AVE (e[21], e[19], e[17])
  // =========================================================================

  // 2a) e[21]: (490.5, 265.8) -> (490.3, 222.4) len = 43.4m (runs SOUTH -> NORTH!)
  //     s = 0..17m: EVERBOWL | s = 17..43.4m: VILLAGE BOTTLE SHOPPE + North Retail Bay
  const wVineN = walls[21];
  {
    const gEver = world.ground(490.0, 258.0);
    const gBot = world.ground(490.0, 234.0);
    // Ground-floor storefronts along Vine St North
    wVineN.shopBay(0.4, 15.8, gEver, podiumTop, {
      doorIdx: 2,
      glassColor: C.glassWarmB,
      allWarm: true,
      canopyColor: C.trimBlack,
      canopyAccent: '#c4d474',
      signPainter: paintEverbowl,
      signW: 5.8,
      bistroCount: 2,
      bistroDepth: 1.95,
    });
    wVineN.shopBay(16.0, 32.8, gBot, podiumTop, {
      doorIdx: 3,
      glassColor: C.glassWarmA,
      canopyColor: '#2a1d25',
      canopyAccent: '#e2b378',
      signPainter: paintVillageBottle,
      signW: 7.4,
      bistroCount: 0,
    });
    wVineN.shopBay(33.0, 42.8, nwGround, podiumTop, {
      doorIdx: 1,
      glassColor: C.glassWarmA,
      canopyColor: C.trimBlack,
      bistroCount: 0,
    });

    // Upper 5 stories: alternating Purdue brick towers & recessed light-panel balcony stacks!
    cladUpperBay(wVineN, 0.0, 7.2, 'brick', 101);
    cladUpperBay(wVineN, 7.2, 13.8, 'light', 111, { balcony: true, balconyW: 3.8, balconyD: 1.35 });
    cladUpperBay(wVineN, 13.8, 22.0, 'brick', 121);
    cladUpperBay(wVineN, 22.0, 28.6, 'dark', 131, { balcony: true, balconyW: 3.8, balconyD: 1.35 });
    cladUpperBay(wVineN, 28.6, 36.2, 'brick', 141);
    cladUpperBay(wVineN, 36.2, 43.4, 'light', 151, { balcony: true, balconyW: 3.5, balconyD: 1.30 });
  }

  // 2b) e[19]: (492.0, 279.8) -> (492.0, 265.8) len = 14.0m (recessed Vine St plaza bay — AJ'S BURGERS & BEEF!)
  const wVineMid = walls[19];
  {
    const gAjs = world.ground(491.0, 273.0);
    wVineMid.shopBay(0.3, 13.7, gAjs, podiumTop, {
      doorIdx: 2,
      glassColor: C.glassWarmA,
      allWarm: true,
      canopyColor: '#232821',
      canopyAccent: '#e2be6e',
      canopyDepth: 1.35,
      signPainter: paintAJs,
      signW: 5.4,
      bistroCount: 3,
      bistroDepth: 1.85,
    });
    // Recessed notch upper 5 stories: double stacked private balconies overlooking Vine St!
    cladUpperBay(wVineMid, 0.0, 7.0, 'dark', 201, { balcony: true, balconyW: 3.9, balconyD: 1.48 });
    cladUpperBay(wVineMid, 7.0, 14.0, 'light', 211, { balcony: true, balconyW: 3.9, balconyD: 1.48 });
  }

  // 2c) e[17]: (490.6, 296.0) -> (490.6, 279.8) len = 16.2m (SW Vine St frontage — HOTBOX PIZZA west bay!)
  const wVineS = walls[17];
  {
    const gHot = world.ground(490.0, 289.0);
    wVineS.shopBay(0.3, 15.8, gHot, podiumTop, {
      doorIdx: 1,
      glassColor: C.glassPizza,
      allWarm: true,
      canopyColor: '#1b1816',
      canopyAccent: '#ff981a',
      canopyDepth: 1.35,
      signPainter: paintHotBox,
      signW: 6.2,
      bistroCount: 2,
      bistroDepth: 1.90,
    });
    // Upper 5 stories: iconic warm brick SW anchor bay + projecting balcony stack
    cladUpperBay(wVineS, 0.0, 9.2, 'brick', 301);
    cladUpperBay(wVineS, 9.2, 16.2, 'light', 311, { balcony: true, balconyW: 3.7, balconyD: 1.35 });
  }

  // =========================================================================
  // 3) SW CORNER WRAP — HOTBOX PIZZA CORNER ENTRANCE (e[16] & e[15])
  // =========================================================================
  // e[16]: (496.1, 296.0) -> (490.6, 296.0) len = 5.5m (facing SOUTH)
  // e[15]: (496.1, 301.9) -> (496.1, 296.0) len = 5.9m (facing WEST)
  // Trim canopies clear of the inner concave corner (496.1, 296.0) so zero canopies/signs overlap!
  const wSwSouth = walls[16];
  const wSwWest = walls[15];
  {
    wSwSouth.shopBay(1.30, 5.3, swGround, podiumTop, {
      doorIdx: 0,
      glassColor: C.glassPizza,
      interiorTint: '#7a4d2c',
      allWarm: true,
      canopyColor: '#1b1816',
      canopyAccent: '#ff981a',
      canopyDepth: 1.05,
    });
    wSwWest.shopBay(0.25, 4.65, swGround, podiumTop, {
      doorIdx: 1,
      glassColor: C.glassPizza,
      interiorTint: '#7a4d2c',
      allWarm: true,
      canopyColor: '#1b1816',
      canopyAccent: '#ff981a',
      canopyDepth: 1.05,
      signPainter: paintHotBox,
      signW: 3.9,
      signH: 0.72,
    });
    cladUpperBay(wSwSouth, 0.0, wSwSouth.len, 'brick', 341);
    cladUpperBay(wSwWest, 0.0, wSwWest.len, 'dark', 351, { balcony: true, balconyW: 3.6, balconyD: 1.32 });
  }

  // =========================================================================
  // 4) SOUTH FACADE ALONG E NORTH ST — 5 STEPPED BALCONY BAYS + JAVA HOUSE +
  //    302 VINE LOBBY + SE PARKING GARAGE ENTRY (e[14], e[12], e[10], e[8], e[6])
  //    EXACT MATCH TO THE 5 BALCONY COLUMNS IN hivine_aerial.jpg!
  // =========================================================================

  // e[14]: (502.4, 301.8) -> (496.1, 301.9) len = 6.3m (SW corner tower above Java House / HotBox)
  const wSouth1 = walls[14];
  {
    wSouth1.shopBay(0.2, 6.1, swGround, podiumTop, {
      doorIdx: 1,
      glassColor: C.glassCafe,
      allWarm: true,
      canopyColor: '#1d2f38',
      canopyAccent: '#e2c79a',
      bistroCount: 1,
      bistroDepth: 1.85,
    });
    // Proud white/light corner balcony tower seen clearly on hivine_aerial.jpg!
    cladUpperBay(wSouth1, 0.0, wSouth1.len, 'light', 401, { balcony: true, balconyW: 4.4, balconyD: 1.45 });
  }

  // e[12]: (515.0, 303.3) -> (502.4, 302.7) len = 12.6m (JAVA HOUSE flagship frontage!)
  const wSouth2 = walls[12];
  {
    const gJava = world.ground(508.5, 303.2);
    wSouth2.shopBay(0.3, 12.3, gJava, podiumTop, {
      doorIdx: 2,
      glassColor: C.glassCafe,
      allWarm: true,
      canopyColor: '#1d2f38',
      canopyAccent: '#e2c79a',
      canopyDepth: 1.35,
      signPainter: paintJavaHouse,
      signW: 6.0,
      bistroCount: 3,
      bistroDepth: 1.95,
    });
    // Two distinct stepped balcony stacks on E North St matching hivine_aerial.jpg!
    cladUpperBay(wSouth2, 0.0, 6.3, 'brick', 421, { balcony: true, balconyW: 3.9, balconyD: 1.42 });
    cladUpperBay(wSouth2, 6.3, 12.6, 'light', 431, { balcony: true, balconyW: 3.9, balconyD: 1.42 });
  }

  // e[10]: (521.7, 302.3) -> (515.0, 302.4) len = 6.7m (Hi ViNE 302 VINE Residential Lobby!)
  const wSouth3 = walls[10];
  {
    const gLob = world.ground(518.5, 302.8);
    wSouth3.shopBay(0.2, 6.5, gLob, podiumTop, {
      doorIdx: 1,
      glassColor: C.glassWarmB,
      allWarm: true,
      canopyColor: C.cedar,
      canopyAccent: '#23272c',
      canopyDepth: 1.45,
      signPainter: paintHiVineLobby,
      signW: 5.2,
      signH: 0.72,
    });
    cladUpperBay(wSouth3, 0.0, wSouth3.len, 'dark', 451, { balcony: true, balconyW: 4.2, balconyD: 1.42 });
  }

  // e[8]: (526.8, 301.2) -> (521.7, 301.2) len = 5.1m (Recessed brick residential bay)
  const wSouth4 = walls[8];
  {
    const gS4 = world.ground(524.2, 301.8);
    wSouth4.shopBay(0.2, 4.9, gS4, podiumTop, {
      doorIdx: -1,
      glassColor: C.glassCoolB,
      canopyColor: C.trimBlack,
      canopyDepth: 0.95,
    });
    cladUpperBay(wSouth4, 0.0, wSouth4.len, 'light', 471, { balcony: true, balconyW: 3.6, balconyD: 1.42 });
  }

  // e[6]: (533.1, 302.8) -> (526.9, 303.0) len = 6.2m (SE Garage Entry Portal + Balcony Stack above!)
  const wSouth5 = walls[6];
  {
    const sm = wSouth5.len * 0.5;
    // Recessed concrete/brick parking garage vehicle opening + overhead perforated metal security gate
    wSouth5.boxS(sm, seGround + 1.85, 0.08, 4.4, 3.6, 0.24, C.charcoal, 0);
    wSouth5.boxS(sm, seGround + 1.65, 0.14, 3.9, 3.0, 0.12, '#17191d', 0);
    for (let li = 0; li < 4; li++) {
      wSouth5.boxS(sm, seGround + 2.55 + li * 0.22, 0.18, 3.9, 0.08, 0.08, '#4d535c', 0);
    }
    // Small green "P" parking blade sign on SE corner pier
    wSouth5.boxS(0.65, seGround + 3.55, 0.42, 0.08, 0.62, 0.56, '#216e3f', 0);
    wSouth5.bladeSignS(0.65, seGround + 3.55, 0.42, 0.52, 0.58, paintGarageP);

    cladUpperBay(wSouth5, 0.0, wSouth5.len, 'brick', 491, { balcony: true, balconyW: 3.8, balconyD: 1.38 });
  }

  // =========================================================================
  // 5) NORTH, EAST & INNER COURTYARD ELEVATIONS (zero blank walls!)
  // =========================================================================
  // North facade facing Wiggins St (e[0] + west half of e[2])
  const wNorth1 = walls[0];
  cladUpperBay(wNorth1, 0.0, wNorth1.len, 'brick', 501);
  wNorth1.shopBay(0.4, wNorth1.len - 0.4, nwGround, podiumTop, {
    doorIdx: -1,
    glassColor: C.glassWarmA,
    canopyColor: C.trimBlack,
    canopyDepth: 0.90,
  });

  // North facade segment above residential wing (502.5..510.6)
  const wNorth2 = kit.wallFrame(ring[2], [510.6, 224.6], nwGround);
  cladUpperBay(wNorth2, 0.0, wNorth2.len, 'light', 521);

  // Inner courtyard east wall of north residential wing ((510.6, 224.6) -> (510.8, 263.0))
  const wCourtE = kit.wallFrame([510.6, 224.6], [510.8, 263.0], nwGround);
  cladUpperBay(wCourtE, 0.0, 19.0, 'light', 541, { bayStep: 3.8 });
  cladUpperBay(wCourtE, 19.0, wCourtE.len, 'brick', 561, { bayStep: 3.8 });

  // Inner courtyard north wall of south residential wing ((510.8, 263.0) -> (532.9, 263.1))
  const wCourtN = kit.wallFrame([510.8, 263.0], ring[5], seGround);
  cladUpperBay(wCourtN, 0.0, wCourtN.len, 'light', 581, { bayStep: 3.7 });

  // East wall of south residential wing (e[5]: (532.9, 263.1) -> (533.1, 302.8) len=39.7m)
  const wEastS = walls[5];
  cladUpperBay(wEastS, 0.0, 14.0, 'brick', 601, { bayStep: 3.6 });
  cladUpperBay(wEastS, 14.0, 26.0, 'light', 621, { bayStep: 3.6 });
  cladUpperBay(wEastS, 26.0, wEastS.len, 'brick', 641, { bayStep: 3.6 });
  for (let s = 3.0; s < wEastS.len - 2.0; s += 4.6) {
    wEastS.resWindow(s, seGround + 2.35, 1.75, 1.85, 680 + Math.round(s), 0.08);
  }

  // =========================================================================
  // 6) ROOFTOP MECHANICAL PENTHOUSE & COMPACT HVAC CLUSTERS (hivine_aerial.jpg)
  // =========================================================================
  kit.box(5.6, 2.5, 4.8, 496.5, roofY + 1.32, 227.5, C.panelDark, 2);
  kit.box(5.8, 0.16, 5.0, 496.5, roofY + 2.62, 227.5, C.trimBlack, 0);
  for (const [hx, hz, hw, hd] of [
    [499.0, 240.0, 3.8, 2.2],
    [499.0, 255.0, 3.8, 2.2],
    [499.0, 272.0, 3.8, 2.2],
    [499.0, 288.0, 3.8, 2.2],
    [514.0, 285.0, 5.2, 2.4],
    [526.0, 285.0, 4.6, 2.4],
  ]) {
    kit.box(hw, 0.95, hd, hx, roofY + 0.56, hz, C.hvac, 0);
  }

  const { group, signMesh, signMat } = kit.finish(scene, finishMaterial);
  const cx = 509, cz = 264;
  let lastEvening = -1;

  return (x, z, active, tier = 1) => {
    const dist = Math.hypot(cx - x, cz - z);
    const bodyRange = tier === 0 ? 330 : tier === 1 ? 395 : 880;
    const signRange = tier === 0 ? 145 : tier === 1 ? 180 : 320;
    const vis = active && dist < bodyRange;
    group.visible = vis;
    if (signMesh) signMesh.visible = vis && dist < signRange;
    if (vis && signMesh?.visible && signMat) {
      const evening = world.evening?.value ?? 0.5;
      if (Math.abs(evening - lastEvening) > 0.02) {
        lastEvening = evening;
        const dusk = Math.max(0, Math.min(1, (evening - 0.16) / 0.56));
        signMat.emissiveIntensity = 0.24 + dusk * 0.78;
      }
    }
  };
}
