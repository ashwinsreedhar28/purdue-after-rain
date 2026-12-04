import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

// ============================================================================
// SENG-LIANG WANG HALL (516 Northwestern Ave., OSM 301932787) — 19.5 m
// ============================================================================
// Photo-referenced against Purdue Wang Hall exterior photography & Esri ortho:
// - 4-story contemporary Purdue blended brick & pale Indiana limestone hall:
//   * Ground floor (y = 0..4.8 m): Pale Indiana limestone arcade piers & lintel
//     framing a lively Northwestern Ave retail & restaurant strip:
//       - Suite 1900 (NW wing e1): Purdue Federal Credit Union
//       - Suite 1700 (NW wing e1): The Station Food Market (Bowls · Burgers · Boba)
//         + outdoor sidewalk bistro tables & umbrellas
//       - Center Pavilion (e3): Grand double-height recessed main entrance with
//         wide cantilevered pewter-aluminum canopy, glowing vestibule & bold
//         "SENG-LIANG WANG HALL" fascia signage
//       - Suite 1500 (SE wing e5): Another Broken Egg Cafe (Brunch & Bar) with
//         espresso fabric awnings, glowing golden dining glass & fenced brunch patio
//       - SE Corner (e5/e6): Purdue ECE Engineering lobby & gallery glazing
//   * Floors 2-3 (y = 5.2..13.8 m): Monumental double-height combined window bays
//     in pale limestone surrounds with silver-aluminum mullions & center atrium
//     3-story curtain wall on the projecting entrance pavilion
//   * Floor 4 (y = 14.5..18.2 m): Paired clerestory office windows beneath a
//     continuous pale limestone cornice band
//   * Roofline (y = 19.5..22.6 m): Signature curved silver-pewter barrel-vaulted
//     pediment roof hoods over both SW front (e3) and NE rear (e13) pavilions,
//     plus central louvered mechanical penthouse
//
// Performance: 1 shared landmarkBuilder mesh + 1 distance-culled merged sign
// atlas mesh (2 draw calls total, 1 beyond 260 m).

export const WANG_ID = 301932787;
export const WANG_HEIGHT = 19.5;

export const wangHallLandmarks = [
  [
    'Seng-Liang Wang Hall',
    'Seng-Liang Wang Hall (WANG)',
    91.3,
    -194.7,
    [76.8, -206.8, 0.14],
    '516 Northwestern Ave.',
    [82.5, -202.0],
    [91.3, -194.7],
  ],
  [
    'The Station Food Market',
    'The Station Food Market · Wang Hall',
    78.2,
    -213.8,
    [72.5, -218.5, 0.08],
    '516 Northwestern Ave., Suite 1700',
    [74.5, -216.8],
    [78.2, -213.8],
  ],
  [
    'Another Broken Egg Cafe',
    'Another Broken Egg Cafe · Wang Hall',
    109.2,
    -176.8,
    [104.2, -181.2, 0.08],
    '516 Northwestern Ave., Suite 1500',
    [106.0, -179.5],
    [109.2, -176.8],
  ],
];

const C = {
  brick: '#845040',
  brickDeep: '#6f4234',
  brickWarm: '#935c4b',
  limestone: '#dcd3c1',
  limestoneLight: '#e6ded0',
  limestoneShade: '#bfb5a2',
  plinth: '#a79f90',
  pewter: '#aeb4bc',
  pewterDark: '#757b83',
  mullion: '#2c3138',
  silverMullion: '#9ea5ae',
  glassCool: '#4d6574',
  glassDeep: '#334652',
  glassWarm: '#e6bc72',
  glassCafe: '#f1c77a',
  awningDark: '#2a2422',
  awningEgg: '#312620',
  goldAccent: '#d9a441',
  navyPfcu: '#1c3354',
  stationDark: '#23262c',
  iron: '#24272b',
  wood: '#855534',
  umbrellaStation: '#d8b46a',
  umbrellaEgg: '#9c4330',
};

