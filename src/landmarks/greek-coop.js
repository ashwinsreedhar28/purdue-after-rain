import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Purdue University Greek Life (Fraternities & Sororities) and ALL 12 Cooperative Houses
// Organized into 6 spatial districts with per-district merged geometry batches,
// single-draw-call high-DPI sign atlases, warm dusk porch lanterns, and distance culling
// so central campus viewpoints take zero draw-call or triangle overhead.

// Architectural archetypes:
// - 'colonial'  : Southern / Classical Greek Revival portico (4 tapered ivory columns, pediment, double doors, fanlight)
// - 'georgian'  : Collegiate Georgian brick/limestone portico with balustraded upper balcony & keystone arch
// - 'tudor'     : Steep brick/stone Tudor gable entry pavilion with cream stucco & half-timbering + pointed arch
// - 'craftsman' : Full-width Purdue Cooperative Craftsman front porch with brick piers, timber columns, railing & porch bench

const HOUSES = [
  // === DISTRICT 1: TOWER ACRES (David Ross Rd & Tower Dr) ===
  { id: 220568267, dist: 'tower-acres', kind: 'coop', arch: 'craftsman', face: [1, 0], roofRise: 3.3,
    name: 'Fairway Cooperative', letters: 'FAIRWAY', sub: 'COOPERATIVE HOUSE', addr: '1320 DAVID ROSS RD',
    accent: '#234934', brick: '#8d5d48', trim: '#e2dacb' },
  { id: 301841256, dist: 'tower-acres', kind: 'frat', arch: 'georgian', face: [0, 1], roofRise: 3.6,
    name: 'Theta Chi', letters: 'ΘΧ', sub: 'THETA CHI · ALPHA DELTA', addr: '800 DAVID ROSS RD',
    accent: '#7a1f24', brick: '#874c3e', trim: '#e0d8c8' },
  { id: 301841257, dist: 'tower-acres', kind: 'soror', arch: 'colonial', face: [1, 0], roofRise: 3.8,
    name: 'Alpha Phi', letters: 'ΑΦ', sub: 'ALPHA PHI · GAMMA PI', addr: '801 DAVID ROSS RD',
    accent: '#6b1d2f', brick: '#cfc6b6', trim: '#ebe5d8' },
  { id: 301841330, dist: 'tower-acres', kind: 'soror', arch: 'colonial', face: [0, -1], roofRise: 3.8,
    name: 'Delta Delta Delta', letters: 'ΔΔΔ', sub: 'DELTA DELTA DELTA', addr: '1200 TOWER DR',
    accent: '#1d4368', brick: '#d2cab9', trim: '#ece7dc' },
  { id: 301841328, dist: 'tower-acres', kind: 'frat', arch: 'tudor', face: [0, 1], roofRise: 3.7,
    name: 'Phi Kappa Psi', letters: 'ΦΚΨ', sub: 'PHI KAPPA PSI · IN DELTA', addr: '1307 TOWER DR',
    accent: '#1f4a32', brick: '#7d493c', trim: '#ddd4c2' },
  { id: 301841329, dist: 'tower-acres', kind: 'soror', arch: 'colonial', face: [0, 1], roofRise: 3.5,
    name: 'Alpha Chi Omega', letters: 'ΑΧΩ', sub: 'ALPHA CHI OMEGA · ALPHA BETA', addr: '851 DAVID ROSS RD',
    accent: '#7b222a', brick: '#b6a388', trim: '#e8e2d5' },
  { id: 301841332, dist: 'tower-acres', kind: 'frat', arch: 'georgian', face: [-1, 0], roofRise: 3.6,
    name: 'Zeta Beta Tau', letters: 'ΖΒΤ', sub: 'ZETA BETA TAU · ALPHA ALPHA', addr: '900 DAVID ROSS RD',
    accent: '#1e3e66', brick: '#8d5342', trim: '#dfd7c8' },
  { id: 301841334, dist: 'tower-acres', kind: 'soror', arch: 'georgian', face: [-1, 0], roofRise: 3.6,
    name: 'Phi Sigma Rho', letters: 'ΦΣΡ', sub: 'PHI SIGMA RHO · ALPHA', addr: '1001 DAVID ROSS RD',
    accent: '#6e2138', brick: '#8e5846', trim: '#e4dccd' },
  { id: 301841331, dist: 'tower-acres', kind: 'coop', arch: 'craftsman', face: [1, 0], roofRise: 3.3,
    name: 'Circle Pines Cooperative', letters: 'CIRCLE PINES', sub: 'COOPERATIVE HOUSE', addr: '1000 DAVID ROSS RD',
    accent: '#234a31', brick: '#967258', trim: '#e2dac8' },
  { id: 301841600, dist: 'tower-acres', kind: 'soror', arch: 'colonial', face: [-1, 0], roofRise: 3.8,
    name: 'Alpha Omicron Pi', letters: 'ΑΟΠ', sub: 'ALPHA OMICRON PI · PHI UPSILON', addr: '1001 DAVID ROSS RD',
    accent: '#7c1c29', brick: '#cfc6b7', trim: '#ebe5d8' },
  { id: 301841602, dist: 'tower-acres', kind: 'soror', arch: 'tudor', face: [1, 0], roofRise: 3.7,
    name: 'Alpha Gamma Delta', letters: 'ΑΓΔ', sub: 'ALPHA GAMMA DELTA · DELTA IOTA', addr: '1010 DAVID ROSS RD',
    accent: '#7c2128', brick: '#814c3e', trim: '#dfd6c5' },
  { id: 301841609, dist: 'tower-acres', kind: 'frat', arch: 'georgian', face: [-1, 0], roofRise: 3.6,
    name: 'Alpha Epsilon Pi', letters: 'ΑΕΠ', sub: 'ALPHA EPSILON PI · PI', addr: '1051 DAVID ROSS RD',
    accent: '#1e3d6b', brick: '#8b5241', trim: '#e3dbc9' },
  { id: 301841603, dist: 'tower-acres', kind: 'soror', arch: 'colonial', face: [1, 0], roofRise: 3.8,
    name: 'Kappa Kappa Gamma', letters: 'ΚΚΓ', sub: 'KAPPA KAPPA GAMMA · GAMMA DELTA', addr: '325 WALDRON / ACRES',
    accent: '#1b3f6b', brick: '#d1c8b8', trim: '#ede7db' },
  { id: 301841608, dist: 'tower-acres', kind: 'soror', arch: 'colonial', face: [-1, 0], roofRise: 3.5,
    name: 'Pi Beta Phi', letters: 'ΠΒΦ', sub: 'PI BETA PHI · IN DELTA', addr: '1012 DAVID ROSS RD',
    accent: '#6c2235', brick: '#b8a58b', trim: '#e7e0d2' },
  { id: 301841607, dist: 'tower-acres', kind: 'soror', arch: 'georgian', face: [1, 0], roofRise: 3.6,
    name: 'Sigma Kappa', letters: 'ΣΚ', sub: 'SIGMA KAPPA · BETA SIGMA', addr: '1020 DAVID ROSS RD',
    accent: '#5d2642', brick: '#8d5545', trim: '#e3dbcc' },
  { id: 301841605, dist: 'tower-acres', kind: 'soror', arch: 'colonial', face: [0, 1], roofRise: 3.8,
    name: 'Gamma Phi Beta', letters: 'ΓΦΒ', sub: 'GAMMA PHI BETA · DELTA IOTA', addr: '1030 DAVID ROSS RD',
    accent: '#6b3e2e', brick: '#cfc6b6', trim: '#eae4d7' },

  // === DISTRICT 2: NORTH ISLAND (4th St to Stadium Ave: Waldron / Russell / University) ===
  { id: 301841245, dist: 'island-north', kind: 'soror', arch: 'colonial', face: [-1, 0], roofRise: 3.8,
    name: 'Chi Omega', letters: 'ΧΩ', sub: 'CHI OMEGA · CHI BETA', addr: '402 WALDRON ST',
    accent: '#822026', brick: '#cfc6b6', trim: '#ece6da' },
  { id: 301841244, dist: 'island-north', kind: 'frat', arch: 'tudor', face: [1, 0], roofRise: 3.7,
    name: 'Alpha Kappa Lambda', letters: 'ΑΚΛ', sub: 'ALPHA KAPPA LAMBDA · ZETA', addr: '417 WALDRON ST',
    accent: '#232830', brick: '#7e4b3f', trim: '#ded5c4' },
  { id: 301840869, dist: 'island-north', kind: 'frat', arch: 'georgian', face: [1, 0], roofRise: 3.6,
    name: 'Sigma Alpha Mu', letters: 'ΣΑΜ', sub: 'SIGMA ALPHA MU · SIGMA ZETA', addr: '400 N RUSSELL ST',
    accent: '#4a2b61', brick: '#8d5342', trim: '#e0d8c8' },
  { id: 301841249, dist: 'island-north', kind: 'coop', arch: 'craftsman', face: [1, 0], roofRise: 3.3,
    name: 'Glenwood Cooperative', letters: 'GLENWOOD', sub: 'COOPERATIVE HOUSE', addr: '503 N UNIVERSITY ST',
    accent: '#234a35', brick: '#977459', trim: '#e4dccb' },
  { id: 301841248, dist: 'island-north', kind: 'frat', arch: 'tudor', face: [1, 0], roofRise: 3.7,
    name: 'Beta Sigma Psi', letters: 'ΒΣΨ', sub: 'BETA SIGMA PSI · BETA', addr: '525 N UNIVERSITY ST',
    accent: '#1e3c63', brick: '#7f4c3f', trim: '#ddd4c2' },
  { id: 301841254, dist: 'island-north', kind: 'soror', arch: 'colonial', face: [1, 0], roofRise: 3.8,
    name: 'Alpha Xi Delta', letters: 'ΑΞΔ', sub: 'ALPHA XI DELTA · ALPHA ETA', addr: '519 N UNIVERSITY ST',
    accent: '#1d446e', brick: '#cfc6b6', trim: '#ebe5d8' },
  { id: 7091598, dist: 'island-north', kind: 'soror', arch: 'colonial', face: [1, 0], roofRise: 3.8,
    name: 'Kappa Alpha Theta', letters: 'ΚΑΘ', sub: 'KAPPA ALPHA THETA · ALPHA CHI', addr: '607 N RUSSELL ST',
    accent: '#242220', brick: '#d1c8b8', trim: '#ece6d9' },
  { id: 301837281, dist: 'island-north', kind: 'frat', arch: 'georgian', face: [-1, 0], roofRise: 3.6,
    name: 'Phi Gamma Delta', letters: 'ΦΓΔ', sub: 'FIJI · LAMBDA IOTA', addr: '640 N RUSSELL ST',
    accent: '#432559', brick: '#8b5140', trim: '#e2dacb' },
  { id: 301837282, dist: 'island-north', kind: 'frat', arch: 'colonial', face: [1, 0], roofRise: 3.5,
    name: 'Sigma Phi Epsilon', letters: 'ΣΦΕ', sub: 'SIGEP · IN ALPHA', addr: '690 WALDRON ST',
    accent: '#6d1e32', brick: '#b7a48a', trim: '#e8e2d5' },
  { id: 301841251, dist: 'island-north', kind: 'frat', arch: 'georgian', face: [-1, 0], roofRise: 3.6,
    name: 'Lambda Chi Alpha', letters: 'ΛΧΑ', sub: 'LAMBDA CHI ALPHA · PSI ZETA', addr: '600 WALDRON ST',
    accent: '#214833', brick: '#8d5444', trim: '#e0d8c8' },
  { id: 301841250, dist: 'island-north', kind: 'frat', arch: 'tudor', face: [-1, 0], roofRise: 3.7,
    name: 'Theta Tau', letters: 'ΘΤ', sub: 'THETA TAU · GAMMA BETA', addr: '650 WALDRON ST',
    accent: '#762124', brick: '#804c40', trim: '#ddd5c5' },
  { id: 301841253, dist: 'island-north', kind: 'frat', arch: 'georgian', face: [1, 0], roofRise: 3.6,
    name: 'Alpha Gamma Rho', letters: 'ΑΓΡ', sub: 'ALPHA GAMMA RHO · DELTA', addr: '607 N UNIVERSITY ST',
    accent: '#1e4a31', brick: '#8d5443', trim: '#e2dacb' },
  { id: 301841252, dist: 'island-north', kind: 'frat', arch: 'colonial', face: [1, 0], roofRise: 3.5,
    name: 'Pi Kappa Alpha', letters: 'ΠΚΑ', sub: 'PIKE · BETA PHI', addr: '629 N UNIVERSITY ST',
    accent: '#7a1f28', brick: '#b6a48c', trim: '#e6dfd1' },

  // === DISTRICT 3: SOUTH ISLAND (Mitch Daniels Blvd to 4th St: Waldron / Russell / University) ===
  { id: 301923755, dist: 'island-south', kind: 'frat', arch: 'tudor', face: [1, 0], roofRise: 3.7,
    name: 'FarmHouse Fraternity', letters: 'FH', sub: 'FARMHOUSE · PURDUE CHAPTER', addr: '1028 W STATE ST',
    accent: '#234a31', brick: '#7e4b3e', trim: '#dfd6c5' },
  { id: 301921258, dist: 'island-south', kind: 'frat', arch: 'georgian', face: [1, 0], roofRise: 3.6,
    name: 'Alpha Chi Rho', letters: 'ΑΧΡ', sub: 'ALPHA CHI RHO · PHI PI', addr: '27 N RUSSELL ST',
    accent: '#6f1f2b', brick: '#8c5342', trim: '#e1d9c9' },
  { id: 159752228, dist: 'island-south', kind: 'frat', arch: 'tudor', face: [1, 0], roofRise: 3.7,
    name: 'Triangle Fraternity', letters: '△', sub: 'TRIANGLE · PURDUE CHAPTER', addr: '103 N UNIVERSITY ST',
    accent: '#6c1f29', brick: '#7e4a3d', trim: '#dfd7c7' },
  { id: 301921255, dist: 'island-south', kind: 'soror', arch: 'colonial', face: [-1, 0], roofRise: 3.5,
    name: 'Zeta Tau Alpha', letters: 'ΖΤΑ', sub: 'ZETA TAU ALPHA · ALPHA THETA', addr: '100 WALDRON ST',
    accent: '#1d5466', brick: '#b9a68c', trim: '#eae3d6' },
  { id: 301836574, dist: 'island-south', kind: 'soror', arch: 'colonial', face: [1, 0], roofRise: 3.8,
    name: 'Phi Mu', letters: 'ΦΜ', sub: 'PHI MU · DELTA EPSILON', addr: '201 WALDRON ST',
    accent: '#8a3c54', brick: '#d1c8b7', trim: '#ece6da' },
  { id: 301934833, dist: 'island-south', kind: 'frat', arch: 'georgian', face: [-1, 0], roofRise: 2.2,
    name: 'Alpha Tau Omega', letters: 'ΑΤΩ', sub: 'ALPHA TAU OMEGA · GAMMA OMICRON', addr: '302 WALDRON ST',
    accent: '#1c4068', brick: '#8d5444', trim: '#e2dacb' },
  { id: 301840872, dist: 'island-south', kind: 'soror', arch: 'colonial', face: [1, 0], roofRise: 3.8,
    name: 'Delta Gamma', letters: 'ΔΓ', sub: 'DELTA GAMMA · BETA IOTA', addr: '303 WALDRON ST',
    accent: '#233b5c', brick: '#d1c8b8', trim: '#ece6d9' },
  { id: 301934836, dist: 'island-south', kind: 'coop', arch: 'craftsman', face: [-1, 0], roofRise: 2.2,
    name: 'Twin Pines Cooperative', letters: 'TWIN PINES', sub: 'COOPERATIVE HOUSE', addr: '322 WALDRON ST',
    accent: '#1f4930', brick: '#977459', trim: '#e3dbc9' },

  // === DISTRICT 4: EAST CAMPUS (Northwestern / Grant / Wiggins / Fowler) ===
  { id: 860826642, dist: 'east-campus', kind: 'coop', arch: 'craftsman', face: [1, 0], roofRise: 3.3,
    name: 'Shoemaker Cooperative', letters: 'SHOEMAKER', sub: 'COOPERATIVE HOUSE', addr: '351 NORTHWESTERN AVE',
    accent: '#244b36', brick: '#967257', trim: '#e4dccb' },
  { id: 860826643, dist: 'east-campus', kind: 'frat', arch: 'tudor', face: [-1, 0], roofRise: 3.7,
    name: 'Pi Kappa Phi', letters: 'ΠΚΦ', sub: 'PI KAPPA PHI · OMEGA', addr: '330 N GRANT ST',
    accent: '#1f3e68', brick: '#7e4b3e', trim: '#dfd7c6' },
  { id: 860903228, dist: 'east-campus', kind: 'frat', arch: 'tudor', face: [0, -1], roofRise: 3.4,
    name: 'Phi Kappa Tau', letters: 'ΦΚΤ', sub: 'PHI KAPPA TAU · LAMBDA', addr: '516 NORTHWESTERN AVE',
    accent: '#782026', brick: '#7f4c3f', trim: '#dfd6c4' },
  { id: 558268041, dist: 'east-campus', kind: 'frat', arch: 'craftsman', face: [0, -1], roofRise: 3.0,
    name: 'Alpha Chi Sigma', letters: 'ΑΧΣ', sub: 'ALPHA CHI SIGMA · BETA NU', addr: '128 FOWLER AVE',
    accent: '#1c3e66', brick: '#977459', trim: '#e2dac9' },
  { id: 970736993, dist: 'east-campus', kind: 'coop', arch: 'craftsman', face: [0, 1], roofRise: 3.3,
    name: 'Maclure Cooperative', letters: 'MACLURE', sub: 'COOPERATIVE HOUSE', addr: '128 WIGGINS ST',
    accent: '#264d36', brick: '#967258', trim: '#e3dbc9' },

  // === DISTRICT 5: NORTH CO-OP (800 Northwestern Ave) ===
  { id: 1034040098, dist: 'north-coop', kind: 'coop', arch: 'craftsman', face: [1, 0], roofRise: 3.3,
    name: 'Stewart Cooperative', letters: 'STEWART', sub: 'COOPERATIVE HOUSE', addr: '800 NORTHWESTERN AVE',
    accent: '#234a34', brick: '#967258', trim: '#e3dbca' },

  // === DISTRICT 6: LITTLETON / SALISBURY / SOUTH CHAUNCEY ===
  { id: 955889851, dist: 'littleton', kind: 'coop', arch: 'craftsman', face: [1, 0], roofRise: 3.3,
    name: 'Marwood Cooperative', letters: 'MARWOOD', sub: 'COOPERATIVE HOUSE', addr: '136 LITTLETON ST',
    accent: '#234a33', brick: '#967258', trim: '#e4dccb' },
  { id: 955889855, dist: 'littleton', kind: 'coop', arch: 'craftsman', face: [1, 0], roofRise: 3.2,
    name: 'Gemini Cooperative', letters: 'GEMINI', sub: 'COOPERATIVE HOUSE', addr: '172 LITTLETON ST',
    accent: '#20465e', brick: '#957157', trim: '#e4dccb' },
  { id: 955677970, dist: 'littleton', kind: 'coop', arch: 'craftsman', face: [-1, 0], roofRise: 3.3,
    name: 'Devonshire Cooperative', letters: 'DEVONSHIRE', sub: 'COOPERATIVE HOUSE', addr: '171 LITTLETON ST',
    accent: '#59293e', brick: '#977459', trim: '#e5ddcc' },
  { id: 1497291150, dist: 'littleton', kind: 'frat', arch: 'georgian', face: [-1, 0], roofRise: 3.5,
    name: 'Phi Kappa Sigma', letters: 'ΦΚΣ', sub: 'PHI KAPPA SIGMA · SKULLS', addr: '234 LITTLETON ST',
    accent: '#232529', brick: '#8d4c3e', trim: '#e5ddce' },
  { id: 955677971, dist: 'littleton', kind: 'frat', arch: 'tudor', face: [-1, 0], roofRise: 3.9,
    name: 'Sigma Chi', letters: 'ΣΧ', sub: 'SIGMA CHI · DELTA DELTA', addr: '202 LITTLETON ST',
    accent: '#1b476e', brick: '#8c4d3e', trim: '#ece6da' },
  { id: 955677968, dist: 'littleton', kind: 'frat', arch: 'tudor', face: [-1, 0], roofRise: 3.7,
    name: 'Beta Theta Pi', letters: 'ΒΘΠ', sub: 'BETA THETA PI · THE CASTLE', addr: '150 LITTLETON ST',
    accent: '#782230', brick: '#bcb09a', trim: '#e8e0cf' },
  { id: 955677969, dist: 'littleton', kind: 'frat', arch: 'tudor', face: [-1, 0], roofRise: 3.8,
    name: 'Littleton Bluff Manor', letters: '175', sub: 'LITTLETON BLUFF MANOR', addr: '175 LITTLETON ST',
    accent: '#3e2d25', brick: '#8e4f40', trim: '#e6ded0' },
  { id: 955677973, dist: 'littleton', kind: 'frat', arch: 'craftsman', face: [-1, 0], roofRise: 3.4,
    name: 'River Bluff Lodge', letters: 'BLUFF', sub: 'LITTLETON BLUFF HOUSE', addr: '230 LITTLETON ST',
    accent: '#2b4437', brick: '#977459', trim: '#e5ddcc' },
  { id: 955677976, dist: 'littleton', kind: 'frat', arch: 'georgian', face: [1, 0], roofRise: 3.5,
    name: 'Sigma Nu', letters: 'ΣΝ', sub: 'SIGMA NU · BETA ZETA', addr: '268 LITTLETON ST',
    accent: '#232529', brick: '#8d5444', trim: '#e2dacb' },
  { id: 970743900, dist: 'littleton-north', kind: 'frat', arch: 'tudor', face: [-1, 0], roofRise: 3.8,
    name: 'Sigma Alpha Epsilon', letters: 'ΣΑΕ', sub: 'SIGMA ALPHA EPSILON · IN BETA', addr: '406 LITTLETON ST',
    accent: '#4a2868', brick: '#844b3e', trim: '#e4dccb' },
  { id: 1093265928, dist: 'littleton', kind: 'coop', arch: 'craftsman', face: [1, 0], roofRise: 3.3,
    name: 'Ann Tweedale Cooperative', letters: 'ANN TWEEDALE', sub: 'COOPERATIVE HOUSE', addr: '40 N SALISBURY ST',
    accent: '#234b35', brick: '#967258', trim: '#e4dccb' },
  { id: 970455240, dist: 'littleton', kind: 'coop', arch: 'craftsman', face: [-1, 0], roofRise: 3.3,
    name: 'Chauncey Cooperative', letters: 'CHAUNCEY', sub: 'COOPERATIVE HOUSE', addr: '215 S CHAUNCEY AVE',
    accent: '#244a34', brick: '#977459', trim: '#e3dbca' },
];

