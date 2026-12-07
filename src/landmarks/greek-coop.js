import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Purdue University Greek Life (Fraternities & Sororities) and ALL 12 Cooperative Houses
// Organized into 6 spatial districts with per-district merged geometry batches,
// single-draw-call high-DPI sign atlases, warm dusk porch lanterns, and distance culling
// so central campus viewpoints take zero draw-call or triangle overhead.

// Architectural archetypes:
// - 'colonial'       : Southern / Classical Greek Revival portico (4 tapered ivory columns, pediment, double doors, fanlight)
// - 'georgian'       : Collegiate Georgian brick/limestone portico with balustraded upper balcony & keystone arch
// - 'tudor'          : Steep brick/stone Tudor gable entry pavilion with cream stucco & half-timbering + pointed arch
// - 'craftsman'      : Full-width Purdue Cooperative Craftsman front porch with brick piers, timber columns, railing & porch bench
// - 'modernist'      : Flat-roofed modernist entry canopy, slim steel columns & projecting vertical accent pylon
// - 'modernist-deck' : Zeta Beta Tau raised red wooden front deck & overhanging flat fascia pavilion
// - 'tri-delt'       : Delta Delta Delta curved 2-story white 4-column rotunda portico
// - 'skulls'         : Phi Kappa Sigma ("Skulls", 234 Littleton St) white painted-brick flat-roofed mansion w/ 2-story pedimented pavilion, white balustraded parapet, north colonnade sunporch, "Phi Kappa Sigma / SKULLS" crest mural, cul-de-sac boulder & hoop
// - 'zbt-wing'       : Clean dark-brown modernist residential wing (no front portico or lawn monument)

// April 2026 Google Street View verified heights for all 20 Tower Acres buildings (consumed by src/world.js)
export const towerAcresHeights = {
  220568267: 9.8,  // Beta Upsilon Chi (BYX — The Fairway House), 2.5 stories (was 12.3m)
  301841256: 10.8, // Delta Upsilon, 3 stories (was 13.0m)
  301841257: 11.2, // Phi Kappa Psi, 3 stories (was 12.9m)
  301841330: 11.2, // Sigma Nu, 3 stories (was 13.2m)
  301841328: 10.8, // Theta Chi, 3 stories (was 13.9m)
  301841329: 7.4,  // Gamma Phi Beta, 2-story flat-roofed modernist (was 13.1m!)
  301841331: 10.4, // Alpha Phi, 3-story flat-roofed modernist precast concrete (was 13.5m)
  301841332: 10.2, // Zeta Beta Tau SE 3-story flat residential wing (was 13.0m)
  301841334: 7.6,  // Zeta Beta Tau NW 2-story front pavilion w/ red deck (was 12.3m!)
  301841602: 9.8,  // Alpha Chi Omega, 2.5-story mansard (was 13.7m)
  301841603: 10.6, // Alpha Sigma Phi, 3 stories (was 13.6m)
  301841607: 10.4, // Phi Sigma Rho, 3-story flat-roofed white/cream brick (was 13.7m)
  301841605: 10.4, // Alpha Epsilon Pi, 3-story flat-roofed dark brick/mansard (was 12.6m)
  301841608: 9.2,  // Alpha Gamma Delta, 2.5-story taupe gable (was 14.6m!)
  301841610: 7.6,  // Evans Scholars, 1.5-story brick w/ white cupola (was 14.5m!)
  301841609: 7.6,  // Circle Pines Cooperative, 2-story flat-roofed dark brick (was 15.1m!)
  301841600: 8.2,  // Chi Psi, 2-story red brick hipped (was 12.6m!)
  231217849: 11.2, // Crosswalk Commons, 3-story flat-roofed beige/brown (was 14.3m)
  301841601: 10.2, // Delta Zeta, 2.5-story buff brick steep twin-gable (was 14.8m!)
  301841333: 9.8,  // Delta Delta Delta, 2.5-story buff brick w/ curved rotunda portico (was 15.0m!)
  955677973: 10.6, // Phi Kappa Sigma ("Skulls", 234 Littleton St), 3-story white painted-brick flat-roofed mansion (was 12.9m)
  1497291150: 8.6, // 230 Littleton St (River Bluff House), 2-story brown-roofed house (was 12.0m)
  301934833: 9.2,  // Alpha Tau Omega (302 Waldron St), 2-story red brick Georgian hipped house (was 7.0m / 1 story)
};