function makeWangSignAtlas() {
  if (typeof document === 'undefined') {
    return new T.MeshBasicMaterial({ color: '#2b2d30' });
  }
  const W = 1024, H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#202328';
  ctx.fillRect(0, 0, W, H);

  const drawText = (text, x, y, size, color, weight = '800', family = 'system-ui, Arial, sans-serif', maxW) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (maxW) ctx.fillText(text, x, y, maxW);
    else ctx.fillText(text, x, y);
  };

  // Band 0 (y = 0..170): SENG-LIANG WANG HALL main entrance canopy fascia
  {
    const y0 = 0, bh = 170;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + bh);
    g.addColorStop(0, '#363b42');
    g.addColorStop(1, '#23272d');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, bh);
    ctx.fillStyle = '#cfb072';
    ctx.fillRect(0, y0, W, 10);
    ctx.fillRect(0, y0 + bh - 10, W, 10);
    drawText('SENG-LIANG WANG HALL', W / 2, y0 + 68, 66, '#f7f1e3', '800', 'Georgia, serif', 960);
    drawText('PURDUE UNIVERSITY · SCHOOL OF ELECTRICAL & COMPUTER ENGINEERING · 516 NORTHWESTERN AVE', W / 2, y0 + 128, 20, '#d8be85', '700', 'system-ui, sans-serif', 950);
  }

  // Band 1 (y = 170..340): PURDUE FEDERAL CREDIT UNION (Suite 1900)
  {
    const y0 = 170, bh = 170;
    ctx.fillStyle = '#182d4c';
    ctx.fillRect(0, y0, W, bh);
    ctx.fillStyle = '#cfb072';
    ctx.fillRect(0, y0 + bh - 12, W, 12);
    // Crisp PF monogram circle on left
    ctx.fillStyle = '#cfb072';
    ctx.beginPath();
    ctx.arc(98, y0 + 82, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#182d4c';
    ctx.beginPath();
    ctx.arc(98, y0 + 82, 44, 0, Math.PI * 2);
    ctx.fill();
    drawText('PF', 98, y0 + 84, 42, '#f5e6c0', '800', 'Georgia, serif');
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 54px system-ui, Arial, sans-serif';
    ctx.fillText('PURDUE FEDERAL', 176, y0 + 64, 810);
    ctx.fillStyle = '#dfca96';
    ctx.font = '700 32px system-ui, Arial, sans-serif';
    ctx.fillText('CREDIT UNION  ·  ATM & BRANCH', 176, y0 + 118, 810);
  }

  // Band 2 (y = 340..510): THE STATION FOOD MARKET (Suite 1700)
  {
    const y0 = 340, bh = 170;
    ctx.fillStyle = '#1e2126';
    ctx.fillRect(0, y0, W, bh);
    // Warm culinary color accent strip across top & bottom
    ctx.fillStyle = '#d9532f';
    ctx.fillRect(0, y0, 340, 12);
    ctx.fillStyle = '#efb834';
    ctx.fillRect(340, y0, 344, 12);
    ctx.fillStyle = '#3c8a5e';
    ctx.fillRect(684, y0, 340, 12);
    ctx.fillStyle = '#efb834';
    ctx.fillRect(0, y0 + bh - 10, W, 10);
    drawText('THE STATION FOOD MARKET', W / 2, y0 + 68, 66, '#fff8eb', '900', 'system-ui, Arial, sans-serif', 950);
    drawText('RICE BOWLS   ·   STATION BURGERS   ·   CRISPY CHICKEN   ·   BOBA & DRINKS', W / 2, y0 + 126, 23, '#f3ca66', '700', 'system-ui, Arial, sans-serif', 960);
  }

  // Band 3 (y = 510..680): ANOTHER BROKEN EGG CAFE (Suite 1500)
  {
    const y0 = 510, bh = 170;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + bh);
    g.addColorStop(0, '#2e231c');
    g.addColorStop(1, '#201813');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, bh);
    ctx.fillStyle = '#df9e34';
    ctx.fillRect(0, y0, W, 10);
    ctx.fillRect(0, y0 + bh - 10, W, 10);
    // Warm stylized golden sun/egg yolk icon on left
    ctx.fillStyle = '#f2b638';
    ctx.beginPath();
    ctx.arc(82, y0 + 84, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff5e0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(82, y0 + 84, 44, 0.3, Math.PI * 1.75);
    ctx.stroke();
    drawText('ANOTHER BROKEN EGG CAFE', 555, y0 + 66, 54, '#fff7e8', '700', 'Georgia, serif', 840);
    drawText('SOUTHERN-INSPIRED BRUNCH   ·   PANCAKES   ·   HANDCRAFTED COCKTAILS', 555, y0 + 124, 22, '#f2c15d', '700', 'system-ui, sans-serif', 850);
  }

  // Band 4 (y = 680..850): PURDUE ECE · WANG HALL SE corner fascia
  {
    const y0 = 680, bh = 170;
    ctx.fillStyle = '#191a1d';
    ctx.fillRect(0, y0, W, bh);
    ctx.fillStyle = '#cfb991';
    ctx.fillRect(0, y0, W, 12);
    ctx.fillRect(0, y0 + bh - 12, W, 12);
    drawText('PURDUE  ECE', W / 2, y0 + 66, 66, '#cfb991', '800', 'Georgia, serif', 920);
    drawText('INNOVATION GALLERY  ·  SUITE 1500–1900', W / 2, y0 + 124, 26, '#f0e7d5', '700', 'system-ui, sans-serif', 920);
  }

  // Band 5 (y = 850..1024): Warm illuminated interior menu/food-hall strip (visible behind windows!)
  {
    const y0 = 850, bh = 174;
    ctx.fillStyle = '#2a221d';
    ctx.fillRect(0, y0, W, bh);
    const items = [
      ['STATION BOWLS', '#d9532f'],
      ['SMASH BURGERS', '#efb834'],
      ['BOBA & TEA', '#3c8a5e'],
      ['BRUNCH BAR', '#cf842e'],
    ];
    items.forEach(([title, accent], idx) => {
      const bx = 18 + idx * 250;
      ctx.fillStyle = '#1b1816';
      ctx.fillRect(bx, y0 + 16, 234, bh - 32);
      ctx.fillStyle = accent;
      ctx.fillRect(bx, y0 + 16, 234, 34);
      drawText(title, bx + 117, y0 + 33, 18, '#fffaf0', '800');
      ctx.fillStyle = '#e7dac2';
      for (let r = 0; r < 4; r++) {
        ctx.fillRect(bx + 16, y0 + 66 + r * 20, 145, 7);
        ctx.fillStyle = '#f3ca66';
        ctx.fillRect(bx + 174, y0 + 66 + r * 20, 42, 7);
        ctx.fillStyle = '#e7dac2';
      }
    });
  }

  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map, side: T.FrontSide });
}