const DISTRICTS = {
  'tower-acres':     { x: -1015, z: -605, radius: 345 },
  'island-north':    { x: -375,  z: -155, radius: 265 },
  'island-south':    { x: -385,  z:  255, radius: 260 },
  'east-campus':     { x:  415,  z:  185, radius: 235 },
  'north-coop':      { x:  -44,  z: -388, radius: 210 },
  'littleton':       { x:  785,  z:  485, radius: 335 },
  'littleton-north': { x:  960,  z:  100, radius: 320 },
};

// Flagship Greek Life & Cooperative destinations for map search & quick travel
export const greekCoopLandmarks = [
  ['Chi Omega', 'Chi Omega', -315.3, 4.7, [-346.5, 5.0, 0.05], '402 Waldron St.', null, [-327.0, 5.0]],
  ['Triangle Fraternity', 'Triangle Fraternity', -273.3, 351.8, [-246.0, 351.5, 0.05], '103 N. University St.', null, [-257.0, 351.5]],
  ['FarmHouse Fraternity', 'FarmHouse Fraternity, Purdue Chapter', -483.8, 450.7, [-455.5, 450.5, 0.05], '1028 W. State St.', null, [-470.0, 450.5]],
  ['Shoemaker Cooperative', 'Shoemaker Cooperative', 354.6, 179.3, [377.0, 180.0, 0.05], '351 Northwestern Ave.', null, [365.0, 180.0]],
  ['Twin Pines Cooperative', 'Twin Pines Cooperative', -320.3, 60.8, [-346.5, 61.0, 0.04], '322 Waldron St.', null, [-332.0, 61.0]],
  ['Fairway Cooperative', 'Fairway Cooperative', -1123.7, -375.7, [-1093.0, -376.0, 0.05], '1320 David Ross Rd.', null, [-1108.0, -376.0]],
  ['Phi Gamma Delta (FIJI)', 'Phi Gamma Delta', -421.5, -276.2, [-450.0, -276.0, 0.05], '640 N. Russell St.', null, [-434.0, -276.0]],
  ['Sigma Chi', 'Sigma Chi', 888.0, 401.0, [834.0, 402.0, 0.06], '202 Littleton St.', null, [878.0, 401.0]],
  ['Beta Theta Pi', 'Beta Theta Pi', 819.0, 530.0, [790.0, 518.0, 0.06], '150 Littleton St.', null, [818.0, 530.0]],
  ['Phi Kappa Sigma', 'Phi Kappa Sigma', 856.7, 335.7, [826.0, 336.0, 0.05], '234 Littleton St.', null, [850.0, 336.0]],
  ['Sigma Alpha Epsilon', 'Sigma Alpha Epsilon', 1008.0, 58.0, [956.0, 74.0, 0.06], '406 Littleton St.', null, [1002.0, 58.0]],
];

