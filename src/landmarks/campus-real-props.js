import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Real after-rain Purdue campus streetscape & architectural photo props:
// 1) 16 Purdue Blue-Light EMERGENCY phone towers with cobalt dome beacons & gooseneck cameras
// 2) 7 interactable carved Indiana-limestone INFORMATION backlit campus map kiosks + planters
// 3) 6 tidy clusters (23 total) of turquoise Veo sit-down e-bikes beside U-loop steel racks
// 4) White Purdue Grounds mini Japanese kei utility van in Brown/Wetherill service courtyard
// 5) 4 OSM-aligned architectural photo landmarks:
//    - Hall of Data Science & AI (117146492): twin Greek-key limestone gateway pillars & portal sign
//    - Heine Pharmacy Building (117146482): 4 glowing limestone arches, 6 tall slot windows, 4 benches
//    - University Lutheran Church & fuël Coffee Shop (301932784): 3 brick bays, sunshades, signs
//    - Brick Gabled-Porch Apartments (301932783): full-length porch, balusters & 6 white gable pediments
//
// Performance budget: strictly 3 merged draw calls total (opaque + emissive + 1024x512 sign atlas),
// distance-culled to 0 draw calls at 210 W Wood Street (x=185, z=665).

const ATLAS_W = 1024;
const ATLAS_H = 512;

// Shared color palette calibrated to real after-rain Purdue campus materials
const C_CONCRETE = '#b6b0a4';
const C_CONCRETE_DARK = '#8e897f';
const C_BRONZE = '#2d241e';
const C_BRONZE_TRIM = '#42372f';
const C_STEEL_DARK = '#272b30';
const C_STEEL_MID = '#555c63';
const C_ALUMINUM = '#bcc3c9';
const C_LIMESTONE = '#d2c8b4';
const C_LIMESTONE_LIGHT = '#e0d7c5';
const C_LIMESTONE_SHADE = '#bdb29c';
const C_GRANITE_DARK = '#3a3c40';
const C_MULCH = '#45372b';
const C_SHRUB_A = '#2f5232';
const C_SHRUB_B = '#3e633b';
const C_SHRUB_C = '#4c6f42';
const C_VEO_TEAL = '#2cc9a8';
const C_VEO_TEAL_DARK = '#21a98c';
const C_SEAT_BLACK = '#1c1e22';
const C_TIRE_BLACK = '#191b1f';
const C_VAN_WHITE = '#f0f0ec';
const C_VAN_WHITE_TOP = '#f6f6f2';
const C_GLASS_DARK = '#22303a';
const C_BRICK_DARK = '#7a3129';
const C_BRICK_BASE = '#692d26';
const C_WOOD_PORCH = '#7c563a';
const C_WOOD_STEPS = '#6b4931';
const C_PORCH_WHITE = '#f1eee6';
const C_SHINGLE_DARK = '#3f444a';

// Emissive vertex colors
const E_BEACON_BLUE = '#1e78ff';
const E_BEACON_CORE = '#58a6ff';
const E_WARM_ARCH = '#ffde9c';
const E_WARM_GLOBE = '#ffe8b2';
const E_WARM_WIN = '#ffd88c';
const E_MAP_RIM = '#fff5dc';
const E_RED_LIGHT = '#e82929';
const E_HEADLIGHT = '#f8f6db';

// Verified campus coordinates (clear of buildings & vehicle roadways in data/world.json.gz)
const BLUE_LIGHT_TOWERS = [
  { name: 'Brown/Wetherill Courtyard', x: 105.5, z: 198.0, yaw: 0.35 },
  { name: 'Engineering Mall', x: -16.5, z: 32.0, yaw: 0.0 },
  { name: 'WALC North', x: 114.0, z: 265.0, yaw: -0.2 },
  { name: 'Dudley/Lambertus South', x: 214.0, z: 178.0, yaw: 0.0 },
  { name: 'Chaney-Hale Walk', x: -116.5, z: 36.5, yaw: 0.65 },
  { name: 'Lawson East', x: -251.5, z: 88.0, yaw: Math.PI / 2 },
  { name: 'Armory East', x: -178.0, z: 62.0, yaw: Math.PI / 2 },
  { name: 'Memorial Mall', x: -62.0, z: 312.0, yaw: 0.0 },
  { name: 'PMU North', x: 215.0, z: 294.0, yaw: 0.0 },
  { name: 'Hicks Plaza', x: 74.0, z: 442.0, yaw: Math.PI },
  { name: 'Stewart North Walk', x: 71.5, z: 336.8, yaw: Math.PI },
  { name: '3rd Street Mall', x: -540.0, z: 146.0, yaw: 0.0 },
  { name: 'Krach Leadership', x: -670.0, z: 130.0, yaw: 0.2 },
  { name: 'CoRec East Walk', x: -675.5, z: 28.0, yaw: Math.PI / 2 },
  { name: 'Physics South', x: 26.0, z: -98.0, yaw: -0.65 },
  { name: 'Ross-Ade / Mackey Walk', x: -279.5, z: -464.5, yaw: 0.0 },
];

const INFO_KIOSK_SPECS = [
  { name: 'Wetherill Chemistry Walk', x: 59.0, z: 272.5, yaw: 0.0 },
  { name: 'Engineering Mall', x: -14.0, z: 8.0, yaw: 0.0 },
  { name: 'PMU & Grant Street', x: 272.0, z: 292.0, yaw: -Math.PI / 2 },
  { name: 'Memorial Mall', x: -62.0, z: 342.0, yaw: 0.0 },
  { name: 'Armory & University Street', x: -178.5, z: 76.0, yaw: Math.PI / 2 },
  { name: 'Lawson & University Street', x: -251.5, z: 104.0, yaw: Math.PI / 2 },
  { name: '3rd Street Mall', x: -578.0, z: 149.0, yaw: 0.0 },
];

const VEO_CLUSTERS = [
  { name: 'Dudley/Lambertus Promenade', x: 228.0, z: 179.0, count: 5, yaw: 0.05 },
  { name: 'WALC North', x: 126.0, z: 252.0, count: 4, yaw: -0.12 },
  { name: 'Lawson Front', x: -252.0, z: 118.0, count: 4, yaw: Math.PI / 2 },
  { name: 'Chaney-Hale Walk', x: -118.5, z: 32.5, count: 3, yaw: 0.65 },
  { name: 'PMU West', x: 175.0, z: 326.0, count: 4, yaw: 0.15 },
  { name: 'Brown/Wetherill Courtyard', x: 108.5, z: 199.5, count: 3, yaw: -0.35 },
];

const KEI_VAN_SPEC = { x: 110.5, z: 189.5, yaw: Math.PI * 0.75 }; // facing north-east

// Twin Greek-key limestone gateway pillars straddling the SW↔NE diagonal promenade
// between Hovde Hall & DSAI ([-79.8, 3.3] -> [-68.1, -6.3], yaw aligned to promenade heading)
const DSAI_PILLARS = [
  { x: -77.41, z: -2.86, yaw: 2.2579 },
  { x: -73.29, z: 2.16, yaw: 2.2579 },
];
const DSAI_PORTAL_EDGE = { a: [-79.9, -13.3], b: [-73.7, -18.6], nx: 0.65, nz: 0.76 };

const HEINE_MAIN_EDGE = { a: [-178.2, -110.3], b: [-148.9, -134.6], nx: 0.64, nz: 0.77, height: 23.5 };

const LUTHERAN_BAYS = [
  { a: [217.2, -44.6], b: [220.3, -35.9], nx: -0.94, nz: 0.34, sign: 'lutheran' },
  { a: [222.8, -36.8], b: [225.1, -30.2], nx: -0.94, nz: 0.33, sign: 'fuel' },
  { a: [227.7, -31.0], b: [230.1, -24.3], nx: -0.94, nz: 0.34, sign: null },
];

const PORCH_APTS_EDGE = { a: [235.8, -15.9], b: [270.3, 26.1], nx: -0.77, nz: 0.63 };

// Atlas regions in pixel coordinates on the 1024x512 shared canvas
const ATLAS_RECTS = {
  campusMap: [0, 0, 512, 384],
  greekKey: [0, 384, 512, 512],
  emergency: [512, 0, 640, 512],
  information: [640, 0, 768, 512],
  dsaiFrieze: [768, 0, 1024, 128],
  lutheranSign: [768, 128, 1024, 256],
  fuelBanner: [768, 256, 896, 512],
  groundsDecal: [896, 256, 1024, 384],
};