function makeAtlasQuad(w, h, v0, v1, x, y, z, yaw, u0 = 0, u1 = 1) {
  const geo = new T.PlaneGeometry(w, h);
  const uv = geo.attributes.uv;
  // PlaneGeometry default UVs: (0,1), (1,1), (0,0), (1,0)
  // Canvas top is v=1 in Three.js CanvasTexture (flipY=true)
  const tvTop = 1 - v0;
  const tvBot = 1 - v1;
  uv.setXY(0, u0, tvTop);
  uv.setXY(1, u1, tvTop);
  uv.setXY(2, u0, tvBot);
  uv.setXY(3, u1, tvBot);
  geo.rotateY(yaw);
  geo.translate(x, y, z);
  return geo;
}

function analyzeRing(building) {
  const { ring, x, z } = building;
  const area = ring.reduce((tot, [ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length];
    return tot + ax * bz - az * bx;
  }, 0);
  const sign = Math.sign(area) || 1;
  return ring.map(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length];
    const length = Math.hypot(c - a, d - b);
    const tx = (c - a) / (length || 1), tz = (d - b) / (length || 1);
    const nx = tz * sign, nz = -tx * sign;
    const px = (a + c) / 2 - x, pz = (b + d) / 2 - z;
    const angle = Math.atan2(-tz, tx);
    const faceYaw = Math.atan2(nx, nz);
    return { index: i, px, pz, tx, tz, nx, nz, length, angle, faceYaw };
  });
}

function edgeHelper(builder, e) {
  return (w, h, d, along, y, offset, color, finish = 0) =>
    builder.box(w, h, d, e.px + along * e.tx + e.nx * offset, y, e.pz + along * e.tz + e.nz * offset, color, finish, e.angle);
}

function addUpperWindowBays(w, eLen, marginStart, marginEnd, bayTarget = 6.2, seedOffset = 0) {
  const usable = eLen - marginStart - marginEnd;
  if (usable < 3.6) return;
  const count = Math.max(1, Math.round(usable / bayTarget));
  const step = usable / count;
  const uStart = -eLen / 2 + marginStart;
  for (let i = 0; i < count; i++) {
    const u = uStart + (i + 0.5) * step;
    const winW = Math.min(step - 1.45, 4.75);
    const warm23 = (i + seedOffset) % 3 === 1;
    const warm4 = (i + seedOffset) % 2 === 0;

    // Floors 2 & 3 combined monumental double-height window bay (y = 6.25..13.55 m)
    w(winW + 0.36, 0.24, 0.22, u, 13.68, 0.10, C.limestoneLight, 3); // limestone lintel
    w(winW + 0.36, 0.22, 0.24, u, 6.14, 0.11, C.limestoneLight, 3);  // limestone sill
    w(winW, 7.30, 0.10, u, 9.90, 0.06, C.mullion, 0);                // dark surround
    w(winW - 0.16, 7.12, 0.06, u, 9.90, 0.11, warm23 ? C.glassWarm : C.glassCool, warm23 ? 5 : 6);
    // Bold pale limestone center vertical pier (signature Wang Hall twin-window rhythm!)
    w(0.30, 7.34, 0.18, u, 9.90, 0.13, C.limestone, 3);
    // Crisp silver-aluminum horizontal spandrel & transom mullions
    w(winW - 0.06, 0.42, 0.14, u, 9.88, 0.14, C.pewterDark, 2);
    for (const my of [7.95, 11.78]) {
      w(winW - 0.10, 0.08, 0.10, u, my, 0.15, C.silverMullion, 2);
    }
    for (const side of [-1, 1]) {
      w(0.07, 7.16, 0.10, u + side * (winW * 0.25), 9.90, 0.15, C.silverMullion, 2);
    }

    // Floor 4 paired office window bay aligned directly above (y = 14.80..17.55 m)
    w(winW + 0.36, 0.22, 0.22, u, 17.68, 0.10, C.limestoneLight, 3);
    w(winW + 0.36, 0.20, 0.22, u, 14.70, 0.10, C.limestoneLight, 3);
    w(winW, 2.76, 0.10, u, 16.18, 0.06, C.mullion, 0);
    w(winW - 0.16, 2.58, 0.06, u, 16.18, 0.11, warm4 ? C.glassWarm : C.glassCool, warm4 ? 5 : 6);
    w(0.30, 2.78, 0.18, u, 16.18, 0.13, C.limestone, 3);
    w(winW - 0.10, 0.07, 0.10, u, 16.22, 0.15, C.silverMullion, 2);
  }
}