const PALETTE = {
  limestone: '#d4cbb8',
  stoneTrim: '#bfb5a2',
  slate: '#474c52',
  shingle: '#4e4b48',
  iron: '#282c30',
  woodDark: '#4d3627',
  woodWarm: '#7a593f',
  stucco: '#dfd8c7',
  timber: '#46372c',
  brickWalk: '#8d5b49',
  concrete: '#9e9a90',
  brass: '#b79753',
  hedge: '#385838',
  hedgeLit: '#436841',
  gold: '#cfb991',
  glassWarm: '#d7a258',
};

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function makeBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(geometry, color, finish = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (geometry.index) geometry.dispose();
    const count = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(count * 2), 2));
    tmpColor.set(color);
    const col = new Float32Array(count * 3);
    const fin = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      col[i * 3] = tmpColor.r;
      col[i * 3 + 1] = tmpColor.g;
      col[i * 3 + 2] = tmpColor.b;
      fin[i] = finish;
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setAttribute('aFinish', new T.Float32BufferAttribute(fin, 1));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, color, finish = 0, ry = 0, rx = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function cyl(rt, rb, h, segs, x, y, z, color, finish = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function gablePrism(w, h, d, x, y, z, color, finish = 0, ry = 0) {
    const shape = new T.Shape([
      new T.Vector2(-w * 0.5, 0),
      new T.Vector2(w * 0.5, 0),
      new T.Vector2(0, h),
    ]);
    const g = new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d * 0.5);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    add(g, color, finish);
  }

  function finish(material, name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    const mesh = new T.Mesh(merged, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = name;
    return mesh;
  }

  return { add, box, cyl, gablePrism, finish };
}

