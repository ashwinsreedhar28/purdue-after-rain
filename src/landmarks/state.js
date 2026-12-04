import { landmarkMaterial } from '../facades.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const harrysId = 116427236;
const neonId = 230052563;
const targetId = -3001;
export const stateLandmarkIds = new Set([harrysId, neonId, targetId]);

// The Target POI is mapped, but its host building is absent from the OSM bake.
// Approximate the block from the adjacent footprints and KJG's corner photos.
export function addStateFootprints(data) {
  const targetRing = [[4629,4619],[4830,4625],[4828,4966],[4820,5000],[4802,5022],[4768,5036],[4629,5028]];
  if (!data.buildings.some(([id]) => id === targetId)) {
    data.buildings.push([targetId, 'Muinzer Building', 'retail', 19, targetRing, [], 'flat']);
  }
  for (const record of data.buildings) {
    if (record[0] === harrysId) record[3] = 11.4;
    if (record[0] === neonId) record[3] = 7.7;
  }
}

const cream = '#c1b4a3';
const wood = '#4c3930';
const brick = '#86635a';
const glass = '#617b86';
const warmGlass = '#d99e4e';
const warmGlassDeep = '#cf9246';
const black = '#242a30';
const red = '#d42237';

function kit(scene, name, surfaces) {
  const parts = [];
  const signs = [];
  function add(shape, color) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    if (geo !== shape) shape.dispose();
    geo.deleteAttribute('uv');
    const c = new T.Color(color);
    const attr = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < attr.length; i += 3) c.toArray(attr, i);
    geo.setAttribute('color', new T.BufferAttribute(attr, 3));
    parts.push(geo);
  }
  function slab(ring, y, height, color) {
    const outline = new T.Shape(ring.map(([x,z]) => new T.Vector2(x, -z)));
    add(new T.ExtrudeGeometry(outline, {depth:height, bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0), color);
  }
  function box(x,y,z,w,h,d,color,yaw=0,tilt=0) {
    add(new T.BoxGeometry(w,h,d).rotateX(tilt).rotateY(yaw).translate(x,y,z),color);
  }
  function sign(x,y,z,w,h,yaw,painter,roll=0,tilt=0,rows=1) {
    signs.push([x,y,z,w,h,yaw,painter,roll,tilt,rows]);
  }
  function finish() {
    const body = new T.Mesh(mergeGeometries(parts), surfaces);
    body.name = name;
    scene.add(body);
    for (const geo of parts) geo.dispose();
    if (!signs.length) return;
    const canvas = document.createElement('canvas');
    const row = 160;
    const totalRows = signs.reduce((sum, item) => sum + (item[9] || 1), 0);
    canvas.width = 768;
    canvas.height = row * totalRows;
    const ctx = canvas.getContext('2d');
    let rowCursor = 0;
    const geometry = signs.map(([x,y,z,w,h,yaw,paint,roll=0,tilt=0,rows=1]) => {
      const span = rows || 1;
      const yPx = rowCursor * row;
      const hPx = span * row;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, yPx, 768, hPx);
      ctx.clip();
      ctx.translate(0, yPx);
      paint(ctx, 768, hPx);
      ctx.restore();
      const plane = new T.PlaneGeometry(w,h).rotateX(tilt).rotateZ(roll).rotateY(yaw).translate(x,y,z);
      const uv = plane.attributes.uv;
      const pad = 0.5 / canvas.height;
      const vTop = 1 - rowCursor / totalRows - pad;
      const vBot = 1 - (rowCursor + span) / totalRows + pad;
      for (let v = 0; v < uv.count; v++) uv.setY(v, vBot + uv.getY(v) * (vTop - vBot));
      rowCursor += span;
      return plane;
    });
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    const graphics = new T.Mesh(mergeGeometries(geometry), new T.MeshBasicMaterial({map:texture, transparent:true, alphaTest:.12}));
    graphics.name = name + ' signage';
    scene.add(graphics);
    for (const geo of geometry) geo.dispose();
  }
  return {add,slab,box,sign,finish};
}

function wall(model, x, y, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const point = (u,v,d) => [x+c*u+s*d,y+v,z-s*u+c*d];
  return {
    box(u,v,d,w,h,depth,color,tilt=0) {
      model.box(...point(u,v,d),w,h,depth,color,yaw,tilt);
    },
    sign(u,v,d,w,h,painter,roll=0,tilt=0,rows=1) {
      model.sign(...point(u,v,d),w,h,yaw,painter,roll,tilt,rows);
    },
    sideSign(u,v,d,w,h,side,painter,roll=0,tilt=0,rows=1) {
      model.sign(...point(u,v,d),w,h,yaw + side * Math.PI / 2,painter,roll,tilt,rows);
    }
  };
}
function window(frame,u,v,w,h,glazing=glass) {
  frame.box(u,v,.11,w+.15,h+.15,.13,black);
  frame.box(u,v,.19,w,h,.06,glazing);
  frame.box(u,v,.24,.065,h,.05,black);
  frame.box(u,v+h*.19,.24,w,.065,.05,black);
}

function label(ctx, text, x, y, size, color, family='system-ui', weight='bold') {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px ' + family;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text,x,y);
}