const HOUSES = [
  // === DISTRICT 1: TOWER ACRES (100% April 2026 Google Street View verified — ALL 20 buildings) ===
  { id: 220568267, dist: 'tower-acres', kind: 'frat', arch: 'colonial', face: [-0.80, 0.60], roofRise: 2.9,
    name: 'Beta Upsilon Chi', letters: 'BYX', sub: 'BETA UPSILON CHI · FAIRWAY', addr: '1320 DAVID ROSS RD',
    accent: '#233b5c', brick: '#8d4f40', trim: '#ebe6dc', oneStoryPortico: true, gazebo: true },
  { id: 301841256, dist: 'tower-acres', kind: 'frat', arch: 'tudor', face: [0, 1], roofRise: 3.1,
    name: 'Delta Upsilon', letters: 'ΔΥ', sub: 'DELTA UPSILON · PURDUE', addr: '1300 W STADIUM AVE',
    accent: '#1b4776', brick: '#8c4c3d', trim: '#e2dacb' },
  { id: 301841257, dist: 'tower-acres', kind: 'frat', arch: 'colonial', face: [0.75, 0.66], roofRise: 3.2,
    name: 'Phi Kappa Psi', letters: 'ΦΚΨ', sub: 'PHI KAPPA PSI · IN DELTA', addr: '1307 TOWER DR',
    accent: '#1f4a32', brick: '#8e4d3e', trim: '#eee9df' },
  { id: 301841330, dist: 'tower-acres', kind: 'frat', arch: 'georgian', face: [-0.30, -0.95], roofRise: 3.2,
    name: 'Sigma Nu', letters: 'ΣΝ', sub: 'SIGMA NU · BETA ZETA', addr: '1301 TOWER DR',
    accent: '#232529', brick: '#8d4e3f', trim: '#e6dfd1' },
  { id: 301841328, dist: 'tower-acres', kind: 'frat', arch: 'georgian', face: [-0.35, 0.94], roofRise: 2.4,
    name: 'Theta Chi', letters: 'ΘΧ', sub: 'THETA CHI · ALPHA DELTA', addr: '800 DAVID ROSS RD',
    accent: '#821f24', brick: '#8d4c3e', trim: '#dfd4be' },
  { id: 301841329, dist: 'tower-acres', kind: 'soror', arch: 'modernist', face: [0.71, 0.71], roofRise: 0,
    name: 'Gamma Phi Beta', letters: 'ΓΦΒ', sub: 'GAMMA PHI BETA · DELTA IOTA', addr: '810 DAVID ROSS RD',
    accent: '#6b3e2e', brick: '#b79e80', trim: '#e4ddd0', towerAccent: '#9e8162' },
  { id: 301841331, dist: 'tower-acres', kind: 'soror', arch: 'modernist', face: [0.85, 0.52], roofRise: 0,
    name: 'Alpha Phi', letters: 'ΑΦ', sub: 'ALPHA PHI · GAMMA PI', addr: '801 DAVID ROSS RD',
    accent: '#6e1d2f', brick: '#cbc7be', trim: '#e8e5dd', towerAccent: '#bdb8ad' },
  { id: 301841332, dist: 'tower-acres', kind: 'frat', arch: 'zbt-wing', face: [0.60, 0.80], roofRise: 0,
    name: 'Zeta Beta Tau (Wing)', letters: 'ZBT', sub: 'ZETA BETA TAU · RESIDENTIAL', addr: '900 DAVID ROSS RD',
    accent: '#1e3e66', brick: '#4a3f3a', trim: '#e4e0d8' },
  { id: 301841334, dist: 'tower-acres', kind: 'frat', arch: 'modernist-deck', face: [-0.75, -0.66], roofRise: 0,
    name: 'Zeta Beta Tau', letters: 'ZBT', sub: 'ZETA BETA TAU · ALPHA ALPHA', addr: '900 DAVID ROSS RD',
    accent: '#1e3e66', brick: '#bfb49e', trim: '#e6e0d4', cupola: true },
  { id: 301841602, dist: 'tower-acres', kind: 'soror', arch: 'colonial', face: [0.75, 0.66], roofRise: 2.5,
    name: 'Alpha Chi Omega', letters: 'ΑΧΩ', sub: 'ALPHA CHI OMEGA · ALPHA BETA', addr: '851 DAVID ROSS RD',
    accent: '#7b222a', brick: '#8b4c3d', trim: '#ece7dc' },
  { id: 301841603, dist: 'tower-acres', kind: 'frat', arch: 'modernist', face: [0.85, 0.52], roofRise: 2.0,
    name: 'Alpha Sigma Phi', letters: 'ΑΣΦ', sub: 'ALPHA SIGMA PHI · ALPHA PI', addr: '951 DAVID ROSS RD',
    accent: '#7a1f26', brick: '#7e483c', trim: '#dcd4c5', towerAccent: '#6b3e35' },
  { id: 301841607, dist: 'tower-acres', kind: 'soror', arch: 'modernist', face: [0.85, 0.52], roofRise: 0,
    name: 'Phi Sigma Rho', letters: 'ΦΣΡ', sub: 'PHI SIGMA RHO · ALPHA', addr: '1001 DAVID ROSS RD',
    accent: '#8a1f32', brick: '#ded8cc', trim: '#f0ece3', towerAccent: '#c9bea9' },
  { id: 301841605, dist: 'tower-acres', kind: 'frat', arch: 'modernist', face: [0.35, 0.94], roofRise: 0,
    name: 'Alpha Epsilon Pi', letters: 'ΑΕΠ', sub: 'ALPHA EPSILON PI · PI UPSILON', addr: '1051 DAVID ROSS RD',
    accent: '#1d3f70', brick: '#64463c', trim: '#cfb991', towerAccent: '#4b3b34' },
  { id: 301841608, dist: 'tower-acres', kind: 'soror', arch: 'colonial', face: [0, 1], roofRise: 2.8,
    name: 'Alpha Gamma Delta', letters: 'ΑΓΔ', sub: 'ALPHA GAMMA DELTA · DELTA IOTA', addr: '1010 DAVID ROSS RD',
    accent: '#7a1f28', brick: '#b4ab9c', trim: '#eae5db', oneStoryPortico: true },
  { id: 301841610, dist: 'tower-acres', kind: 'frat', arch: 'georgian', face: [0.95, 0.30], roofRise: 2.8,
    name: 'Evans Scholars', letters: 'ES', sub: 'EVANS SCHOLARS · PURDUE', addr: '1001 HILLTOP DR',
    accent: '#1e5434', brick: '#8b4e3f', trim: '#eee9df', cupola: true },
  { id: 301841609, dist: 'tower-acres', kind: 'coop', arch: 'modernist', face: [-0.85, -0.52], roofRise: 0,
    name: 'Circle Pines Cooperative', letters: 'CP', sub: 'CIRCLE PINES COOPERATIVE', addr: '1000 DAVID ROSS RD',
    accent: '#234a78', brick: '#7c4539', trim: '#e4dfd6', towerAccent: '#6b3b32' },
  { id: 301841600, dist: 'tower-acres', kind: 'frat', arch: 'colonial', face: [-0.85, -0.52], roofRise: 2.5,
    name: 'Chi Psi', letters: 'ΧΨ', sub: 'CHI PSI · ALPHA DELTA', addr: '950 DAVID ROSS RD',
    accent: '#4a2661', brick: '#874b3d', trim: '#e8e2d5', oneStoryPortico: true },
  { id: 231217849, dist: 'tower-acres', kind: 'coop', arch: 'modernist', face: [0.90, 0.42], roofRise: 0,
    name: 'Crosswalk Commons', letters: 'CROSSWALK', sub: 'CROSSWALK COMMONS', addr: '925 HILLTOP DR',
    accent: '#24292e', brick: '#c2b39c', trim: '#ded8cc', towerAccent: '#7b6c5c' },
  { id: 301841601, dist: 'tower-acres', kind: 'soror', arch: 'tudor', face: [0.96, 0.28], roofRise: 3.4,
    name: 'Delta Zeta', letters: 'ΔΖ', sub: 'DELTA ZETA · BETA OMICRON', addr: '825 HILLTOP DR',
    accent: '#1e593e', brick: '#b69c7e', trim: '#ebe6dc' },
  { id: 301841333, dist: 'tower-acres', kind: 'soror', arch: 'tri-delt', face: [0.10, 0.99], roofRise: 3.0,
    name: 'Delta Delta Delta', letters: 'ΔΔΔ', sub: 'DELTA DELTA DELTA', addr: '1200 TOWER DR',
    accent: '#1b4776', brick: '#c5b08f', trim: '#f0ece3' },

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
  { id: 301934833, dist: 'island-south', kind: 'frat', arch: 'georgian', face: [-1, 0], roofRise: 2.45,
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
  { id: 1497291150, dist: 'littleton', kind: 'frat', arch: 'craftsman', face: [-1, 0], roofRise: 3.2,
    name: 'River Bluff House', letters: '230', sub: 'LITTLETON BLUFF HOUSE', addr: '230 LITTLETON ST',
    accent: '#2b4437', brick: '#977459', trim: '#e5ddcc' },
  { id: 955677971, dist: 'littleton', kind: 'frat', arch: 'tudor', face: [-1, 0], roofRise: 3.9,
    name: 'Sigma Chi', letters: 'ΣΧ', sub: 'SIGMA CHI · DELTA DELTA', addr: '202 LITTLETON ST',
    accent: '#1b476e', brick: '#8c4d3e', trim: '#ece6da' },
  { id: 955677968, dist: 'littleton', kind: 'frat', arch: 'tudor', face: [-1, 0], roofRise: 3.7,
    name: 'Beta Theta Pi', letters: 'ΒΘΠ', sub: 'BETA THETA PI · THE CASTLE', addr: '150 LITTLETON ST',
    accent: '#782230', brick: '#bcb09a', trim: '#e8e0cf' },
  { id: 955677969, dist: 'littleton', kind: 'frat', arch: 'tudor', face: [-1, 0], roofRise: 3.8,
    name: 'Littleton Bluff Manor', letters: '175', sub: 'LITTLETON BLUFF MANOR', addr: '175 LITTLETON ST',
    accent: '#3e2d25', brick: '#8e4f40', trim: '#e6ded0' },
  { id: 955677973, dist: 'littleton', kind: 'frat', arch: 'skulls', face: [-0.94, -0.35], roofRise: 0,
    name: 'Phi Kappa Sigma', letters: 'ΦΚΣ', sub: 'PHI KAPPA SIGMA · SKULLS', addr: '234 LITTLETON ST',
    accent: '#1c1e22', brick: '#eceae3', trim: '#f2f0ea' },
  { id: 955677976, dist: 'littleton', kind: 'frat', arch: 'georgian', face: [1, 0], roofRise: 3.5,
    name: 'Sigma Nu', letters: 'ΣΝ', sub: 'SIGMA NU · BETA ZETA', addr: '268 LITTLETON ST',
    accent: '#232529', brick: '#8d5444', trim: '#e2dacb' },
  { id: 970743900, dist: 'littleton-north', kind: 'frat', arch: 'sae', face: [-1, 0], roofRise: 3.8,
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
  'tower-acres':     { x: -975,  z: -610, radius: 375 },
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
  ['Beta Upsilon Chi (Fairway House)', 'Beta Upsilon Chi', -1123.7, -375.7, [-1156.0, -355.0, 0.05], '1320 David Ross Rd.', null, [-1132.0, -370.0]],
  ['Delta Delta Delta', 'Delta Delta Delta', -845.3, -556.6, [-845.0, -520.0, 0.05], '1200 Tower Dr.', null, [-845.0, -545.0]],
  ['Alpha Chi Omega', 'Alpha Chi Omega', -1072.8, -680.9, [-1042.0, -654.0, 0.05], '851 David Ross Rd.', null, [-1062.0, -672.0]],
  ['Zeta Beta Tau', 'Zeta Beta Tau', -972.5, -626.1, [-999.0, -642.0, 0.05], '900 David Ross Rd.', null, [-980.0, -631.0]],
  ['Phi Gamma Delta (FIJI)', 'Phi Gamma Delta', -421.5, -276.2, [-450.0, -276.0, 0.05], '640 N. Russell St.', null, [-434.0, -276.0]],
  ['Sigma Chi', 'Sigma Chi', 888.0, 401.0, [834.0, 402.0, 0.06], '202 Littleton St.', null, [878.0, 401.0]],
  ['Beta Theta Pi', 'Beta Theta Pi', 819.0, 530.0, [790.0, 518.0, 0.06], '150 Littleton St.', null, [818.0, 530.0]],
  ['Phi Kappa Sigma', 'Phi Kappa Sigma', 903.7, 332.9, [856.2, 307.2, 0.05], '234 Littleton St.', null, [901.0, 326.5]],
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

// Export exact front portico & steps clear zones for every Greek / Co-op house so
// procedural street/yard trees never spawn inside projecting portico roofs or stairs.
export function greekCoopPorticoClearZones(world) {
  if (!world?.buildings) return [];
  const lookup = new Map(world.buildings.map((b) => [b.id, b]));
  const zones = [];
  for (const house of HOUSES) {
    if (house.arch === 'zbt-wing') continue;
    const b = lookup.get(house.id);
    if (!b || !b.ring || b.ring.length < 3) continue;
    const edge = findFrontEdge(b, house.face || [1, 0], world);
    if (!edge) continue;
    if (house.arch === 'sae') {
      const cos = Math.cos(edge.angle), sin = Math.sin(edge.angle);
      zones.push([edge.mx + edge.nx * 5.2, edge.mz + edge.nz * 5.2, 8.8, 7.6]);
      zones.push([edge.mx + 5.2 * cos + 9.0 * sin, edge.mz - 5.2 * sin + 9.0 * cos, 4.6, 4.6]);
      zones.push([edge.mx + 7.5 * cos + 2.8 * sin, edge.mz - 7.5 * sin + 2.8 * cos, 6.2, 4.8]);
    } else {
      zones.push([edge.mx + edge.nx * 2.6, edge.mz + edge.nz * 2.6, 6.2, 5.2]);
    }
  }
  return zones;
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

  // Choose 2-story monumental portico if eaves >= 7.8m (unless house specifies a 1-story portico)
  const twoStory = !h.oneStoryPortico && eavesH >= 7.8;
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

// 5. Modernist Flat-Roofed Entry Canopy & Projecting Entry Accent (Gamma Phi Beta, Alpha Phi, Phi Sigma Rho, AEPi, Circle Pines, Alpha Sigma Phi, Crosswalk Commons)
function buildModernistEntry(wf, h, eavesH, wallLen, signParts, uv) {
  const deckW = Math.min(Math.max(4.6, wallLen * 0.28), 6.8);
  const deckD = 2.15;
  const deckH = 0.44;
  addEntryBase(wf, h, 1.56, deckW, deckD, deckH, false);

  const canopyY = Math.min(eavesH - 0.9, 3.45);
  // Crisp architectural flat canopy slab & dark metal fascia edge
  wf.box(deckW + 0.45, 0.26, deckD + 0.45, 0, canopyY, deckD * 0.5 + 0.12, h.trim, 3);
  wf.box(deckW + 0.52, 0.10, deckD + 0.52, 0, canopyY + 0.14, deckD * 0.5 + 0.12, PALETTE.iron, 0);
  // Slim steel tubular canopy columns
  for (const s of [-1, 1]) {
    wf.box(0.16, canopyY - deckH, 0.16, s * (deckW * 0.44), deckH + (canopyY - deckH) * 0.5, deckD - 0.18, PALETTE.iron, 0);
  }

  // Projecting modern vertical accent pylon / stair tower above the canopy (characteristic of Gamma Phi Beta, Alpha Phi, Crosswalk)
  const towerH = Math.max(2.6, eavesH - 0.25);
  const towerW = Math.min(deckW * 0.62, 4.2);
  wf.box(towerW, towerH, 0.58, 0, towerH * 0.5 + 0.1, 0.28, h.towerAccent || h.brick, 4);
  // Clean parapet cap
  wf.box(towerW + 0.18, 0.16, 0.72, 0, towerH + 0.16, 0.28, h.trim, 3);

  // High-mounted modern facade Greek letters plaque
  const signW = Math.min(towerW * 0.72, 2.65);
  const signH = 0.76;
  const angle = Math.atan2(wf.toWorld(0, 0, 1)[0] - wf.toWorld(0, 0, 0)[0], wf.toWorld(0, 0, 1)[2] - wf.toWorld(0, 0, 0)[2]);
  const signY = Math.min(towerH - 0.85, canopyY + 1.85);
  const [sx, sy, sz] = wf.toWorld(0, signY, 0.60);
  addAtlasQuad(signParts, signW, signH, sx, sy, sz, angle, uv.frieze);
}

// 6. Zeta Beta Tau Front Pavilion — Raised Red Wooden Deck & Overhanging Flat Fascia (`301841334`, 900 David Ross Rd)
function buildZbtDeckEntry(wf, h, eavesH, wallLen, signParts, uv) {
  const deckW = Math.min(Math.max(8.2, wallLen * 0.72), 12.6);
  const deckD = 3.6;
  const deckH = 0.86;
  const redDeck = '#8d2f2b';
  const darkBase = '#2b2c30';

  // Dark base skirt + raised red-painted wooden deck platform
  wf.box(deckW, deckH + 0.9, deckD, 0, (deckH - 0.9) * 0.5, deckD * 0.5, darkBase, 0);
  wf.box(deckW + 0.16, 0.14, deckD + 0.16, 0, deckH + 0.07, deckD * 0.5, redDeck, 0);

  // Red wooden perimeter deck railing
  const railY = deckH + 0.14;
  wf.box(deckW + 0.12, 0.10, 0.10, 0, railY + 0.88, deckD - 0.04, redDeck, 0);
  wf.box(deckW + 0.12, 0.08, 0.08, 0, railY + 0.22, deckD - 0.04, redDeck, 0);
  for (let u = -deckW * 0.48; u <= deckW * 0.48 + 0.05; u += 1.05) {
    wf.box(0.08, 0.88, 0.08, u, railY + 0.44, deckD - 0.04, redDeck, 0);
  }
  for (const s of [-1, 1]) {
    wf.box(0.10, 0.10, deckD, s * (deckW * 0.49), railY + 0.88, deckD * 0.5, redDeck, 0);
  }

  // Wide cantilevered tan overhang roof fascia
  const roofY = Math.min(eavesH - 0.1, 6.8);
  wf.box(deckW + 1.2, 0.36, 1.45, 0, roofY, 0.65, h.brick, 3);

  // Double glass entrance + lanterns
  wf.box(2.2, 2.35, 0.12, 0, railY + 1.18, 0.08, PALETTE.glassWarm, 5);
  for (const s of [-1, 1]) wf.lantern(s * 1.45, railY + 1.95, 0.24);

  // Silver ZBT letters centered above front doors
  const angle = Math.atan2(wf.toWorld(0, 0, 1)[0] - wf.toWorld(0, 0, 0)[0], wf.toWorld(0, 0, 1)[2] - wf.toWorld(0, 0, 0)[2]);
  const [sx, sy, sz] = wf.toWorld(0, railY + 2.85, 0.22);
  addAtlasQuad(signParts, 2.4, 0.76, sx, sy, sz, angle, uv.frieze);
}

// 7. Delta Delta Delta Iconic Curved 2-Story White 4-Column Rotunda Portico (`301841333`, 1200 Tower Dr)
function buildTriDeltRotunda(wf, h, eavesH, wallLen, signParts, uv) {
  const r = 3.25;
  const deckH = 0.68;
  addEntryBase(wf, h, 1.52, r * 1.9, r * 0.92, deckH);

  const entabY = Math.min(eavesH - 0.95, 6.45);
  const colBottom = deckH + 0.15;
  const colH = Math.max(4.4, entabY - colBottom - 0.22);

  // 4 tall tapered white classical columns arranged along a semicircular arc
  for (const ang of [-1.05, -0.36, 0.36, 1.05]) {
    const cu = Math.sin(ang) * (r - 0.28);
    const cv = Math.cos(ang) * (r - 0.28) + 0.15;
    wf.box(0.56, 0.26, 0.56, cu, colBottom + 0.13, cv, PALETTE.limestone, 3);
    wf.cyl(0.20, 0.25, colH, 10, cu, colBottom + 0.26 + colH * 0.5, cv, h.trim, 3);
    wf.box(0.56, 0.22, 0.56, cu, entabY - 0.11, cv, h.trim, 3);
  }

  // Semicircular white rotunda drum entablature & cornice cap
  wf.cyl(r + 0.12, r + 0.12, 0.82, 16, 0, entabY + 0.41, 0.15, h.trim, 3);
  wf.cyl(r + 0.28, r + 0.24, 0.18, 16, 0, entabY + 0.88, 0.15, PALETTE.limestone, 3);
  // 2nd-story curved balcony slab & balustrade inside the rotunda
  const balY = deckH + 3.35;
  wf.cyl(r * 0.66, r * 0.66, 0.14, 14, 0, balY, 0.15, h.trim, 3);
  for (const ang of [-0.95, -0.55, -0.18, 0.18, 0.55, 0.95]) {
    wf.box(0.06, 0.72, 0.06, Math.sin(ang) * (r * 0.62), balY + 0.40, Math.cos(ang) * (r * 0.62) + 0.15, h.trim, 0);
  }

  // ΔΔΔ letters centered on the curved rotunda frieze
  const angle = Math.atan2(wf.toWorld(0, 0, 1)[0] - wf.toWorld(0, 0, 0)[0], wf.toWorld(0, 0, 1)[2] - wf.toWorld(0, 0, 0)[2]);
  const [sx, sy, sz] = wf.toWorld(0, entabY + 0.42, r + 0.30);
  addAtlasQuad(signParts, 2.55, 0.72, sx, sy, sz, angle, uv.frieze);
}

// 7b. Phi Kappa Sigma ("Skulls", 234 Littleton St — OSM 955677973)
// Photo-calibrated against purdueskulls.com photography & 2025 aerials:
// Crisp white painted-brick 3-story flat-roofed mansion with white balustraded parapet,
// 2-story projecting pedimented front pavilion (black "2 3 4" door, 4 columns, ΦΚΣ frieze),
// north-end white colonnade sunporch w/ X-lattice rooftop railing, massive "Phi Kappa Sigma / SKULLS"
// heraldic crest mural on the south wing NNW wall, front cul-de-sac ΦΚΣ SKULLS boulder, and hoop.
function createSkullsArtworkMaterial() {
  if (typeof document === 'undefined') return null;
  const W = 512, H = 1024;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // --- TOP PANEL (y = 0..720): Massive "Phi Kappa Sigma / SKULLS" Crest Mural on white painted brick ---
  ctx.fillStyle = '#eceae3';
  ctx.fillRect(0, 0, W, 720);
  // Subtle painted-brick mortar lines across the mural face
  ctx.strokeStyle = 'rgba(135,132,124,0.18)';
  ctx.lineWidth = 1;
  for (let row = 0; row < 48; row++) {
    const y = row * 15;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    const off = (row % 2) * 22;
    for (let x = off; x < W; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 15); ctx.stroke();
    }
  }

  // Top Gothic blackletter banner: "Phi Kappa Sigma" bounded by crisp black horizontal rules
  ctx.fillStyle = '#181a1d';
  ctx.fillRect(14, 24, W - 28, 10);
  ctx.fillRect(14, 118, W - 28, 10);
  ctx.font = '700 50px "Old English Text MT", "Blackletter", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Phi Kappa Sigma', W * 0.5, 76, W - 44);

  // Main black-bordered crest mural frame (y = 128..696)
  ctx.strokeStyle = '#181a1d';
  ctx.lineWidth = 9;
  ctx.strokeRect(56, 128, W - 112, 566);

  // Arched gold-and-black "SKULLS" header inside the frame
  ctx.save();
  ctx.font = '900 54px Georgia, serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#16181a';
  ctx.fillStyle = '#d3a947';
  const word = 'SKULLS';
  const angles = [-0.26, -0.15, -0.05, 0.05, 0.15, 0.26];
  for (let i = 0; i < word.length; i++) {
    ctx.save();
    ctx.translate(W * 0.5 + (i - 2.5) * 42, 200 + Math.abs(i - 2.5) * 6);
    ctx.rotate(angles[i]);
    ctx.strokeText(word[i], 0, 0);
    ctx.fillText(word[i], 0, 0);
    ctx.restore();
  }
  ctx.restore();

  // Skull & crossed bones directly below "SKULLS"
  const sx = W * 0.5, sy = 282;
  ctx.strokeStyle = '#17191c';
  ctx.fillStyle = '#f2f0ea';
  ctx.lineWidth = 4;
  // Crossed bones
  for (const ang of [-0.34, 0.34]) {
    ctx.save();
    ctx.translate(sx, sy + 44);
    ctx.rotate(ang);
    ctx.fillRect(-58, -6, 116, 12);
    ctx.strokeRect(-58, -6, 116, 12);
    for (const ex of [-58, 58]) for (const ey of [-5, 5]) {
      ctx.beginPath(); ctx.arc(ex, ey, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  // Skull cranium + jaw
  ctx.beginPath(); ctx.ellipse(sx, sy, 28, 25, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillRect(sx - 16, sy + 16, 32, 16);
  ctx.strokeRect(sx - 16, sy + 16, 32, 16);
  // Eye sockets, nose & teeth
  ctx.fillStyle = '#17191c';
  ctx.beginPath(); ctx.arc(sx - 10, sy + 2, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(sx + 10, sy + 2, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(sx, sy + 8); ctx.lineTo(sx - 4, sy + 16); ctx.lineTo(sx + 4, sy + 16); ctx.closePath(); ctx.fill();
  for (const tx of [-9, -3, 3, 9]) {
    ctx.beginPath(); ctx.moveTo(sx + tx, sy + 20); ctx.lineTo(sx + tx, sy + 32); ctx.stroke();
  }

  // Heraldic Coat-of-Arms Shield (4 quarters: gold, teal-slate, black, gold) + central Maltese cross
  const shX = W * 0.5, shY = 356, shW = 196, shH = 224;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(shX - shW * 0.5, shY);
  ctx.lineTo(shX + shW * 0.5, shY);
  ctx.lineTo(shX + shW * 0.5, shY + shH * 0.62);
  ctx.quadraticCurveTo(shX + shW * 0.44, shY + shH * 0.90, shX, shY + shH);
  ctx.quadraticCurveTo(shX - shW * 0.44, shY + shH * 0.90, shX - shW * 0.5, shY + shH * 0.62);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  // Top-left gold, top-right muted slate-teal, bottom-left black, bottom-right gold
  ctx.fillStyle = '#c89b3c'; ctx.fillRect(shX - shW * 0.5, shY, shW * 0.5, shH * 0.52);
  ctx.fillStyle = '#2f5d6b'; ctx.fillRect(shX, shY, shW * 0.5, shH * 0.52);
  ctx.fillStyle = '#181a1d'; ctx.fillRect(shX - shW * 0.5, shY + shH * 0.52, shW * 0.5, shH * 0.48);
  ctx.fillStyle = '#c89b3c'; ctx.fillRect(shX, shY + shH * 0.52, shW * 0.5, shH * 0.48);
  // Subtle quarter dividers
  ctx.strokeStyle = '#15171a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(shX, shY + shH); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shX - shW * 0.5, shY + shH * 0.52); ctx.lineTo(shX + shW * 0.5, shY + shH * 0.52); ctx.stroke();
  // Emblem silhouettes in quarters (scroll, stars, golden lamp, key)
  ctx.fillStyle = '#e7cf8e';
  ctx.beginPath(); ctx.arc(shX - 46, shY + 58, 22, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#17191c'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#e7cf8e';
  ctx.beginPath(); ctx.ellipse(shX - 46, shY + 162, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#17191c';
  ctx.fillRect(shX + 34, shY + 136, 16, 48);
  ctx.fillRect(shX + 26, shY + 136, 32, 10);
  ctx.fillRect(shX + 34, shY + 158, 24, 9);
  ctx.fillStyle = '#e8c45e';
  for (const [ox, oy] of [[28, 34], [62, 34], [45, 62], [28, 86], [62, 86]]) {
    ctx.beginPath(); ctx.arc(shX + ox, shY + oy, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Center Maltese Cross medallion
  ctx.fillStyle = '#d3a947'; ctx.strokeStyle = '#15171a'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(shX - 24, shY + 88); ctx.lineTo(shX + 24, shY + 88);
  ctx.lineTo(shX + 10, shY + 114); ctx.lineTo(shX + 24, shY + 140);
  ctx.lineTo(shX - 24, shY + 140); ctx.lineTo(shX - 10, shY + 114);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#17191c'; ctx.lineWidth = 7; ctx.stroke();
  ctx.restore();

  // Curved gold bottom motto scroll: "STELLIS AEQUUS DURANDO"
  ctx.save();
  ctx.fillStyle = '#d6b05c';
  ctx.strokeStyle = '#17191c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(92, 610);
  ctx.quadraticCurveTo(W * 0.5, 658, W - 92, 610);
  ctx.lineTo(W - 84, 650);
  ctx.quadraticCurveTo(W * 0.5, 696, 84, 650);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#17191c';
  ctx.font = '700 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STELLIS AEQUUS DURANDO', W * 0.5, 648, 285);
  ctx.restore();

  // --- BOTTOM-LEFT PANEL (x = 0..256, y = 720..948): Matte black front door w/ diagonal gold "2 3 4" ---
  ctx.fillStyle = '#1d1f23';
  ctx.fillRect(0, 720, 256, 228);
  ctx.strokeStyle = '#2d3036';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 738, 208, 88);
  ctx.strokeRect(24, 840, 208, 92);
  ctx.fillStyle = '#d8b768';
  ctx.font = '700 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('2', 102, 774);
  ctx.fillText('3', 128, 800);
  ctx.fillText('4', 154, 826);

  // --- BOTTOM-LEFT STRIP (x = 0..256, y = 948..1024): Crisp white entablature frieze w/ black "ΦΚΣ" ---
  ctx.fillStyle = '#f2f0ea';
  ctx.fillRect(0, 948, 256, 76);
  ctx.fillStyle = '#1b1d20';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText('ΦΚΣ', 128, 990);

  // --- BOTTOM-RIGHT PANEL (x = 256..512, y = 720..1024): Weathered granite boulder w/ bold black "ΦΚΣ / SKULLS" ---
  ctx.fillStyle = '#b9b4aa';
  ctx.fillRect(256, 720, 256, 304);
  for (let i = 0; i < 420; i++) {
    const gx = 256 + ((i * 73) % 256);
    const gy = 720 + ((i * 131) % 304);
    ctx.fillStyle = i % 2 ? 'rgba(80,76,70,0.16)' : 'rgba(235,232,226,0.16)';
    ctx.fillRect(gx, gy, 4 + (i % 5), 3 + (i % 4));
  }
  ctx.fillStyle = '#1a1c1f';
  ctx.textAlign = 'center';
  ctx.font = '700 84px Georgia, serif';
  ctx.fillText('ΦΚΣ', 384, 845, 224);
  ctx.font = '800 44px system-ui, -apple-system, sans-serif';
  ctx.fillText('SKULLS', 384, 938, 220);

  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return new T.MeshLambertMaterial({ map: tex });
}

function buildSkullsHouse(batch, glow, wf, h, b, eavesH, wallTop, wallLen, signParts, uv, world, group) {
  const whiteBrick = '#eceae3';
  const whiteTrim = '#f2f0ea';
  const whiteRail = '#e4e2da';
  const stonePlinth = '#d5d1c7';
  const darkSash = '#22262b';
  const skullsArtParts = [];

  // 1. Center 2-Story Projecting White Brick Pedimented Pavilion (v = 0..1.42m, u = -2.35..+2.35m)
  const pavW = 4.65, pavD = 1.42, pavH = 7.05;
  wf.box(pavW + 0.16, 1.05, pavD + 0.14, 0, -0.35, pavD * 0.5, stonePlinth, 3);
  wf.box(pavW, pavH, pavD, 0, pavH * 0.5, pavD * 0.5, whiteBrick, 1);

  // Classical 1st-floor entry surround (4 white columns/pilasters, matte black "2 3 4" door, sidelights, ΦΚΣ frieze)
  const entabY = 3.45;
  const colV = pavD + 0.16;
  for (const cu of [-1.85, -0.92, 0.92, 1.85]) {
    wf.box(0.42, 0.24, 0.42, cu, 0.14, colV, stonePlinth, 3);
    wf.cyl(0.14, 0.16, entabY - 0.42, 8, cu, 0.26 + (entabY - 0.42) * 0.5, colV, whiteTrim, 3);
    wf.box(0.40, 0.18, 0.40, cu, entabY - 0.08, colV, whiteTrim, 3);
  }
  // Molded 1st-floor white entablature & cornice shelf
  wf.box(pavW + 0.34, 0.58, pavD + 0.56, 0, entabY + 0.29, pavD * 0.5 + 0.14, whiteTrim, 3);
  wf.box(pavW + 0.52, 0.14, pavD + 0.72, 0, entabY + 0.62, pavD * 0.5 + 0.18, whiteRail, 3);
  // Crisp black "ΦΚΣ" on matching white entablature frieze (matches purdueskulls.com photography)
  const frontAngle = Math.atan2(wf.toWorld(0, 0, 1)[0] - wf.toWorld(0, 0, 0)[0], wf.toWorld(0, 0, 1)[2] - wf.toWorld(0, 0, 0)[2]);
  const [fx, fy, fz] = wf.toWorld(0, entabY + 0.29, pavD + 0.44);
  addAtlasQuad(skullsArtParts, 1.55, 0.46, fx, fy, fz, frontAngle, [0.02, 0.005, 0.48, 0.072]);

  // Sidelights, white arch fanlight trim & matte black "2 3 4" door quad
  wf.box(1.38, 2.38, 0.08, 0, 1.36, pavD + 0.03, whiteTrim, 3);
  wf.box(1.12, 0.44, 0.06, 0, 2.74, pavD + 0.04, whiteTrim, 3);
  for (const s of [-1, 1]) {
    wf.box(0.36, 1.56, 0.06, s * 1.38, 1.62, pavD + 0.04, '#36434d', 0);
    wf.box(0.44, 0.10, 0.10, s * 1.38, 0.80, pavD + 0.06, whiteTrim, 3);
    wf.lantern(s * 2.15, 2.35, pavD + 0.18);
  }
  const [dx, dy, dz] = wf.toWorld(0, 1.34, pavD + 0.09);
  addAtlasQuad(skullsArtParts, 1.12, 2.18, dx, dy, dz, frontAngle, [0.02, 0.080, 0.48, 0.29]);

  // Low broad white concrete entry stoop + compact evergreen bushes flanking the pavilion
  wf.box(4.8, 0.22, 1.05, 0, 0.08, pavD + 0.55, stonePlinth, 3);
  for (const s of [-1, 1]) {
    wf.box(1.75, 0.92, 0.85, s * 3.2, 0.26, 0.58, PALETTE.hedge, 0);
    wf.box(1.60, 0.18, 0.72, s * 3.2, 0.78, 0.58, PALETTE.hedgeLit, 0);
  }

  // 2nd-floor pavilion sash windows (3-window grouping w/ crisp white muntins) + white triangular pediment
  for (const [wu, ww] of [[-1.32, 0.74], [0, 0.96], [1.32, 0.74]]) {
    wf.box(ww + 0.14, 1.48, 0.08, wu, 5.38, pavD + 0.02, whiteTrim, 3);
    wf.box(ww, 1.34, 0.06, wu, 5.38, pavD + 0.05, darkSash, 0);
    wf.box(ww - 0.10, 1.22, 0.05, wu, 5.38, pavD + 0.07, '#3c4954', 0);
    wf.box(ww - 0.08, 0.05, 0.06, wu, 5.38, pavD + 0.08, whiteTrim, 3);
    wf.box(0.05, 1.24, 0.06, wu, 5.38, pavD + 0.08, whiteTrim, 3);
    wf.box(ww + 0.18, 0.09, 0.14, wu, 4.62, pavD + 0.06, whiteTrim, 3);
  }
  wf.box(pavW + 0.46, 0.24, pavD + 0.36, 0, pavH + 0.12, pavD * 0.5 + 0.06, whiteTrim, 3);
  const pedH = 1.45;
  wf.gable(pavW + 0.32, pedH, pavD + 0.24, 0, pavH + 0.24, pavD * 0.5 + 0.06, whiteBrick, 3);
  const halfW = (pavW + 0.62) * 0.5;
  const slopeLen = Math.hypot(halfW, pedH) + 0.14;
  const tilt = Math.atan2(pedH, halfW);
  for (const s of [-1, 1]) {
    wf.box(slopeLen, 0.14, pavD + 0.42, s * halfW * 0.5, pavH + 0.28 + pedH * 0.5, pavD * 0.5 + 0.08, whiteTrim, 3, 0, -s * tilt);
  }

  // 2. White Classical Balustraded Rooftop Parapet crowning the 19.1m flat front roofline + white chimney
  const paraBase = wallTop - wf.toWorld(0, 0, 0)[1];
  wf.box(wallLen + 0.45, 0.24, 0.58, 0, paraBase + 0.04, 0.16, whiteTrim, 3);
  wf.box(wallLen + 0.20, 0.14, 0.30, 0, paraBase + 0.96, 0.06, whiteTrim, 3);
  const pierUs = [-9.35, -5.60, -1.85, 1.85, 5.60, 9.35];
  for (const pu of pierUs) {
    wf.box(0.68, 0.96, 0.38, pu, paraBase + 0.52, 0.06, whiteBrick, 3);
    wf.box(0.78, 0.12, 0.46, pu, paraBase + 1.04, 0.06, whiteTrim, 3);
  }
  // Baluster rail bays between piers
  for (let bi = 0; bi < pierUs.length - 1; bi++) {
    const u0 = pierUs[bi] + 0.55, u1 = pierUs[bi + 1] - 0.55;
    for (let u = u0; u <= u1 + 0.01; u += 0.48) {
      wf.box(0.08, 0.72, 0.08, u, paraBase + 0.52, 0.06, whiteRail, 3);
    }
  }
  // Narrow white painted-brick rooftop chimney matching pks_2.jpg
  wf.box(0.85, 2.35, 0.65, -0.45, paraBase + 1.05, -2.4, whiteBrick, 1);
  wf.box(0.98, 0.14, 0.78, -0.45, paraBase + 2.25, -2.4, whiteTrim, 3);

  // 3. Left (North-End) 1-Story White Colonnade Sunporch w/ Glazed Bays & X-Lattice Rooftop Deck (pks_1.jpg & pks_2.jpg)
  const spU = -11.15, spW = 3.60, spD = 6.2, spH = 3.65;
  wf.box(spW + 0.15, 1.15, spD + 0.15, spU, -0.35, -2.6, stonePlinth, 3);
  wf.box(spW - 0.55, spH, spD - 0.55, spU, spH * 0.5, -2.6, whiteBrick, 1);
  // Tall square white porch columns + recessed sunroom windows along front face
  for (const cu of [spU - 1.55, spU - 0.1, spU + 1.45]) {
    wf.box(0.36, spH, 0.36, cu, spH * 0.5, 0.35, whiteTrim, 3);
    wf.box(0.46, 0.16, 0.46, cu, spH - 0.10, 0.35, whiteTrim, 3);
  }
  for (const wu of [spU - 0.82, spU + 0.68]) {
    wf.box(0.92, 1.85, 0.08, wu, 1.82, 0.22, '#3a4752', 0);
    wf.box(0.96, 0.06, 0.10, wu, 1.82, 0.24, whiteTrim, 3);
  }
  // Sunporch white cornice + rooftop deck X-lattice white balustrade
  wf.box(spW + 0.30, 0.34, spD + 0.30, spU, spH + 0.14, -2.6, whiteTrim, 3);
  const deckY = spH + 0.32;
  wf.box(spW + 0.12, 0.10, 0.10, spU, deckY + 0.88, 0.42, whiteTrim, 3);
  wf.box(0.10, 0.10, spD + 0.12, spU - spW * 0.5, deckY + 0.88, -2.6, whiteTrim, 3);
  for (const du of [spU - 1.65, spU - 0.55, spU + 0.55, spU + 1.65]) {
    wf.box(0.14, 0.92, 0.14, du, deckY + 0.46, 0.42, whiteTrim, 3);
  }
  for (let i = 0; i < 3; i++) {
    const mu = spU - 1.10 + i * 1.10;
    wf.box(0.06, 1.18, 0.06, mu, deckY + 0.45, 0.42, whiteRail, 3, 0, 0.72);
    wf.box(0.06, 1.18, 0.06, mu, deckY + 0.45, 0.42, whiteRail, 3, 0, -0.72);
  }

  // 4. Massive "Phi Kappa Sigma / SKULLS" Heraldic Crest Mural on South Wing NNW Wall (v20 -> v21: (894.2,333.2) -> (899.1,335.0))
  const mAx = 894.2, mAz = 333.2, mBx = 899.1, mBz = 335.0;
  const mDx = mBx - mAx, mDz = mBz - mAz;
  const mLen = Math.hypot(mDx, mDz);
  const mMx = (mAx + mBx) * 0.5, mMz = (mAz + mBz) * 0.5;
  const mNx = mDz / mLen, mNz = -mDx / mLen; // outward normal (+0.345, -0.939) NNE into parking lot
  const mAngle = Math.atan2(mNx, mNz);
  const mGround = world.ground(mMx, mMz);
  const mWallH = Math.max(8.5, wallTop - mGround);
  // Crisp blank white painted-brick backing covering any procedural windows on the mural end wall + flush white parapet cap
  batch.box(mLen + 0.12, mWallH + 0.3, 0.14, mMx + mNx * 0.04, mGround + mWallH * 0.5, mMz + mNz * 0.04, whiteBrick, 1, mAngle);
  batch.box(mLen + 0.24, 0.20, 0.36, mMx + mNx * 0.06, wallTop + 0.10, mMz + mNz * 0.06, whiteTrim, 3, mAngle);
  batch.box(mLen + 0.14, 0.58, 0.26, mMx + mNx * 0.02, wallTop + 0.44, mMz + mNz * 0.02, whiteBrick, 3, mAngle);
  // High-DPI painted mural quad mounted cleanly proud of the white brick wall
  const muralW = 4.90, muralH = 6.55;
  const muralY = wallTop - muralH * 0.5 - 0.42;
  addAtlasQuad(skullsArtParts, muralW, muralH, mMx + mNx * 0.14, muralY, mMz + mNz * 0.14, mAngle, [0.01, 0.305, 0.99, 0.995]);

  // 5. Iconic Front Yard "ΦΚΣ / SKULLS" Boulder on Littleton Cul-de-Sac Grassy Island (pks_2.jpg foreground)
  const bx = 862.5, bz = 305.5;
  const by = world.ground(bx, bz);
  const boulderGeo = new T.IcosahedronGeometry(0.95, 1);
  boulderGeo.scale(1.18, 0.82, 0.92);
  boulderGeo.rotateY(0.45);
  boulderGeo.translate(bx, by + 0.62, bz);
  batch.add(boulderGeo, '#bcb7ad', 3);
  // River-cobble border ring around the boulder base
  for (let i = 0; i < 12; i++) {
    const ca = (i / 12) * Math.PI * 2;
    const cx = bx + Math.cos(ca) * 1.28, cz = bz + Math.sin(ca) * 1.05;
    batch.box(0.28, 0.16, 0.24, cx, world.ground(cx, cz) + 0.06, cz, i % 2 ? '#c4bfb5' : '#9f9a90', 3, ca);
  }
  // Bold black "ΦΚΣ / SKULLS" lettering quad angled cleanly on the front face of the boulder toward Littleton St
  const bFaceAng = Math.atan2(-0.82, -0.57);
  addAtlasQuad(skullsArtParts, 1.18, 0.92, bx - 0.72, by + 0.74, bz - 0.50, bFaceAng, [0.52, 0.01, 0.98, 0.29]);

  // 6. Parking Lot Basketball Hoop in front of the white Skulls house (pks_2.jpg center)
  const hx = 892.2, hz = 322.0;
  const hy = world.ground(hx, hz);
  batch.box(0.14, 3.35, 0.14, hx, hy + 1.67, hz, '#22262b', 0, frontAngle);
  batch.box(0.10, 0.10, 0.85, hx - 0.38, hy + 3.22, hz - 0.14, '#22262b', 0, frontAngle);
  batch.box(1.52, 1.02, 0.06, hx - 0.78, hy + 3.40, hz - 0.29, '#e7ecee', 3, frontAngle);
  batch.box(1.58, 0.06, 0.08, hx - 0.78, hy + 3.92, hz - 0.29, '#22262b', 0, frontAngle);
  batch.box(1.58, 0.06, 0.08, hx - 0.78, hy + 2.88, hz - 0.29, '#22262b', 0, frontAngle);
  batch.box(0.46, 0.05, 0.46, hx - 1.02, hy + 3.05, hz - 0.38, '#d45a2a', 0, frontAngle);
  batch.cyl(0.20, 0.13, 0.42, 7, hx - 1.02, hy + 2.82, hz - 0.38, '#eeece6', 0);

  if (skullsArtParts.length) {
    const artMat = createSkullsArtworkMaterial();
    if (artMat) {
      const mergedArt = mergeGeometries(skullsArtParts, false);
      const artMesh = new T.Mesh(mergedArt, artMat);
      artMesh.name = 'Phi Kappa Sigma (Skulls) Mural & Signage';
      group.add(artMesh);
    }
    for (const p of skullsArtParts) p.dispose();
  }
}

// 7c. Sigma Alpha Epsilon (Indiana Beta, 406 Littleton St — OSM 970743900)
// Bespoke hillside Tudor entrance aligned with the building's true first-floor masonry water table,
// framed by the iconic pair of sculpted seated roaring charcoal-bronze SAE lions on red-brick &
// Indiana-limestone pedestals, a terrain-conforming brick & limestone-curbed approach promenade,
// stepped brick retaining terrace walls with boxwood hedges, and a slope-grounded ΣΑΕ monument sign.
// All geometry merges into the existing littleton-north batch (+0 extra draw calls).
function addSlopedSlab(batch, p00, p10, p11, p01, y00, y10, y11, y01, botY, color, finish = 0) {
  // Corner order in local (u, v): p00=(u0,v0), p01=(u0,v1), p11=(u1,v1), p10=(u1,v0) -> CCW from +Y
  const top = [
    [p00[0], y00, p00[1]],
    [p01[0], y01, p01[1]],
    [p11[0], y11, p11[1]],
    [p10[0], y10, p10[1]],
  ];
  const bot = top.map(([x, , z]) => [x, botY, z]);
  const pos = [];
  const pushTri = (a, b, c) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  // Top face (outward normal +Y)
  pushTri(top[0], top[1], top[2]);
  pushTri(top[0], top[2], top[3]);
  // Four vertical skirt walls (outward normals)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pushTri(top[i], bot[i], bot[j]);
    pushTri(top[i], bot[j], top[j]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  batch.add(g, color, finish);
}

// Sculpted seated roaring charcoal-bronze / weathered dark-stone SAE Lion (~240 tris, ~1.05m tall, merged into batch)
function addSaeLion(batch, x, y, z, angle, mirror = 1) {
  const BRONZE_DARK = '#46423c';
  const BRONZE_MID  = '#625c53';
  const BRONZE_LITE = '#857d70';
  const PLINTH_COL  = '#413e39';

  const place = (g, lx, ly, lz, color, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(lx, ly, lz);
    if (angle) g.rotateY(angle);
    g.translate(x, y, z);
    batch.add(g, color, 2);
  };

  // 1. Integral cast-bronze statue plinth (12 tris)
  place(new T.BoxGeometry(0.56, 0.09, 0.94), 0, 0.045, 0.0, PLINTH_COL);

  // 2. Seated rump / pelvis core (12 tris) + sculpted muscular haunches (2 x 20 = 40 tris)
  place(new T.BoxGeometry(0.32, 0.28, 0.36), 0, 0.22, -0.21, BRONZE_MID, -0.18);
  for (const s of [-1, 1]) {
    place(new T.IcosahedronGeometry(0.165, 0), s * 0.165, 0.23, -0.18, BRONZE_MID, 0.15, s * 0.25, 0, 0.78, 1.05, 1.28);
  }

  // 3. Curled lion tail wrapping symmetrically around outer haunch onto plinth (12 tris)
  place(new T.BoxGeometry(0.062, 0.062, 0.28), mirror * 0.19, 0.14, -0.20, BRONZE_DARK, 0.08, mirror * 0.42);

  // 4. Upright arched torso/ribcage (12 tris, open-ended 6-seg cyl) + proud sculpted chest (20 tris)
  place(new T.CylinderGeometry(0.19, 0.15, 0.44, 6, 1, true), 0, 0.47, -0.02, BRONZE_MID, 0.54, 0, 0, 1.04, 1.0, 1.12);
  place(new T.IcosahedronGeometry(0.18, 0), 0, 0.57, 0.12, BRONZE_LITE, 0.2, 0.3, 0, 1.14, 1.16, 0.88);

  // 5. Regal vertical forelegs (2 x 12 = 24 tris) + planted front paws (2 x 12 = 24 tris)
  for (const s of [-1, 1]) {
    place(new T.CylinderGeometry(0.068, 0.056, 0.44, 6, 1, true), s * 0.14, 0.35, 0.20, BRONZE_MID, 0.08);
    place(new T.BoxGeometry(0.122, 0.082, 0.19), s * 0.14, 0.13, 0.28, BRONZE_LITE);
  }

  // 6. Lush multi-layered sculpted lion mane framing head & upper shoulders (2 x 20 = 40 tris)
  place(new T.IcosahedronGeometry(0.245, 0), 0, 0.77, 0.10, BRONZE_DARK, 0.22, 0.35, 0, 1.06, 1.16, 1.08);
  place(new T.IcosahedronGeometry(0.215, 0), 0, 0.67, 0.05, BRONZE_MID, -0.15, 0.75, 0, 1.16, 0.92, 1.06);

  // 7. Proud roaring head: cranium (12), upper snout/brow (12), open roaring lower jaw (12), ears (2 x 4 = 8 tris)
  place(new T.BoxGeometry(0.215, 0.19, 0.215), 0, 0.845, 0.235, BRONZE_MID, -0.10);
  place(new T.BoxGeometry(0.15, 0.10, 0.175), 0, 0.845, 0.365, BRONZE_LITE, -0.06);
  place(new T.BoxGeometry(0.112, 0.058, 0.14), 0, 0.745, 0.348, BRONZE_DARK, 0.34);
  for (const s of [-1, 1]) {
    place(new T.ConeGeometry(0.046, 0.078, 3), s * 0.115, 0.98, 0.215, BRONZE_LITE, -0.12, 0, -s * 0.22);
  }
}

function buildSaeHouse(batch, glow, wf, h, b, eavesH, wallTop, wallLen, signParts, uv, world, edge) {
  const cos = Math.cos(edge.angle), sin = Math.sin(edge.angle);
  const frontGround = world.ground(edge.mx + edge.nx * 1.1, edge.mz + edge.nz * 1.1);
  const uvToXZ = (u, v) => [edge.mx + u * cos + v * sin, edge.mz - u * sin + v * cos];
  const relG = (u, v) => {
    const [wx, wz] = uvToXZ(u, v);
    return world.ground(wx, wz) - frontGround;
  };
  const clamp01 = (t) => Math.max(0, Math.min(1, t));
  const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };

  // A. Elevated Tudor Portico aligned cleanly with SAE's true first-floor water-table level (b.y)
  const pavW = 6.20;
  const pavD = 2.35;
  const deckY = Math.max(b.y - frontGround - 0.02, 1.24); // flush with first-floor stone sill
  const foundationBot = -2.85;
  const deckFootingH = deckY - foundationBot;
  wf.box(pavW, deckFootingH, pavD, 0, foundationBot + deckFootingH * 0.5, pavD * 0.5, h.brick, 1);
  wf.box(pavW + 0.24, 0.16, pavD + 0.20, 0, deckY + 0.08, pavD * 0.5 + 0.02, PALETTE.limestone, 3);

  // Double purple SAE entry doors + warm sidelights + upper transom + glowing porch lanterns
  const doorW = 1.54, doorH = 2.28;
  const doorBase = deckY + 0.16;
  wf.box(doorW + 0.50, doorH + 0.72, 0.16, 0, doorBase + (doorH + 0.72) * 0.5, 0.07, h.trim, 3);
  wf.box(doorW, doorH, 0.07, 0, doorBase + doorH * 0.5, 0.15, h.accent, 0);
  wf.box(0.05, doorH, 0.04, 0, doorBase + doorH * 0.5, 0.19, h.trim, 0);
  for (const s of [-1, 1]) {
    wf.box(0.04, 0.22, 0.05, s * 0.14, doorBase + 1.05, 0.20, PALETTE.brass, 0);
    wf.box(0.24, doorH - 0.30, 0.04, s * (doorW * 0.5 + 0.15), doorBase + doorH * 0.52, 0.16, PALETTE.glassWarm, 5);
    wf.lantern(s * (doorW * 0.5 + 0.56), doorBase + 1.88, 0.26);
  }
  wf.box(doorW + 0.20, 0.44, 0.05, 0, doorBase + doorH + 0.28, 0.16, PALETTE.glassWarm, 5);

  // Tudor brick side-piers with Indiana limestone corner quoins + lintel + half-timbered steep gable
  const eavePort = Math.min(eavesH - 2.2, deckY + 3.50);
  const pierH = Math.max(2.8, eavePort - (deckY + 0.16));
  for (const s of [-1, 1]) {
    const pu = s * (pavW * 0.5 - 0.44);
    wf.box(0.88, pierH, pavD, pu, deckY + 0.16 + pierH * 0.5, pavD * 0.5, h.brick, 1);
    for (let qy = deckY + 0.56; qy < eavePort - 0.28; qy += 0.74) {
      wf.box(0.96, 0.28, 0.36, pu, qy, pavD - 0.14, PALETTE.limestone, 3);
    }
  }
  wf.box(pavW + 0.16, 0.54, pavD + 0.16, 0, eavePort - 0.22, pavD * 0.5, PALETTE.limestone, 3);

  const gableH = Math.min(2.25, Math.max(1.45, (eavesH - eavePort) * 0.52));
  wf.gable(pavW - 0.10, gableH, pavD - 0.08, 0, eavePort + 0.05, pavD * 0.5, PALETTE.stucco, 3);
  for (const tu of [-pavW * 0.22, 0, pavW * 0.22]) {
    const th = gableH * (1 - Math.abs(tu) / (pavW * 0.52));
    if (th > 0.35) wf.box(0.11, th, 0.08, tu, eavePort + th * 0.5 + 0.03, pavD - 0.02, PALETTE.timber, 0);
  }
  wf.box(pavW * 0.56, 0.11, 0.09, 0, eavePort + gableH * 0.46, pavD - 0.02, PALETTE.timber, 0);

  const halfW = (pavW + 0.56) * 0.5;
  const slopeLen = Math.hypot(halfW, gableH) + 0.18;
  const tilt = Math.atan2(gableH, halfW);
  for (const s of [-1, 1]) {
    wf.box(slopeLen, 0.13, pavD + 0.48, s * halfW * 0.5, eavePort + gableH * 0.5 + 0.08, pavD * 0.5 + 0.06, PALETTE.slate, 2, 0, -s * tilt);
  }

  // Mounted ΣΑΕ frieze board centered on the Tudor limestone lintel
  const [fx, fy, fz] = wf.toWorld(0, eavePort - 0.20, pavD + 0.14);
  addAtlasQuad(signParts, 2.55, 0.74, fx, fy, fz, edge.angle, uv.frieze);

  // B. Raised Level Brick & Indiana-Limestone Entry Terrace (guaranteed cleanly above uphill terrain)
  const terV0 = pavD;
  const terV1 = 5.05;
  const terHalfU = 2.76;
  const maxTerGround = Math.max(
    relG(-terHalfU, terV0), relG(-terHalfU, terV1),
    relG(0, terV1), relG(terHalfU, terV1)
  );
  const terraceY = Math.max(maxTerGround + 0.12, 0.84); // ~+0.88m above frontGround
  const terBaseH = terraceY - foundationBot;
  const terD = terV1 - terV0;
  wf.box(terHalfU * 2, terBaseH, terD, 0, foundationBot + terBaseH * 0.5, (terV0 + terV1) * 0.5, h.brick, 1);
  // Overhanging Indiana limestone terrace deck cap + warm brick paving inlay flush to front edge
  wf.box(terHalfU * 2 + 0.18, 0.14, terD + 0.14, 0, terraceY - 0.07, (terV0 + terV1) * 0.5 + 0.02, PALETTE.limestone, 3);
  wf.box(terHalfU * 2 - 0.52, 0.036, terD - 0.12, 0, terraceY + 0.018, (terV0 + terV1) * 0.5 + 0.04, PALETTE.brickWalk, 1);

  // 3 level Indiana limestone upper steps descending from portico deck (deckY + 0.16) to terrace (terraceY)
  const stepW = 3.24;
  const topStepY = deckY + 0.16;
  const stepDrop = Math.max(0.24, topStepY - terraceY);
  const numSteps = 3;
  const treadD = 0.34;
  for (let i = 0; i < numSteps; i++) {
    const treadTop = topStepY - ((i + 1) / (numSteps + 1)) * stepDrop;
    const hStep = Math.max(0.12, treadTop - (terraceY - 0.16));
    wf.box(stepW, hStep, treadD + 0.04, 0, (terraceY - 0.16) + hStep * 0.5, terV0 + 0.17 + i * treadD, PALETTE.limestone, 3);
  }
  const stepEndV = terV0 + numSteps * treadD + 0.04;

  // Wrought-iron step handrails anchored cleanly from portico deck to terrace
  const railRun = stepEndV - (terV0 - 0.04);
  const railSlope = Math.atan2(stepDrop, railRun);
  const railLen = Math.hypot(railRun, stepDrop) + 0.12;
  for (const s of [-1, 1]) {
    const ru = s * (stepW * 0.5 - 0.08);
    wf.box(0.055, 0.88, 0.055, ru, topStepY + 0.44, terV0 - 0.04, PALETTE.iron, 0);
    wf.box(0.055, 0.88, 0.055, ru, terraceY + 0.44, stepEndV - 0.04, PALETTE.iron, 0);
    wf.box(0.055, 0.055, railLen, ru, (topStepY + terraceY) * 0.5 + 0.85, (terV0 - 0.04 + stepEndV - 0.04) * 0.5, PALETTE.iron, 0, railSlope);
  }

  // C. Iconic Pair of SAE Lions on Symmetric Red-Brick & Indiana-Limestone Pedestals
  const pedU = 2.34;
  const pedV = 4.56;
  const pedH = 1.25; // pedestal height above terrace surface
  const pedTopY = terraceY + pedH;
  for (const s of [-1, 1]) {
    const pu = s * pedU;
    // Deep-rooted red-brick shaft anchored solidly underground through terrace retaining wall
    const shaftTop = pedTopY - 0.14;
    const shaftH = shaftTop - foundationBot;
    wf.box(0.98, shaftH, 1.18, pu, foundationBot + shaftH * 0.5, pedV, h.brick, 1);
    // Stepped brick base collar resting on terrace
    wf.box(1.10, 0.22, 1.30, pu, terraceY + 0.11, pedV, h.brick, 1);
    // Subtle Indiana limestone neck molding band
    wf.box(1.04, 0.09, 1.24, pu, pedTopY - 0.30, pedV, PALETTE.stoneTrim, 3);
    // Flat overhanging light-gray Indiana limestone pedestal cap
    wf.box(1.14, 0.14, 1.34, pu, pedTopY - 0.07, pedV, PALETTE.limestone, 3);

    // Sculpted seated roaring charcoal-bronze SAE Lion facing outward (+v) down the walkway
    const [lx, ly, lz] = wf.toWorld(pu, pedTopY, pedV);
    addSaeLion(batch, lx, ly, lz, edge.angle, s);
  }

  // D. Ground-Conforming Brick & Limestone-Curbed Front Approach Walkway (v = 5.06 .. 8.55)
  // Smoothly connects the level Lion terrace cleanly to the Littleton/Quincy concrete promenade,
  // clamped strictly >= world.ground + 0.085m everywhere so ZERO grass can ever clip through.
  const walkV0 = terV1 + 0.01;
  const walkV1 = 8.55;
  const walkBays = 5;
  const walkHalfBrick = 1.44;
  const curbW = 0.28;
  const walkYAt = (u, v) => {
    const t = smooth((v - walkV0) / (walkV1 - walkV0));
    const endTarget = relG(u, walkV1) + 0.085;
    const blended = (terraceY + 0.022) * (1 - t) + endTarget * t;
    return Math.max(blended, relG(u, v) + 0.085);
  };
  const makeCellSlab = (u0, u1, v0, v1, lift, botOff, color, finish, fixedThick = 0) => {
    const p00 = uvToXZ(u0, v0), p10 = uvToXZ(u1, v0), p11 = uvToXZ(u1, v1), p01 = uvToXZ(u0, v1);
    const y00 = frontGround + walkYAt(u0, v0) + lift;
    const y10 = frontGround + walkYAt(u1, v0) + lift;
    const y11 = frontGround + walkYAt(u1, v1) + lift;
    const y01 = frontGround + walkYAt(u0, v1) + lift;
    const midG = frontGround + relG((u0 + u1) * 0.5, (v0 + v1) * 0.5) + 0.07 + lift;
    const avgTop = (y00 + y10 + y11 + y01) * 0.25;
    const bump = Math.max(0, midG - avgTop);
    const minTop = Math.min(y00, y10, y11, y01) + bump;
    const minG = Math.min(relG(u0, v0), relG(u1, v0), relG(u1, v1), relG(u0, v1));
    const botY = fixedThick > 0 ? Math.min(minTop - fixedThick, frontGround + minG - 0.02) : frontGround + minG - botOff;
    addSlopedSlab(batch, p00, p10, p11, p01, y00 + bump, y10 + bump, y11 + bump, y01 + bump, botY, color, finish);
  };
  for (let i = 0; i < walkBays; i++) {
    const va = walkV0 + (i / walkBays) * (walkV1 - walkV0);
    const vb = walkV0 + ((i + 1) / walkBays) * (walkV1 - walkV0);
    // Center red-brick paved promenade
    makeCellSlab(-walkHalfBrick, walkHalfBrick, va, vb, 0.0, 0.95, PALETTE.brickWalk, 1);
    // Left & right crisp 13cm Indiana limestone coping curbs atop deep-skirted red-brick cheek walls
    for (const [cu0, cu1] of [[-walkHalfBrick - curbW, -walkHalfBrick], [walkHalfBrick, walkHalfBrick + curbW]]) {
      const p00 = uvToXZ(cu0, va), p10 = uvToXZ(cu1, va), p11 = uvToXZ(cu1, vb), p01 = uvToXZ(cu0, vb);
      const y00 = frontGround + walkYAt(cu0, va) + 0.032;
      const y10 = frontGround + walkYAt(cu1, va) + 0.032;
      const y11 = frontGround + walkYAt(cu1, vb) + 0.032;
      const y01 = frontGround + walkYAt(cu0, vb) + 0.032;
      const minTop = Math.min(y00, y10, y11, y01);
      addSlopedSlab(batch, p00, p10, p11, p01, y00, y10, y11, y01, minTop - 0.13, PALETTE.limestone, 3);
      makeCellSlab(cu0 + 0.025, cu1 - 0.025, va, vb, -0.075, 1.35, h.brick, 1);
    }
  }
  // 2 sloped Indiana limestone side-entry steps along the downhill right cheek (u = +1.72..+2.42, v = 5.45..8.45)
  // so pedestrians arriving along the south concrete sidewalk step smoothly onto the brick SAE entrance walk
  for (const [stepIdx, su0, su1, frac] of [[0, walkHalfBrick + curbW, walkHalfBrick + curbW + 0.34, 0.62], [1, walkHalfBrick + curbW + 0.34, walkHalfBrick + curbW + 0.68, 0.30]]) {
    for (let i = 0; i < 3; i++) {
      const va = 5.45 + (i / 3) * (walkV1 - 5.45);
      const vb = 5.45 + ((i + 1) / 3) * (walkV1 - 5.45);
      const stepHAt = (u, v) => {
        const g = relG(u, v) + 0.04;
        const wTop = walkYAt(walkHalfBrick + curbW, v);
        return g + Math.max(0, wTop - g) * frac;
      };
      const p00 = uvToXZ(su0, va), p10 = uvToXZ(su1, va), p11 = uvToXZ(su1, vb), p01 = uvToXZ(su0, vb);
      const y00 = frontGround + stepHAt(su0, va), y10 = frontGround + stepHAt(su1, va);
      const y11 = frontGround + stepHAt(su1, vb), y01 = frontGround + stepHAt(su0, vb);
      const minG = Math.min(relG(su0, va), relG(su1, va), relG(su1, vb), relG(su0, vb));
      addSlopedSlab(batch, p00, p10, p11, p01, y00, y10, y11, y01, frontGround + minG - 0.75, PALETTE.limestone, 3);
    }
    void stepIdx;
  }
  // Clean sloped Indiana limestone threshold apron at v = 8.55..8.95 tapering smoothly onto the concrete promenade
  {
    const va = walkV1, vb = walkV1 + 0.40;
    const u0 = -walkHalfBrick - curbW, u1 = walkHalfBrick + curbW;
    const p00 = uvToXZ(u0, va), p10 = uvToXZ(u1, va), p11 = uvToXZ(u1, vb), p01 = uvToXZ(u0, vb);
    const y00 = frontGround + walkYAt(u0, va) + 0.015;
    const y10 = frontGround + walkYAt(u1, va) + 0.015;
    const y11 = frontGround + relG(u1, vb) + 0.02;
    const y01 = frontGround + relG(u0, vb) + 0.02;
    const minG = Math.min(relG(u0, va), relG(u1, va), relG(u1, vb), relG(u0, vb));
    addSlopedSlab(batch, p00, p10, p11, p01, y00, y10, y11, y01, frontGround + minG - 0.65, PALETTE.limestone, 3);
  }

  // E. Stepped Red-Brick Retaining Terrace Walls, Limestone Coping & Grounded Boxwood Hedges
  // South / Downhill Wing (tucked cleanly into right Lion pedestal at u = +2.34 .. +12.40): 3 stepped masonry bays
  const wallV = 4.46;
  const southBays = [
    { u0: pedU, u1: 6.05, topY: terraceY - 0.28 },
    { u0: 6.05, u1: 9.20, topY: terraceY - 0.70 },
    { u0: 9.20, u1: 12.40, topY: terraceY - 1.14 },
  ];
  for (const bay of southBays) {
    const bw = bay.u1 - bay.u0;
    const bu = (bay.u0 + bay.u1) * 0.5;
    const minBayG = Math.min(relG(bay.u0, wallV), relG(bay.u1, wallV), relG(bay.u1, 0.2));
    const maxBayG = Math.max(relG(bay.u0, wallV), relG(bay.u0, 0.2), relG(bay.u1, wallV));
    const wallTopY = Math.max(bay.topY, maxBayG + 0.45);
    const botY = minBayG - 1.35;
    const wallH = (wallTopY - 0.12) - botY;
    // Front brick retaining wall + overhanging limestone coping
    wf.box(bw + 0.06, wallH, 0.42, bu, botY + wallH * 0.5, wallV, h.brick, 1);
    wf.box(bw + 0.14, 0.12, 0.54, bu, wallTopY - 0.06, wallV, PALETTE.limestone, 3);
    // Accent step pier at downhill end of bay
    const pierH2 = (wallTopY + 0.08) - botY;
    wf.box(0.58, pierH2, 0.58, bay.u1, botY + pierH2 * 0.5, wallV, h.brick, 1);
    wf.box(0.70, 0.12, 0.70, bay.u1, wallTopY + 0.14, wallV, PALETTE.limestone, 3);
    // Raised mulch/earth terrace bed tucked cleanly behind the retaining wall (zero grass bleed)
    const bedU0 = Math.max(bay.u0, terHalfU);
    const bedW = bay.u1 - bedU0;
    const bedU = (bedU0 + bay.u1) * 0.5;
    const bedY = wallTopY - 0.22;
    const bedH = bedY - botY;
    wf.box(bedW, bedH, wallV - 0.20, bedU, botY + bedH * 0.5, (wallV - 0.20) * 0.5, '#463a30', 0);
    // Lush two-tone trimmed evergreen boxwood hedges grounded cleanly on the terrace bed
    wf.box(bedW - 0.48, 0.72, 1.05, bedU, bedY + 0.34, 1.35, PALETTE.hedge, 0);
    wf.box(bedW - 0.62, 0.18, 0.90, bedU, bedY + 0.76, 1.35, PALETTE.hedgeLit, 0);
    wf.box(bedW - 0.72, 0.52, 0.78, bedU, bedY + 0.24, 3.25, PALETTE.hedge, 0);
    wf.box(bedW - 0.84, 0.14, 0.64, bedU, bedY + 0.55, 3.25, PALETTE.hedgeLit, 0);
  }
  // South end return retaining wall tying cleanly back into SAE's south corner (u = 12.40, v = 0..wallV)
  {
    const lastBay = southBays[southBays.length - 1];
    const minG = Math.min(relG(12.40, 0.0), relG(12.40, wallV));
    const maxG = Math.max(relG(12.40, 0.0), relG(12.40, wallV));
    const wallTopY = Math.max(lastBay.topY, maxG + 0.45);
    const botY = minG - 1.35;
    const wallH = (wallTopY - 0.12) - botY;
    wf.box(0.42, wallH, wallV + 0.10, 12.40, botY + wallH * 0.5, wallV * 0.5, h.brick, 1);
    wf.box(0.54, 0.12, wallV + 0.16, 12.40, wallTopY - 0.06, wallV * 0.5, PALETTE.limestone, 3);
  }

  // North / Uphill Wing (tucked cleanly into left Lion pedestal at u = -2.34 .. -5.85): 2 stepped brick planter bays
  const northBays = [
    { u0: -4.40, u1: -pedU },
    { u0: -5.85, u1: -4.40 },
  ];
  const northTops = northBays.map((bay) => Math.max(relG(bay.u0, wallV), relG(bay.u0, 0.2), relG(bay.u1, wallV)) + 0.44);
  for (let bi = 0; bi < northBays.length; bi++) {
    const bay = northBays[bi];
    const bw = bay.u1 - bay.u0;
    const bu = (bay.u0 + bay.u1) * 0.5;
    const minBayG = Math.min(relG(bay.u0, wallV), relG(bay.u1, wallV), relG(bay.u1, 0.2));
    const wallTopY = northTops[bi];
    const pierTopY = Math.max(wallTopY, northTops[bi + 1] ?? wallTopY) + 0.12;
    const botY = minBayG - 1.20;
    const wallH = (wallTopY - 0.12) - botY;
    wf.box(bw + 0.06, wallH, 0.42, bu, botY + wallH * 0.5, wallV, h.brick, 1);
    wf.box(bw + 0.14, 0.12, 0.54, bu, wallTopY - 0.06, wallV, PALETTE.limestone, 3);
    const pierH2 = pierTopY - botY;
    wf.box(0.56, pierH2, 0.56, bay.u0, botY + pierH2 * 0.5, wallV, h.brick, 1);
    wf.box(0.68, 0.12, 0.68, bay.u0, pierTopY + 0.06, wallV, PALETTE.limestone, 3);
    const bedU1 = Math.min(bay.u1, -terHalfU);
    const bedW = bedU1 - bay.u0;
    const bedU = (bay.u0 + bedU1) * 0.5;
    const bedY = wallTopY - 0.20;
    const bedH = bedY - botY;
    wf.box(bedW, bedH, wallV - 0.20, bedU, botY + bedH * 0.5, (wallV - 0.20) * 0.5, '#463a30', 0);
    wf.box(bedW - 0.30, 0.66, 1.05, bedU, bedY + 0.31, 2.20, PALETTE.hedge, 0);
    wf.box(bedW - 0.42, 0.16, 0.90, bedU, bedY + 0.70, 2.20, PALETTE.hedgeLit, 0);
  }
  // North return retaining wall at u = -5.85 tying cleanly back into SAE's facade
  {
    const minG = Math.min(relG(-5.85, 0.0), relG(-5.85, wallV));
    const wallTopY = northTops[northTops.length - 1];
    const botY = minG - 1.20;
    const wallH = (wallTopY - 0.12) - botY;
    wf.box(0.42, wallH, wallV + 0.10, -5.85, botY + wallH * 0.5, wallV * 0.5, h.brick, 1);
    wf.box(0.54, 0.12, wallV + 0.16, -5.85, wallTopY - 0.06, wallV * 0.5, PALETTE.limestone, 3);
  }
  // Individually ground-sampled foundation boxwood clusters along the uphill north wing (u = -7.6, -10.2)
  for (const hu of [-7.6, -10.2]) {
    const hg = Math.max(relG(hu - 0.9, 0.75), relG(hu + 0.9, 0.75));
    const minHg = Math.min(relG(hu - 0.9, 0.75), relG(hu + 0.9, 0.75));
    const bodyH = (hg + 0.72) - (minHg - 0.45);
    wf.box(1.90, bodyH, 0.92, hu, (minHg - 0.45) + bodyH * 0.5, 0.75, PALETTE.hedge, 0);
    wf.box(1.76, 0.18, 0.78, hu, hg + 0.78, 0.75, PALETTE.hedgeLit, 0);
  }

  // F. Slope-Grounded ΣΑΕ Brick & Indiana-Limestone Lawn Monument Sign on South-West Front Lawn
  // Positioned cleanly outside the sidewalk & walkway at u = +5.85, v = 9.15 so it frames the entrance without blocking lions/steps.
  const monU = 5.85, monV = 9.15;
  const signW = 2.10, signH = 0.98;
  const [mx, mz] = uvToXZ(monU, monV);
  const monMinG = Math.min(
    world.ground(...uvToXZ(monU - 1.35, monV - 0.30)),
    world.ground(...uvToXZ(monU + 1.35, monV - 0.30)),
    world.ground(...uvToXZ(monU - 1.35, monV + 0.30)),
    world.ground(...uvToXZ(monU + 1.35, monV + 0.30))
  );
  const monMaxG = Math.max(
    world.ground(...uvToXZ(monU - 1.35, monV - 0.30)),
    world.ground(...uvToXZ(monU + 1.35, monV - 0.30)),
    world.ground(...uvToXZ(monU - 1.35, monV + 0.30)),
    world.ground(...uvToXZ(monU + 1.35, monV + 0.30))
  );
  const plinthTop = monMaxG + 0.36;
  const plinthBot = monMinG - 0.95;
  const plinthH = plinthTop - plinthBot;
  // Deep-skirted red-brick monument base + stepped limestone base sill
  batch.box(signW + 0.52, plinthH, 0.52, mx, plinthBot + plinthH * 0.5, mz, h.brick, 1, edge.angle);
  batch.box(signW + 0.62, 0.09, 0.60, mx, plinthTop + 0.045, mz, PALETTE.limestone, 3, edge.angle);
  const signBaseY = plinthTop + 0.09;
  for (const s of [-1, 1]) {
    const px = mx + s * (signW * 0.5 + 0.16) * cos;
    const pz = mz - s * (signW * 0.5 + 0.16) * sin;
    batch.box(0.32, signH + 0.16, 0.48, px, signBaseY + (signH + 0.16) * 0.5, pz, h.brick, 1, edge.angle);
    batch.box(0.42, 0.11, 0.58, px, signBaseY + signH + 0.21, pz, PALETTE.limestone, 3, edge.angle);
    // Flanking grounded boxwood accent shrubs beside the monument sign
    const [sx, sz] = uvToXZ(monU + s * 1.68, monV);
    const sg = world.ground(sx, sz);
    batch.box(0.74, 0.95, 0.68, sx, sg + 0.12, sz, PALETTE.hedge, 0, edge.angle);
    batch.box(0.64, 0.15, 0.58, sx, sg + 0.65, sz, PALETTE.hedgeLit, 0, edge.angle);
  }
  batch.box(signW + 0.04, signH + 0.02, 0.26, mx, signBaseY + signH * 0.5, mz, PALETTE.limestone, 3, edge.angle);
  batch.box(signW + 0.56, 0.12, 0.54, mx, signBaseY + signH + 0.08, mz, PALETTE.limestone, 3, edge.angle);

  // Double-sided ΣΑΕ monument plaque from the shared littleton-north district atlas
  const plaqueY = signBaseY + signH * 0.5;
  const frontOff = 0.142;
  addAtlasQuad(signParts, signW - 0.08, signH - 0.08, mx + sin * frontOff, plaqueY, mz + cos * frontOff, edge.angle, uv.monument);
  addAtlasQuad(signParts, signW - 0.08, signH - 0.08, mx - sin * frontOff, plaqueY, mz - cos * frontOff, edge.angle + Math.PI, uv.monument);
}

// 8. Signature Rooftop Cupola (Evans Scholars & ZBT Pavilion) + Corner Octagonal Gazebo (BYX Fairway House)
function addSignatureExtras(batch, b, h, edge, world) {
  if (h.cupola) {
    const topY = b.top;
    // White square louvered cupola + dark hipped cap + gold finial (Evans Scholars / ZBT Pavilion)
    batch.box(1.9, 1.35, 1.9, b.x, topY + 0.45, b.z, '#f0ece3', 3, edge.angle);
    batch.box(2.15, 0.16, 2.15, b.x, topY + 1.18, b.z, '#e4dfd3', 3, edge.angle);
    batch.cyl(0.10, 1.38, 1.05, 4, b.x, topY + 1.74, b.z, '#474c52', 2);
    batch.cyl(0.08, 0.12, 0.55, 6, b.x, topY + 2.45, b.z, PALETTE.gold, 2);
  }
  if (h.gazebo) {
    // BYX Fairway House white octagonal corner gazebo porch at SE corner of front facade
    const cos = Math.cos(edge.angle), sin = Math.sin(edge.angle);
    const gx = edge.mx + 7.2 * cos + 2.8 * sin;
    const gz = edge.mz - 7.2 * sin + 2.8 * cos;
    const gy = world.ground(gx, gz);
    batch.cyl(2.1, 2.2, 1.1, 8, gx, gy + 0.15, gz, PALETTE.limestone, 3);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      batch.box(0.14, 2.45, 0.14, gx + Math.cos(a) * 1.85, gy + 1.92, gz + Math.sin(a) * 1.85, '#f0ece3', 0);
    }
    batch.cyl(0.18, 2.45, 1.45, 8, gx, gy + 3.85, gz, PALETTE.slate, 2);
  }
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

export function fraternityFronts(world) {
  const byId=new Map(world.buildings.map(building=>[building.id,building]));
  return HOUSES.flatMap(house=>{
    if(house.kind!=='frat'||house.arch==='zbt-wing'||['Evans Scholars','River Bluff House','Littleton Bluff Manor'].includes(house.name))return [];
    const building=byId.get(house.id);
    const edge=building&&findFrontEdge(building,house.face,world);
    return edge?[{name:house.name,x:edge.mx,z:edge.mz,nx:edge.nx,nz:edge.nz}]:[];
  });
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
      else if (h.arch === 'modernist') buildModernistEntry(wf, h, eavesH, edge.len, signParts, uv);
      else if (h.arch === 'modernist-deck') buildZbtDeckEntry(wf, h, eavesH, edge.len, signParts, uv);
      else if (h.arch === 'tri-delt') buildTriDeltRotunda(wf, h, eavesH, edge.len, signParts, uv);
      else if (h.arch === 'skulls') buildSkullsHouse(batch, glow, wf, h, b, eavesH, wallTop, edge.len, signParts, uv, world, group);
      else if (h.arch === 'sae') buildSaeHouse(batch, glow, wf, h, b, eavesH, wallTop, edge.len, signParts, uv, world, edge);
      else if (h.arch === 'zbt-wing') { /* clean dark-brown wing — no front portico */ }
      else buildCraftsmanPorch(wf, h, eavesH, edge.len, signParts, uv);

      if (h.arch !== 'zbt-wing' && h.arch !== 'skulls' && h.arch !== 'sae') buildLawnMonument(batch, signParts, world, b, h, edge, uv);
      if (h.roofRise > 0) addRooftopChimneys(batch, b, h, wallTop, b.top, edge);
      addSignatureExtras(batch, b, h, edge, world);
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