function makeGlowBatch() {
  const parts = [];
  function box(w, h, d, x, y, z, ry = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    const ni = g.index ? g.toNonIndexed() : g;
    if (g.index) g.dispose();
    parts.push(ni);
  }
  function finish(mat, name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    const mesh = new T.Mesh(merged, mat);
    mesh.name = name;
    return mesh;
  }
  return { box, finish };
}

// Local-frame helper anchored on a house's street-facing wall center (u = along wall, y = up, v = outward from wall)
function wallFrame(batch, glow, ox, oy, oz, angle) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const toWorld = (u, y, v) => [
    ox + u * cos + v * sin,
    oy + y,
    oz - u * sin + v * cos,
  ];
  return {
    toWorld,
    box(w, h, d, u, y, v, color, finish = 0, rx = 0, rz = 0) {
      const [wx, wy, wz] = toWorld(u, y, v);
      batch.box(w, h, d, wx, wy, wz, color, finish, angle, rx, rz);
    },
    cyl(rt, rb, h, segs, u, y, v, color, finish = 0) {
      const [wx, wy, wz] = toWorld(u, y, v);
      batch.cyl(rt, rb, h, segs, wx, wy, wz, color, finish);
    },
    gable(w, h, d, u, y, v, color, finish = 0) {
      const [wx, wy, wz] = toWorld(u, y, v);
      batch.gablePrism(w, h, d, wx, wy, wz, color, finish, angle);
    },
    lantern(u, y, v) {
      const [wx, wy, wz] = toWorld(u, y, v);
      batch.box(0.16, 0.08, 0.16, wx, wy + 0.17, wz, PALETTE.iron, 0, angle);
      batch.box(0.14, 0.05, 0.14, wx, wy - 0.15, wz, PALETTE.iron, 0, angle);
      glow.box(0.12, 0.24, 0.12, wx, wy + 0.01, wz, angle);
    },
  };
}

// Find the cleanest unobstructed street-facing wall edge on a building polygon
function findFrontEdge(b, prefDir, world) {
  const ring = b.ring;
  const [px, pz] = prefDir;
  const plen = Math.hypot(px, pz) || 1;
  const tx = px / plen, tz = pz / plen;
  let best = null;

  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 4.8) continue;
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    let nx = dz / len, nz = -dx / len;
    if (pointInRing(mx + nx * 0.45, mz + nz * 0.45, ring)) {
      nx = -nx;
      nz = -nz;
    }
    const align = nx * tx + nz * tz;
    if (align < 0.35) continue;

    // Ensure portico clearance in front of the wall does not clip inside the building or another building
    let blocked = false;
    for (const d of [1.2, 2.4, 3.6]) {
      const qx = mx + nx * d, qz = mz + nz * d;
      if (pointInRing(qx, qz, ring)) { blocked = true; break; }
      const hit = world.buildingAt(qx, qz);
      if (hit && hit.id !== b.id) { blocked = true; break; }
    }
    if (blocked) continue;

    // Prefer edges facing the target street, closer to the frontmost edge in prefDir, with ample length
    const frontProj = (mx - b.x) * tx + (mz - b.z) * tz;
    const score = align * 18 + Math.min(len, 22) * 0.65 + frontProj * 0.35;
    if (!best || score > best.score) {
      best = { ax, az, bx, bz, mx, mz, nx, nz, len, angle: Math.atan2(nx, nz), score };
    }
  }

  // Fallback if all aligned edges were narrow: pick the widest unobstructed edge facing prefDir
  if (!best) {
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
      if (len < 3.6) continue;
      const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
      let nx = dz / len, nz = -dx / len;
      if (pointInRing(mx + nx * 0.45, mz + nz * 0.45, ring)) { nx = -nx; nz = -nz; }
      const align = nx * tx + nz * tz;
      const score = align * 16 + Math.min(len, 18) * 0.4;
      if (!best || score > best.score) {
        best = { ax, az, bx, bz, mx, mz, nx, nz, len, angle: Math.atan2(nx, nz), score };
      }
    }
  }
  return best;
}