function createSharedAtlasTexture() {
  if (typeof document === 'undefined') {
    const tex = new T.DataTexture(new Uint8Array([220, 214, 200, 255]), 1, 1);
    tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const ctx = canvas.getContext('2d');

  // Neutral warm base
  ctx.fillStyle = '#d2c8b4';
  ctx.fillRect(0, 0, ATLAS_W, ATLAS_H);

  // -------------------------------------------------------------------------
  // 1) Tile A (0..512, 0..384): Backlit Purdue Campus Map Graphic
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 512, 384);
  ctx.clip();

  // Warm backlit cream background
  const mapBg = ctx.createLinearGradient(0, 0, 512, 384);
  mapBg.addColorStop(0, '#fcf8ee');
  mapBg.addColorStop(1, '#f4ecd8');
  ctx.fillStyle = mapBg;
  ctx.fillRect(0, 0, 512, 384);

  // Header bar (Purdue black + Old Gold stripe)
  ctx.fillStyle = '#1b1b1c';
  ctx.fillRect(0, 0, 512, 44);
  ctx.fillStyle = '#cfb991';
  ctx.fillRect(0, 44, 512, 6);
  ctx.fillStyle = '#f3e5c3';
  ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PURDUE UNIVERSITY  •  CAMPUS MAP', 18, 23);
  ctx.fillStyle = '#cfb991';
  ctx.font = 'bold 13px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WEST LAFAYETTE', 494, 23);

  // Campus green quads (Engineering Mall, Memorial Mall, Centennial Mall, 3rd St)
  ctx.fillStyle = '#cfe0bf';
  ctx.fillRect(205, 84, 54, 96); // Engineering Mall
  ctx.fillRect(195, 206, 86, 98); // Memorial Mall
  ctx.fillRect(284, 152, 34, 118); // Centennial Mall
  ctx.fillRect(42, 178, 120, 48); // 3rd St green

  // Major roads (State St / Mitch Daniels, Grant, University, Stadium, Northwestern diagonal)
  ctx.strokeStyle = '#c8c2b4';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(16, 314); ctx.lineTo(496, 314); // Mitch Daniels Blvd
  ctx.moveTo(16, 82); ctx.lineTo(496, 82); // Stadium Ave
  ctx.moveTo(165, 58); ctx.lineTo(165, 344); // University St
  ctx.moveTo(392, 58); ctx.lineTo(392, 344); // Grant St
  ctx.moveTo(270, 56); ctx.lineTo(466, 268); // Northwestern Ave
  ctx.stroke();

  // Campus walkways (fine amber lines)
  ctx.strokeStyle = '#d9c89f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, 200); ctx.lineTo(384, 200);
  ctx.moveTo(232, 92); ctx.lineTo(232, 310);
  ctx.moveTo(298, 128); ctx.lineTo(298, 310);
  ctx.moveTo(174, 156); ctx.lineTo(380, 156);
  ctx.stroke();

  // Stylized campus building blocks
  const mapBlocks = [
    [320, 240, 62, 54, '#c79f59'], // PMU
    [256, 246, 52, 46, '#c79f59'], // Stewart
    [264, 198, 44, 38, '#b99357'], // WALC
    [200, 184, 38, 30, '#a88c66'], // Wetherill
    [192, 134, 40, 32, '#a88c66'], // Hovde
    [172, 100, 38, 28, '#9f8769'], // DSAI
    [122, 94, 36, 32, '#9f8769'],  // Heine
    [118, 158, 38, 42, '#a88c66'], // Armory
    [82, 168, 30, 40, '#a88c66'],  // Lawson
    [324, 146, 56, 34, '#c79f59'], // Dudley/Lambertus
    [244, 96, 48, 34, '#a88c66'],  // Physics / Forney
    [342, 94, 42, 34, '#9f8769'],  // MSEE / BHEE
    [40, 114, 52, 46, '#9f8769'],  // CoRec
    [46, 234, 92, 42, '#b59c78'],  // Residence Halls
    [250, 320, 56, 22, '#a88c66'], // Hicks
  ];
  for (const [bx, by, bw, bh, col] of mapBlocks) {
    ctx.fillStyle = col;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#6f5c41';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, bw, bh);
  }

  // Labels on map
  ctx.fillStyle = '#3c352b';
  ctx.font = 'bold 10px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PMU', 351, 268);
  ctx.fillText('WALC', 286, 218);
  ctx.fillText('ENG MALL', 232, 132);
  ctx.fillText('MEMORIAL MALL', 238, 266);
  ctx.fillText('3RD ST', 96, 202);
  ctx.fillText('MITCH DANIELS BLVD', 256, 314);

  // "YOU ARE HERE" red pin marker
  ctx.fillStyle = 'rgba(218, 42, 42, 0.22)';
  ctx.beginPath(); ctx.arc(278, 224, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d92626';
  ctx.beginPath(); ctx.arc(278, 224, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(278, 224, 2.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 10px Arial, sans-serif';
  ctx.fillText('YOU ARE HERE', 278, 245);

  // Compass rose (top-right)
  ctx.strokeStyle = '#2d2924';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(470, 86, 18, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#2d2924';
  ctx.beginPath();
  ctx.moveTo(470, 70); ctx.lineTo(475, 86); ctx.lineTo(470, 82); ctx.lineTo(465, 86);
  ctx.closePath(); ctx.fill();
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillText('N', 470, 62);

  // Bottom legend strip
  ctx.fillStyle = '#26231f';
  ctx.fillRect(0, 352, 512, 32);
  ctx.fillStyle = '#e5d4ad';
  ctx.font = 'bold 11px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('● WALKWAYS    ■ ACADEMIC HALLS    ● EMERGENCY PHONES    ● ACCESSIBLE', 256, 369);
  ctx.restore();

  // -------------------------------------------------------------------------
  // 2) Tile H (0..512, 384..512): Carved Limestone Greek-Key Frieze Band
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 384, 512, 128);
  ctx.clip();
  ctx.fillStyle = '#d6ccb8';
  ctx.fillRect(0, 384, 512, 128);
  // Top & bottom recessed moulding lines
  ctx.fillStyle = '#998e7a';
  ctx.fillRect(0, 392, 512, 8);
  ctx.fillRect(0, 496, 512, 8);
  ctx.fillStyle = '#e8dfd0';
  ctx.fillRect(0, 400, 512, 5);
  ctx.fillRect(0, 491, 512, 5);

  // Repeating carved Greek-key (meander) motif across 512px
  ctx.strokeStyle = '#7c7260';
  ctx.lineWidth = 7;
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';
  const cellW = 64;
  for (let i = 0; i < 8; i++) {
    const x0 = i * cellW + 8;
    const yTop = 418;
    const yBot = 478;
    ctx.beginPath();
    ctx.moveTo(x0, yBot);
    ctx.lineTo(x0, yTop);
    ctx.lineTo(x0 + 44, yTop);
    ctx.lineTo(x0 + 44, yBot - 14);
    ctx.lineTo(x0 + 20, yBot - 14);
    ctx.lineTo(x0 + 20, yTop + 18);
    ctx.lineTo(x0 + 32, yTop + 18);
    ctx.lineTo(x0 + 32, yTop + 30);
    ctx.stroke();
  }
  ctx.restore();

  // -------------------------------------------------------------------------
  // 3) Tile B (512..640, 0..512): Vertical Orange-Gold EMERGENCY Tower Face
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.beginPath();
  ctx.rect(512, 0, 128, 512);
  ctx.clip();
  ctx.fillStyle = C_BRONZE;
  ctx.fillRect(512, 0, 128, 512);

  // Subtle side bevel highlights
  ctx.fillStyle = '#3b3029';
  ctx.fillRect(512, 0, 6, 512);
  ctx.fillRect(634, 0, 6, 512);

  // Stacked vertical bold orange-gold EMERGENCY lettering
  const letters = ['E', 'M', 'E', 'R', 'G', 'E', 'N', 'C', 'Y'];
  ctx.fillStyle = '#f59226';
  ctx.font = 'bold 31px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < letters.length; i++) {
    ctx.fillText(letters[i], 576, 36 + i * 33);
  }

  // Brushed stainless-steel call-box faceplate + red call button + speaker grille
  ctx.fillStyle = '#aeb4b8';
  ctx.fillRect(536, 340, 80, 136);
  ctx.strokeStyle = '#555b60';
  ctx.lineWidth = 3;
  ctx.strokeRect(536, 340, 80, 136);
  // Speaker grille slots
  ctx.fillStyle = '#25282c';
  for (let s = 0; s < 5; s++) {
    ctx.fillRect(552, 354 + s * 8, 48, 4);
  }
  // Red EMERGENCY push button
  ctx.fillStyle = '#d62828';
  ctx.beginPath();
  ctx.arc(576, 424, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#25282c';
  ctx.font = 'bold 10px Arial, sans-serif';
  ctx.fillText('PUSH FOR HELP', 576, 458);
  ctx.restore();

  // -------------------------------------------------------------------------
  // 4) Tile C (640..768, 0..512): Vertical Carved Limestone INFORMATION Face
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.beginPath();
  ctx.rect(640, 0, 128, 512);
  ctx.clip();
  ctx.fillStyle = C_LIMESTONE;
  ctx.fillRect(640, 0, 128, 512);
  // Stone coursing lines & recessed panel frame
  ctx.strokeStyle = '#aba08c';
  ctx.lineWidth = 3;
  ctx.strokeRect(652, 16, 104, 480);
  ctx.fillStyle = '#b4985a'; // Purdue gold accent bar
  ctx.fillRect(664, 28, 80, 8);

  const infoLetters = ['I', 'N', 'F', 'O', 'R', 'M', 'A', 'T', 'I', 'O', 'N'];
  ctx.font = 'bold 31px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < infoLetters.length; i++) {
    const cy = 66 + i * 37;
    // Chiseled highlight & dark shadow
    ctx.fillStyle = '#ebe3d3';
    ctx.fillText(infoLetters[i], 705, cy + 1.5);
    ctx.fillStyle = '#474035';
    ctx.fillText(infoLetters[i], 704, cy);
  }
  ctx.fillStyle = '#5a5042';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('PURDUE', 704, 476);
  ctx.restore();

  // -------------------------------------------------------------------------
  // 5) Tile D (768..1024, 0..128): HALL OF DATA SCIENCE Limestone Frieze Sign
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.beginPath();
  ctx.rect(768, 0, 256, 128);
  ctx.clip();
  ctx.fillStyle = '#d8ceb9';
  ctx.fillRect(768, 0, 256, 128);
  ctx.strokeStyle = '#9a8f7b';
  ctx.lineWidth = 4;
  ctx.strokeRect(776, 10, 240, 108);
  ctx.strokeStyle = '#ece4d4';
  ctx.lineWidth = 2;
  ctx.strokeRect(781, 15, 230, 98);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 21px Georgia, "Times New Roman", serif';
  ctx.fillStyle = '#efe7d7';
  ctx.fillText('HALL OF DATA SCIENCE', 897, 54);
  ctx.fillStyle = '#3f382e';
  ctx.fillText('HALL OF DATA SCIENCE', 896, 52);
  ctx.font = '600 13px Georgia, serif';
  ctx.fillStyle = '#5c5243';
  ctx.fillText('& ARTIFICIAL INTELLIGENCE', 896, 84);
  ctx.restore();

  // -------------------------------------------------------------------------
  // 6) Tile E (768..1024, 128..256): UNIVERSITY LUTHERAN Architectural Sign
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.beginPath();
  ctx.rect(768, 128, 256, 128);
  ctx.clip();
  ctx.fillStyle = '#252220';
  ctx.fillRect(768, 128, 256, 128);
  ctx.strokeStyle = '#c2c8ce';
  ctx.lineWidth = 4;
  ctx.strokeRect(776, 136, 240, 112);
  // Subtle cross emblem on left
  ctx.fillStyle = '#d6b46c';
  ctx.fillRect(796, 160, 6, 48);
  ctx.fillRect(785, 173, 28, 6);
  // Lettering
  ctx.fillStyle = '#f5f5f2';
  ctx.font = 'bold 19px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNIVERSITY', 824, 174);
  ctx.fillText('LUTHERAN', 824, 198);
  ctx.fillStyle = '#c7ccd1';
  ctx.font = '600 11px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('CHURCH & CAMPUS CENTER', 824, 224);
  ctx.restore();

  // -------------------------------------------------------------------------
  // 7) Tile F (768..896, 256..512): Vertical White & Black `fuël` Banner
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.beginPath();
  ctx.rect(768, 256, 128, 256);
  ctx.clip();
  ctx.fillStyle = '#f8f6f0';
  ctx.fillRect(768, 256, 128, 256);
  // Bold black top & bottom bands
  ctx.fillStyle = '#151618';
  ctx.fillRect(768, 256, 128, 36);
  ctx.fillRect(768, 470, 128, 42);
  ctx.strokeStyle = '#151618';
  ctx.lineWidth = 5;
  ctx.strokeRect(773, 261, 118, 246);
  // Bold modern `fuël` wordmark
  ctx.fillStyle = '#151618';
  ctx.font = 'bold 46px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('fuël', 832, 370);
  // Small crisp subtitle & header
  ctx.fillStyle = '#f8f6f0';
  ctx.font = 'bold 12px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('NORTHWESTERN', 832, 275);
  ctx.fillText('COFFEE SHOP', 832, 491);
  // Thin black coffee-cup accent line
  ctx.fillStyle = '#151618';
  ctx.fillRect(796, 412, 72, 4);
  ctx.font = 'bold 13px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('ESPRESSO • TEA', 832, 434);
  ctx.restore();

  // -------------------------------------------------------------------------
  // 8) Tile G (896..1024, 256..384): PURDUE GROUNDS Kei Van Door Decal
  // -------------------------------------------------------------------------
  ctx.save();
  ctx.beginPath();
  ctx.rect(896, 256, 128, 128);
  ctx.clip();
  ctx.fillStyle = C_VAN_WHITE;
  ctx.fillRect(896, 256, 128, 128);
  ctx.fillStyle = '#1b1b1c';
  ctx.fillRect(904, 294, 112, 4);
  ctx.fillStyle = '#cfb991';
  ctx.fillRect(904, 344, 112, 5);
  ctx.fillStyle = '#1b1b1c';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PURDUE', 960, 314);
  ctx.font = 'bold 12px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('GROUNDS', 960, 334);
  ctx.restore();

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function buildCampusRealProps(scene, world) {
  const opaqueParts = [];
  const emissiveParts = [];
  const atlasParts = [];
  const siteAnchors = [];

  const gAt = (x, z) => {
    const y = world?.ground ? world.ground(x, z) : 0;
    return Number.isFinite(y) ? y : 0;
  };
  const inBldg = (x, z) => !!(world?.buildingAt && world.buildingAt(x, z));

  const tmpColor = new T.Color();

  // Normalize any geometry for safe zero-NaN merging (non-indexed, position+normal+color, no uv)
  function pushColored(list, rawGeo, hex) {
    const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
    if (geo !== rawGeo) rawGeo.dispose();
    if (!geo.getAttribute('normal')) geo.computeVertexNormals();
    if (geo.getAttribute('uv')) geo.deleteAttribute('uv');
    const pos = geo.getAttribute('position');
    const col = new Float32Array(pos.count * 3);
    tmpColor.set(hex);
    for (let i = 0; i < pos.count; i++) {
      tmpColor.toArray(col, i * 3);
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    list.push(geo);
  }

  function addBox(list, w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    pushColored(list, g, hex);
  }

  function addCyl(list, rt, rb, h, seg, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, seg);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    pushColored(list, g, hex);
  }

  function addSphere(list, r, ws, hs, x, y, z, hex, sx = 1, sy = 1, sz = 1) {
    const g = new T.SphereGeometry(r, ws, hs);
    if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz);
    g.translate(x, y, z);
    pushColored(list, g, hex);
  }

  function addTorus(list, R, tube, rSeg, tSeg, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
    const g = new T.TorusGeometry(R, tube, rSeg, tSeg);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    pushColored(list, g, hex);
  }

  // Push a single UV-mapped textured quad into the shared atlas batch
  function addAtlasQuad(w, h, x, y, z, ry, rectKey, rx = 0) {
    const [px0, py0, px1, py1] = ATLAS_RECTS[rectKey];
    const u0 = (px0 + 2) / ATLAS_W;
    const u1 = (px1 - 2) / ATLAS_W;
    const vTop = 1 - (py0 + 2) / ATLAS_H;
    const vBot = 1 - (py1 - 2) / ATLAS_H;

    const raw = new T.PlaneGeometry(w, h);
    const g = raw.toNonIndexed();
    raw.dispose();
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, u < 0.5 ? u0 : u1, v < 0.5 ? vBot : vTop);
    }
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    atlasParts.push(g);
  }

  // Local-frame transform helper for props oriented by yaw around (ox, oy, oz)
  // Local +Z maps to (sin(yaw), 0, cos(yaw)), local +X maps to (cos(yaw), 0, -sin(yaw))
  function makeFrame(ox, oy, oz, yaw) {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const pt = (lx, ly, lz) => [ox + lx * c + lz * s, oy + ly, oz - lx * s + lz * c];
    return {
      pt,
      box(list, w, h, d, lx, ly, lz, hex, rx = 0, lry = 0, rz = 0) {
        const [wx, wy, wz] = pt(lx, ly, lz);
        addBox(list, w, h, d, wx, wy, wz, hex, rx, yaw + lry, rz);
      },
      cyl(list, rt, rb, h, seg, lx, ly, lz, hex, rx = 0, lry = 0, rz = 0) {
        const [wx, wy, wz] = pt(lx, ly, lz);
        addCyl(list, rt, rb, h, seg, wx, wy, wz, hex, rx, yaw + lry, rz);
      },
      sphere(list, r, ws, hs, lx, ly, lz, hex, sx = 1, sy = 1, sz = 1) {
        const [wx, wy, wz] = pt(lx, ly, lz);
        addSphere(list, r, ws, hs, wx, wy, wz, hex, sx, sy, sz);
      },
      torus(list, R, tube, rSeg, tSeg, lx, ly, lz, hex, rx = 0, lry = 0, rz = 0) {
        const [wx, wy, wz] = pt(lx, ly, lz);
        addTorus(list, R, tube, rSeg, tSeg, wx, wy, wz, hex, rx, yaw + lry, rz);
      },
      quad(w, h, lx, ly, lz, lry, rectKey, rx = 0) {
        const [wx, wy, wz] = pt(lx, ly, lz);
        addAtlasQuad(w, h, wx, wy, wz, yaw + lry, rectKey, rx);
      },
      extrude(list, pts2d, depth, lx, ly, lz, hex, lry = 0) {
        const shape = new T.Shape(pts2d.map(([u, v]) => new T.Vector2(u, v)));
        const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
        g.translate(0, 0, -depth / 2);
        const totalRy = yaw + lry;
        if (totalRy) g.rotateY(totalRy);
        const [wx, wy, wz] = pt(lx, ly, lz);
        g.translate(wx, wy, wz);
        pushColored(list, g, hex);
      },
    };
  }

  // Helper to build a wall-aligned local frame from an OSM edge (a -> b) with outward normal (nx, nz)
  // Local +X runs along the edge (a -> b), local +Z points outward along (nx, nz)
  function makeWallFrame(a, b, nx, nz, yBase) {
    const mx = (a[0] + b[0]) * 0.5;
    const mz = (a[1] + b[1]) * 0.5;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const span = Math.hypot(dx, dz) || 1;
    const tx = dx / span;
    const tz = dz / span;
    // Choose yaw such that local +Z = (sin(yaw), cos(yaw)) === (nx, nz)
    const yaw = Math.atan2(nx, nz);
    return { frame: makeFrame(mx, yBase, mz, yaw), span, mx, mz, tx, tz, yaw };
  }

  // =========================================================================
  // 1) PURDUE BLUE-LIGHT EMERGENCY PHONE TOWERS (16 towers)
  // =========================================================================
  function buildBlueLightTower(x, z, yaw) {
    if (inBldg(x, z)) return;
    const y0 = gAt(x, z);
    siteAnchors.push([x, z]);
    const f = makeFrame(x, y0, z, yaw);

    // Concrete plinth (0.55m x 0.08m x 0.55m, embedded 0.06m into ground)
    f.box(opaqueParts, 0.55, 0.14, 0.55, 0, 0.01, 0, C_CONCRETE);
    // Dark bronze base shoe flange
    f.box(opaqueParts, 0.28, 0.05, 0.22, 0, 0.105, 0, C_BRONZE_TRIM);
    // Tall slim dark-bronze rectangular post (0.22m x 2.65m x 0.16m)
    f.box(opaqueParts, 0.22, 2.65, 0.16, 0, 0.08 + 1.325, 0, C_BRONZE);
    // Subtle vertical edge trim / top collar cap
    f.box(opaqueParts, 0.26, 0.07, 0.20, 0, 2.765, 0, C_BRONZE_TRIM);
    f.box(opaqueParts, 0.23, 0.03, 0.17, 0, 2.815, 0, C_STEEL_MID);

    // Vertical orange-gold EMERGENCY lettering + call box on front (+Z) & back (-Z)
    f.quad(0.20, 1.98, 0, 1.54, 0.082, 0, 'emergency');
    f.quad(0.20, 1.98, 0, 1.54, -0.082, Math.PI, 'emergency');

    // Glowing bright cobalt-blue dome beacon on top (#1e78ff emissive)
    f.cyl(opaqueParts, 0.095, 0.105, 0.05, 8, 0, 2.85, 0, C_STEEL_DARK);
    f.cyl(emissiveParts, 0.092, 0.092, 0.12, 10, 0, 2.935, 0, E_BEACON_BLUE);
    f.sphere(emissiveParts, 0.094, 10, 6, 0, 2.995, 0, E_BEACON_CORE, 1, 0.95, 1);

    // Slender curved gooseneck pipe arm holding white security camera dome beside top
    f.box(opaqueParts, 0.05, 0.10, 0.06, 0.125, 2.52, 0, C_STEEL_DARK); // side bracket
    f.cyl(opaqueParts, 0.018, 0.018, 0.22, 6, 0.18, 2.58, 0, C_STEEL_MID, 0, 0, -0.95); // out-up leg
    f.cyl(opaqueParts, 0.018, 0.018, 0.42, 6, 0.26, 2.84, 0, C_STEEL_MID, 0, 0, -0.08); // vertical rise
    f.cyl(opaqueParts, 0.018, 0.018, 0.18, 6, 0.34, 3.04, 0, C_STEEL_MID, 0, 0, -Math.PI / 2); // top bridge
    f.cyl(opaqueParts, 0.018, 0.018, 0.10, 6, 0.42, 2.99, 0, C_STEEL_MID); // drop stem
    // White security camera housing + tinted lower mini-dome
    f.cyl(opaqueParts, 0.064, 0.068, 0.075, 8, 0.42, 2.91, 0, C_VAN_WHITE_TOP);
    f.sphere(opaqueParts, 0.054, 8, 5, 0.42, 2.865, 0, C_GLASS_DARK, 1, 0.85, 1);
  }

  for (const t of BLUE_LIGHT_TOWERS) {
    buildBlueLightTower(t.x, t.z, t.yaw);
  }

  // =========================================================================
  // 2) INTERACTABLE CARVED LIMESTONE INFORMATION BACKLIT CAMPUS MAP KIOSKS (7)
  // =========================================================================
  const infoKiosks = [];

  function buildInfoKiosk(spec) {
    const { name, x, z, yaw } = spec;
    if (inBldg(x, z)) return;
    const y0 = gAt(x, z);
    siteAnchors.push([x, z]);
    infoKiosks.push({ name, x, z });
    const f = makeFrame(x, y0, z, yaw);

    // Concrete foundation pad extending below ground for slope immunity
    f.box(opaqueParts, 3.10, 0.14, 0.92, -0.26, 0.01, 0, C_CONCRETE_DARK);

    // Vertical rectangular Indiana-limestone monolith (0.68m W x 2.05m H x 0.36m D)
    const mx = -0.82;
    f.box(opaqueParts, 0.74, 0.16, 0.42, mx, 0.12, 0, C_LIMESTONE_SHADE); // base plinth
    f.box(opaqueParts, 0.68, 1.84, 0.36, mx, 1.12, 0, C_LIMESTONE); // monolith shaft
    f.box(opaqueParts, 0.75, 0.09, 0.43, mx, 2.085, 0, C_LIMESTONE_LIGHT); // capstone
    // Vertical carved INFORMATION lettering on front (+Z) & back (-Z)
    f.quad(0.58, 1.72, mx, 1.12, 0.182, 0, 'information');
    f.quad(0.58, 1.72, mx, 1.12, -0.182, Math.PI, 'information');

    // Attached side backlit campus map lightbox (1.55m W x 1.05m H) + 0.55m dark plinth
    const bx = 0.29;
    f.box(opaqueParts, 1.56, 0.56, 0.28, bx, 0.30, 0, C_GRANITE_DARK); // dark base plinth
    f.box(opaqueParts, 1.62, 1.12, 0.22, bx, 1.13, 0, C_STEEL_DARK); // lightbox outer cabinet
    f.box(opaqueParts, 1.66, 0.05, 0.26, bx, 1.71, 0, C_ALUMINUM); // brushed top drip cap
    // Subtle warm-white illuminated backlight trim behind the campus map panes
    f.box(emissiveParts, 1.54, 1.04, 0.226, bx, 1.13, 0, E_MAP_RIM);
    // Crisp backlit Purdue Campus Map graphic on both front & back faces
    f.quad(1.50, 1.00, bx, 1.13, 0.116, 0, 'campusMap');
    f.quad(1.50, 1.00, bx, 1.13, -0.116, Math.PI, 'campusMap');

    // Compact limestone planter box with low shrubs next to monolith
    const px = -1.56;
    f.box(opaqueParts, 0.74, 0.44, 0.58, px, 0.26, 0, C_LIMESTONE);
    f.box(opaqueParts, 0.80, 0.07, 0.64, px, 0.50, 0, C_LIMESTONE_LIGHT);
    f.box(opaqueParts, 0.64, 0.06, 0.48, px, 0.50, 0, C_MULCH);
    // Low evergreen shrubs clustered in planter
    f.sphere(opaqueParts, 0.20, 7, 6, px - 0.16, 0.64, 0.05, C_SHRUB_A, 1.15, 0.85, 1.0);
    f.sphere(opaqueParts, 0.22, 7, 6, px + 0.14, 0.66, -0.04, C_SHRUB_B, 1.1, 0.9, 1.05);
    f.sphere(opaqueParts, 0.16, 7, 6, px + 0.02, 0.72, 0.08, C_SHRUB_C, 1.05, 0.8, 0.95);
    f.sphere(opaqueParts, 0.15, 7, 6, px - 0.18, 0.62, -0.10, C_SHRUB_C, 1.0, 0.75, 1.0);
  }

  for (const k of INFO_KIOSK_SPECS) {
    buildInfoKiosk(k);
  }

  // =========================================================================
  // 3) TURQUOISE VEO SIT-DOWN E-BIKES + U-LOOP STEEL BIKE RACKS (6 clusters)
  // =========================================================================
  function buildULoopRack(cx, cz, yaw, hoops) {
    const y0 = gAt(cx, cz);
    const f = makeFrame(cx, y0, cz, yaw);
    const spacing = 0.74;
    const totalLen = (hoops - 1) * spacing + 0.45;
    // Steel ground mounting rail
    f.box(opaqueParts, totalLen, 0.04, 0.12, 0, 0.01, 0, C_STEEL_DARK);
    for (let i = 0; i < hoops; i++) {
      const hx = (i - (hoops - 1) / 2) * spacing;
      // Inverted-U steel hoop (oriented across Z so bikes park parallel to Z)
      f.cyl(opaqueParts, 0.022, 0.022, 0.74, 6, hx, 0.37, -0.26, C_STEEL_DARK);
      f.cyl(opaqueParts, 0.022, 0.022, 0.74, 6, hx, 0.37, 0.26, C_STEEL_DARK);
      f.cyl(opaqueParts, 0.022, 0.022, 0.54, 6, hx, 0.74, 0, C_STEEL_DARK, Math.PI / 2, 0, 0);
    }
  }

  function buildVeoScooter(x, z, yaw) {
    const y0 = gAt(x, z);
    const f = makeFrame(x, y0, z, yaw);
    // Local +Z is forward (front wheel at z = +0.48, rear wheel at z = -0.46)

    // Front & rear tires (radius 0.21m) + turquoise rim rings + dark hubs
    for (const wz of [0.48, -0.46]) {
      f.torus(opaqueParts, 0.18, 0.042, 5, 10, 0, 0.22, wz, C_TIRE_BLACK, 0, Math.PI / 2, 0);
      f.torus(opaqueParts, 0.135, 0.016, 5, 10, 0, 0.22, wz, C_VEO_TEAL, 0, Math.PI / 2, 0);
      f.cyl(opaqueParts, 0.045, 0.045, 0.09, 6, 0, 0.22, wz, C_STEEL_DARK, 0, 0, Math.PI / 2);
    }

    // Matte turquoise step-through frame & floorboard rails
    f.box(opaqueParts, 0.22, 0.06, 0.64, 0, 0.21, 0.02, C_VEO_TEAL_DARK); // lower chassis tray
    f.box(opaqueParts, 0.24, 0.025, 0.54, 0, 0.248, 0.02, C_SEAT_BLACK); // dark rubber foot deck
    // Diagonal turquoise downtube & rear stays
    f.cyl(opaqueParts, 0.028, 0.028, 0.44, 6, 0, 0.40, 0.34, C_VEO_TEAL, -0.46, 0, 0);
    f.cyl(opaqueParts, 0.022, 0.022, 0.42, 5, -0.075, 0.32, -0.34, C_VEO_TEAL, 0.55, 0, 0);
    f.cyl(opaqueParts, 0.022, 0.022, 0.42, 5, 0.075, 0.32, -0.34, C_VEO_TEAL, 0.55, 0, 0);
    // Front turquoise fork legs + fender
    f.cyl(opaqueParts, 0.018, 0.018, 0.38, 5, -0.065, 0.38, 0.44, C_VEO_TEAL, -0.22, 0, 0);
    f.cyl(opaqueParts, 0.018, 0.018, 0.38, 5, 0.065, 0.38, 0.44, C_VEO_TEAL, -0.22, 0, 0);
    f.box(opaqueParts, 0.11, 0.03, 0.24, 0, 0.44, 0.48, C_SEAT_BLACK, 0.18, 0, 0); // front mudguard
    f.box(opaqueParts, 0.11, 0.03, 0.24, 0, 0.44, -0.46, C_SEAT_BLACK, -0.22, 0, 0); // rear mudguard

    // Seat support post + wide cushioned black moped-style seat
    f.cyl(opaqueParts, 0.026, 0.030, 0.42, 6, 0, 0.44, -0.18, C_VEO_TEAL, -0.16, 0, 0);
    f.box(opaqueParts, 0.23, 0.11, 0.46, 0, 0.69, -0.22, C_SEAT_BLACK);
    // Rear black swappable battery pack under seat + glowing red rear reflector
    f.box(opaqueParts, 0.16, 0.24, 0.20, 0, 0.50, -0.30, C_STEEL_DARK);
    f.box(emissiveParts, 0.09, 0.045, 0.02, 0, 0.62, -0.465, E_RED_LIGHT);

    // Steering column, handlebars, grips & white LED headlight
    f.cyl(opaqueParts, 0.020, 0.024, 0.52, 6, 0, 0.74, 0.36, C_VEO_TEAL, -0.20, 0, 0);
    f.cyl(opaqueParts, 0.016, 0.016, 0.54, 6, 0, 0.99, 0.31, C_SEAT_BLACK, 0, 0, Math.PI / 2);
    f.box(opaqueParts, 0.09, 0.06, 0.05, 0, 0.93, 0.37, C_STEEL_DARK); // headlight housing
    f.box(emissiveParts, 0.065, 0.04, 0.015, 0, 0.93, 0.398, E_HEADLIGHT); // LED lens
    // Kickstand
    f.cyl(opaqueParts, 0.010, 0.010, 0.26, 5, -0.13, 0.11, -0.08, C_STEEL_DARK, 0, 0, 0.42);
  }

  for (let ci = 0; ci < VEO_CLUSTERS.length; ci++) {
    const cl = VEO_CLUSTERS[ci];
    if (inBldg(cl.x, cl.z)) continue;
    siteAnchors.push([cl.x, cl.z]);
    const c = Math.cos(cl.yaw);
    const s = Math.sin(cl.yaw);
    // Place U-loop rack slightly behind the Veo lineup (local z = -0.95)
    buildULoopRack(cl.x - 0.95 * s, cl.z - 0.95 * c, cl.yaw, Math.max(4, cl.count));
    // Place tidy row of 3-5 Veos along local X with slight realistic parking angle jitter
    const step = 0.72;
    for (let i = 0; i < cl.count; i++) {
      const lx = (i - (cl.count - 1) / 2) * step;
      const seed = Math.sin((ci + 1) * 19.7 + i * 7.3);
      const lz = 0.15 + seed * 0.08;
      const vx = cl.x + lx * c + lz * s;
      const vz = cl.z - lx * s + lz * c;
      if (!inBldg(vx, vz)) {
        buildVeoScooter(vx, vz, cl.yaw + seed * 0.14);
      }
    }
  }

  // =========================================================================
  // 4) WHITE PURDUE GROUNDS MINI KEI UTILITY VAN (Brown/Wetherill courtyard)
  // =========================================================================
  function buildKeiVan(spec) {
    const { x, z, yaw } = spec;
    if (inBldg(x, z)) return;
    const y0 = gAt(x, z);
    siteAnchors.push([x, z]);
    const f = makeFrame(x, y0, z, yaw);
    // 1.45m W x 3.25m L x 1.82m H; local +Z is front nose

    // 4 compact Japanese kei tires (r = 0.27m) + silver hubs
    for (const [wx, wz] of [[-0.66, 1.02], [0.66, 1.02], [-0.66, -1.00], [0.66, -1.00]]) {
      f.cyl(opaqueParts, 0.27, 0.27, 0.15, 12, wx, 0.27, wz, C_TIRE_BLACK, 0, 0, Math.PI / 2);
      f.cyl(opaqueParts, 0.15, 0.15, 0.16, 10, wx, 0.27, wz, C_ALUMINUM, 0, 0, Math.PI / 2);
    }

    // Dark undercarriage chassis + front & rear molded bumpers
    f.box(opaqueParts, 1.36, 0.18, 3.04, 0, 0.34, 0, C_STEEL_DARK);
    f.box(opaqueParts, 1.47, 0.22, 0.15, 0, 0.37, 1.56, C_STEEL_DARK); // front bumper
    f.box(opaqueParts, 1.47, 0.21, 0.14, 0, 0.37, -1.56, C_STEEL_DARK); // rear bumper

    // Lower boxy white cab-over body (1.45m W x 0.72m H x 3.12m L)
    f.box(opaqueParts, 1.45, 0.70, 3.12, 0, 0.74, 0, C_VAN_WHITE);
    // Upper greenhouse / cargo shell (1.39m W x 0.68m H x 2.94m L)
    f.box(opaqueParts, 1.39, 0.66, 2.90, 0, 1.41, -0.06, C_VAN_WHITE_TOP);
    // Slightly sloped blunt nose hood cap
    f.box(opaqueParts, 1.41, 0.18, 0.24, 0, 1.08, 1.44, C_VAN_WHITE, 0.35, 0, 0);
    // Roof crown cap + silver drip rails (top reaches 1.82m)
    f.box(opaqueParts, 1.30, 0.08, 2.74, 0, 1.78, -0.06, C_VAN_WHITE_TOP);
    f.box(opaqueParts, 0.03, 0.03, 2.78, -0.69, 1.73, -0.06, C_ALUMINUM);
    f.box(opaqueParts, 0.03, 0.03, 2.78, 0.69, 1.73, -0.06, C_ALUMINUM);

    // Black tinted windshield (gently raked) + side cab windows + rear tailgate window
    f.box(opaqueParts, 1.24, 0.56, 0.05, 0, 1.42, 1.41, C_GLASS_DARK, -0.22, 0, 0);
    for (const sx of [-0.70, 0.70]) {
      f.box(opaqueParts, 0.03, 0.48, 0.74, sx, 1.42, 0.88, C_GLASS_DARK); // front cab door glass
      f.box(opaqueParts, 0.03, 0.46, 0.82, sx, 1.42, -0.06, C_GLASS_DARK); // sliding door glass
      f.box(opaqueParts, 0.03, 0.46, 0.70, sx, 1.42, -0.96, C_GLASS_DARK); // rear quarter glass
      f.box(opaqueParts, 0.03, 0.04, 0.13, sx, 0.94, 0.58, C_STEEL_DARK); // door handle
      f.box(opaqueParts, 0.03, 0.04, 0.13, sx, 0.94, 0.28, C_STEEL_DARK); // slider handle
      // Compact side wing mirror
      f.box(opaqueParts, 0.12, 0.16, 0.06, sx + (sx > 0 ? 0.09 : -0.09), 1.24, 1.20, C_STEEL_DARK);
    }
    f.box(opaqueParts, 1.16, 0.48, 0.04, 0, 1.42, -1.51, C_GLASS_DARK); // rear glass

    // Subtle grille, twin round headlights & rear vertical taillights
    f.box(opaqueParts, 0.68, 0.17, 0.05, 0, 0.74, 1.565, C_STEEL_DARK);
    f.box(opaqueParts, 0.62, 0.025, 0.06, 0, 0.78, 1.57, C_ALUMINUM);
    f.box(opaqueParts, 0.62, 0.025, 0.06, 0, 0.70, 1.57, C_ALUMINUM);
    for (const hx of [-0.50, 0.50]) {
      f.cyl(opaqueParts, 0.11, 0.11, 0.04, 10, hx, 0.76, 1.56, C_ALUMINUM, Math.PI / 2, 0, 0);
      f.cyl(emissiveParts, 0.088, 0.088, 0.03, 10, hx, 0.76, 1.578, E_HEADLIGHT, Math.PI / 2, 0, 0);
      f.box(emissiveParts, 0.11, 0.24, 0.03, hx * 1.14, 0.76, -1.565, E_RED_LIGHT); // taillights
    }

    // PURDUE GROUNDS door decals on both sides via shared atlas Tile G
    f.quad(0.56, 0.50, 0.73, 0.78, 0.78, Math.PI / 2, 'groundsDecal');
    f.quad(0.56, 0.50, -0.73, 0.78, 0.78, -Math.PI / 2, 'groundsDecal');
  }

  buildKeiVan(KEI_VAN_SPEC);

  // =========================================================================
  // 5A) HALL OF DATA SCIENCE & AI (117146492):
  //     Twin Greek-Key Limestone Gateway Pillars + Portal Frieze Sign
  // =========================================================================
  function buildDsaiLandmarks() {
    for (const p of DSAI_PILLARS) {
      if (inBldg(p.x, p.z)) continue;
      const y0 = gAt(p.x, p.z);
      siteAnchors.push([p.x, p.z]);
      const f = makeFrame(p.x, y0, p.z, p.yaw);

      // Stepped Indiana-limestone base plinth (embedded 0.15m below ground)
      f.box(opaqueParts, 1.24, 0.34, 1.24, 0, 0.04, 0, C_LIMESTONE_SHADE);
      f.box(opaqueParts, 1.10, 0.18, 1.10, 0, 0.30, 0, C_LIMESTONE);
      // Main square shaft (0.95m W x 2.08m H x 0.95m D)
      f.box(opaqueParts, 0.95, 2.08, 0.95, 0, 1.43, 0, C_LIMESTONE);
      // Subtle recessed ashlar vertical corner ribs
      f.box(opaqueParts, 0.99, 0.08, 0.99, 0, 2.04, 0, C_LIMESTONE_LIGHT);
      // Carved Greek-key frieze band wrapped cleanly around all 4 faces (y = 2.08..2.46)
      f.quad(0.96, 0.36, 0, 2.27, 0.482, 0, 'greekKey');
      f.quad(0.96, 0.36, 0, 2.27, -0.482, Math.PI, 'greekKey');
      f.quad(0.96, 0.36, 0.482, 2.27, 0, Math.PI / 2, 'greekKey');
      f.quad(0.96, 0.36, -0.482, 2.27, 0, -Math.PI / 2, 'greekKey');
      // Projecting stepped cornice cap reaching 2.85m
      f.box(opaqueParts, 1.12, 0.14, 1.12, 0, 2.54, 0, C_LIMESTONE_LIGHT);
      f.box(opaqueParts, 1.18, 0.14, 1.18, 0, 2.68, 0, C_LIMESTONE_LIGHT);
      f.box(opaqueParts, 0.96, 0.10, 0.96, 0, 2.80, 0, C_LIMESTONE_SHADE);
      // Dark-bronze lantern pedestal + glowing warm globe finial
      f.cyl(opaqueParts, 0.12, 0.16, 0.14, 10, 0, 2.92, 0, C_BRONZE);
      f.sphere(emissiveParts, 0.24, 12, 10, 0, 3.20, 0, E_WARM_GLOBE);
      f.cyl(opaqueParts, 0.02, 0.09, 0.10, 8, 0, 3.47, 0, C_BRONZE);
    }

    // HALL OF DATA SCIENCE carved limestone frieze sign over SE entrance portal (e08)
    const { a, b, nx, nz } = DSAI_PORTAL_EDGE;
    const mx = (a[0] + b[0]) * 0.5;
    const mz = (a[1] + b[1]) * 0.5;
    const y0 = gAt(mx + nx * 0.5, mz + nz * 0.5);
    siteAnchors.push([mx, mz]);
    const { frame: wf, span } = makeWallFrame(a, b, nx, nz, y0);
    const pw = Math.min(7.2, span - 0.5);

    // Paired limestone portal piers + entablature lintel
    wf.box(opaqueParts, 0.68, 4.45, 0.46, -pw * 0.46, 2.15, 0.22, C_LIMESTONE);
    wf.box(opaqueParts, 0.68, 4.45, 0.46, pw * 0.46, 2.15, 0.22, C_LIMESTONE);
    wf.box(opaqueParts, pw + 0.44, 1.05, 0.56, 0, 4.65, 0.26, C_LIMESTONE_LIGHT);
    wf.box(opaqueParts, pw + 0.64, 0.18, 0.68, 0, 5.26, 0.30, C_LIMESTONE_SHADE);
    // Warm recessed doorway transom glow + dark mullions
    wf.box(emissiveParts, pw * 0.78, 3.75, 0.08, 0, 1.95, 0.07, E_WARM_WIN);
    for (const dx of [-1.8, -0.6, 0.6, 1.8]) {
      wf.box(opaqueParts, 0.08, 3.85, 0.14, dx, 1.95, 0.12, C_BRONZE);
    }
    wf.box(opaqueParts, pw * 0.80, 0.12, 0.16, 0, 2.65, 0.13, C_BRONZE);
    // HALL OF DATA SCIENCE limestone frieze sign mounted proud on entablature
    wf.quad(pw * 0.86, 0.84, 0, 4.66, 0.555, 0, 'dsaiFrieze');
  }

  buildDsaiLandmarks();

  // =========================================================================
  // 5B) HEINE PHARMACY BUILDING (117146482):
  //     4 Glowing Rounded Limestone Arches + 6 Tall Slot Windows + 4 Benches
  // =========================================================================
  function buildHeinePharmacy() {
    const bRec = world?.buildings?.find(b => b.id === 117146482);
    const { a, b, nx, nz } = HEINE_MAIN_EDGE;
    const mx = (a[0] + b[0]) * 0.5;
    const mz = (a[1] + b[1]) * 0.5;
    const yBase = bRec ? bRec.y : gAt(mx + nx * 1.0, mz + nz * 1.0);
    const topH = bRec ? Math.max(18.0, bRec.top - yBase) : HEINE_MAIN_EDGE.height;
    siteAnchors.push([mx, mz]);

    const { frame: wf, span, tx, tz } = makeWallFrame(a, b, nx, nz, yBase);

    // 1) Ground-level 4 warm glowing rounded limestone entrance arches (h = 4.6m)
    const archCount = 4;
    const archSpan = 5.4; // center-to-center spacing
    const arcadeW = archCount * archSpan + 1.2;
    const archClearW = 3.55;
    const springY = 2.85;
    const archR = archClearW * 0.5; // peak at 2.85 + 1.775 = 4.625m

    // Continuous limestone belt cornice above the 4 ground arches
    wf.box(opaqueParts, arcadeW + 0.6, 0.58, 0.72, 0, 5.10, 0.34, C_LIMESTONE_LIGHT);

    for (let i = 0; i <= archCount; i++) {
      const px = (i - archCount / 2) * archSpan;
      // Solid limestone pier flanking each rounded arch
      wf.box(opaqueParts, archSpan - archClearW + 0.14, 5.10, 0.66, px, 2.40, 0.31, C_LIMESTONE);
      wf.box(opaqueParts, archSpan - archClearW + 0.30, 0.42, 0.74, px, 0.06, 0.34, C_LIMESTONE_SHADE);
    }

    // Build semicircular spandrel surround + warm glowing interior glass for each of the 4 arches
    const archSegs = 10;
    for (let i = 0; i < archCount; i++) {
      const cx = (i - (archCount - 1) / 2) * archSpan;
      // Left & right carved spandrel corner blocks filling above the arch curve up to y=4.85
      const spPts = [];
      spPts.push([-archR, springY]);
      for (let s = 0; s <= archSegs; s++) {
        const ang = Math.PI - (Math.PI * s) / archSegs;
        spPts.push([Math.cos(ang) * archR, springY + Math.sin(ang) * archR]);
      }
      spPts.push([archR, 4.86]);
      spPts.push([-archR, 4.86]);
      wf.extrude(opaqueParts, spPts, 0.62, cx, 0, 0.31, C_LIMESTONE);

      // Subtle protruding limestone keystone at top of arch
      wf.box(opaqueParts, 0.44, 0.46, 0.70, cx, springY + archR + 0.08, 0.34, C_LIMESTONE_LIGHT);

      // Warm glowing interior arch backdrop (rectangle + semicircular lunette)
      wf.box(emissiveParts, archClearW + 0.04, springY + 0.25, 0.08, cx, (springY - 0.15) * 0.5, 0.07, E_WARM_ARCH);
      const lunPts = [];
      for (let s = 0; s <= archSegs; s++) {
        const ang = (Math.PI * s) / archSegs;
        lunPts.push([Math.cos(ang) * (archR + 0.02), Math.sin(ang) * (archR + 0.02)]);
      }
      wf.extrude(emissiveParts, lunPts, 0.08, cx, springY, 0.07, E_WARM_ARCH);

      // Dark bronze architectural storefront mullions inside the glowing arch
      wf.box(opaqueParts, 0.08, springY + archR - 0.1, 0.14, cx, (springY + archR) * 0.5, 0.14, C_STEEL_DARK);
      wf.box(opaqueParts, 0.07, springY + 0.7, 0.14, cx - archR * 0.48, (springY + 0.7) * 0.5, 0.14, C_STEEL_DARK);
      wf.box(opaqueParts, 0.07, springY + 0.7, 0.14, cx + archR * 0.48, (springY + 0.7) * 0.5, 0.14, C_STEEL_DARK);
      wf.box(opaqueParts, archClearW, 0.10, 0.15, cx, springY, 0.14, C_STEEL_DARK);
    }

    // 2) 6 tall narrow vertical dark slot windows flanked by 7 pale-limestone pilasters up to parapet
    const slotCount = 6;
    const slotSpacing = 3.85;
    const upperBot = 5.38;
    const upperTop = Math.max(upperBot + 10.0, topH - 0.45);
    const upperH = upperTop - upperBot;
    const upperMidY = (upperBot + upperTop) * 0.5;

    for (let i = 0; i <= slotCount; i++) {
      const px = (i - slotCount / 2) * slotSpacing;
      // Vertical pale-limestone pilaster rising full height to parapet
      wf.box(opaqueParts, 0.76, upperH, 0.44, px, upperMidY, 0.22, C_LIMESTONE_LIGHT);
      wf.box(opaqueParts, 0.88, 0.46, 0.54, px, upperTop + 0.16, 0.26, C_LIMESTONE);
    }

    // Parapet crown band tying the 7 pilasters together
    wf.box(opaqueParts, slotCount * slotSpacing + 1.2, 0.52, 0.56, 0, upperTop + 0.18, 0.26, C_LIMESTONE_LIGHT);

    for (let i = 0; i < slotCount; i++) {
      const sx = (i - (slotCount - 1) / 2) * slotSpacing;
      // Recessed tall narrow dark vertical slot window
      wf.box(opaqueParts, 1.18, upperH - 0.35, 0.10, sx, upperMidY, 0.08, C_GLASS_DARK);
      // Vertical steel center fin + floor spandrel bands
      wf.box(opaqueParts, 0.08, upperH - 0.35, 0.14, sx, upperMidY, 0.12, C_STEEL_DARK);
      for (let fy = upperBot + 3.4; fy < upperTop - 1.2; fy += 3.4) {
        wf.box(opaqueParts, 1.26, 0.28, 0.18, sx, fy, 0.14, C_LIMESTONE_SHADE);
      }
      // Subtle warm evening office glow accents on alternating floor panes
      wf.box(emissiveParts, 0.96, 1.25, 0.04, sx, upperBot + 1.7 + (i % 2) * 3.4, 0.125, E_WARM_WIN);
    }

    // 3) 4 concrete slab plaza benches in front of the arches (4.2m out from e09)
    const benchTs = [0.22, 0.40, 0.60, 0.78];
    const benchYaw = Math.atan2(nx, nz);
    for (const t of benchTs) {
      const bx = a[0] + (b[0] - a[0]) * t + nx * 4.2;
      const bz = a[1] + (b[1] - a[1]) * t + nz * 4.2;
      if (inBldg(bx, bz)) continue;
      const by = gAt(bx, bz);
      const bf = makeFrame(bx, by, bz, benchYaw);
      // Modernist architectural concrete slab seat + recessed plinth legs
      bf.box(opaqueParts, 2.24, 0.12, 0.56, 0, 0.44, 0, C_CONCRETE);
      bf.box(opaqueParts, 0.34, 0.44, 0.42, -0.76, 0.18, 0, C_CONCRETE_DARK);
      bf.box(opaqueParts, 0.34, 0.44, 0.42, 0.76, 0.18, 0, C_CONCRETE_DARK);
    }
    void span; void tx; void tz;
  }

  buildHeinePharmacy();

  // =========================================================================
  // 5C) UNIVERSITY LUTHERAN CHURCH & `fuël` COFFEE SHOP (301932784)
  //     3 stepped dark-red brick bays along Northwestern Ave + sunshades + signs
  // =========================================================================
  function buildUniversityLutheran() {
    for (const bay of LUTHERAN_BAYS) {
      const { a, b, nx, nz, sign } = bay;
      const mx = (a[0] + b[0]) * 0.5;
      const mz = (a[1] + b[1]) * 0.5;
      const y0 = gAt(mx + nx * 0.6, mz + nz * 0.6);
      siteAnchors.push([mx, mz]);
      const { frame: wf, span } = makeWallFrame(a, b, nx, nz, y0);
      const bw = span - 0.25;

      // Dark-red brick facade accent bay cladding (rising 8.6m, proud +0.10m)
      wf.box(opaqueParts, 0.62, 8.60, 0.34, -bw * 0.45, 4.15, 0.16, C_BRICK_DARK);
      wf.box(opaqueParts, 0.62, 8.60, 0.34, bw * 0.45, 4.15, 0.16, C_BRICK_DARK);
      wf.box(opaqueParts, bw, 1.35, 0.32, 0, 4.42, 0.15, C_BRICK_DARK); // mid spandrel
      wf.box(opaqueParts, bw + 0.18, 0.62, 0.40, 0, 8.35, 0.18, C_LIMESTONE_SHADE); // coping band
      wf.box(opaqueParts, bw, 0.58, 0.32, 0, 0.15, 0.15, C_BRICK_BASE); // base sill

      // Recessed warm-lit ground & 2nd-floor window bays
      const winW = bw - 1.25;
      wf.box(emissiveParts, winW, 2.75, 0.08, 0, 1.85, 0.09, E_WARM_WIN);
      wf.box(emissiveParts, winW, 2.35, 0.08, 0, 6.42, 0.09, E_WARM_WIN);
      // Crisp dark storefront & upper window mullions
      for (const frac of [-0.48, -0.16, 0.16, 0.48]) {
        wf.box(opaqueParts, 0.07, 2.85, 0.14, winW * frac, 1.85, 0.13, C_STEEL_DARK);
        wf.box(opaqueParts, 0.07, 2.42, 0.14, winW * frac, 6.42, 0.13, C_STEEL_DARK);
      }
      wf.box(opaqueParts, winW + 0.1, 0.09, 0.16, 0, 3.24, 0.14, C_STEEL_DARK);
      wf.box(opaqueParts, winW + 0.1, 0.09, 0.16, 0, 5.24, 0.14, C_STEEL_DARK);
      wf.box(opaqueParts, winW + 0.1, 0.09, 0.16, 0, 7.60, 0.14, C_STEEL_DARK);

      // Silver cantilevered metal sunshade canopy + diagonal tension rods
      wf.box(opaqueParts, winW + 0.65, 0.14, 1.18, 0, 3.48, 0.68, C_ALUMINUM);
      wf.box(opaqueParts, winW + 0.58, 0.06, 1.10, 0, 3.40, 0.66, C_STEEL_MID);
      for (const rx of [-winW * 0.38, winW * 0.38]) {
        wf.cyl(opaqueParts, 0.016, 0.016, 1.38, 6, rx, 3.96, 0.66, C_ALUMINUM, 0.84, 0, 0);
      }

      if (sign === 'lutheran') {
        // UNIVERSITY LUTHERAN wall sign above canopy on Bay 1
        wf.box(opaqueParts, 3.92, 0.94, 0.10, 0, 4.46, 0.34, C_STEEL_DARK);
        wf.quad(3.82, 0.86, 0, 4.46, 0.398, 0, 'lutheranSign');
      } else if (sign === 'fuel') {
        // Vertical white-and-black `fuël` projecting blade banner on Bay 2 corner
        const bx = bw * 0.42;
        wf.box(opaqueParts, 0.08, 0.08, 0.96, bx, 5.38, 0.60, C_STEEL_DARK); // top steel bracket
        wf.box(opaqueParts, 0.08, 0.08, 0.96, bx, 2.98, 0.60, C_STEEL_DARK); // bottom steel bracket
        wf.box(opaqueParts, 0.06, 2.38, 0.78, bx, 4.18, 0.68, C_STEEL_DARK); // banner frame
        // Double-sided blade faces visible from both NW & SE approaches along Northwestern Ave
        wf.quad(0.74, 2.30, bx + 0.036, 4.18, 0.68, Math.PI / 2, 'fuelBanner');
        wf.quad(0.74, 2.30, bx - 0.036, 4.18, 0.68, -Math.PI / 2, 'fuelBanner');
      }
    }
  }

  buildUniversityLutheran();

  // =========================================================================
  // 5D) NEIGHBORING 2-STORY BRICK GABLED-PORCH APARTMENTS (301932783)
  //     Full-length 1st-floor wooden porch deck, baluster railing & 6 white gables
  // =========================================================================
  function buildBrickPorchApartments() {
    const { a, b, nx, nz } = PORCH_APTS_EDGE;
    const mx = (a[0] + b[0]) * 0.5;
    const mz = (a[1] + b[1]) * 0.5;
    siteAnchors.push([mx, mz]);

    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const totalSpan = Math.hypot(dx, dz); // ~54.35m
    const yaw = Math.atan2(nx, nz);

    const bayCount = 6;
    const margin = 1.4;
    const usableSpan = totalSpan - margin * 2; // ~51.55m
    const bayW = usableSpan / bayCount; // ~8.59m per bay
    const porchD = 1.88; // cleanly clear of Northwestern Ave sidewalk

    for (let i = 0; i < bayCount; i++) {
      const tMid = (margin + (i + 0.5) * bayW) / totalSpan;
      const px = a[0] + dx * tMid;
      const pz = a[1] + dz * tMid;
      const y0 = gAt(px + nx * 1.1, pz + nz * 1.1);
      const f = makeFrame(px, y0, pz, yaw);

      const deckY = 0.52;
      const eaveY = deckY + 2.86;

      // Brick foundation apron extending 0.45m below local ground + wooden porch deck
      f.box(opaqueParts, bayW + 0.04, deckY + 0.45, porchD - 0.08, 0, (deckY - 0.45) * 0.5, porchD * 0.5, C_BRICK_BASE);
      f.box(opaqueParts, bayW + 0.06, 0.12, porchD, 0, deckY, porchD * 0.5, C_WOOD_PORCH);

      // Continuous 1st-floor porch soffit & dark shingle awning roof across bay
      f.box(opaqueParts, bayW + 0.06, 0.14, porchD + 0.18, 0, eaveY, porchD * 0.5 + 0.06, C_PORCH_WHITE);
      f.box(opaqueParts, bayW + 0.06, 0.14, porchD + 0.24, 0, eaveY + 0.34, porchD * 0.5, C_SHINGLE_DARK, 0.24, 0, 0);

      // Front vertical baluster railing (leaving a 1.35m centered entry opening with timber steps)
      const railY = deckY + 0.92;
      const stepHalf = 0.68;
      const sideRailW = bayW * 0.5 - stepHalf;
      for (const side of [-1, 1]) {
        const rx = side * (stepHalf + sideRailW * 0.5);
        // Top & bottom crisp white porch rails
        f.box(opaqueParts, sideRailW, 0.07, 0.08, rx, railY, porchD - 0.08, C_PORCH_WHITE);
        f.box(opaqueParts, sideRailW, 0.06, 0.07, rx, deckY + 0.14, porchD - 0.08, C_PORCH_WHITE);
        // Vertical wood balusters every ~0.42m
        const balN = Math.max(3, Math.floor(sideRailW / 0.42));
        for (let bi = 0; bi <= balN; bi++) {
          const bx = side * (stepHalf + (bi / balN) * sideRailW);
          f.box(opaqueParts, 0.045, 0.78, 0.045, bx, deckY + 0.53, porchD - 0.08, C_PORCH_WHITE);
        }
      }

      // 3 timber entry steps down to front walk
      for (let st = 0; st < 3; st++) {
        const sy = deckY - 0.14 * (st + 1);
        const sz = porchD + 0.14 + st * 0.24;
        f.box(opaqueParts, 1.32, 0.12, 0.26, 0, sy, sz, C_WOOD_STEPS);
      }

      // Crisp white porch columns framing the gable pediment & bay divider
      const gableW = 4.35;
      const gableHalf = gableW * 0.5;
      for (const cx of [-gableHalf + 0.18, gableHalf - 0.18, -bayW * 0.49]) {
        f.box(opaqueParts, 0.16, 2.84, 0.16, cx, deckY + 1.42, porchD - 0.10, C_PORCH_WHITE);
        f.box(opaqueParts, 0.22, 0.10, 0.22, cx, deckY + 0.10, porchD - 0.10, C_PORCH_WHITE);
        f.box(opaqueParts, 0.22, 0.10, 0.22, cx, eaveY - 0.08, porchD - 0.10, C_PORCH_WHITE);
      }

      // Crisp white triangular gable porch pediment + sloped shingle roof cap
      const gableRise = 1.32;
      f.extrude(
        opaqueParts,
        [[-gableHalf, 0], [gableHalf, 0], [0, gableRise]],
        0.16,
        0,
        eaveY + 0.06,
        porchD + 0.06,
        C_PORCH_WHITE
      );
      // Sloped dark shingle gable roof planes projecting back to building wall
      const roofHyp = Math.hypot(gableHalf + 0.18, gableRise + 0.06);
      const roofAng = Math.atan2(gableRise, gableHalf);
      f.box(
        opaqueParts,
        roofHyp,
        0.10,
        porchD + 0.36,
        -gableHalf * 0.5,
        eaveY + 0.08 + gableRise * 0.5,
        porchD * 0.5 + 0.04,
        C_SHINGLE_DARK,
        0,
        0,
        roofAng
      );
      f.box(
        opaqueParts,
        roofHyp,
        0.10,
        porchD + 0.36,
        gableHalf * 0.5,
        eaveY + 0.08 + gableRise * 0.5,
        porchD * 0.5 + 0.04,
        C_SHINGLE_DARK,
        0,
        0,
        -roofAng
      );
      // Crisp white rake fascia boards along front edge of the triangular gable
      f.box(
        opaqueParts,
        roofHyp,
        0.12,
        0.08,
        -gableHalf * 0.5,
        eaveY + 0.06 + gableRise * 0.5,
        porchD + 0.18,
        C_PORCH_WHITE,
        0,
        0,
        roofAng
      );
      f.box(
        opaqueParts,
        roofHyp,
        0.12,
        0.08,
        gableHalf * 0.5,
        eaveY + 0.06 + gableRise * 0.5,
        porchD + 0.18,
        C_PORCH_WHITE,
        0,
        0,
        -roofAng
      );
    }
  }

  buildBrickPorchApartments();

  // =========================================================================
  // MERGE INTO STRICTLY 3 DRAW CALLS (opaque + emissive + shared 1024x512 atlas)
  // =========================================================================
  const root = new T.Group();
  root.name = 'campus-real-props';

  const opaqueMat = new T.MeshLambertMaterial({ vertexColors: true });
  const emissiveMat = new T.MeshBasicMaterial({ vertexColors: true, color: 0xffffff });
  const atlasTex = createSharedAtlasTexture();
  const atlasMat = new T.MeshLambertMaterial({
    map: atlasTex,
    emissiveMap: atlasTex,
    emissive: new T.Color('#ffffff'),
    emissiveIntensity: 0.45,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const mergedMeshes = [];

  if (opaqueParts.length) {
    const geo = mergeGeometries(opaqueParts, false);
    opaqueParts.forEach(g => g.dispose());
    if (geo) {
      geo.computeBoundingSphere();
      const mesh = new T.Mesh(geo, opaqueMat);
      mesh.name = 'campus-real-props-opaque';
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      root.add(mesh);
      mergedMeshes.push(mesh);
    }
  }

  if (emissiveParts.length) {
    const geo = mergeGeometries(emissiveParts, false);
    emissiveParts.forEach(g => g.dispose());
    if (geo) {
      geo.computeBoundingSphere();
      const mesh = new T.Mesh(geo, emissiveMat);
      mesh.name = 'campus-real-props-emissive';
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      root.add(mesh);
      mergedMeshes.push(mesh);
    }
  }

  if (atlasParts.length) {
    const geo = mergeGeometries(atlasParts, false);
    atlasParts.forEach(g => g.dispose());
    if (geo) {
      geo.computeBoundingSphere();
      const mesh = new T.Mesh(geo, atlasMat);
      mesh.name = 'campus-real-props-atlas';
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      root.add(mesh);
      mergedMeshes.push(mesh);
    }
  }

  scene.add(root);

  // =========================================================================
  // RUNTIME DISTANCE CULLING, EVENING GLOW, KIOSK INTERACTION & DISPOSAL
  // =========================================================================
  let lastCx = Infinity;
  let lastCz = Infinity;
  let lastTier = -1;
  let lastEv = -1;

  function update(camera, tier = 1, evening = 0.8) {
    const pos = camera?.position || camera;
    const ev = T.MathUtils.clamp(Number.isFinite(evening) ? evening : 0.8, 0, 1);

    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.z)) {
      const moved = Math.abs(pos.x - lastCx) + Math.abs(pos.z - lastCz);
      if (tier !== lastTier || moved >= 6) {
        lastCx = pos.x;
        lastCz = pos.z;
        lastTier = tier;
        // Distance to closest campus prop/landmark anchor:
        // At 210 W Wood St (185, 665), nearest anchor (Hicks 74, 442) is 249.1m away ->
        // hidden on Low (195m), Medium (230m), and High (242m) = 0 draw calls!
        const maxDist = tier === 0 ? 195 : tier === 1 ? 230 : 242;
        const maxDistSq = maxDist * maxDist;
        let visible = false;
        for (let i = 0; i < siteAnchors.length; i++) {
          const dx = siteAnchors[i][0] - pos.x;
          const dz = siteAnchors[i][1] - pos.z;
          if (dx * dx + dz * dz <= maxDistSq) {
            visible = true;
            break;
          }
        }
        root.visible = visible;
      }
    }

    if (root.visible && Math.abs(ev - lastEv) > 0.015) {
      lastEv = ev;
      emissiveMat.color.setScalar(0.84 + 0.16 * ev);
      atlasMat.emissiveIntensity = 0.28 + 0.68 * ev;
    }
  }

  function nearbyInfoKiosk(pos) {
    if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) return null;
    let best = null;
    let bestDist = 4.5;
    for (let i = 0; i < infoKiosks.length; i++) {
      const k = infoKiosks[i];
      const d = Math.hypot(pos.x - k.x, pos.z - k.z);
      if (d < bestDist) {
        bestDist = d;
        best = k;
      }
    }
    return best;
  }

  function dispose() {
    scene.remove(root);
    for (const m of mergedMeshes) {
      m.geometry.dispose();
    }
    opaqueMat.dispose();
    emissiveMat.dispose();
    atlasMat.dispose();
    atlasTex.dispose();
  }

  return { update, nearbyInfoKiosk, infoKiosks, dispose };
}