function addCafeTableSet(builder, lx, ly, lz, angle, umbrellaColor) {
  // Compact outdoor restaurant patio table + 2 facing chairs + optional patio umbrella (fused in 1 landmark mesh)
  const tx = Math.cos(angle), tz = -Math.sin(angle);
  builder.box(0.88, 0.055, 0.88, lx, ly + 0.74, lz, '#3a3430', 2, angle);
  builder.box(0.07, 0.72, 0.07, lx, ly + 0.36, lz, C.iron, 2, angle);
  builder.box(0.42, 0.04, 0.42, lx, ly + 0.02, lz, C.iron, 2, angle);
  for (const s of [-0.66, 0.66]) {
    const cx = lx + tx * s, cz = lz + tz * s;
    builder.box(0.38, 0.045, 0.38, cx, ly + 0.45, cz, C.wood, 0, angle);
    builder.box(0.055, 0.44, 0.36, cx + tx * (s > 0 ? 0.18 : -0.18), ly + 0.67, cz + tz * (s > 0 ? 0.18 : -0.18), C.iron, 2, angle);
    builder.box(0.05, 0.44, 0.05, cx, ly + 0.22, cz, C.iron, 2, angle);
  }
  if (umbrellaColor) {
    builder.box(0.045, 1.56, 0.045, lx, ly + 1.50, lz, C.iron, 2, angle);
    builder.box(1.58, 0.12, 1.58, lx, ly + 2.26, lz, umbrellaColor, 0, angle);
    builder.box(1.22, 0.14, 1.22, lx, ly + 2.38, lz, umbrellaColor, 0, angle);
    builder.box(0.68, 0.10, 0.68, lx, ly + 2.49, lz, umbrellaColor, 0, angle);
  }
}

function addCurvedRoofHood(w, spanW, depth, baseY) {
  // Multi-step arched silver-pewter barrel-vaulted pediment hood matching Wang Hall's iconic front & rear pavilions
  const tiers = [
    [spanW, 0.48, depth, baseY + 0.24, C.limestoneLight, 3],
    [spanW * 0.92, 0.56, depth * 0.96, baseY + 0.76, C.pewter, 2],
    [spanW * 0.76, 0.52, depth * 0.92, baseY + 1.28, C.pewter, 2],
    [spanW * 0.54, 0.42, depth * 0.88, baseY + 1.72, C.pewter, 2],
    [spanW * 0.30, 0.26, depth * 0.84, baseY + 2.02, C.limestoneLight, 3],
  ];
  for (const [tw, th, td, ty, col, fin] of tiers) {
    w(tw, th, td, 0, ty, -depth * 0.42, col, fin);
  }
}