// Single-draw-call CanvasTexture atlas packing ALL frieze signs + lawn monuments in a district
function createDistrictAtlas(houses) {
  const cols = 4;
  const rows = Math.max(2, Math.ceil(houses.length / cols));
  const cellW = 256, cellH = 192;
  const W = cols * cellW;
  const H = rows * cellH;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d4cbb8';
  ctx.fillRect(0, 0, W, H);

  const uvMap = new Map();

  houses.forEach((h, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x0 = col * cellW;
    const y0 = row * cellH;

    // Top band (height 76px): Mounted Architectural Frieze / Greek Letters Board
    const fH = 76;
    ctx.fillStyle = h.kind === 'coop' ? h.accent : '#232529';
    ctx.fillRect(x0 + 4, y0 + 4, cellW - 8, fH - 8);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(x0 + 8, y0 + 8, cellW - 16, fH - 16);
    ctx.fillStyle = '#f5eedf';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const isLong = h.letters.length > 4;
    ctx.font = isLong ? '700 26px Georgia, serif' : '700 44px Georgia, serif';
    ctx.fillText(h.letters, x0 + cellW * 0.5, y0 + fH * 0.52, cellW - 28);

    // Bottom band (height 116px): Brick & Limestone Front Lawn Monument Plaque
    const mY = y0 + fH;
    const mH = cellH - fH;
    ctx.fillStyle = h.kind === 'coop' ? '#dfd7c5' : '#e4dccb';
    ctx.fillRect(x0 + 4, mY + 4, cellW - 8, mH - 8);
    ctx.fillStyle = h.accent;
    ctx.fillRect(x0 + 4, mY + 4, cellW - 8, 12);
    ctx.strokeStyle = '#8b7d66';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0 + 8, mY + 8, cellW - 16, mH - 16);

    ctx.fillStyle = '#23201e';
    ctx.font = isLong ? '700 22px Georgia, serif' : '700 34px Georgia, serif';
    ctx.fillText(h.letters, x0 + cellW * 0.5, mY + 42, cellW - 26);

    ctx.fillStyle = h.accent;
    ctx.font = '700 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(h.sub, x0 + cellW * 0.5, mY + 72, cellW - 24);

    ctx.fillStyle = '#4f483f';
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.fillText(h.addr, x0 + cellW * 0.5, mY + 93, cellW - 24);

    // Compute normalized Three.js UV rects (V=0 at bottom of canvas, V=1 at top)
    const pad = 5;
    const u0 = (x0 + pad) / W;
    const u1 = (x0 + cellW - pad) / W;
    const fV1 = 1 - (y0 + pad) / H;
    const fV0 = 1 - (y0 + fH - pad) / H;
    const mV1 = 1 - (mY + pad) / H;
    const mV0 = 1 - (y0 + cellH - pad) / H;

    uvMap.set(h.id, {
      frieze: [u0, fV0, u1, fV1],
      monument: [u0, mV0, u1, mV1],
    });
  });

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const mat = new T.MeshLambertMaterial({ map: tex });
  return { mat, uvMap };
}

function addAtlasQuad(parts, w, h, x, y, z, ry, [u0, v0, u1, v1]) {
  const g = new T.PlaneGeometry(w, h);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) < 0.5 ? u0 : u1, uv.getY(i) < 0.5 ? v0 : v1);
  }
  const ni = g.index ? g.toNonIndexed() : g;
  if (g.index) g.dispose();
  if (ry) ni.rotateY(ry);
  ni.translate(x, y, z);
  parts.push(ni);
}

// Shared grounded entry steps + wrought-iron handrails + paneled double door + front walkway + trimmed boxwood hedges
function addEntryBase(wf, h, doorW, deckW, deckD, deckH, hasIronRails = true) {
  // Foundation skirt extending 0.9m underground so nothing ever floats on sloped lawns
  wf.box(deckW, deckH + 0.95, deckD, 0, (deckH - 0.95) * 0.5, deckD * 0.5, h.brick, 1);
  // Limestone or wood porch cap slab
  wf.box(deckW + 0.18, 0.15, deckD + 0.16, 0, deckH + 0.075, deckD * 0.5 + 0.02, h.arch === 'craftsman' ? PALETTE.woodWarm : PALETTE.limestone, h.arch === 'craftsman' ? 0 : 3);

  // Front steps descending to ground
  const stepW = Math.min(deckW * 0.54, 2.9);
  const steps = Math.max(2, Math.min(5, Math.round(deckH / 0.18)));
  for (let i = 0; i < steps; i++) {
    const sh = deckH * (1 - i / steps);
    wf.box(stepW, sh + 0.4, 0.34, 0, (sh - 0.4) * 0.5, deckD + 0.17 + i * 0.30, PALETTE.limestone, 3);
  }
  const stepEndV = deckD + steps * 0.30 + 0.12;

  // Wrought-iron step handrails
  if (hasIronRails) {
    const railRun = steps * 0.30;
    const railSlope = Math.atan2(deckH, railRun);
    const railLen = Math.hypot(railRun, deckH) + 0.15;
    for (const s of [-1, 1]) {
      const rx = s * (stepW * 0.5 - 0.08);
      wf.box(0.055, 0.88, 0.055, rx, deckH + 0.44, deckD - 0.04, PALETTE.iron, 0);
      wf.box(0.055, 0.88, 0.055, rx, 0.44, stepEndV - 0.06, PALETTE.iron, 0);
      wf.box(0.055, 0.055, railLen, rx, deckH * 0.5 + 0.84, deckD + railRun * 0.5, PALETTE.iron, 0, railSlope);
    }
  }

  // Grand double entry doorway mounted cleanly against wall (v = 0.02..0.16)
  const doorH = 2.25;
  const doorBase = deckH + 0.14;
  wf.box(doorW + 0.46, doorH + 0.68, 0.14, 0, doorBase + (doorH + 0.68) * 0.5, 0.06, h.trim, 3);
  wf.box(doorW, doorH, 0.07, 0, doorBase + doorH * 0.5, 0.13, h.accent, 0);
  // Center astragal & brass kick/handles
  wf.box(0.05, doorH, 0.04, 0, doorBase + doorH * 0.5, 0.17, h.trim, 0);
  for (const s of [-1, 1]) {
    wf.box(0.04, 0.22, 0.05, s * 0.14, doorBase + 1.05, 0.18, PALETTE.brass, 0);
    // Sidelight warm glass strips
    wf.box(0.24, doorH - 0.32, 0.04, s * (doorW * 0.5 + 0.14), doorBase + doorH * 0.52, 0.14, PALETTE.glassWarm, 5);
  }
  // Glowing upper transom glass above double doors
  wf.box(doorW + 0.18, 0.42, 0.05, 0, doorBase + doorH + 0.28, 0.14, PALETTE.glassWarm, 5);

  // Twin warm porch lanterns flanking the doorway
  for (const s of [-1, 1]) {
    wf.lantern(s * (doorW * 0.5 + 0.52), doorBase + 1.85, 0.24);
  }

  // Paved brick / limestone front walkway extending cleanly outward from the steps
  wf.box(stepW * 0.88, 0.14, 3.6, 0, 0.02, stepEndV + 1.75, h.kind === 'coop' ? PALETTE.concrete : PALETTE.brickWalk, h.kind === 'coop' ? 4 : 1);

  // Trimmed evergreen boxwood hedges flanking the front portico / porch (deep-rooted for sloped lawns)
  const hedgeW = Math.min(2.4, Math.max(1.2, (deckW - stepW) * 0.48 + 0.9));
  for (const s of [-1, 1]) {
    const hu = s * (deckW * 0.5 + hedgeW * 0.5 + 0.18);
    wf.box(hedgeW, 1.42, 0.95, hu, 0.08, 0.65, PALETTE.hedge, 0);
    wf.box(hedgeW - 0.12, 0.20, 0.82, hu, 0.84, 0.65, PALETTE.hedgeLit, 0);
  }

  return stepEndV;
}