function buildHarrys(scene, b, surfaces, world) {
  const m = kit(scene, 'Harry’s Chocolate Shop and Von’s', surfaces);
  const y = b.y;

  const hCream = '#cabda9';
  const creamSoft = '#d7ccba';
  const hWood = '#3f2d25';
  const darkWood = '#2c1e18';
  const awningBrown = '#5b3d30';
  const brickWear = '#8c4e40';
  const hBlack = '#22262b';
  const coolGlass = '#57696e';
  const brass = '#e4c37a';
  const neonBlue = '#48b8ff';
  const neonAmber = '#f7bc54';

  // 3-section stepped massing matching Esri satellite & Google Street View (315–329 W State St):
  // 1) West 3-story cream-brick block (x=398.3..418.7): Harry's + Von's Posters/Fashions w/ recessed NW vestibule
  // 2) Middle-East taller 3-story cream-brick block (x=418.7..431.5): Von's Cards/Jewelry/Beads w/ dark membrane roof & red-brick east end wall
  // 3) Far-East 1-story red-brown brick wing (x=431.5..441.7): Von's Rocks & Gems / Books w/ white flat TPO roof
  const vonsBrick = '#84483b';
  const vonsBrickDark = '#6e3a2f';
  const vonsBrickLight = '#985849';
  const vonsCream = '#cfc3af';
  const vonsCoping = '#bfb6a8';
  const silverFrame = '#b9bec3';

  const westGroundRing = [
    [400.65, 520.48],
    [400.65, 522.80],
    [398.29, 522.80],
    [398.2, 540.4],
    [418.7, 540.9],
    [418.7, 521.11],
  ];
  const westUpperRing = [
    [398.3, 520.4],
    [398.2, 540.4],
    [418.7, 540.9],
    [418.7, 521.11],
  ];
  const midRing = [
    [418.7, 521.11],
    [418.6, 546.4],
    [431.5, 547.33],
    [431.5, 521.55],
  ];
  const eastRing = [
    [431.5, 521.55],
    [431.5, 547.33],
    [439.4, 547.9],
    [441.7, 521.9],
  ];

  // West 3-story Harry's + Von's Posters/Fashions
  m.slab(westGroundRing, y - 1.5, 4.60, hCream);
  m.slab(westUpperRing, y + 3.10, 5.50, hCream);

  // Middle-East taller 3-story Von's Cards/Jewelry/Beads (+1.85m step-up) + dark charcoal membrane roof
  m.slab(midRing, y - 1.5, 11.95, vonsCream);
  m.slab([
    [419.1, 521.55],
    [419.0, 545.95],
    [431.05, 546.85],
    [431.05, 521.95],
  ], y + 10.12, 0.14, '#34383d');
  // Parapet coping + unpainted red-brown brick east end wall skin above the 1-story wing
  m.box(425.1, y + 10.50, 521.35, 12.9, 0.16, 0.42, hWood, -0.0345);
  m.box(425.05, y + 10.50, 546.86, 13.0, 0.16, 0.36, vonsCoping, -0.072);
  m.box(418.85, y + 10.50, 533.8, 0.34, 0.16, 25.4, vonsCoping);
  m.box(431.36, y + 10.50, 534.4, 0.34, 0.16, 25.8, vonsCoping);
  m.box(431.48, y + 7.78, 534.44, 0.14, 5.32, 25.65, vonsBrick);

  // Far-East 1-story unpainted red-brown brick wing (Von's Rocks & Gems / Books) + white TPO roof + HVAC
  m.slab(eastRing, y - 1.5, 6.65, vonsBrick);
  m.slab([
    [431.95, 522.05],
    [431.95, 546.88],
    [439.0, 547.42],
    [441.2, 522.38],
  ], y + 4.92, 0.12, '#e0e2e4');
  // Coping cap along 1-story red-brick parapet
  m.box(436.6, y + 5.20, 521.74, 10.3, 0.14, 0.38, vonsCoping, -0.0345);
  m.box(435.45, y + 5.20, 547.62, 8.2, 0.14, 0.36, vonsCoping, -0.072);
  m.box(440.55, y + 5.20, 534.9, 0.36, 0.14, 26.1, vonsCoping, 0.088);
  // White rooftop HVAC unit matching satellite imagery
  m.box(436.5, y + 5.45, 534.2, 2.2, 0.85, 2.6, '#d6d8da', 0.04);
  m.box(436.5, y + 5.90, 534.2, 1.9, 0.08, 2.3, '#aeb4ba', 0.04);

  const front = wall(m, 420.0, y, 521.15, Math.PI - 0.0345);
  const side = wall(m, 398.25, y, 530.4, -Math.PI / 2);
  const midEast = wall(m, 431.55, y, 534.4, Math.PI / 2);
  const eastWall = wall(m, 440.55, y, 534.9, Math.atan2(26.0, 2.3));

  // Buffed 1-over-1 double-hung window helper with proud lintel, projecting sill & recessed warm glass
  function doubleHung(frame, u, v, w, h, glazing = warmGlassDeep, lintel = true) {
    frame.box(u, v, 0.05, w + 0.20, h + 0.18, 0.08, darkWood);
    frame.box(u, v, 0.11, w, h, 0.04, glazing);
    frame.box(u, v + 0.03, 0.23, w + 0.04, 0.075, 0.05, darkWood);
    frame.box(u - w * 0.5 + 0.03, v, 0.22, 0.065, h, 0.06, darkWood);
    frame.box(u + w * 0.5 - 0.03, v, 0.22, 0.065, h, 0.06, darkWood);
    frame.box(u, v - h * 0.5 - 0.07, 0.20, w + 0.30, 0.14, 0.28, hWood);
    if (lintel) frame.box(u, v + h * 0.5 + 0.12, 0.19, w + 0.34, 0.22, 0.26, hWood);
  }

  // Segmental brick arch header helper for authentic 1st-floor Pierce St openings
  function segmentalArch(frame, u, vTop, w) {
    frame.box(u, vTop + 0.11, 0.14, w + 0.28, 0.18, 0.18, hWood);
    frame.box(u, vTop + 0.20, 0.15, w * 0.68, 0.11, 0.19, hWood);
    frame.box(u - w * 0.42, vTop + 0.06, 0.14, 0.22, 0.14, 0.17, hWood);
    frame.box(u + w * 0.42, vTop + 0.06, 0.14, 0.22, 0.14, 0.17, hWood);
  }

  // Upper cornice, west gable, drainage, TV antenna & rear chimney (West 3-story half: u = +21.7..+1.3)
  front.box(11.45, 8.64, 0.24, 20.6, 0.48, 0.66, hWood);
  front.box(11.45, 7.82, 0.16, 20.5, 0.19, 0.28, hWood);
  // Taller middle-east 3-story bracketed dark-brown cornice (Von's Cards/Jewelry/Beads: u = +1.3..-11.5)
  front.box(-5.10, 10.34, 0.26, 13.05, 0.50, 0.68, hWood);
  front.box(-5.10, 9.52, 0.17, 12.95, 0.18, 0.28, hWood);
  for (let bu = 1.0; bu >= -11.2; bu -= 1.22) {
    front.box(bu, 9.98, 0.24, 0.14, 0.36, 0.34, darkWood);
  }
  side.box(0, 8.70, 0.18, 20.5, 0.30, 0.34, hWood);
  side.box(-9.92, 5.88, 0.14, 0.34, 5.45, 0.26, hWood);
  side.box(9.88, 4.42, 0.14, 0.34, 8.55, 0.26, hWood);
  front.box(21.62, 5.88, 0.16, 0.34, 5.45, 0.26, hWood);

  const gableShape = new T.Shape([
    new T.Vector2(-10.1, 0), new T.Vector2(10.1, 0), new T.Vector2(0, 2.85),
  ]);
  m.add(
    new T.ExtrudeGeometry(gableShape, { depth: 20.2, bevelEnabled: false })
      .rotateY(-Math.PI / 2)
      .translate(418.2, y + 8.6, 530.4),
    hCream
  );
  const slope = Math.atan2(2.85, 10.1);
  const cap = new T.BoxGeometry(10.85, 0.20, 20.8);
  m.add(cap.clone().rotateZ(slope).rotateY(-Math.PI / 2).translate(408.2, y + 10.12, 525.35), hWood);
  m.add(cap.rotateZ(-slope).rotateY(-Math.PI / 2).translate(408.2, y + 10.12, 535.45), hWood);

  // Vintage gable TV antenna near ridge
  m.box(398.55, y + 11.95, 530.4, 0.04, 1.35, 0.04, '#54585c');
  m.box(398.55, y + 12.45, 530.4, 0.03, 0.03, 1.35, '#54585c');
  m.box(398.55, y + 12.18, 530.4, 0.03, 0.03, 0.95, '#54585c');

  // Horizontal upper gutter pipe along Pierce St + vertical SW downspout & exposed SW rear chimney
  side.box(0, 8.38, 0.22, 19.9, 0.11, 0.12, creamSoft);
  side.box(9.72, 4.25, 0.22, 0.11, 8.28, 0.11, creamSoft);
  m.box(399.3, y + 9.25, 539.7, 1.35, 1.55, 1.15, brickWear);
  m.box(399.3, y + 10.08, 539.7, 1.48, 0.14, 1.28, '#a69887');

  // State Street front — (A) West 3-story upper facade (Harry's + Von's Posters/Fashions, u = +18..+3)
  for (let u = 3; u <= 18; u += 3) {
    const isHarrysBay = u >= 9;
    const upperGlass = isHarrysBay ? warmGlassDeep : (u === 6 ? '#7b8a88' : '#736f79');
    doubleHung(front, u, 5.75, 1.16, 2.34, upperGlass, false);
    // Colorful illustrated character posters visible in 2nd-floor windows above Von's Posters/Fashions
    if (!isHarrysBay) {
      front.box(u - 0.24, 5.52, 0.15, 0.44, 0.72, 0.02, u === 6 ? '#d96c52' : '#c988b8');
      front.box(u + 0.24, 5.56, 0.15, 0.40, 0.66, 0.02, u === 6 ? '#e5c158' : '#6cb4c8');
    }
    front.box(u + 1.5, 6.08, 0.19, 0.22, 3.44, 0.30, hWood);
    front.box(u, 7.26, 0.16, 0.36, 0.36, 0.12, hWood);
    front.box(u, 7.26, 0.21, 0.18, 0.18, 0.06, '#a8967c');
    front.box(u, 8.18, 0.14, 1.12, 0.42, 0.10, '#363d42');
  }
  // Harry's ground-floor bays (u = +18, +15, +12, +9 — untouched signature look)
  for (let u = 9; u <= 18; u += 3) {
    const gl = u % 6 ? warmGlass : warmGlassDeep;
    front.box(u + 1.5, 1.62, 0.17, 0.22, 2.88, 0.24, hWood);
    front.box(u, 1.68, 0.10, 2.74, 2.46, 0.12, darkWood);
    front.box(u, 1.72, 0.18, 2.54, 2.24, 0.04, gl);
    front.box(u, 2.24, 0.22, 2.56, 0.065, 0.05, creamSoft);
    front.box(u, 1.14, 0.22, 2.56, 0.065, 0.05, creamSoft);
    for (const mu of [-0.62, 0.62]) front.box(u + mu, 1.72, 0.22, 0.06, 2.26, 0.05, creamSoft);
  }
  front.box(17.6, 1.92, 0.21, 0.84, 0.28, 0.03, neonAmber);

  // (B) Middle-East taller 3-story upper facade (Von's Cards/Jewelry/Beads, u = +1.3..-11.5)
  // Unpainted red-brown brick quoined pilasters (westernmost transition pilaster has dark-brown painted trim)
  const midPilasters = [
    [1.18, hWood, darkWood],
    [-1.65, vonsBrick, vonsBrickDark],
    [-7.85, vonsBrick, vonsBrickDark],
    [-11.35, vonsBrick, vonsBrickDark],
  ];
  for (const [pu, col, qCol] of midPilasters) {
    front.box(pu, 6.72, 0.18, 0.56, 6.45, 0.28, col);
    for (let qv = 4.1; qv <= 9.2; qv += 0.58) {
      front.box(pu, qv, 0.20, 0.68, 0.24, 0.26, qCol);
    }
  }
  // Two full rows of tall 2-pane windows (2nd floor v=5.35, 3rd floor v=8.05) grouped 1 + 3 + 1
  const midWinU = [-0.24, -3.25, -4.75, -6.25, -9.60];
  for (let i = 0; i < midWinU.length; i++) {
    const wu = midWinU[i];
    doubleHung(front, wu, 5.35, 1.06, 2.18, i % 2 === 0 ? '#505c63' : '#5e5650', true);
    doubleHung(front, wu, 8.05, 1.06, 2.08, i === 2 ? warmGlassDeep : '#48555d', true);
    front.box(wu, 9.76, 0.13, 0.88, 0.30, 0.08, '#363d42');
  }
  front.box(-5.10, 6.82, 0.14, 12.85, 0.16, 0.22, '#a99c8c');

  // (C) Far-East 1-story unpainted red-brown brick parapet trim (Von's Rocks & Gems / Books, u = -11.5..-21.7)
  front.box(-16.6, 4.46, 0.12, 10.2, 0.16, 0.18, vonsBrickLight);
  front.box(-21.55, 2.55, 0.14, 0.32, 5.10, 0.24, vonsBrickDark);

  // (D) Authentic Ground-Floor Von's Storefronts, Entry Doors & Colorful Window Displays (West to East, u = +8.5..-21.5)
  function vonsDisplayBay(uCenter, w, items) {
    // Low dark-brown paneled wood bulkhead
    front.box(uCenter, 0.36, 0.15, w + 0.12, 0.72, 0.22, darkWood);
    front.box(uCenter, 0.38, 0.23, w - 0.18, 0.44, 0.06, '#3a2720');
    // Dark-brown window surround + warm shop interior glass
    front.box(uCenter, 1.82, 0.11, w + 0.12, 2.26, 0.14, darkWood);
    front.box(uCenter, 1.82, 0.18, w - 0.10, 2.06, 0.04, '#5a4e47');
    // Interior warm shelf glow & colorful merchandise accents visible through glass
    front.box(uCenter, 1.20, 0.195, w - 0.22, 0.62, 0.03, '#b88e58');
    for (const [du, dv, iw, ih, col] of items) {
      front.box(uCenter + du, dv, 0.205, iw, ih, 0.03, col);
    }
    // Thin dark-brown vertical mullions dividing the showcase panes
    const panes = Math.max(2, Math.round(w / 1.05));
    for (let k = 1; k < panes; k++) {
      const mu = uCenter - w * 0.5 + (w * k) / panes;
      front.box(mu, 1.82, 0.22, 0.055, 2.08, 0.05, darkWood);
    }
    front.box(uCenter, 2.48, 0.22, w - 0.06, 0.055, 0.05, darkWood);
  }

  // 1. Von's Posters bay (u = +6.95, w = 3.5): dreamcatchers, posters, hats & plush
  vonsDisplayBay(6.95, 3.50, [
    [-1.15, 2.10, 0.42, 0.55, '#d86e54'],
    [-0.40, 2.15, 0.36, 0.50, '#e3c05c'],
    [0.45, 2.08, 0.44, 0.58, '#5aa2b8'],
    [1.15, 1.18, 0.42, 0.42, '#e28aa8'],
    [-0.80, 1.16, 0.38, 0.38, '#95c984'],
    [0.10, 1.18, 0.48, 0.40, '#f0d9a8'],
  ]);

  // 2. West Entry Door (silver anodized-aluminum glass door with Welcome decal & green hours flyer, u = +4.50)
  front.box(4.50, 1.48, 0.14, 1.18, 2.86, 0.16, silverFrame);
  front.box(4.50, 1.56, 0.19, 0.94, 2.26, 0.05, '#46545a');
  front.box(4.50, 1.18, 0.23, 0.88, 0.07, 0.06, '#d8dce0');
  front.box(4.50, 0.24, 0.19, 0.98, 0.42, 0.06, '#9fa5ab');
  front.box(4.78, 0.92, 0.22, 0.20, 0.26, 0.02, '#a7e063');
  front.sign(4.50, 2.08, 0.24, 0.88, 0.34, ctx => {
    label(ctx, 'Welcome', 384, 82, 96, '#f6f3ea', 'Georgia', 'italic bold');
  });

  // 3. Von's Fashions bay (u = +1.90, w = 3.65): costumed mannequins, plushies, dreamcatchers
  vonsDisplayBay(1.90, 3.65, [
    [-1.25, 1.24, 0.34, 0.58, '#e8789e'],
    [-0.65, 1.28, 0.32, 0.64, '#a27fd6'],
    [0.00, 1.22, 0.38, 0.54, '#f2e4ec'],
    [0.72, 1.30, 0.34, 0.66, '#d94854'],
    [1.30, 1.20, 0.34, 0.48, '#66b8c4'],
    [-0.95, 2.16, 0.34, 0.44, '#e6d4b5'],
    [0.45, 2.18, 0.36, 0.42, '#d8a862'],
  ]);

  // 4. Central Recessed Double Dark-Brown Wood-and-Glass Doors (under Von's CARDS, u = -1.60)
  front.box(-1.60, 1.48, 0.04, 2.28, 2.92, 0.28, darkWood);
  front.box(-1.60, 1.48, -0.02, 1.98, 2.74, 0.10, '#2a1d17');
  for (const du of [-0.47, 0.47]) {
    front.box(-1.60 + du, 1.32, 0.06, 0.88, 2.42, 0.08, hWood);
    front.box(-1.60 + du, 1.54, 0.11, 0.64, 1.62, 0.04, warmGlassDeep);
    front.box(-1.60 + du * 0.18, 1.22, 0.16, 0.05, 0.36, 0.06, silverFrame);
  }
  front.box(-1.60, 2.66, 0.10, 1.90, 0.34, 0.05, warmGlass);

  // 5. Von's Cards, Jewelry & Beads bays (u = -4.55, -7.55, -10.15)
  vonsDisplayBay(-4.55, 3.25, [
    [-1.05, 1.24, 0.38, 0.56, '#e2b254'],
    [-0.30, 1.20, 0.42, 0.48, '#c9565c'],
    [0.50, 1.26, 0.40, 0.60, '#5ea694'],
    [1.15, 1.22, 0.36, 0.50, '#d888b4'],
  ]);
  vonsDisplayBay(-7.55, 2.55, [
    [-0.72, 1.28, 0.36, 0.60, '#9b7ec4'],
    [0.02, 1.22, 0.40, 0.52, '#e4c47a'],
    [0.74, 1.26, 0.38, 0.58, '#589ab8'],
  ]);
  vonsDisplayBay(-10.15, 2.45, [
    [-0.68, 1.55, 0.34, 0.85, '#4b98b8'],
    [0.00, 1.52, 0.36, 0.80, '#d46b5e'],
    [0.68, 1.56, 0.34, 0.84, '#7fb86c'],
  ]);

  // 6. East Recessed Single Entry Door (between Beads & Rocks/Gems, u = -12.30)
  front.box(-12.30, 1.48, 0.08, 1.22, 2.86, 0.22, darkWood);
  front.box(-12.30, 1.54, 0.16, 0.88, 2.08, 0.05, warmGlassDeep);
  front.box(-12.02, 1.20, 0.21, 0.05, 0.32, 0.06, silverFrame);

  // 7. Von's Rocks & Gems windowless red-brown brick section (u = -14.70)
  front.box(-14.70, 1.48, 0.11, 3.25, 2.84, 0.14, vonsBrick);
  front.box(-14.70, 1.48, 0.17, 2.75, 2.34, 0.06, vonsBrickDark);

  // 8. Von's Books bay (3-pane silver/aluminum-framed display window over red-brick knee wall, u = -18.85)
  front.box(-18.85, 0.42, 0.15, 4.55, 0.84, 0.22, vonsBrick);
  front.box(-18.85, 0.86, 0.19, 4.62, 0.10, 0.28, vonsCoping);
  front.box(-18.85, 1.92, 0.12, 4.55, 2.04, 0.14, silverFrame);
  front.box(-18.85, 1.92, 0.18, 4.32, 1.84, 0.04, '#6a5b4e');
  // Warm backlit stepped wooden bookshelves & colorful book spines inside Von's Books window
  for (const sy of [1.28, 1.66, 2.04]) {
    front.box(-18.85, sy, 0.195, 4.10, 0.07, 0.04, '#8a5d3b');
  }
  const bookColors = ['#b83b36', '#33628a', '#d8a648', '#467a52', '#824b7c', '#c8683a', '#e2d2b0', '#38506b'];
  for (let i = 0; i < 12; i++) {
    const bu = -20.65 + i * 0.33;
    front.box(bu, 1.47, 0.205, 0.22, 0.28, 0.03, bookColors[i % bookColors.length]);
    front.box(bu + 0.04, 1.85, 0.205, 0.20, 0.26, 0.03, bookColors[(i + 3) % bookColors.length]);
    front.box(bu - 0.02, 2.22, 0.205, 0.22, 0.26, 0.03, bookColors[(i + 5) % bookColors.length]);
  }
  for (const mu of [-17.40, -20.30]) front.box(mu, 1.92, 0.22, 0.07, 1.88, 0.06, silverFrame);

  // Horizontal masonry belt course across west + Harry's front
  front.box(11.45, 4.24, 0.15, 20.6, 0.16, 0.24, '#a99c8c');
  front.box(14.5, 0.30, 0.16, 13.8, 0.60, 0.22, darkWood);

  // Recessed NW corner vestibule & angled wood corner door (State St & Pierce St corner)
  m.box(399.5, y + 0.22, 521.65, 2.45, 0.34, 2.45, '#8f8b84');
  m.box(399.5, y + 3.04, 521.65, 2.45, 0.10, 2.45, darkWood);
  m.box(399.2, y + 2.97, 521.35, 0.22, 0.05, 0.22, '#f9d786');
  m.box(399.95, y + 2.97, 522.05, 0.22, 0.05, 0.22, '#f9d786');
  m.box(398.48, y + 1.54, 520.58, 0.19, 3.08, 0.19, darkWood);
  m.box(398.48, y + 0.26, 520.58, 0.25, 0.52, 0.25, '#251914');

  const doorWall = wall(m, 399.78, y, 521.92, -Math.PI * 0.75);
  doorWall.box(0, 1.52, 0.04, 1.48, 3.00, 0.22, darkWood);
  doorWall.box(0, 1.42, 0.14, 1.14, 2.48, 0.10, '#462b1f');
  doorWall.box(0, 1.72, 0.19, 0.76, 1.50, 0.05, warmGlass);
  doorWall.box(0, 0.48, 0.20, 1.06, 0.26, 0.03, brass);
  doorWall.box(0.42, 1.24, 0.23, 0.055, 0.28, 0.06, brass);
  doorWall.box(0.42, 1.44, 0.22, 0.055, 0.055, 0.05, brass);
  for (const hyOff of [0.62, 1.38, 2.15]) doorWall.box(-0.54, hyOff, 0.20, 0.04, 0.10, 0.04, brass);
  doorWall.sign(0, 1.92, 0.23, 0.74, 0.30, ctx => {
    label(ctx, 'THE', 384, 34, 36, '#f6d990', 'Georgia', 'bold');
    label(ctx, 'CHOCOLATE SHOP', 384, 102, 54, '#f6d990', 'Georgia', 'bold');
  });

  const vestNorth = wall(m, 400.46, y, 521.02, -Math.PI / 2);
  vestNorth.box(0, 1.52, 0.05, 0.96, 3.00, 0.14, darkWood);
  vestNorth.box(0, 1.72, 0.13, 0.74, 1.76, 0.04, warmGlassDeep);
  vestNorth.box(0, 1.72, 0.16, 0.78, 0.045, 0.04, '#dcdad5');
  vestNorth.box(0, 0.42, 0.12, 0.88, 0.72, 0.08, darkWood);

  // Entire West Side (Pierce St / Rawls-facing elevation, u = -10..+10)
  const secondFloorU = [-8.1, -5.8, -3.1, -1.2, 0.7, 2.6, 8.1];
  for (let i = 0; i < secondFloorU.length; i++) {
    const u = secondFloorU[i];
    doubleHung(side, u, 5.65, 1.24, 2.38, i === 6 ? warmGlassDeep : (i % 2 === 0 ? warmGlass : warmGlassDeep), true);
  }
  for (const wu of [4.1, 5.3]) {
    side.box(wu, 6.95, 0.14, 0.24, 0.18, 0.18, '#2b2d30');
    side.box(wu, 6.89, 0.18, 0.18, 0.08, 0.10, '#f7d58b');
  }

  // (1) 3-pane cream-mullioned display window under wraparound mansard awning (u = -6.8..-4.2)
  side.box(-5.5, 1.62, 0.10, 3.05, 2.52, 0.14, darkWood);
  side.box(-5.5, 1.64, 0.19, 2.74, 1.72, 0.04, warmGlass);
  for (const mu of [-0.46, 0.46]) side.box(-5.5 + mu, 1.64, 0.23, 0.07, 1.74, 0.05, creamSoft);
  side.box(-5.5, 2.52, 0.23, 2.80, 0.07, 0.05, creamSoft);
  side.box(-5.5, 0.76, 0.23, 2.80, 0.07, 0.05, creamSoft);
  for (const tu of [-0.90, 0, 0.90]) side.box(-5.5 + tu, 2.74, 0.19, 0.80, 0.26, 0.06, '#312622');
  side.box(-5.5, 0.36, 0.15, 2.95, 0.68, 0.14, darkWood);
  side.box(-5.5, 0.36, 0.23, 0.62, 0.26, 0.04, '#1b1d20');
  side.box(-5.05, 1.78, 0.22, 0.72, 0.28, 0.03, neonBlue);

  // (2) Two small square 1st-floor windows south of the awning w/ segmental brick arch headers
  for (const su of [-2.45, -0.95]) {
    side.box(su, 1.85, 0.10, 1.18, 1.24, 0.14, darkWood);
    side.box(su, 1.85, 0.19, 0.96, 1.02, 0.04, warmGlassDeep);
    side.box(su, 1.85, 0.22, 0.98, 0.055, 0.05, darkWood);
    side.box(su, 1.20, 0.18, 1.28, 0.13, 0.24, hWood);
    segmentalArch(side, su, 2.47, 1.16);
  }

  // (3) Upper mounted Coca-Cola / "CHOCOLATE SHOP" sign + lower distressed painted brick mural
  side.box(2.45, 3.24, 0.11, 5.10, 0.94, 0.08, '#2b2f33');
  side.sign(2.45, 3.24, 0.17, 4.98, 0.86, ctx => {
    ctx.fillStyle = '#7ba8b4';
    ctx.fillRect(0, 0, 768, 160);
    ctx.strokeStyle = '#e5dfd2';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 760, 152);
    for (const cx of [86, 682]) {
      ctx.fillStyle = '#c4242b';
      ctx.beginPath(); ctx.arc(cx, 80, 62, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f5eee4'; ctx.lineWidth = 4; ctx.stroke();
      label(ctx, 'Coca-Cola', cx, 82, 26, '#fff8f0', 'Georgia', 'italic bold');
    }
    label(ctx, 'CHOCOLATE SHOP', 384, 84, 58, '#1b2633', 'system-ui', '900');
  });
  side.sign(2.45, 1.72, 0.09, 4.95, 1.88, ctx => {
    label(ctx, 'Harry’s', 450, 34, 46, '#23201e', 'Georgia', 'italic bold');
    label(ctx, 'CHOCOLATE SHOP', 450, 68, 28, '#282421', 'system-ui', '800');
    label(ctx, 'Since 1919', 450, 90, 17, '#3a342f', 'Georgia', 'italic');
    ctx.save();
    ctx.translate(185, 118);
    ctx.rotate(-0.08);
    label(ctx, 'HOT WINGS', 0, -14, 32, '#24211f', 'system-ui', '900');
    label(ctx, 'COLD BEER', 0, 22, 32, '#24211f', 'system-ui', '900');
    ctx.restore();
    label(ctx, 'SANDWICHES', 535, 118, 28, '#24211f', 'system-ui', '800');
    label(ctx, 'CHILI', 535, 146, 30, '#24211f', 'system-ui', '800');
  });

  // (4) Flush dark-brown solid service door w/ segmental brick arch header & transom panel
  side.box(5.80, 1.32, 0.10, 1.24, 2.58, 0.14, darkWood);
  side.box(5.80, 1.05, 0.18, 0.98, 2.02, 0.05, '#3a271f');
  side.box(5.80, 2.34, 0.18, 0.98, 0.42, 0.05, '#2b1e18');
  side.box(6.16, 1.02, 0.22, 0.05, 0.14, 0.05, brass);
  segmentalArch(side, 5.80, 2.60, 1.22);
  side.box(5.80, 0.18, 0.06, 2.2, 0.34, 0.06, brickWear);

  // (5) Two tall vertical south 1st-floor bays w/ segmental arch headers & projecting sills
  side.box(7.35, 1.65, 0.10, 1.16, 2.06, 0.14, darkWood);
  side.box(7.35, 1.65, 0.19, 0.96, 1.84, 0.04, '#3b3c3d');
  for (const gu of [-0.28, 0, 0.28]) side.box(7.35 + gu, 1.65, 0.22, 0.03, 1.84, 0.03, '#222426');
  for (const gv of [1.10, 1.65, 2.20]) side.box(7.35, gv, 0.22, 0.96, 0.03, 0.03, '#222426');
  side.box(7.35, 0.58, 0.18, 1.28, 0.13, 0.24, hWood);
  segmentalArch(side, 7.35, 2.68, 1.16);

  side.box(8.80, 1.65, 0.10, 1.16, 2.06, 0.14, darkWood);
  side.box(8.80, 1.65, 0.19, 0.96, 1.84, 0.04, '#34251e');
  m.add(
    new T.CylinderGeometry(0.32, 0.32, 0.12, 12)
      .rotateZ(Math.PI / 2)
      .translate(398.03, y + 2.02, 530.4 + 8.80),
    '#adb2b7'
  );
  side.box(8.80, 0.58, 0.18, 1.28, 0.13, 0.24, hWood);
  side.box(8.80, 0.22, 0.12, 0.68, 0.28, 0.08, '#1d1f22');
  segmentalArch(side, 8.80, 2.68, 1.16);

  side.box(3.4, 0.24, 0.08, 13.0, 0.48, 0.12, '#3d2c24');

  // Compact south rear alley steel condenser platform + beige HVAC duct (SW corner)
  m.box(399.6, y + 3.05, 541.15, 2.35, 0.12, 1.15, '#52575c');
  m.box(399.0, y + 3.52, 541.15, 0.85, 0.82, 0.82, '#8b9094');
  m.box(400.1, y + 3.52, 541.15, 0.85, 0.82, 0.82, '#8b9094');
  m.box(400.7, y + 5.15, 540.72, 0.42, 3.6, 0.42, creamSoft);

  // Two modern angular concrete/metal Pierce St sidewalk benches grounded to sidewalk slope
  for (const bz of [529.2, 536.4]) {
    const by = world ? world.ground(394.65, bz) + 0.28 : y + 0.28;
    m.box(394.65, by + 0.46, bz, 0.56, 0.10, 1.72, '#a7a49e');
    m.box(394.65, by + 0.21, bz - 0.68, 0.52, 0.44, 0.16, '#484d52');
    m.box(394.65, by + 0.21, bz + 0.68, 0.52, 0.44, 0.16, '#484d52');
  }

  // Wraparound shingled mansard awning + "329" corner numeral + oval sign
  front.box(0.45, 3.48, 0.84, 44.8, 0.19, 1.92, awningBrown, 0.42);
  front.box(0.45, 3.05, 1.64, 44.8, 0.17, 0.12, hWood);
  front.box(0.45, 3.02, 0.88, 44.6, 0.08, 1.58, darkWood);

  side.box(-7.35, 3.48, 0.86, 7.2, 0.19, 1.92, awningBrown, 0.42);
  side.box(-7.35, 3.05, 1.64, 7.2, 0.17, 0.12, hWood);
  side.box(-7.35, 3.02, 0.88, 7.1, 0.08, 1.58, darkWood);

  front.sign(20.6, 3.05, 1.72, 1.45, 0.28, ctx => {
    label(ctx, '329', 384, 82, 118, '#f0ece4', 'system-ui', '800');
  });

  // Iconic Harry's dark slate-navy oval sign w/ gold border, curved gold ribbon & "SINCE 1919"
  for (const bu of [12.4, 17.6]) front.box(bu, 3.46, 1.74, 0.10, 0.72, 0.08, hBlack);
  front.box(15.0, 3.74, 1.76, 5.8, 0.09, 0.07, hBlack);
  front.sign(15.0, 3.94, 1.84, 9.2, 1.42, ctx => {
    const grad = ctx.createLinearGradient(0, 6, 0, 154);
    grad.addColorStop(0, '#213d49'); grad.addColorStop(0.5, '#19303a'); grad.addColorStop(1, '#12242c');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(384, 80, 362, 74, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = '#e5c478'; ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = '#9e8349';
    ctx.beginPath(); ctx.ellipse(384, 80, 348, 63, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e2bf72';
    ctx.beginPath(); ctx.roundRect(118, 92, 532, 34, 14); ctx.fill();
    ctx.shadowColor = 'rgba(0,0,0,0.48)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
    label(ctx, 'Harry’s', 384, 54, 86, '#f6d996', 'Georgia', 'italic bold');
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    label(ctx, 'CHOCOLATE SHOP', 384, 109, 29, '#192a32', 'system-ui', '900');
    label(ctx, 'SINCE 1919', 384, 140, 19, '#e7c980', 'Georgia', 'bold');
  });

  // 7 Iconic Scalloped Oval Von's Mansard Plaques (West to East, flush-tilted on brown shingle mansard)
  function drawVonsPlaque(ctx, ovalColor, dept, sub) {
    // Scalloped cream/off-white backing scroll
    ctx.fillStyle = '#efe7d6';
    ctx.strokeStyle = '#33251e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(384, 86, 336, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Upper scalloped crest behind cursive "Von's"
    ctx.beginPath();
    ctx.ellipse(292, 42, 134, 34, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Colored center department pill/oval
    ctx.fillStyle = ovalColor;
    ctx.beginPath();
    ctx.ellipse(384, 88, 312, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#efe7d6';
    ctx.stroke();
    // Cream dot accents on both ends of the pill
    ctx.fillStyle = '#efe7d6';
    for (const dx of [104, 664]) {
      ctx.beginPath(); ctx.arc(dx, 88, 7, 0, Math.PI * 2); ctx.fill();
    }
    // Lower cream subtext ribbon bar
    ctx.fillStyle = '#efe7d6';
    ctx.beginPath();
    ctx.roundRect(142, 126, 484, 28, 12);
    ctx.fill();
    ctx.strokeStyle = '#3a2b22';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Cursive "Von's" overlapping top-left crest with crisp dark outline matching real plaques
    ctx.font = 'italic bold 58px Georgia';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#3b201b';
    ctx.strokeText('Von’s', 292, 42);
    ctx.fillStyle = '#fffaf0';
    ctx.fillText('Von’s', 292, 42);
    // Main department title inside colored oval
    ctx.shadowColor = 'rgba(0,0,0,0.48)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
    const titleSize = dept.length > 10 ? 44 : 52;
    label(ctx, dept, 384, 92, titleSize, '#fffbf2', 'Georgia', 'bold');
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    // Subtext ribbon
    label(ctx, sub, 384, 141, 18, '#362720', 'system-ui', '800');
  }

  const vonsPlaques = [
    [6.95,  3.25, '#984336', 'POSTERS',      '• MUSIC • VIDEOS • COMICS •'],
    [2.65,  3.25, '#6e938a', 'FASHIONS',     '• APPAREL • ACCESSORIES •'],
    [-1.65, 3.25, '#782835', 'CARDS',        '• CARDS • NOVELTIES •'],
    [-5.75, 3.20, '#74566a', 'JEWELRY',      '• STERLING • TRENDS •'],
    [-9.80, 3.15, '#34536f', 'BEADS',        '• STONE • GLASS • METAL •'],
    [-14.30, 3.30, '#889a90', 'ROCKS & GEMS', '• CRYSTALS • FOSSILS •'],
    [-18.75, 3.20, '#2c4b6a', 'BOOKS',       '• NEW & USED • RECORDS •'],
  ];
  for (const [pu, pw, col, dept, sub] of vonsPlaques) {
    // Dark mounting struts + gooseneck spotlight projecting above each mansard sign
    for (const du of [-0.95, 0.95]) front.box(pu + du, 3.55, 1.32, 0.08, 0.56, 0.08, hBlack);
    front.box(pu, 4.18, 0.72, 0.06, 0.06, 1.15, hBlack, 0.12);
    front.box(pu, 4.08, 1.30, 0.24, 0.14, 0.24, hBlack);
    front.box(pu, 4.01, 1.30, 0.16, 0.04, 0.16, '#ffe09b');
    front.sign(pu, 3.74, 1.42, pw, 0.96, ctx => drawVonsPlaque(ctx, col, dept, sub), 0, -0.36, 1);
  }

  // East Exterior Red-Brick Wall Murals (facing east parking lot & westbound W State St)
  // 1) Upper 3-story east brick wall: large dark charcoal-brown oval "Von's Shops" mural
  midEast.sign(4.8, 7.85, 0.09, 6.2, 2.75, (ctx, cw, ch) => {
    ctx.fillStyle = '#382a24';
    ctx.beginPath(); ctx.ellipse(cw * 0.5, ch * 0.5, cw * 0.46, ch * 0.43, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = '#efe6d2'; ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#9e845c';
    ctx.beginPath(); ctx.ellipse(cw * 0.5, ch * 0.5, cw * 0.425, ch * 0.37, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 3;
    label(ctx, 'Von’s', cw * 0.5, ch * 0.38, 118, '#faf2df', 'Georgia', 'italic bold');
    label(ctx, 'Shops', cw * 0.5, ch * 0.72, 82, '#efe3c6', 'Georgia', 'italic bold');
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  }, 0, 0, 2);

  // 2) Ground-story east brick wall: large cursive "Von's" above 6 stacked colored department pill banners
  eastWall.sign(5.2, 2.65, 0.12, 5.2, 3.55, (ctx, cw, ch) => {
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
    label(ctx, 'Von’s', cw * 0.5, 66, 108, '#faf2df', 'Georgia', 'italic bold');
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    // Cursive underline swash
    ctx.strokeStyle = '#efe6d2'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(155, 116); ctx.quadraticCurveTo(384, 104, 615, 118); ctx.stroke();
    const banners = [
      ['BOOKS',            '#5d6b3b'],
      ['RECORDS',          '#9e4437'],
      ['GIFTS • CARDS',    '#586d7a'],
      ['BEADS • JEWELRY',  '#7e6d5f'],
      ['T-SHIRTS • COMICS','#4f382e'],
      ['POSTERS • VIDEO',  '#782936'],
    ];
    banners.forEach(([text, bg], idx) => {
      const by = 136 + idx * 54;
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.roundRect(116, by, 536, 44, 22); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#efe6d2'; ctx.stroke();
      label(ctx, text, cw * 0.5, by + 23, 30, '#fffaf0', 'Georgia', 'bold');
    });
  }, 0, 0, 3);

  // Sidewalk props along Von's W State St frontage (multi-loop bike rack + 3 round black metal pedestal tables)
  const frontCos = Math.cos(Math.PI - 0.0345);
  const frontSin = Math.sin(Math.PI - 0.0345);
  const frontPt = (u, d) => [420.0 + frontCos * u + frontSin * d, 521.15 - frontSin * u + frontCos * d];
  // Black multi-loop bike rack along curb railing in front of Von's CARDS / JEWELRY
  const [rx0, rz0] = frontPt(-3.55, 3.15);
  const ry0 = world ? world.ground(rx0, rz0) : y;
  m.box(rx0, ry0 + 0.04, rz0, 4.1, 0.05, 0.58, '#23262a', Math.PI - 0.0345);
  for (let i = 0; i < 6; i++) {
    const bu = -1.75 - i * 0.72;
    const [bx, bz] = frontPt(bu, 3.15);
    const by = world ? world.ground(bx, bz) : y;
    m.box(bx, by + 0.42, bz, 0.06, 0.78, 0.06, '#22252a', Math.PI - 0.0345);
    m.box(bx + frontSin * 0.40, by + 0.42, bz + frontCos * 0.40, 0.06, 0.78, 0.06, '#22252a', Math.PI - 0.0345);
    m.box(bx + frontSin * 0.20, by + 0.80, bz + frontCos * 0.20, 0.06, 0.06, 0.46, '#22252a', Math.PI - 0.0345);
  }
  // 3 small round black metal pedestal sidewalk tables with attached stools inside curb railing
  for (const tu of [5.8, -9.2, -16.8]) {
    const [tx, tz] = frontPt(tu, 2.95);
    const ty = world ? world.ground(tx, tz) : y;
    m.add(new T.CylinderGeometry(0.42, 0.42, 0.05, 10).translate(tx, ty + 0.76, tz), '#23272c');
    m.add(new T.CylinderGeometry(0.05, 0.06, 0.74, 8).translate(tx, ty + 0.37, tz), '#1d2024');
    m.add(new T.CylinderGeometry(0.24, 0.26, 0.04, 8).translate(tx, ty + 0.02, tz), '#1d2024');
    for (const sideS of [-0.62, 0.62]) {
      const [sx, sz] = frontPt(tu + sideS, 2.95);
      const sy = world ? world.ground(sx, sz) : y;
      m.add(new T.CylinderGeometry(0.19, 0.19, 0.04, 8).translate(sx, sy + 0.46, sz), '#272b30');
      m.add(new T.CylinderGeometry(0.035, 0.04, 0.45, 6).translate(sx, sy + 0.22, sz), '#1d2024');
    }
  }

  m.finish();
}

// Recessed / inlaid residential lobby entrance for Muinzer Close to Campus (300 W State St)
// occupying the west State St ground-floor bay of the Target / Muinzer building (-3001).
function addMuinzerLobby(front, uCenter) {
  const darkMetal = '#1d2024';
  const bronze = '#262321';
  const brass = '#dfc07b';
  const stoneLight = '#d8cec0';
  const slateFloor = '#2a2e34';

  // Flanking projecting limestone-trimmed piers creating a 0.50m-deep inlaid vestibule alcove
  for (const side of [-1, 1]) {
    const pu = uCenter + side * 3.06;
    front.box(pu, 1.74, 0.28, 0.86, 3.48, 0.64, stoneLight);
    front.box(pu, 0.24, 0.30, 0.90, 0.48, 0.68, darkMetal);
    // Dark-bronze inner return cheek lining the recessed vestibule
    front.box(uCenter + side * 2.61, 1.62, 0.28, 0.10, 3.24, 0.56, bronze);
  }
  // Deep recessed vestibule ceiling soffit + 3 warm recessed architectural downlights
  front.box(uCenter, 3.26, 0.30, 5.34, 0.22, 0.62, darkMetal);
  for (const lu of [-1.75, 0, 1.75]) {
    front.box(uCenter + lu, 3.14, 0.36, 0.26, 0.04, 0.26, '#ffe4a8');
  }
  // Grounded dark-slate inlaid entry threshold & walk-off mat
  front.box(uCenter, 0.08, 0.32, 5.26, 0.16, 0.72, slateFloor);

  // Warm backlit contemporary apartment lobby interior (wood-slat feature walls + glowing foyer)
  front.box(uCenter, 1.64, 0.05, 5.22, 3.02, 0.06, '#d9b57e');
  front.box(uCenter, 1.64, 0.09, 2.08, 2.86, 0.03, '#ebd09a'); // bright elevator/foyer glow behind doors
  for (const su of [-2.28, -1.96, -1.64, -1.32, 1.32, 1.64, 1.96, 2.28]) {
    front.box(uCenter + su, 1.68, 0.09, 0.12, 2.74, 0.04, '#5a3f2d'); // vertical walnut lobby slats
  }

  // Sleek matte-black residential glass curtain wall & center double entry doors inside the recess
  front.box(uCenter, 2.52, 0.17, 5.20, 0.10, 0.10, darkMetal); // transom bar
  front.box(uCenter, 3.08, 0.17, 5.20, 0.10, 0.10, darkMetal); // head frame
  for (const mu of [-2.56, -1.08, 1.08, 2.56]) {
    front.box(uCenter + mu, 1.64, 0.17, 0.10, 3.04, 0.10, darkMetal);
  }
  // Flanking full-height glazed sidelights with subtle dark-stone kickplates
  for (const side of [-1, 1]) {
    front.box(uCenter + side * 1.82, 0.26, 0.17, 1.40, 0.36, 0.09, bronze);
    front.box(uCenter + side * 1.82, 1.48, 0.15, 1.36, 2.02, 0.03, '#6e7e84');
    front.box(uCenter + side * 1.82, 2.80, 0.15, 1.36, 0.44, 0.03, '#627680');
  }
  // Recessed double glass residential entry doors w/ warm lobby glow, brushed-brass pulls & keyfob intercom
  front.box(uCenter, 1.32, 0.19, 0.07, 2.38, 0.07, darkMetal);
  for (const side of [-1, 1]) {
    front.box(uCenter + side * 0.52, 0.22, 0.18, 0.96, 0.28, 0.07, darkMetal);
    front.box(uCenter + side * 0.52, 1.38, 0.15, 0.92, 1.98, 0.03, '#c89b5a');
    front.box(uCenter + side * 0.12, 1.18, 0.23, 0.045, 0.62, 0.05, brass);
  }
  front.box(uCenter, 2.80, 0.16, 2.06, 0.44, 0.03, warmGlass);
  // Electronic resident keyfob / callbox panel on right door mullion
  front.box(uCenter + 1.16, 1.38, 0.23, 0.18, 0.34, 0.06, darkMetal);
  front.box(uCenter + 1.16, 1.42, 0.27, 0.11, 0.14, 0.02, '#a8e6ff');

  // Cantilevered matte-black steel & brushed-brass lobby canopy projecting over the inlaid portal
  front.box(uCenter, 3.38, 0.86, 5.96, 0.14, 1.12, darkMetal);
  front.box(uCenter, 3.38, 1.43, 6.00, 0.16, 0.05, brass);
  for (const lu of [-1.45, 1.45]) {
    front.box(uCenter + lu, 3.29, 1.02, 0.24, 0.04, 0.24, '#ffe4a8');
  }

  // Luxury dark-bronze & brass "MUINZER CLOSE TO CAMPUS" fascia plaque above belt course
  front.box(uCenter, 4.04, 0.22, 5.52, 0.72, 0.12, bronze);
  front.sign(uCenter, 4.04, 0.30, 5.40, 0.66, ctx => {
    ctx.fillStyle = '#201e1c'; ctx.fillRect(0, 0, 768, 160);
    ctx.strokeStyle = '#dfc07b'; ctx.lineWidth = 4; ctx.strokeRect(12, 10, 744, 140);
    ctx.strokeStyle = 'rgba(223,192,123,0.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(20, 18, 728, 124);
    label(ctx, 'MUINZER', 384, 62, 68, '#faf2e1', 'Georgia', 'bold');
    ctx.fillStyle = '#dfc07b'; ctx.fillRect(216, 98, 336, 3);
    label(ctx, 'CLOSE TO CAMPUS  ·  300 W STATE', 384, 128, 25, '#e6c884', 'system-ui', '700');
  });

  // Brushed-brass "300" street number plaque on the east limestone pier
  front.box(uCenter + 3.06, 1.92, 0.62, 0.56, 0.34, 0.05, bronze);
  front.sign(uCenter + 3.06, 1.92, 0.66, 0.50, 0.28, ctx => {
    ctx.fillStyle = '#201e1c'; ctx.fillRect(0, 0, 768, 160);
    ctx.strokeStyle = '#dfc07b'; ctx.lineWidth = 8; ctx.strokeRect(18, 14, 732, 132);
    label(ctx, '300', 384, 84, 102, '#f4e3b8', 'Georgia', 'bold');
  });
}

// 2-story Chauncey bar facades on building 116427249 (306–308 W State St):
// - West half (308 W State, u = -8.72..-0.24, floors 1 & 2): WHERE ELSE? BAR
// - East half (306 W State, u = +0.24..+8.72, floors 1 & 2): BROTHERS BAR & GRILL
// Strictly framed inside building 116427249's limestone piers, keeping the west alleyway (x = 440.1..443.7) open!
const barsBlockId = 116427249;
function buildBrothersWhereElse(scene, b, surfaces) {
  const m = kit(scene, 'Where Else and Brothers 2-Story Facades', surfaces);
  const y = b.y;
  // Exact south wall of 116427249: [443.7, 501.9] -> [461.8, 502.3], mid = (452.75, 502.10), yaw = -0.0221
  const front = wall(m, 452.75, y, 502.10, -0.0221);

  const darkMetal = '#1d2024';
  const clubBlack = '#16171e';
  const clubPilaster = '#252730';
  // Brushed antique bronze/brass (kept below landmarkMaterial's warmGlass emissive threshold so trim/handles don't glow neon at night)
  const oldGold = '#9a7d44';
  const brassTrim = '#8d723e';
  const maroon = '#631823';
  const maroonDark = '#421018';
  const brickRed = '#923d31';
  const brickDark = '#793127';
  const limestone = '#ddd5c7';
  const clubGlass = '#1e1b28';
  const clubGlassDeep = '#171520';
  const brothersGlass = '#2a2229';
  const brothersGlassDeep = '#211a20';

  // =========================================================================
  // WEST HALF (u = -8.72..-0.24, center wU = -4.48) — WHERE ELSE? BAR (2 STORIES)
  // =========================================================================
  const wU = -4.48;
  // Full 2-story matte charcoal-black cladding covering floors 1 & 2 (v = 0..7.34m)
  front.box(wU, 3.67, 0.09, 8.46, 7.34, 0.14, clubBlack);
  for (const pu of [-4.12, -1.32, 1.32, 4.12]) {
    front.box(wU + pu, 3.67, 0.16, 0.22, 7.30, 0.12, clubPilaster);
  }
  // Horizontal Old Gold belt molding between stories + 2nd-story cornice cap
  front.box(wU, 4.24, 0.20, 8.48, 0.14, 0.18, oldGold);
  front.box(wU, 7.34, 0.24, 8.60, 0.26, 0.34, '#1f2128');
  front.box(wU, 7.18, 0.22, 8.52, 0.08, 0.24, oldGold);

  // 1st Story: grounded black kickplate, recessed double club doors, flanking glowing bar windows
  front.box(wU, 0.42, 0.16, 8.44, 0.84, 0.12, '#111217');
  // Central double glass club entrance doors (smoked club glass — dusky nightlife haze driven by bar-lighting.js)
  front.box(wU, 1.44, 0.15, 2.28, 2.74, 0.10, darkMetal);
  front.box(wU, 1.38, 0.21, 1.98, 2.12, 0.04, clubGlass);
  front.box(wU, 2.60, 0.21, 1.98, 0.32, 0.04, clubGlassDeep);
  front.box(wU, 1.38, 0.24, 0.07, 2.16, 0.05, darkMetal);
  front.box(wU - 0.12, 1.18, 0.28, 0.045, 0.56, 0.05, oldGold);
  front.box(wU + 0.12, 1.18, 0.28, 0.045, 0.56, 0.05, oldGold);
  // Flanking wide dark-tinted 1st-floor club windows
  for (const su of [-2.70, 2.70]) {
    front.box(wU + su, 1.84, 0.15, 2.50, 2.08, 0.10, darkMetal);
    front.box(wU + su, 1.84, 0.21, 2.28, 1.84, 0.04, clubGlass);
    front.box(wU + su, 1.84, 0.24, 0.07, 1.88, 0.05, darkMetal);
    front.box(wU + su, 0.78, 0.21, 2.58, 0.11, 0.20, clubPilaster);
  }
  // Subtly glowing amber-red OPEN window box (east 1st-floor window)
  front.box(wU + 2.68, 2.02, 0.25, 0.78, 0.34, 0.04, '#b84020');
  front.box(wU + 2.68, 2.02, 0.27, 0.66, 0.22, 0.03, '#d48c44');

  // Sloped matte-black fabric club awning + straight valance
  front.box(wU, 3.04, 0.72, 8.32, 0.13, 1.36, '#1a1c24', 0.42);
  front.box(wU, 2.68, 1.32, 8.32, 0.30, 0.10, '#121318');
  front.sign(wU, 2.68, 1.39, 8.12, 0.26, ctx => {
    ctx.fillStyle = '#121318'; ctx.fillRect(0, 0, 768, 160);
    ctx.fillStyle = '#e5be58'; ctx.fillRect(14, 76, 95, 6); ctx.fillRect(659, 76, 95, 6);
    label(ctx, '308 W STATE · LATE NIGHT BAR', 384, 82, 34, '#f6d470', 'system-ui', '800');
  });

  // Signature 1st-floor Where Else? fascia signboard
  front.box(wU, 3.66, 0.24, 8.26, 0.96, 0.12, '#121318');
  front.sign(wU, 3.66, 0.32, 8.12, 0.88, ctx => {
    ctx.fillStyle = '#13141a'; ctx.fillRect(0, 0, 768, 160);
    ctx.strokeStyle = '#e5be58'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, 748, 140);
    // Gold "?" emblem on left
    ctx.strokeStyle = '#f2c85b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(82, 80, 48, 0, Math.PI * 2); ctx.stroke();
    label(ctx, '?', 82, 84, 74, '#f2c85b', 'Georgia', 'bold');
    label(ctx, 'WHERE ELSE?', 438, 66, 82, '#f7ce63', 'Georgia', 'bold');
    label(ctx, 'BAR  ·  308 W STATE', 438, 126, 30, '#e3c068', 'system-ui', '800');
  });

  // 5 gooseneck sign lamps above Where Else? fascia
  for (const lu of [-3.2, -1.6, 0, 1.6, 3.2]) {
    front.box(wU + lu, 4.24, 0.36, 0.06, 0.06, 0.42, darkMetal);
    front.box(wU + lu, 4.10, 0.55, 0.22, 0.13, 0.22, darkMetal);
    front.box(wU + lu, 4.02, 0.55, 0.13, 0.05, 0.13, '#9c804c');
  }

  // 2nd Story Where Else?: 3 tall dark-tinted industrial club windows + bold upstairs marquee (clear above sidewalk tree!)
  // Flanking windows keep classic 4-pane smoked club mullions; center window frames DJ HAY:EL!
  for (const wu of [-2.72, 2.72]) {
    front.box(wU + wu, 5.42, 0.15, 1.94, 1.98, 0.10, clubPilaster);
    front.box(wU + wu, 5.42, 0.21, 1.72, 1.74, 0.04, clubGlassDeep);
    front.box(wU + wu, 5.46, 0.24, 1.74, 0.065, 0.05, darkMetal);
    front.box(wU + wu, 5.42, 0.24, 0.065, 1.76, 0.05, darkMetal);
    front.box(wU + wu, 4.40, 0.22, 2.08, 0.12, 0.22, oldGold);
  }
  // Center 2nd-floor Where Else? DJ Booth Window (u = wU):
  // Daytime shows a dark smoked recessed club window matching the flanking bays;
  // at night (19:30–03:30) bar-lighting.js activates DJ HAY:EL & live club booth lighting inside this recess.
  front.box(wU - 0.91, 5.42, 0.30, 0.12, 1.98, 0.32, clubPilaster);
  front.box(wU + 0.91, 5.42, 0.30, 0.12, 1.98, 0.32, clubPilaster);
  front.box(wU, 6.35, 0.30, 1.94, 0.12, 0.32, clubPilaster);
  front.box(wU, 4.49, 0.30, 1.94, 0.12, 0.32, clubPilaster);
  front.box(wU, 4.40, 0.30, 2.08, 0.12, 0.36, oldGold);
  front.box(wU, 6.18, 0.44, 1.74, 0.045, 0.04, darkMetal);
  front.box(wU, 5.42, 0.175, 1.72, 1.74, 0.03, clubGlassDeep);
  front.box(wU - 0.81, 5.42, 0.29, 0.08, 1.72, 0.24, '#1b1d25');
  front.box(wU + 0.81, 5.42, 0.29, 0.08, 1.72, 0.24, '#1b1d25');
  front.box(wU, 6.84, 0.25, 7.60, 0.54, 0.12, '#121318');
  front.sign(wU, 6.84, 0.33, 7.46, 0.48, ctx => {
    ctx.fillStyle = '#13141a'; ctx.fillRect(0, 0, 768, 160);
    ctx.strokeStyle = '#e5be58'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, 748, 140);
    ctx.fillStyle = '#f7ce63'; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('WHERE ELSE?  ·  UPSTAIRS CLUB', 384, 84, 708);
  });

  // Double-sided projecting vertical antique-bronze "WHERE / ELSE?" blade sign on west/alleyway corner
  front.box(-8.25, 5.20, 0.68, 0.18, 2.58, 0.84, '#15161c');
  front.box(-8.25, 5.20, 1.11, 0.22, 2.62, 0.07, brassTrim);
  front.box(-8.25, 6.51, 0.68, 0.22, 0.09, 0.88, brassTrim);
  front.box(-8.25, 3.89, 0.68, 0.22, 0.09, 0.88, brassTrim);
  for (const byOff of [4.15, 6.25]) front.box(-8.25, byOff, 0.24, 0.10, 0.10, 0.42, darkMetal);
  const paintWhereBlade = ctx => {
    ctx.fillStyle = '#13141a'; ctx.fillRect(0, 0, 768, 160);
    ctx.strokeStyle = '#f2c85b'; ctx.lineWidth = 7; ctx.strokeRect(14, 12, 740, 136);
    const drawUpright = (xPos, text, size, color, font = 'Georgia') => {
      ctx.save(); ctx.translate(xPos, 80); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = color; ctx.font = `bold ${size}px ${font}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0, 132);
      ctx.restore();
    };
    drawUpright(118, '?', 76, '#f7ce63');
    drawUpright(278, 'WHERE', 42, '#f7ce63');
    drawUpright(418, 'ELSE?', 44, '#f7ce63');
    drawUpright(552, 'BAR', 32, '#ff9a62', 'system-ui');
    drawUpright(648, '308', 32, '#e3c068', 'system-ui');
  };
  front.sideSign(-8.14, 5.20, 0.68, 2.48, 0.76, 1, paintWhereBlade, -Math.PI / 2);
  front.sideSign(-8.36, 5.20, 0.68, 2.48, 0.76, -1, paintWhereBlade, -Math.PI / 2);

  // =========================================================================
  // EAST HALF (u = +0.24..+8.72, center bU = +4.48) — BROTHERS BAR & GRILL (2 STORIES)
  // =========================================================================
  const bU = 4.48;
  // Full 2-story classic heritage red-brick cladding covering floors 1 & 2 (v = 0..7.34m)
  front.box(bU, 3.67, 0.09, 8.46, 7.34, 0.14, brickRed);
  for (const pu of [-4.12, 4.12]) {
    front.box(bU + pu, 3.67, 0.15, 0.24, 7.30, 0.10, brickDark);
  }
  // White limestone belt course separating 1st & 2nd floor + 2nd-story limestone cornice cap
  front.box(bU, 4.34, 0.18, 8.50, 0.22, 0.24, limestone);
  front.box(bU, 7.34, 0.24, 8.60, 0.28, 0.34, limestone);
  front.box(bU, 7.16, 0.20, 8.50, 0.10, 0.22, maroon);

  // 1st Story: double black-framed smoked-glass pub/club entrance doors (left/west bay of Brothers)
  front.box(bU - 2.30, 1.48, 0.15, 2.24, 2.86, 0.10, darkMetal);
  front.box(bU - 2.30, 1.44, 0.21, 1.96, 2.16, 0.04, brothersGlass);
  front.box(bU - 2.30, 2.66, 0.21, 1.96, 0.34, 0.04, brothersGlassDeep);
  front.box(bU - 2.30, 1.44, 0.24, 0.07, 2.22, 0.05, darkMetal);
  front.box(bU - 2.41, 1.20, 0.28, 0.04, 0.56, 0.05, brassTrim);
  front.box(bU - 2.19, 1.20, 0.28, 0.04, 0.56, 0.05, brassTrim);

  // Wide 4-pane black-framed smoked bar window atop red-brick kneewall (east bay of Brothers)
  front.box(bU + 1.48, 1.92, 0.15, 4.54, 2.18, 0.10, darkMetal);
  front.box(bU + 1.48, 1.92, 0.21, 4.28, 1.92, 0.04, brothersGlass);
  for (const mu of [-1.06, 0, 1.06]) front.box(bU + 1.48 + mu, 1.92, 0.24, 0.07, 1.96, 0.05, darkMetal);
  front.box(bU + 1.48, 0.80, 0.21, 4.62, 0.12, 0.20, darkMetal);

  // Burgundy sloped fabric awning w/ straight valance & "BROTHERS EST. 1967"
  front.box(bU, 3.12, 0.78, 8.32, 0.14, 1.54, maroon, 0.44);
  front.box(bU, 2.70, 1.44, 8.32, 0.34, 0.10, maroonDark);
  front.sign(bU, 2.70, 1.51, 8.12, 0.30, ctx => {
    ctx.fillStyle = maroonDark; ctx.fillRect(0, 0, 768, 160);
    ctx.fillStyle = '#dfc07c'; ctx.fillRect(16, 76, 195, 6); ctx.fillRect(557, 76, 195, 6);
    label(ctx, 'BROTHERS EST. 1967', 384, 82, 56, '#f2d9a0', 'Georgia', 'bold');
  });

  // Ornate scalloped maroon & gold crest sign centered above awning
  front.box(bU, 3.84, 0.24, 3.35, 1.18, 0.12, maroonDark);
  front.sign(bU, 3.84, 0.32, 3.25, 1.12, ctx => {
    ctx.fillStyle = maroonDark;
    ctx.beginPath(); ctx.roundRect(18, 10, 732, 140, 26); ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = '#e6c57a'; ctx.stroke();
    label(ctx, 'BROTHERS', 384, 58, 72, '#fbf1dc', 'Georgia', 'bold');
    label(ctx, 'Est. 1967', 384, 100, 26, '#e6c57a', 'Georgia', 'italic bold');
    ctx.fillStyle = '#e6c57a'; ctx.fillRect(214, 118, 340, 28);
    label(ctx, 'BAR & GRILL', 384, 132, 24, '#3c0f16', 'system-ui', '900');
  });

  // 5 black gooseneck barn lights along top of 1st-floor spandrel
  for (const lu of [-3.2, -1.6, 0, 1.6, 3.2]) {
    front.box(bU + lu, 4.46, 0.36, 0.06, 0.06, 0.44, darkMetal);
    front.box(bU + lu, 4.32, 0.56, 0.24, 0.14, 0.24, darkMetal);
    front.box(bU + lu, 4.24, 0.56, 0.14, 0.06, 0.14, '#9a7c4b');
  }

  // 2nd Story Brothers: 3 tall smoked-glass tavern/club windows w/ limestone sills & lintels + upper frieze sign
  for (const wu of [-2.58, 0, 2.58]) {
    front.box(bU + wu, 5.52, 0.15, 1.78, 1.88, 0.10, '#2c1c18');
    front.box(bU + wu, 5.52, 0.21, 1.56, 1.64, 0.04, brothersGlassDeep);
    front.box(bU + wu, 5.56, 0.24, 1.58, 0.07, 0.05, '#2c1c18');
    front.box(bU + wu, 5.52, 0.24, 0.06, 1.66, 0.05, '#2c1c18');
    front.box(bU + wu, 4.54, 0.22, 1.98, 0.14, 0.24, limestone);
    front.box(bU + wu, 6.50, 0.20, 2.00, 0.16, 0.20, limestone);
  }
  front.box(bU, 6.88, 0.25, 6.20, 0.46, 0.12, maroonDark);
  front.sign(bU, 6.88, 0.33, 6.08, 0.40, ctx => {
    ctx.fillStyle = maroonDark; ctx.fillRect(0, 0, 768, 160);
    ctx.strokeStyle = '#e6c57a'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, 748, 140);
    ctx.fillStyle = '#f8e6bd'; ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('BROTHERS BAR & GRILL  ·  306 W STATE', 384, 84, 708);
  });

  // Double-sided projecting vertical burgundy & antique-brass "BROTHERS / BAR & GRILL" blade sign (east 2nd-floor pier)
  front.box(8.15, 5.45, 0.68, 0.18, 2.60, 0.84, maroon);
  front.box(8.15, 5.45, 1.11, 0.22, 2.64, 0.08, brassTrim);
  front.box(8.15, 6.77, 0.68, 0.22, 0.10, 0.88, brassTrim);
  front.box(8.15, 4.13, 0.68, 0.22, 0.10, 0.88, brassTrim);
  for (const byOff of [4.38, 6.52]) front.box(8.15, byOff, 0.24, 0.10, 0.10, 0.42, darkMetal);
  const paintBrothersBlade = ctx => {
    ctx.fillStyle = maroonDark; ctx.fillRect(0, 0, 768, 160);
    ctx.strokeStyle = '#e6c57a'; ctx.lineWidth = 7; ctx.strokeRect(14, 12, 740, 136);
    const drawUpright = (xPos, text, size, color, font = 'Georgia') => {
      ctx.save(); ctx.translate(xPos, 80); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = color; ctx.font = `bold ${size}px ${font}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, 0, 0, 132);
      ctx.restore();
    };
    drawUpright(146, 'BROTHERS', 34, '#fbf1dc');
    drawUpright(278, 'Est. 1967', 26, '#e6c57a');
    drawUpright(430, 'BAR', 44, '#f8d688', 'system-ui');
    drawUpright(532, '&', 36, '#e6c57a');
    drawUpright(636, 'GRILL', 40, '#f8d688', 'system-ui');
  };
  front.sideSign(8.26, 5.45, 0.68, 2.50, 0.76, 1, paintBrothersBlade, -Math.PI / 2);
  front.sideSign(8.04, 5.45, 0.68, 2.50, 0.76, -1, paintBrothersBlade, -Math.PI / 2);

  m.finish();
}

function buildTarget(scene, b, surfaces, world) {
  const m = kit(scene, 'Target at 300 West State', surfaces);
  const y = b.y;
  m.slab(b.ring, y - 1, 18.9, brick);
  m.slab(b.ring, y + 17.55, 0.71, cream);
  m.slab(b.ring, y + 18.26, 0.62, '#e4d6bf');

  // Pulled-back east wall (x = 483.0) with flush wall frames aligned to targetRing edges
  const front = wall(m, 469.85, y, 503.2, -0.0575);
  const avenue = wall(m, 482.85, y, 479.55, Math.PI / 2);
  const north = wall(m, 473.0, y, 462.2, Math.PI - 0.03);
  const corner = wall(m, 480.8, y, 501.4, 0.65);

  // Ground-floor podium limestone belt course & dark retail kickplate plinth
  // (front west half u = -6.95..+0.05 is the inlaid Muinzer residential lobby; east half u = +0.05..+6.95 is Target)
  front.box(0, 3.58, 0.16, 13.9, 0.28, 0.26, cream);
  front.box(3.5, 0.20, 0.14, 6.9, 0.42, 0.20, black);
  avenue.box(0, 3.58, 0.15, 34.0, 0.28, 0.24, cream);
  avenue.box(0, 0.20, 0.14, 34.0, 0.42, 0.20, black);
  north.box(0, 3.58, 0.15, 20.0, 0.28, 0.22, cream);
  north.box(0, 0.20, 0.14, 20.0, 0.42, 0.18, black);

  for (const u of [-7.5, -3.5, 0.5, 4.5, 8.2]) {
    for (let level = 0; level < 4; level++) {
      const height = 5.3 + level * 3.15;
      const lit = ((Math.abs(Math.round(u)) * 3 + level * 5) % 9) === 0;
      window(north, u, height, 1.72, 1.82, lit ? warmGlassDeep : '#627984');
    }
  }

  // Inlaid Muinzer Close to Campus residential lobby entrance on west State St bay (u = -6.95..+0.05)
  addMuinzerLobby(front, -3.45);
  // Target ground-floor retail display windows on State St east bay (u = +0.05..+6.95)
  window(front, 2.0, 1.68, 2.52, 2.84, warmGlass);
  window(front, 5.0, 1.68, 2.52, 2.84, '#537374');

  const frontUpperSlots = [-5.4, -1.6, 2.0, 5.4];
  const avenueSlots = [-15, -10, -5, 0, 5, 10, 15];
  for (const [face, slots, groundToo] of [[front, frontUpperSlots, false], [avenue, avenueSlots, true]]) {
    for (let idx = 0; idx < slots.length; idx++) {
      const u = slots[idx];
      if (groundToo) {
        window(face, u, 1.68, 2.52, 2.84, idx % 2 === 0 ? warmGlass : '#537374');
      }
      for (let level = 0; level < 4; level++) {
        const height = 5.3 + level * 3.15;
        const lit = ((Math.abs(Math.round(u)) * 3 + level * 5) % 7) === 0;
        window(face, u, height, 1.86, 1.86, lit ? warmGlassDeep : '#657d88');
        if (idx % 2 === 1) {
          face.box(u, height - 0.94, 0.52, 2.28, 0.17, 0.96, black);
          face.box(u, height - 0.52, 0.91, 2.25, 0.09, 0.07, black);
          for (let bal = -0.95; bal <= 0.96; bal += 0.38) face.box(u + bal, height - 0.73, 0.91, 0.052, 0.46, 0.063, black);
        } else {
          face.box(u, height - 1.57, 0.14, 2.2, 1.04, 0.14, cream);
        }
      }
    }
  }

  // 4 curved SE corner upper bays re-aligned to the pulled-back x = 483.0 corner arc
  for (const [cx, cz, rotation] of [[482.4, 498.6, 1.28], [481.5, 500.5, 0.85], [480.1, 502.1, 0.56], [478.1, 503.1, 0.28]]) {
    const bay = wall(m, cx, y, cz, rotation);
    for (let level = 0; level < 4; level++) {
      const height = 5.3 + level * 3.15;
      bay.box(0, height, 0.56, 1.75, 2.72, 0.23, black);
      bay.box(0, height, 0.71, 1.55, 2.53, 0.09, level === 1 ? warmGlassDeep : '#6c8998');
      bay.box(0, height - 0.71, 0.79, 1.56, 0.049, 0.04, black);
      bay.box(0, height + 1.44, 0.53, 1.8, 0.25, 0.40, cream);
    }
  }

  // Upgraded KJG Architecture curved Target corner entrance: cantilevered red marquee w/ 3 soffit
  // downlights, recessed automatic sliding glass double doors, backlit red interior wall & 5 Target red spheres!
  corner.box(0, 1.56, -0.48, 7.18, 3.12, 0.96, brick); // solid masonry return anchoring piers into curved wall
  corner.box(0, 3.84, 1.18, 7.6, 1.48, 1.38, red);
  corner.box(0, 4.62, 1.20, 7.76, 0.11, 1.44, '#f6f0e6');
  corner.box(0, 3.06, 1.20, 7.76, 0.10, 1.44, '#f6f0e6');
  corner.box(0, 3.00, 1.14, 7.42, 0.06, 1.26, '#23201e');
  for (const lu of [-2.2, 0, 2.2]) corner.box(lu, 2.96, 1.24, 0.34, 0.04, 0.34, '#ffe2a4');
  corner.sign(0, 3.84, 1.90, 7.3, 1.38, ctx => {
    for (const [size, color] of [[56, '#fff8ee'], [38, red], [20, '#fff8ee']]) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(164, 80, size, 0, Math.PI * 2); ctx.fill();
    }
    label(ctx, 'target', 458, 85, 108, '#fff8ee');
  });
  corner.box(0, 17.09, 0.50, 5.4, 1.4, 1.05, cream);
  corner.sign(0, 17.09, 1.04, 5, 1.2, ctx => label(ctx, 'MUINZER', 384, 83, 100, '#41352b', 'Georgia'));

  // Flanking limestone corner piers & recessed vestibule surround
  for (const su of [-3.35, 3.35]) {
    corner.box(su, 1.56, 0.28, 0.56, 3.12, 0.48, cream);
    corner.box(su, 0.24, 0.32, 0.60, 0.48, 0.52, black);
  }
  // Recessed warm backlit retail vestibule + signature interior Target-red accent header wall
  corner.box(0, 1.54, 0.06, 6.18, 2.96, 0.08, warmGlass);
  corner.box(0, 2.38, 0.11, 5.80, 0.62, 0.05, '#c41e32');
  const matY = (world ? world.ground(481.2, 501.9) + 0.28 : y + 0.28) - y + 0.025;
  corner.box(0, matY, 0.62, 3.20, 0.05, 1.18, '#23262a'); // grounded walk-off entry mat
  // Dark-bronze storefront transom & mullion frame
  corner.box(0, 2.48, 0.22, 6.22, 0.10, 0.16, black);
  corner.box(0, 2.52, 0.32, 2.52, 0.14, 0.12, '#1a1d20');
  corner.box(0, 2.78, 0.18, 6.08, 0.54, 0.05, '#597482');
  for (const mu of [-3.04, -1.24, 1.24, 3.04]) corner.box(mu, 1.54, 0.22, 0.10, 3.04, 0.16, black);
  // Automatic sliding glass double doors (center bay) with aluminum stiles, red safety stripe & push bars
  corner.box(0, 1.24, 0.26, 0.06, 2.42, 0.08, '#cfd4d8');
  for (const side of [-1, 1]) {
    const du = side * 0.60;
    corner.box(du, 0.24, 0.24, 1.14, 0.48, 0.07, '#22262a');
    corner.box(du, 1.44, 0.20, 1.08, 1.96, 0.04, '#6d8a96');
    corner.box(du, 1.20, 0.25, 1.08, 0.08, 0.03, red);
    corner.box(du, 1.08, 0.27, 0.96, 0.05, 0.04, '#d8dde2');
    const su = side * 2.14;
    corner.box(su, 0.28, 0.22, 1.72, 0.56, 0.10, black);
    corner.box(su, 1.50, 0.18, 1.66, 1.90, 0.04, warmGlass);
  }
  // 5 iconic glossy Target-red concrete protective bollard spheres curving along the widened SE plaza (+0 draw calls)
  const sphereBase = new T.SphereGeometry(0.31, 8, 6);
  const collarBase = new T.CylinderGeometry(0.20, 0.22, 0.16, 8);
  const cYaw = 0.65, cc = Math.cos(cYaw), cs = Math.sin(cYaw);
  for (const [bu, bd] of [[-3.1, 1.95], [-1.6, 2.45], [0, 2.65], [1.6, 2.45], [3.1, 1.95]]) {
    const bx = 480.8 + cc * bu + cs * bd;
    const bz = 501.4 - cs * bu + cc * bd;
    const gy = world ? world.ground(bx, bz) + 0.28 : y + 0.28;
    m.add(collarBase.clone().translate(bx, gy + 0.06, bz), black);
    m.add(sphereBase.clone().translate(bx, gy + 0.38, bz), red);
  }
  sphereBase.dispose();
  collarBase.dispose();

  // Iconic red square Target wall plaque along W State St (centered over Target's east State St bay)
  front.box(3.65, 3.75, 0.28, 1.48, 1.48, 0.14, red);
  front.sign(3.65, 3.75, 0.37, 1.38, 1.38, ctx => {
    ctx.fillStyle = red; ctx.fillRect(0, 0, 768, 160);
    ctx.save(); ctx.translate(384, 64); ctx.scale(4.8, 1);
    for (const [size, color] of [[50, '#fff8ee'], [33, red], [18, '#fff8ee']]) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.save(); ctx.translate(384, 136); ctx.scale(3.6, 1);
    label(ctx, 'target', 0, 0, 34, '#fff8ee');
    ctx.restore();
  });
  m.finish();
}

function buildNeon(scene,b,surfaces) {
  const m=kit(scene,'Neon Cactus',surfaces);
  const y=b.y;
  m.slab(b.ring,y-1,8.4,'#7f796f');
  const front=wall(m,1129,y,592,0);
  front.box(0,5.7,.23,41.4,.37,.55,'#a69c8a');
  front.box(0,1.94,.77,23,3.62,1.38,'#544a46');
  front.box(0,4.15,1.50,25.2,.38,3,'#443647');
  // Glowing neon purple upper strip + neon green underside accent bar
  front.box(0,4.20,3.01,25.2,.16,.08,'#b35ef0');
  front.box(0,3.99,3.01,25.2,.10,.08,'#57e87a');
  const entrance = wall(m,1129,y,593.48,0);
  entrance.box(0,.22,.14,23.2,.44,.20,'#2b2528');
  for (const u of [-10,-6.6,-3.3,0,3.3,6.6,10]) window(entrance,u,1.68,2.76,2.56,u%2 ? '#a256dc' : warmGlass);
  for(const u of [-12,12]) front.box(u,2.09,2.68,.43,4.13,.46,'#a39a8d');
  // Marquee backing cabinet + glowing neon border trim
  front.box(0,5.72,.48,13.9,3.02,.18,'#21192d');
  front.box(0,7.26,.54,14.0,.10,.10,'#b35ef0');
  front.box(0,4.22,.54,14.0,.10,.10,'#57e87a');
  front.sign(0,5.72,.60,13.5,2.81,ctx=>{
    ctx.fillStyle='#20172e';
    ctx.fillRect(0,2,768,156);
    ctx.shadowColor='#d67eff';ctx.shadowBlur=12;
    ctx.strokeStyle='#d48aff';ctx.lineWidth=6;ctx.strokeRect(10,11,748,136);
    ctx.shadowColor='#5bf588';ctx.shadowBlur=14;
    ctx.strokeStyle='#7ef59b';ctx.lineWidth=12;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(109,118);ctx.lineTo(109,36);ctx.moveTo(109,89);ctx.lineTo(68,89);ctx.lineTo(68,62);
    ctx.moveTo(109,75);ctx.lineTo(146,75);ctx.lineTo(146,55);ctx.stroke();
    ctx.shadowColor='#d986ff';ctx.shadowBlur=14;
    label(ctx,'NEON CACTUS',458,69,70,'#f4dfff','system-ui','900');
    ctx.shadowColor='#68f091';ctx.shadowBlur=8;
    label(ctx,'THE LEVEE',458,120,30,'#9ef5b4');
    ctx.shadowBlur=0;
  });
  m.finish();
}

function buildChaunceyRoofs(scene, world, surfaces) {
  // Photo-referenced 1-story mansard roof caps for 117 Northwestern Ave (Hyderabad House / Potbelly)
  // and 360 W State St (University Book Store), merged into one lightweight mesh.
  const m = kit(scene, 'Chauncey Streetscape Mansards', surfaces);
  const potbelly = world.buildings.find(b => b.id === 107141384);
  if (potbelly) {
    const y = potbelly.y;
    const cx = 467.3, cz = 446.9, w = 31.6, d = 11.4;
    const greenFascia = '#285b42';
    const mansardBrown = '#6c5547';
    const darkMetal = '#32383b';
    // Continuous dark-green vertical metal fascia wrapping the 1-story strip perimeter
    m.box(cx, y + 3.68, cz + d / 2 + 0.14, w + 0.45, 0.56, 0.24, greenFascia);
    m.box(cx + w / 2 + 0.14, y + 3.68, cz, 0.24, 0.56, d + 0.45, greenFascia);
    m.box(cx - w / 2 - 0.12, y + 3.68, cz, 0.20, 0.56, d + 0.35, '#d6cfc2');
    m.box(cx, y + 3.68, cz - d / 2 - 0.12, w + 0.35, 0.56, 0.20, '#d6cfc2');
    // Subtle dark drip-edge trim under fascia
    m.box(cx, y + 3.38, cz + d / 2 + 0.18, w + 0.5, 0.08, 0.30, darkMetal);
    m.box(cx + w / 2 + 0.18, y + 3.38, cz, 0.30, 0.08, d + 0.5, darkMetal);
    // Sloped brown asphalt-shingle mansard roof panels (4 inward-leaning faces + flat deck)
    const tilt = 0.52;
    m.box(cx, y + 4.46, cz + d / 2 - 0.46, w + 0.15, 0.16, 1.85, mansardBrown, 0, tilt);
    m.box(cx, y + 4.46, cz - d / 2 + 0.46, w + 0.15, 0.16, 1.85, mansardBrown, 0, -tilt);
    m.box(cx + w / 2 - 0.46, y + 4.46, cz, d + 0.15, 0.16, 1.85, mansardBrown, Math.PI / 2, tilt);
    m.box(cx - w / 2 + 0.46, y + 4.46, cz, d + 0.15, 0.16, 1.85, mansardBrown, Math.PI / 2, -tilt);
    m.box(cx, y + 4.92, cz, w - 2.6, 0.18, d - 2.6, '#584a42');
    // Signature open steel wire-frame pyramid cupola above Potbelly's east roof bay
    const ux = 478.2, uz = 446.6, uy = y + 5.02, cr = 2.05, ch = 1.48;
    for (const s of [-1, 1]) {
      m.box(ux, uy + 0.06, uz + s * cr, cr * 2 + 0.12, 0.09, 0.09, darkMetal);
      m.box(ux + s * cr, uy + 0.06, uz, 0.09, 0.09, cr * 2 + 0.12, darkMetal);
      m.box(ux, uy + 0.62, uz + s * (cr * 0.64), cr * 1.32, 0.07, 0.07, darkMetal);
      m.box(ux + s * (cr * 0.64), uy + 0.62, uz, 0.07, 0.07, cr * 1.32, darkMetal);
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const len = Math.hypot(cr, cr, ch);
      const rib = new T.BoxGeometry(0.08, len, 0.08);
      const dir = new T.Vector3(-sx * cr, ch, -sz * cr).normalize();
      rib.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir));
      rib.translate(ux + sx * cr * 0.5, uy + ch * 0.5, uz + sz * cr * 0.5);
      m.add(rib, darkMetal);
    }
    m.box(ux, uy + ch + 0.18, uz, 0.08, 0.42, 0.08, darkMetal);
  }
  const ubs = world.buildings.find(b => b.id === 117396621);
  if (ubs) {
    const y = ubs.y;
    const tanMetal = '#b8a58c';
    const tanTrim = '#8f7d67';
    // Signature sloped tan standing-seam metal mansard canopy along W State St & Grant St corner
    m.box(318.8, y + 4.42, 499.6, 31.2, 0.16, 2.35, tanMetal, 0, 0.66);
    m.box(318.8, y + 3.55, 500.45, 31.4, 0.22, 0.18, tanTrim);
    m.box(300.6, y + 4.42, 479.0, 35.2, 0.16, 2.25, tanMetal, Math.PI / 2, -0.66);
    m.box(299.75, y + 3.55, 479.0, 0.18, 0.22, 35.4, tanTrim);
    // Low-pitched corner parapet cap at Grant & State
    m.box(309.5, y + 6.42, 490.2, 18.4, 0.52, 17.6, '#c7b8a3');
  }
  // Street-View-referenced Pierce St house porches & 128 Pierce cornice directly behind Harry's
  const p114 = world.buildings.find(b => b.id === 1040689754);
  if (p114) {
    const y = p114.y;
    // Small dark-brown entry stoop canopy, posts, light-blue door & low brick yard wall (114 Pierce St)
    m.box(399.38, y + 2.74, 565.0, 2.38, 0.12, 1.24, '#3e3530', Math.PI / 2, -0.24);
    m.box(398.90, y + 1.32, 564.05, 0.11, 2.64, 0.11, '#4b3e36');
    m.box(398.90, y + 1.32, 565.95, 0.11, 2.64, 0.11, '#4b3e36');
    m.box(399.45, y + 0.34, 565.0, 0.95, 0.68, 2.1, '#7c6b5a');
    m.box(399.84, y + 1.62, 565.0, 0.12, 2.08, 0.96, '#6aa0c6');
    m.box(398.95, y + 0.38, 561.35, 0.30, 0.76, 4.9, '#7a493c');
  }
  const p120 = world.buildings.find(b => b.id === 1040689752);
  if (p120) {
    const y = p120.y;
    const deckWood = '#7b6552', railWood = '#8c745e', blueDoor = '#6aa0c6';
    // Raised wooden front deck, railings, central steps, 3 light-blue doors & brick chimney (120 Pierce St)
    m.box(400.48, y + 0.56, 575.2, 2.15, 0.22, 7.1, deckWood);
    m.box(400.48, y + 0.22, 575.2, 2.02, 0.44, 6.95, '#59493b');
    m.box(399.46, y + 1.32, 572.78, 0.10, 0.09, 2.18, railWood);
    m.box(399.46, y + 1.32, 577.62, 0.10, 0.09, 2.18, railWood);
    for (const rz of [571.75, 573.85, 576.55, 578.65]) m.box(399.46, y + 0.98, rz, 0.11, 0.84, 0.11, railWood);
    for (const rz of [571.75, 578.65]) m.box(400.52, y + 1.32, rz, 2.12, 0.09, 0.10, railWood);
    m.box(399.18, y + 0.38, 575.2, 0.45, 0.34, 2.45, deckWood);
    m.box(398.88, y + 0.16, 575.2, 0.42, 0.22, 2.45, deckWood);
    for (const [dx, dz] of [[401.76, 572.65], [401.64, 574.38], [401.56, 575.56]]) {
      m.box(dx - 0.02, y + 1.58, dz, 0.10, 1.98, 0.96, '#ebe7dd');
      m.box(dx - 0.05, y + 1.56, dz, 0.10, 1.88, 0.82, blueDoor);
    }
    m.box(407.6, y + 6.95, 573.1, 0.54, 1.15, 0.54, '#7d4b3f');
  }
  const p124 = world.buildings.find(b => b.id === 1040689751);
  if (p124) {
    const y = p124.y;
    const blockStone = '#d2cfc7', blockRail = '#b5b0a5';
    // Full-width covered front porch w/ 4 concrete-block piers, railings, hipped porch roof & brick chimney (124 Pierce St)
    m.box(400.62, y + 0.46, 594.1, 2.65, 0.92, 10.6, '#a9a499');
    for (const pz of [589.15, 592.45, 595.75, 599.05]) m.box(399.55, y + 2.02, pz, 0.46, 2.28, 0.46, blockStone);
    m.box(399.58, y + 1.24, 590.8, 0.24, 0.68, 2.86, blockRail);
    m.box(399.58, y + 1.24, 597.4, 0.24, 0.68, 2.86, blockRail);
    m.box(399.60, y + 3.12, 594.1, 0.30, 0.34, 10.65, '#e0e2df');
    m.box(400.78, y + 3.42, 594.1, 10.85, 0.16, 3.15, '#686d70', Math.PI / 2, -0.22);
    m.box(406.0, y + 3.95, 588.45, 0.78, 7.9, 0.48, '#7e4a3d');
  }
  const p128 = world.buildings.find(b => b.id === 1040689750);
  if (p128) {
    const y = p128.y;
    const stucco = '#cfc3aa', greenCornice = '#3b6d55';
    // 128 Pierce St (Red Wok) sloped green standing-seam roofline cornice & upper cream stucco pilasters
    m.box(399.85, y + 8.42, 606.1, 10.1, 0.14, 1.05, greenCornice, Math.PI / 2, -0.52);
    m.box(399.42, y + 8.08, 606.1, 0.32, 0.30, 10.25, stucco);
    for (const pz of [601.35, 604.25, 607.95, 610.85]) m.box(399.48, y + 5.85, pz, 0.26, 4.35, 0.42, stucco);
  }
  m.finish();
}

export function buildState(scene, world) {
  const surfaces = landmarkMaterial(world.evening);
  for (const [id, builder] of [[harrysId,buildHarrys],[targetId,buildTarget],[neonId,buildNeon],[barsBlockId,buildBrothersWhereElse]]) {
    const record=world.buildings.find(b=>b.id===id);
    if (record) builder(scene,record,surfaces,world);
  }
  buildChaunceyRoofs(scene, world, surfaces);
}