export function buildWangHall(scene, world, material) {
  const building = world.buildings.find((b) => b.id === WANG_ID);
  if (!building) return { update() {} };

  const builder = landmarkBuilder(scene, building, material);
  const { x: bx, z: bz, y: by } = building;

  // Strictly non-overlapping stacked vertical massing bands (y = -1.60 .. 19.60 m)
  builder.footprint(2.02, C.plinth, 3, -1.60);        // grounded limestone/granite plinth
  builder.footprint(4.26, C.limestone, 3, 0.42);      // 1st-floor Indiana limestone retail base
  builder.footprint(0.52, C.limestoneLight, 3, 4.68); // bold 1st-to-2nd floor limestone belt cornice
  builder.footprint(13.08, C.brick, 1, 5.20);         // floors 2-4 Purdue blended red-brown brick
  builder.footprint(1.12, C.limestoneLight, 3, 18.28);// upper Indiana limestone entablature cornice
  builder.footprint(0.24, C.pewterDark, 2, 19.40);    // pewter roof parapet coping

  const edges = analyzeRing(building);
  const signQuads = [];

  // Identify key architectural faces on Wang Hall's 16-vertex OSM footprint:
  // e1 (38.3m): NW Northwestern Ave retail wing (Purdue FCU + The Station Food Market)
  // e3 (26.5m): Center projecting Northwestern Ave grand entrance pavilion
  // e5 (38.6m): SE Northwestern Ave retail wing (Another Broken Egg Cafe + Purdue ECE)
  // e2/e4 (2.1m/2.4m): Recessed glass reveals flanking the entrance pavilion
  // e13 (16.9m): Rear NE projecting pavilion with matching curved pewter barrel roof hood
  const mainEdge = edges.find((e) => e.length > 22 && e.length < 30 && e.nx < -0.5 && e.nz > 0.4);
  const swWings = edges.filter((e) => e.length > 34 && e.nx < -0.5 && e.nz > 0.4);
  // Sort SW wings by Z: more negative Z is NW wing (e1: PFCU + The Station), less negative Z is SE wing (e5: Another Broken Egg + ECE)
  swWings.sort((a, b) => a.pz - b.pz);
  const nwWing = swWings[0];
  const seWing = swWings[1];
  const rearPavilion = edges.find((e) => e.length > 14 && e.length < 21 && e.nx > 0.5 && e.nz < -0.4);

  const pushSign = (e, w, h, along, y, offset, v0, v1, u0 = 0, u1 = 1) => {
    const sx = e.px + along * e.tx + e.nx * offset;
    const sz = e.pz + along * e.tz + e.nz * offset;
    signQuads.push(makeAtlasQuad(w, h, v0, v1, sx, y, sz, e.faceYaw, u0, u1));
  };

  for (const e of edges) {
    const w = edgeHelper(builder, e);
    if (e.length < 1.8) continue;

    // Continuous subtle pale limestone entablature & top cornice projection along every perimeter face
    w(e.length + 0.14, 0.48, 0.24, 0, 4.94, 0.10, C.limestoneLight, 3);
    w(e.length + 0.16, 0.88, 0.26, 0, 18.88, 0.11, C.limestoneLight, 3);
    w(e.length + 0.20, 0.18, 0.34, 0, 19.44, 0.14, C.pewterDark, 2);

    if (e === mainEdge) {
      // ======================================================================
      // GRAND MAIN ENTRANCE PAVILION (e3, 26.5 m projecting toward NW Ave)
      // ======================================================================
      // Projecting brick side piers rising proudly above the main roofline (to y = 21.6 m)
      for (const side of [-1, 1]) {
        const pu = side * 10.6;
        w(5.1, 16.6, 0.56, pu, 13.3, 0.26, C.brickDeep, 1);
        w(5.3, 4.9, 0.48, pu, 2.45, 0.22, C.limestone, 3);
        w(5.35, 0.36, 0.64, pu, 21.55, 0.28, C.limestoneLight, 3);
      }
      // Brick spandrel header above center 3-story curtain wall
      w(16.6, 2.9, 0.46, 0, 20.15, 0.22, C.brick, 1);
      // Iconic curved silver-pewter barrel-vaulted pediment roof hood crowning Wang Hall
      addCurvedRoofHood(w, 17.6, 9.8, 21.25);

      // Monumental 3-story recessed atrium curtain wall (y = 5.4..18.6 m, width = 15.6 m)
      w(16.0, 0.32, 0.42, 0, 18.72, 0.20, C.limestoneLight, 3);
      w(16.0, 0.30, 0.42, 0, 5.26, 0.20, C.limestoneLight, 3);
      w(15.6, 13.2, 0.12, 0, 12.00, 0.08, C.mullion, 0);
      // Alternating reflective cool sky glazing & warm glowing engineering atrium light
      for (let col = 0; col < 6; col++) {
        const cu = -6.5 + col * 2.6;
        for (let row = 0; row < 3; row++) {
          const ry = 7.5 + row * 4.35;
          const lit = (col + row) % 2 === 0 || row === 0;
          w(2.38, 4.02, 0.06, cu, ry, 0.14, lit ? C.glassWarm : C.glassCool, lit ? 5 : 6);
        }
        if (col < 5) w(0.14, 13.2, 0.18, cu + 1.3, 12.0, 0.16, C.silverMullion, 2);
      }
      for (const ty of [9.68, 14.02]) {
        w(15.6, 0.32, 0.18, 0, ty, 0.17, C.pewter, 2);
      }

      // Ground-floor recessed double-height glass lobby vestibule & limestone portal piers
      w(16.2, 4.45, 0.12, 0, 2.25, 0.08, C.mullion, 0);
      w(15.8, 4.18, 0.06, 0, 2.25, 0.14, C.glassCafe, 5); // warm welcoming lobby glow!
      // Intermediate pale limestone lobby columns framing the twin double entrance doors
      for (const colU of [-5.2, 0.0, 5.2]) {
        w(1.05, 4.55, 0.62, colU, 2.28, 0.30, C.limestone, 3);
      }
      // Twin automatic double glass entrance door sets (left & right of center pier)
      for (const doorU of [-2.6, 2.6]) {
        w(3.2, 2.88, 0.14, doorU, 1.44, 0.22, C.mullion, 0);
        w(2.96, 2.66, 0.08, doorU, 1.44, 0.27, '#f5d28c', 5);
        w(0.10, 2.70, 0.12, doorU, 1.44, 0.31, C.pewter, 2);
        w(0.06, 0.64, 0.10, doorU - 0.18, 1.24, 0.34, '#e3e7ec', 2);
        w(0.06, 0.64, 0.10, doorU + 0.18, 1.24, 0.34, '#e3e7ec', 2);
        w(3.2, 0.12, 0.18, doorU, 2.88, 0.26, C.silverMullion, 2);
      }

      // Signature wide cantilevered pewter-aluminum entrance canopy (y = 4.46..5.38 m, projects 2.55 m!)
      w(24.8, 0.92, 2.65, 0, 4.92, 1.32, C.pewter, 2);
      w(24.95, 0.14, 2.74, 0, 5.42, 1.34, C.limestoneLight, 3);
      w(24.4, 0.08, 2.42, 0, 4.44, 1.28, '#2b2f35', 2);
      // Warm glowing soffit light strips under the entrance canopy
      w(16.8, 0.05, 0.36, 0, 4.38, 1.35, '#ffe2a6', 5);
      // Bold "SENG-LIANG WANG HALL" fascia plaque centered cleanly on the front face of the entrance canopy!
      pushSign(e, 14.8, 1.06, 0, 4.94, 2.68, 0 / 1024, 170 / 1024);

      // Entrance plaza accents: limestone planters + dark-bronze bollards flanking the doors
      for (const side of [-1, 1]) {
        const px = e.px + side * 8.6 * e.tx + e.nx * 1.45;
        const pz = e.pz + side * 8.6 * e.tz + e.nz * 1.45;
        const py = world.ground(bx + px, bz + pz) - by;
        builder.box(2.8, 0.62, 1.15, px, py + 0.31, pz, C.limestone, 3, e.angle);
        builder.box(2.5, 0.44, 0.86, px, py + 0.72, pz, '#45633c', 0, e.angle);
      }
      for (const bu of [-6.0, -3.6, -1.2, 1.2, 3.6, 6.0]) {
        const px = e.px + bu * e.tx + e.nx * 2.55;
        const pz = e.pz + bu * e.tz + e.nz * 2.55;
        const py = world.ground(bx + px, bz + pz) - by;
        builder.box(0.16, 0.92, 0.16, px, py + 0.46, pz, C.iron, 2, e.angle);
      }
    } else if (e === nwWing) {
      // ======================================================================
      // NW NORTHWESTERN AVE WING (e1, 38.3 m):
      //   - Upper Floors 2-4: 6 monumental double-height brick/limestone bays
      //   - 1st Floor NW 2 bays: PURDUE FEDERAL CREDIT UNION (Suite 1900)
      //   - 1st Floor SE 4 bays: THE STATION FOOD MARKET (Suite 1700) + patio!
      // ======================================================================
      addUpperWindowBays(w, e.length, 1.8, 1.6, 5.8, 0);

      // 7 pale Indiana limestone ground-floor arcade piers:
      // Tenant boundary piers (0, 2, 6) rise full-height to the limestone belt cornice;
      // interior bay piers (1, 3, 4, 5) stop cleanly at y = 3.68 below the unbroken illuminated tenant signboards!
      const bays = 6, span = e.length - 1.6, bw = span / bays, u0 = -span / 2;
      for (let i = 0; i <= bays; i++) {
        const full = i === 0 || i === 2 || i === 6;
        w(0.94, full ? 4.68 : 3.66, 0.42, u0 + i * bw, full ? 2.34 : 1.83, 0.19, C.limestone, 3);
      }

      // --- Suite 1900: Purdue Federal Credit Union (bays 0..1, NW corner) ---
      const pfcuMid = u0 + 1.0 * bw;
      const pfcuW = bw * 2 - 1.0;
      w(pfcuW, 0.94, 0.26, pfcuMid, 4.18, 0.28, C.navyPfcu, 2);
      w(pfcuW + 0.3, 0.18, 1.45, pfcuMid, 3.64, 0.74, '#242d3b', 2);
      w(pfcuW + 0.34, 0.08, 1.50, pfcuMid, 3.74, 0.76, C.goldAccent, 0);
      pushSign(e, pfcuW - 0.3, 0.92, pfcuMid, 4.20, 0.44, 170 / 1024, 340 / 1024);
      for (let b = 0; b < 2; b++) {
        const bu = u0 + (b + 0.5) * bw;
        w(bw - 0.98, 3.45, 0.10, bu, 1.86, 0.08, C.mullion, 0);
        w(bw - 1.18, 3.16, 0.06, bu, 1.92, 0.13, b === 0 ? '#d8e3ec' : C.glassWarm, 5);
        w(0.08, 3.40, 0.10, bu, 1.86, 0.16, C.mullion, 0);
        w(bw - 1.0, 0.36, 0.16, bu, 0.22, 0.12, '#3a424c', 2);
      }

      // --- Suite 1700: The Station Food Market (bays 2..5, right beside main entrance!) ---
      const stMid = u0 + 4.0 * bw;
      const stW = bw * 4 - 1.0;
      // Sleek dark-charcoal food hall fascia & deep cantilevered architectural metal canopy
      w(stW, 0.98, 0.28, stMid, 4.18, 0.28, C.stationDark, 2);
      w(stW + 0.36, 0.22, 1.78, stMid, 3.58, 0.90, '#25282e', 2);
      w(stW + 0.40, 0.09, 1.84, stMid, 3.70, 0.92, '#efb834', 0);
      w(stW - 0.8, 0.05, 0.30, stMid, 3.44, 0.96, '#ffe09b', 5); // warm under-canopy glow strip
      // Crisp unobstructed "THE STATION FOOD MARKET · BOWLS · BURGERS · BOBA" backlit fascia sign
      pushSign(e, 15.6, 1.02, stMid, 4.22, 0.46, 340 / 1024, 510 / 1024);

      for (let b = 2; b < 6; b++) {
        const bu = u0 + (b + 0.5) * bw;
        w(bw - 0.98, 3.48, 0.10, bu, 1.84, 0.08, C.mullion, 0);
        w(bw - 1.16, 3.20, 0.06, bu, 1.88, 0.13, C.glassCafe, 5); // warm glowing food-hall interior!
        w(0.08, 3.42, 0.10, bu, 1.84, 0.16, C.mullion, 0);
        w(bw - 1.0, 0.08, 0.10, bu, 2.76, 0.16, C.mullion, 0);
        w(bw - 1.0, 0.34, 0.16, bu, 0.20, 0.12, '#2d2f34', 2);
        // Backlit interior menu/station strip visible right inside the food hall glass!
        if (b === 2 || b === 4) {
          pushSign(e, bw - 1.5, 0.82, bu, 2.22, 0.20, 850 / 1024, 1024 / 1024, 0, 0.75);
        }
        // Double glass food market entrance door in bay 3
        if (b === 3) {
          w(2.10, 2.48, 0.12, bu, 1.28, 0.18, C.mullion, 0);
          w(1.92, 2.34, 0.06, bu, 1.28, 0.22, '#f8d892', 5);
          w(0.08, 2.42, 0.10, bu, 1.28, 0.26, '#e2e6ea', 2);
          w(0.06, 0.52, 0.08, bu - 0.16, 1.15, 0.28, '#e2e6ea', 2);
          w(0.06, 0.52, 0.08, bu + 0.16, 1.15, 0.28, '#e2e6ea', 2);
        }
      }
      // Outdoor sidewalk bistro tables & Purdue-gold umbrellas along The Station terrace!
      for (const tu of [u0 + 2.5 * bw, u0 + 4.2 * bw, u0 + 5.4 * bw]) {
        const px = e.px + tu * e.tx + e.nx * 2.45;
        const pz = e.pz + tu * e.tz + e.nz * 2.45;
        const py = world.ground(bx + px, bz + pz) - by;
        addCafeTableSet(builder, px, py, pz, e.angle, C.umbrellaStation);
      }
    } else if (e === seWing) {
      // ======================================================================
      // SE NORTHWESTERN AVE WING (e5, 38.6 m):
      //   - Upper Floors 2-4: 6 monumental double-height brick/limestone bays
      //   - 1st Floor NW 4 bays: ANOTHER BROKEN EGG CAFE (Suite 1500) + brunch patio!
      //   - 1st Floor SE 2 bays: PURDUE ECE Innovation Gallery & Corner Lobby
      // ======================================================================
      addUpperWindowBays(w, e.length, 1.6, 1.8, 5.8, 2);

      const bays = 6, span = e.length - 1.6, bw = span / bays, u0 = -span / 2;
      for (let i = 0; i <= bays; i++) {
        const full = i === 0 || i === 4 || i === 6;
        w(0.94, full ? 4.68 : 3.66, 0.42, u0 + i * bw, full ? 2.34 : 1.83, 0.19, C.limestone, 3);
      }

      // --- Suite 1500: Another Broken Egg Cafe (bays 0..3, right beside main entrance!) ---
      const eggMid = u0 + 2.0 * bw;
      const eggW = bw * 4 - 1.0;
      // Rich espresso-bronze architectural fascia + sloped fabric café awning canopy
      w(eggW, 0.98, 0.28, eggMid, 4.18, 0.28, C.awningEgg, 2);
      w(eggW + 0.34, 0.24, 1.68, eggMid, 3.56, 0.86, C.awningEgg, 0);
      w(eggW + 0.38, 0.14, 0.14, eggMid, 3.40, 1.68, C.goldAccent, 0); // crisp gold valance trim
      w(eggW - 0.8, 0.05, 0.30, eggMid, 3.40, 0.90, '#ffe19e', 5);      // warm brunch patio glow
      // Bold unobstructed serif "ANOTHER BROKEN EGG CAFE · BRUNCH & BAR" backlit fascia sign
      pushSign(e, 16.2, 1.04, eggMid, 4.22, 0.46, 510 / 1024, 680 / 1024);

      for (let b = 0; b < 4; b++) {
        const bu = u0 + (b + 0.5) * bw;
        w(bw - 0.98, 3.48, 0.10, bu, 1.84, 0.08, '#2d231d', 0);
        w(bw - 1.16, 3.04, 0.06, bu, 1.98, 0.13, C.glassCafe, 5); // warm golden brunch dining glow!
        // Warm dark-wood wainscot café kickplate + divided-lite upper café muntins
        w(bw - 0.98, 0.56, 0.16, bu, 0.30, 0.12, '#4a3222', 0);
        w(bw - 1.0, 0.07, 0.10, bu, 2.86, 0.16, '#2d231d', 0);
        for (const mu of [-1.4, 0, 1.4]) {
          w(0.065, 3.10, 0.10, bu + mu, 2.00, 0.16, '#2d231d', 0);
        }
        // Café entrance door in bay 1
        if (b === 1) {
          w(2.05, 2.48, 0.12, bu, 1.28, 0.18, '#2d231d', 0);
          w(1.86, 2.30, 0.06, bu, 1.28, 0.22, '#f8d892', 5);
          w(0.06, 0.52, 0.08, bu - 0.15, 1.15, 0.28, C.goldAccent, 2);
          w(0.06, 0.52, 0.08, bu + 0.15, 1.15, 0.28, C.goldAccent, 2);
        }
        if (b === 2) {
          pushSign(e, bw - 1.6, 0.78, bu, 2.24, 0.20, 850 / 1024, 1024 / 1024, 0.72, 1.0);
        }
      }

      // Fenced Outdoor Brunch Patio for Another Broken Egg Cafe (tucked cleanly inside sidewalk/tree line!)
      const patioU0 = u0 + 0.35 * bw, patioU1 = u0 + 3.75 * bw;
      const patioLen = patioU1 - patioU0;
      const patioMid = (patioU0 + patioU1) / 2;
      const prx = e.px + patioMid * e.tx + e.nx * 3.05;
      const prz = e.pz + patioMid * e.tz + e.nz * 3.05;
      const pry = world.ground(bx + prx, bz + prz) - by;
      // Front horizontal wrought-iron top & bottom rails + vertical posts
      builder.box(patioLen, 0.07, 0.07, prx, pry + 0.92, prz, C.iron, 2, e.angle);
      builder.box(patioLen, 0.06, 0.06, prx, pry + 0.22, prz, C.iron, 2, e.angle);
      for (let p = 0; p <= 8; p++) {
        const pu = patioU0 + (p / 8) * patioLen;
        const ppx = e.px + pu * e.tx + e.nx * 3.05;
        const ppz = e.pz + pu * e.tz + e.nz * 3.05;
        const ppy = world.ground(bx + ppx, bz + ppz) - by;
        builder.box(0.08, 0.94, 0.08, ppx, ppy + 0.47, ppz, C.iron, 2, e.angle);
      }
      for (const tu of [u0 + 0.75 * bw, u0 + 1.65 * bw, u0 + 2.55 * bw, u0 + 3.35 * bw]) {
        const px = e.px + tu * e.tx + e.nx * 1.95;
        const pz = e.pz + tu * e.tz + e.nz * 1.95;
        const py = world.ground(bx + px, bz + pz) - by;
        addCafeTableSet(builder, px, py, pz, e.angle, C.umbrellaEgg);
      }

      // --- SE Corner (bays 4..5): Purdue ECE Innovation Gallery & Corner Lobby ---
      const eceMid = u0 + 5.0 * bw;
      const eceW = bw * 2 - 1.0;
      w(eceW, 0.94, 0.26, eceMid, 4.18, 0.28, '#1a1b1e', 2);
      w(eceW + 0.30, 0.18, 1.40, eceMid, 3.60, 0.72, C.pewterDark, 2);
      pushSign(e, eceW - 0.3, 0.92, eceMid, 4.20, 0.44, 680 / 1024, 850 / 1024);
      for (let b = 4; b < 6; b++) {
        const bu = u0 + (b + 0.5) * bw;
        w(bw - 0.98, 3.45, 0.10, bu, 1.86, 0.08, C.mullion, 0);
        w(bw - 1.16, 3.16, 0.06, bu, 1.92, 0.13, b === 4 ? C.glassCool : C.glassWarm, b === 4 ? 6 : 5);
        w(0.08, 3.40, 0.10, bu, 1.86, 0.16, C.silverMullion, 2);
      }
    } else if (e === rearPavilion) {
      // ======================================================================
      // REAR NE PROJECTING PAVILION (e13, 16.9 m) — matching curved roof hood!
      // ======================================================================
      for (const side of [-1, 1]) {
        w(3.2, 16.0, 0.42, side * 6.8, 13.0, 0.20, C.brickDeep, 1);
      }
      addCurvedRoofHood(w, 12.6, 6.8, 20.35);
      // Tall rear stair/atrium curtain wall
      w(9.6, 12.6, 0.10, 0, 11.8, 0.08, C.mullion, 0);
      w(9.3, 12.2, 0.06, 0, 11.8, 0.13, C.glassCool, 6);
      for (const su of [-3.1, 0, 3.1]) w(0.14, 12.5, 0.16, su, 11.8, 0.16, C.silverMullion, 2);
      for (const sy of [8.8, 12.2, 15.6]) w(9.4, 0.26, 0.16, 0, sy, 0.16, C.pewter, 2);
      // Rear glass entry vestibule & canopy
      w(8.2, 3.8, 0.10, 0, 1.95, 0.08, C.mullion, 0);
      w(7.9, 3.5, 0.06, 0, 1.95, 0.13, C.glassWarm, 5);
      w(9.2, 0.36, 1.8, 0, 4.30, 0.90, C.pewter, 2);
    } else if (e.length >= 2.0 && e.length <= 2.9) {
      // Recessed vertical glass reveal slots flanking the front & rear projecting pavilions
      w(e.length - 0.3, 12.8, 0.08, 0, 11.8, 0.06, C.mullion, 0);
      w(e.length - 0.46, 12.5, 0.05, 0, 11.8, 0.10, C.glassDeep, 6);
    } else if (e.length > 9.0) {
      // Side gables (NW e0, SE e6/e8) & Rear NE facades (e11, e15): full matching upper & ground windows!
      addUpperWindowBays(w, e.length, 2.0, 2.0, 6.4, e.index);
      const gbays = Math.max(2, Math.round((e.length - 3.0) / 6.2));
      const gstep = (e.length - 3.0) / gbays;
      const gu0 = -(e.length - 3.0) / 2;
      for (let i = 0; i < gbays; i++) {
        const u = gu0 + (i + 0.5) * gstep;
        w(gstep - 1.35, 3.25, 0.10, u, 2.05, 0.08, C.mullion, 0);
        w(gstep - 1.55, 3.00, 0.06, u, 2.05, 0.13, (i + e.index) % 2 ? C.glassWarm : C.glassCool, (i + e.index) % 2 ? 5 : 6);
      }
    }
  }

  // Central rooftop louvered mechanical penthouse screen (matching aerial ortho)
  if (mainEdge) {
    const pmx = -6.0 * mainEdge.nx;
    const pmz = -6.0 * mainEdge.nz;
    builder.box(34.0, 2.55, 11.5, pmx, 20.85, pmz, C.pewter, 2, mainEdge.angle);
    builder.box(34.5, 0.22, 12.0, pmx, 22.18, pmz, C.pewterDark, 2, mainEdge.angle);
  }

  const model = builder.finish('Seng-Liang Wang Hall');

  // Merge ALL signage quads into ONE single distance-culled mesh (1 draw call total!)
  let signMesh = null;
  if (signQuads.length) {
    const mergedSigns = mergeGeometries(signQuads, false);
    for (const g of signQuads) g.dispose();
    if (mergedSigns) {
      signMesh = new T.Mesh(mergedSigns, makeWangSignAtlas());
      signMesh.name = 'Wang Hall signage atlas';
      signMesh.matrixAutoUpdate = false;
      signMesh.updateMatrix();
      model.add(signMesh);
    }
  }

  return {
    update(cx, cz, visible = true) {
      if (!visible) {
        model.visible = false;
        if (signMesh) signMesh.visible = false;
        return;
      }
      const dx = cx - bx, dz = cz - bz;
      const d2 = dx * dx + dz * dz;
      model.visible = d2 < 620 * 620;
      if (signMesh) signMesh.visible = d2 < 260 * 260;
    },
  };
}