// 1. Classical Greek Revival Columned Portico (Colonial Mansions / Sororities & Flagship Fraternities)
function buildColonialPortico(wf, h, eavesH, wallLen, signParts, uv) {
  const deckW = Math.min(Math.max(5.8, wallLen * 0.34), 8.2);
  const deckD = 2.65;
  const deckH = 0.62;
  addEntryBase(wf, h, 1.56, deckW, deckD, deckH);

  // Choose 2-story monumental portico if eaves >= 7.8m, otherwise stately 1-story portico
  const twoStory = eavesH >= 7.8;
  const entabY = twoStory ? Math.min(eavesH - 1.55, 6.75) : Math.min(eavesH - 1.15, 4.15);
  const colBottom = deckH + 0.15;
  const colH = Math.max(2.6, entabY - colBottom - 0.22);
  const colV = deckD - 0.34;
  const colSpan = deckW * 0.44;
  const colUs = [-colSpan, -colSpan * 0.36, colSpan * 0.36, colSpan];

  for (const cu of colUs) {
    // Plinth base
    wf.box(0.56, 0.24, 0.56, cu, colBottom + 0.12, colV, PALETTE.limestone, 3);
    // Tapered ivory column shaft (10 segments = crisp round silhouette, low tris)
    wf.cyl(0.18, 0.23, colH, 10, cu, colBottom + 0.24 + colH * 0.5, colV, h.trim, 3);
    // Molded capital
    wf.box(0.54, 0.20, 0.54, cu, entabY - 0.12, colV, h.trim, 3);
  }

  // Entablature frieze & portico ceiling deck
  wf.box(deckW + 0.26, 0.68, deckD + 0.24, 0, entabY + 0.34, deckD * 0.5 + 0.05, h.trim, 3);
  // Crisp dentil accent bar
  wf.box(deckW + 0.36, 0.14, deckD + 0.34, 0, entabY + 0.70, deckD * 0.5 + 0.05, PALETTE.limestone, 3);

  // Triangular Greek Revival pediment + dark slate portico roof
  const pedH = Math.min(1.45, Math.max(0.85, (eavesH - (entabY + 0.75)) * 0.82));
  wf.gable(deckW + 0.22, pedH, deckD + 0.16, 0, entabY + 0.76, deckD * 0.5 + 0.05, h.trim, 3);
  // Sloped dark slate roof planes capping the pediment
  const halfW = (deckW + 0.48) * 0.5;
  const slopeLen = Math.hypot(halfW, pedH) + 0.14;
  const tilt = Math.atan2(pedH, halfW);
  for (const s of [-1, 1]) {
    wf.box(slopeLen, 0.12, deckD + 0.42, s * halfW * 0.5, entabY + 0.78 + pedH * 0.5 + 0.04, deckD * 0.5 + 0.08, PALETTE.slate, 2, 0, -s * tilt);
  }

  // Optional 2nd-story balustrade railing on 2-story mansions
  if (twoStory) {
    const railY = deckH + 3.42;
    wf.box(deckW - 0.6, 0.12, 0.16, 0, railY + 0.75, 0.65, h.trim, 3);
    wf.box(deckW - 0.6, 0.12, 0.62, 0, railY, 0.34, PALETTE.limestone, 3);
    for (let u = -(deckW * 0.42); u <= deckW * 0.42 + 0.05; u += 0.58) {
      wf.box(0.06, 0.68, 0.06, u, railY + 0.38, 0.65, h.trim, 0);
    }
  }

  // Mounted Greek Letters plaque centered on the portico frieze
  const signW = Math.min(deckW * 0.46, 2.75);
  const signH = 0.76;
  const [sx, sy, sz] = wf.toWorld(0, entabY + 0.34, deckD + 0.21);
  addAtlasQuad(signParts, signW, signH, sx, sy, sz, Math.atan2(wf.toWorld(0, 0, 1)[0] - wf.toWorld(0, 0, 0)[0], wf.toWorld(0, 0, 1)[2] - wf.toWorld(0, 0, 0)[2]), uv.frieze);
}

// 2. Collegiate Georgian Brick & Limestone Portico with Balustraded Roof Balcony
function buildGeorgianPortico(wf, h, eavesH, wallLen, signParts, uv) {
  const deckW = Math.min(Math.max(5.2, wallLen * 0.30), 7.0);
  const deckD = 2.35;
  const deckH = 0.58;
  addEntryBase(wf, h, 1.52, deckW, deckD, deckH);

  const entabY = Math.min(eavesH - 1.3, 3.85);
  const colBottom = deckH + 0.15;
  const colH = Math.max(2.4, entabY - colBottom - 0.18);
  const colV = deckD - 0.30;

  // Paired brick-and-limestone piers + inner classical columns
  for (const s of [-1, 1]) {
    const outerU = s * (deckW * 0.44);
    const innerU = s * (deckW * 0.25);
    wf.box(0.54, colH + 0.16, 0.54, outerU, colBottom + (colH + 0.16) * 0.5, colV, h.brick, 1);
    wf.box(0.64, 0.18, 0.64, outerU, entabY - 0.06, colV, PALETTE.limestone, 3);
    wf.cyl(0.15, 0.18, colH, 8, innerU, colBottom + colH * 0.5, colV, h.trim, 3);
  }

  // Limestone entablature slab + upper Georgian roof balustrade
  wf.box(deckW + 0.24, 0.56, deckD + 0.24, 0, entabY + 0.28, deckD * 0.5 + 0.04, PALETTE.limestone, 3);
  const balY = entabY + 0.56;
  wf.box(deckW + 0.16, 0.11, 0.14, 0, balY + 0.78, deckD + 0.04, PALETTE.limestone, 3);
  for (const s of [-1, 1]) {
    wf.box(0.28, 0.86, 0.28, s * (deckW * 0.46), balY + 0.43, deckD + 0.02, PALETTE.limestone, 3);
    wf.box(0.14, 0.11, deckD, s * (deckW * 0.46), balY + 0.78, deckD * 0.5, PALETTE.limestone, 3);
  }
  for (let u = -(deckW * 0.36); u <= deckW * 0.36 + 0.05; u += 0.55) {
    wf.box(0.07, 0.72, 0.07, u, balY + 0.36, deckD + 0.04, h.trim, 3);
  }

  // Mounted Greek Letters plaque centered on the Georgian entablature
  const signW = Math.min(deckW * 0.48, 2.55);
  const signH = 0.72;
  const angle = Math.atan2(wf.toWorld(0, 0, 1)[0] - wf.toWorld(0, 0, 0)[0], wf.toWorld(0, 0, 1)[2] - wf.toWorld(0, 0, 0)[2]);
  const [sx, sy, sz] = wf.toWorld(0, entabY + 0.28, deckD + 0.20);
  addAtlasQuad(signParts, signW, signH, sx, sy, sz, angle, uv.frieze);
}

// 3. Collegiate Tudor / English Manor Steep Gable Entry Pavilion
function buildTudorPortico(wf, h, eavesH, wallLen, signParts, uv) {
  const pavW = Math.min(Math.max(4.6, wallLen * 0.26), 6.0);
  const pavD = 1.95;
  const deckH = 0.55;
  addEntryBase(wf, h, 1.46, pavW, pavD, deckH);

  // Steep brick entry side-piers with Indiana limestone corner quoins
  const eavePort = Math.min(eavesH - 1.75, 4.15);
  const pierH = Math.max(2.6, eavePort - deckH);
  for (const s of [-1, 1]) {
    const pu = s * (pavW * 0.5 - 0.42);
    wf.box(0.84, pierH, pavD, pu, deckH + pierH * 0.5, pavD * 0.5, h.brick, 1);
    for (let qy = deckH + 0.45; qy < eavePort - 0.3; qy += 0.72) {
      wf.box(0.92, 0.28, 0.34, pu, qy, pavD - 0.14, PALETTE.limestone, 3);
    }
  }
  // Limestone Tudor arch lintel & transom bridge
  wf.box(pavW + 0.12, 0.52, pavD + 0.12, 0, eavePort - 0.22, pavD * 0.5, PALETTE.limestone, 3);

  // Steep Tudor cream-stucco & dark half-timbered gable peak
  const gableH = Math.min(2.15, Math.max(1.25, (eavesH - eavePort) * 0.85));
  wf.gable(pavW - 0.12, gableH, pavD - 0.08, 0, eavePort + 0.04, pavD * 0.5, PALETTE.stucco, 3);
  // Vertical dark-oak half-timbering struts on the Tudor gable face
  for (const tu of [-pavW * 0.22, 0, pavW * 0.22]) {
    const th = gableH * (1 - Math.abs(tu) / (pavW * 0.52));
    if (th > 0.35) wf.box(0.11, th, 0.08, tu, eavePort + th * 0.5 + 0.02, pavD - 0.02, PALETTE.timber, 0);
  }
  wf.box(pavW * 0.56, 0.11, 0.09, 0, eavePort + gableH * 0.46, pavD - 0.02, PALETTE.timber, 0);

  // Steep dark slate gable roof planes
  const halfW = (pavW + 0.52) * 0.5;
  const slopeLen = Math.hypot(halfW, gableH) + 0.18;
  const tilt = Math.atan2(gableH, halfW);
  for (const s of [-1, 1]) {
    wf.box(slopeLen, 0.13, pavD + 0.46, s * halfW * 0.5, eavePort + gableH * 0.5 + 0.08, pavD * 0.5 + 0.06, PALETTE.slate, 2, 0, -s * tilt);
  }

  // Mounted Greek Letters / Crest board on the Tudor lintel
  const signW = Math.min(pavW * 0.54, 2.45);
  const signH = 0.72;
  const angle = Math.atan2(wf.toWorld(0, 0, 1)[0] - wf.toWorld(0, 0, 0)[0], wf.toWorld(0, 0, 1)[2] - wf.toWorld(0, 0, 0)[2]);
  const [sx, sy, sz] = wf.toWorld(0, eavePort - 0.18, pavD + 0.12);
  addAtlasQuad(signParts, signW, signH, sx, sy, sz, angle, uv.frieze);
}

// 4. Purdue Cooperative Craftsman / Heritage Full-Width Front Porch (ALL 12 Co-ops + Alpha Chi Sigma)
function buildCraftsmanPorch(wf, h, eavesH, wallLen, signParts, uv) {
  const deckW = Math.min(Math.max(6.4, wallLen * 0.48), 9.4);
  const deckD = 2.55;
  const deckH = 0.56;
  addEntryBase(wf, h, 1.40, deckW, deckD, deckH, false);

  const beamY = Math.min(eavesH - 1.15, 3.65);
  const colBottom = deckH + 0.15;
  const colV = deckD - 0.28;
  const stepHalf = Math.min(deckW * 0.54, 2.9) * 0.5 + 0.16;
  const outerU = deckW * 0.45;
  const pierUs = [-outerU, -stepHalf, stepHalf, outerU];

  // Tapered Craftsman brick pedestals + warm cream square upper porch posts
  const pedH = 1.08;
  const postH = Math.max(1.4, beamY - colBottom - pedH);
  for (const pu of pierUs) {
    wf.box(0.50, pedH, 0.50, pu, colBottom + pedH * 0.5, colV, h.brick, 1);
    wf.box(0.58, 0.11, 0.58, pu, colBottom + pedH + 0.04, colV, PALETTE.limestone, 3);
    wf.box(0.24, postH, 0.24, pu, colBottom + pedH + 0.08 + postH * 0.5, colV, h.trim, 0);
  }

  // Welcoming horizontal wooden porch railings enclosing left & right bays + front porch bench!
  for (const s of [-1, 1]) {
    const baySpan = Math.max(0.6, outerU - stepHalf - 0.24);
    const bayMid = s * (stepHalf + outerU) * 0.5;
    wf.box(baySpan, 0.09, 0.10, bayMid, colBottom + 0.92, colV, h.trim, 0);
    wf.box(baySpan, 0.07, 0.08, bayMid, colBottom + 0.24, colV, h.trim, 0);
    const balCount = Math.max(2, Math.floor(baySpan / 0.36));
    for (let k = 1; k <= balCount; k++) {
      const bu = s * (stepHalf + 0.12 + baySpan * (k / (balCount + 1)));
      wf.box(0.045, 0.64, 0.045, bu, colBottom + 0.58, colV, h.trim, 0);
    }
    // Side porch railings
    wf.box(0.10, 0.09, deckD - 0.4, s * outerU, colBottom + 0.92, deckD * 0.5, h.trim, 0);
    wf.box(0.08, 0.07, deckD - 0.4, s * outerU, colBottom + 0.24, deckD * 0.5, h.trim, 0);
  }

  // Cozy wooden porch bench on the right porch bay
  if (outerU - stepHalf > 1.2) {
    const bx = (stepHalf + outerU) * 0.5;
    wf.box(1.38, 0.07, 0.46, bx, colBottom + 0.44, 0.85, PALETTE.woodWarm, 0);
    wf.box(1.38, 0.46, 0.06, bx, colBottom + 0.70, 0.62, PALETTE.woodWarm, 0);
    for (const ls of [-0.58, 0.58]) {
      wf.box(0.07, 0.44, 0.42, bx + ls, colBottom + 0.22, 0.85, PALETTE.woodDark, 0);
    }
  }

  // Porch header fascia beam & sloped architectural shingle shed roof (sloping cleanly downward toward the street)
  wf.box(deckW + 0.24, 0.34, 0.28, 0, beamY + 0.16, colV, h.trim, 0);
  const roofRise = Math.min(0.92, Math.max(0.52, (eavesH - beamY - 0.45) * 0.62));
  const roofLen = Math.hypot(deckD + 0.46, roofRise);
  const roofPitch = Math.atan2(roofRise, deckD + 0.46);
  wf.box(deckW + 0.56, 0.13, roofLen, 0, beamY + 0.32 + roofRise * 0.5, deckD * 0.5 + 0.08, PALETTE.shingle, 2, roofPitch);

  // Prominent Cooperative House Header Sign mounted on the front porch beam
  const signW = Math.min(deckW * 0.46, 3.05);
  const signH = 0.72;
  const angle = Math.atan2(wf.toWorld(0, 0, 1)[0] - wf.toWorld(0, 0, 0)[0], wf.toWorld(0, 0, 1)[2] - wf.toWorld(0, 0, 0)[2]);
  const [sx, sy, sz] = wf.toWorld(0, beamY + 0.18, colV + 0.19);
  addAtlasQuad(signParts, signW, signH, sx, sy, sz, angle, uv.frieze);
}

// Grounded Brick & Indiana-Limestone Front Lawn Monument Sign
function buildLawnMonument(batch, signParts, world, b, h, edge, uv) {
  const cos = Math.cos(edge.angle), sin = Math.sin(edge.angle);
  const candidates = [
    [3.1, 4.9], [-3.1, 4.9], [2.4, 4.1], [-2.4, 4.1], [0, 5.2],
  ];
  let mx = null, mz = null;
  for (const [u, v] of candidates) {
    const cx = edge.mx + u * cos + v * sin;
    const cz = edge.mz - u * sin + v * cos;
    if (pointInRing(cx, cz, b.ring)) continue;
    const hit = world.buildingAt(cx, cz);
    if (hit) continue;
    mx = cx;
    mz = cz;
    break;
  }
  if (mx === null) return;

  const gy = world.ground(mx, mz);
  const signW = 2.05, signH = 0.96;
  const baseH = 0.34;
  // Subterranean footing + brick plinth + flanking piers + limestone cap
  batch.box(signW + 0.42, baseH + 0.55, 0.46, mx, gy + (baseH - 0.55) * 0.5, mz, h.brick, 1, edge.angle);
  for (const s of [-1, 1]) {
    const px = mx + s * (signW * 0.5 + 0.14) * cos;
    const pz = mz - s * (signW * 0.5 + 0.14) * sin;
    batch.box(0.28, signH + 0.14, 0.44, px, gy + baseH + (signH + 0.14) * 0.5, pz, h.brick, 1, edge.angle);
    batch.box(0.36, 0.10, 0.52, px, gy + baseH + signH + 0.19, pz, PALETTE.limestone, 3, edge.angle);
  }
  batch.box(signW + 0.04, signH + 0.02, 0.24, mx, gy + baseH + signH * 0.5, mz, PALETTE.limestone, 3, edge.angle);
  batch.box(signW + 0.48, 0.11, 0.50, mx, gy + baseH + signH + 0.08, mz, PALETTE.limestone, 3, edge.angle);

  // Double-sided crisp monument plaque from the shared district atlas
  const plaqueY = gy + baseH + signH * 0.5;
  const frontOff = 0.132;
  addAtlasQuad(signParts, signW - 0.08, signH - 0.08, mx + sin * frontOff, plaqueY, mz + cos * frontOff, edge.angle, uv.monument);
  addAtlasQuad(signParts, signW - 0.08, signH - 0.08, mx - sin * frontOff, plaqueY, mz - cos * frontOff, edge.angle + Math.PI, uv.monument);
}

// Twin brick rooftop chimneys placed strictly inside building.ring
function addRooftopChimneys(batch, b, h, eavesY, topY, edge) {
  const cos = Math.cos(edge.angle), sin = Math.sin(edge.angle);
  const span = Math.min(edge.len * 0.32, 7.5);
  const offsets = [[-span, -2.5], [span, -2.5], [0, -3.2]];
  let placed = 0;
  for (const [u, v] of offsets) {
    if (placed >= 2) break;
    const cx = b.x + u * cos + v * sin;
    const cz = b.z - u * sin + v * cos;
    const safe = [[0, 0], [-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]
      .every(([ox, oz]) => pointInRing(cx + ox, cz + oz, b.ring));
    if (!safe) continue;
    const base = eavesY - 0.4;
    const chTop = topY + 1.15;
    const chH = Math.max(1.8, chTop - base);
    batch.box(0.86, chH, 0.78, cx, base + chH * 0.5, cz, h.brick, 1, edge.angle);
    batch.box(1.00, 0.16, 0.92, cx, chTop - 0.06, cz, PALETTE.limestone, 3, edge.angle);
    batch.box(0.56, 0.24, 0.48, cx, chTop + 0.12, cz, '#554a44', 2, edge.angle);
    placed++;
  }
}

export function buildGreekCoop(scene, world, finishMaterial) {
  const byId = new Map(world.buildings.map(b => [b.id, b]));
  const byDist = new Map();
  for (const h of HOUSES) {
    if (!byId.has(h.id)) continue;
    if (!byDist.has(h.dist)) byDist.set(h.dist, []);
    byDist.get(h.dist).push(h);
  }

  const glowMaterials = [];
  const clusters = [];

  for (const [distKey, list] of byDist) {
    const meta = DISTRICTS[distKey];
    const group = new T.Group();
    group.name = `Greek & Co-op District (${distKey})`;

    const batch = makeBatch();
    const glow = makeGlowBatch();
    const signParts = [];
    const { mat: atlasMat, uvMap } = createDistrictAtlas(list);

    for (const h of list) {
      const b = byId.get(h.id);
      const edge = findFrontEdge(b, h.face, world);
      if (!edge) continue;

      const spanX = b.box[2] - b.box[0];
      const spanZ = b.box[3] - b.box[1];
      const minSpan = Math.min(spanX, spanZ);
      const totalH = b.top - b.y;
      const rise = Math.min(h.roofRise, minSpan * 0.25, totalH * 0.35);
      const wallTop = b.top - rise;
      const frontGround = world.ground(edge.mx + edge.nx * 1.1, edge.mz + edge.nz * 1.1);
      const eavesH = Math.max(4.4, wallTop - frontGround);
      const wf = wallFrame(batch, glow, edge.mx, frontGround, edge.mz, edge.angle);
      const uv = uvMap.get(h.id);

      if (h.arch === 'colonial') buildColonialPortico(wf, h, eavesH, edge.len, signParts, uv);
      else if (h.arch === 'georgian') buildGeorgianPortico(wf, h, eavesH, edge.len, signParts, uv);
      else if (h.arch === 'tudor') buildTudorPortico(wf, h, eavesH, edge.len, signParts, uv);
      else buildCraftsmanPorch(wf, h, eavesH, edge.len, signParts, uv);

      buildLawnMonument(batch, signParts, world, b, h, edge, uv);
      addRooftopChimneys(batch, b, h, wallTop, b.top, edge);
    }

    const structMesh = batch.finish(finishMaterial, `Greek & Co-op Architecture (${distKey})`);
    if (structMesh) group.add(structMesh);

    if (signParts.length) {
      const mergedSigns = mergeGeometries(signParts, false);
      for (const p of signParts) p.dispose();
      const signMesh = new T.Mesh(mergedSigns, atlasMat);
      signMesh.name = `Greek & Co-op Signage (${distKey})`;
      group.add(signMesh);
    }

    const lanternMat = new T.MeshStandardMaterial({
      color: '#ffdf9e',
      emissive: '#ffb854',
      emissiveIntensity: 0.32,
      roughness: 0.35,
      metalness: 0.05,
    });
    const lanternMesh = glow.finish(lanternMat, `Greek & Co-op Porch Lanterns (${distKey})`);
    if (lanternMesh) {
      group.add(lanternMesh);
      glowMaterials.push({ mat: lanternMat, day: 0.24, night: 2.15 });
    }

    scene.add(group);
    clusters.push({ group, x: meta.x, z: meta.z, radius: meta.radius });
  }

  let lastX = Infinity, lastZ = Infinity, lastTier = -1, lastEvening = -1;

  return function updateGreekCoop(camera, tier = 1) {
    const evening = world.evening?.value ?? 0;
    if (Math.abs(evening - lastEvening) > 0.015) {
      lastEvening = evening;
      const dusk = T.MathUtils.smoothstep(evening, 0.2, 0.72);
      for (const item of glowMaterials) {
        item.mat.emissiveIntensity = item.day + (item.night - item.day) * dusk;
      }
    }
    if (!camera) return;
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 14) return;
    lastX = x;
    lastZ = z;
    lastTier = tier;
    const scale = tier === 0 ? 0.55 : tier === 1 ? 0.72 : 1.25;
    for (const c of clusters) {
      const r = c.radius * scale;
      const dx = c.x - x, dz = c.z - z;
      c.group.visible = dx * dx + dz * dz < r * r;
    }
  };
}
