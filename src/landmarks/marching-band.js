import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { enhanceCharacterMaterial } from '../character-lighting.js';

// Purdue "All-American" Marching Band (AAMB) daily rehearsal on Hull Field:
// - Active daily 15:00 - 17:00 (3:00 PM - 5:00 PM) on Hull Marching Band Practice Field (Area #44)
// - 72 GPU-instanced marching musicians (Sousaphones, Brass, Drumline, Color Guard w/ spinning flags)
//   cycling smoothly through iconic Block "P", Parade Block Band, and Halftime Diamond drill sets at 128 BPM
// - Purdue's World's Largest Drum on its wheeled carriage + 4 Big Bass Drum Crew
// - Band Director + 2 Assistant Directors conducting atop the 3 south steel observation towers
// - Drum Major on the 50-yard front podium + sideline instrument cases & water coolers
// - Strictly distance-culled (<245 m) AND time-gated (15:00-17:00):
//   0 draw calls / 0 triangles / 0 CPU outside 3-5 PM or away from Hull Field.

export const HULL_FIELD_CENTER = { x: -945.15, z: 79.65 };
export const isMarchingBandHour = (hour) => hour >= 15.0 && hour < 17.0;

const MARCH_BPM = 128;
const BEAT_SEC = 60 / MARCH_BPM; // 0.46875s per beat
const SET_DURATION = 16.0; // seconds per drill formation (34 beats)
const MORPH_DURATION = 4.5; // smooth march transition between sets

const SKIN_TONES = ['#6d4531', '#8d5d43', '#a36e54', '#c79678', '#d8ae91', '#b58062', '#e0bfa2', '#7a523c'];
const HAIR_TONES = ['#1f1a1a', '#3a291e', '#5a412d', '#28201c', '#7c5d3a', '#4a3525'];

// Purdue AAMB daily rehearsal palette (Old Gold / Black / Charcoal rehearsal shirts + black shorts)
const SECTION_SHIRTS = {
  sousa: ['#cfb991', '#d8c298', '#c8ae80'],      // Old Gold section tees
  brass: ['#242830', '#cfb991', '#2c313b', '#d9c496'], // Black & Old Gold alternating
  drum:  ['#1c2026', '#252a32', '#191c22'],      // Percussion black section shirts
  guard: ['#e2c87e', '#d6b662', '#cfb991'],      // Color Guard gold rehearsal tops
  crew:  ['#1c2026', '#cfb991'],                 // Big Bass Drum crew black & gold
  staff: ['#cfb991', '#f0eee8'],                 // Directors & Drum Major
};

function seeded(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function makeColorGeo(source, colorHex, tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0) {
  const g = source.index ? source.toNonIndexed() : source;
  if (g !== source) source.dispose();
  g.deleteAttribute('uv');
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  if (tx || ty || tz) g.translate(tx, ty, tz);
  const n = g.attributes.position.count;
  const cols = new Float32Array(n * 3);
  const c = new T.Color(colorHex);
  for (let i = 0; i < n; i++) c.toArray(cols, i * 3);
  g.setAttribute('color', new T.BufferAttribute(cols, 3));
  return g;
}

function mergeParts(parts) {
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  return merged;
}

// Build iconic Purdue Block "P" drill positions (72 marchers, local meters relative to Hull Field center)
// Field is 112m E-W (x in [-44..+44] inside 100-yd grid) and 52.9m N-S (z in [-21..+21])
function generateBlockPTargets() {
  const pts = [];
  // Oriented so the Block "P" reads cleanly from the South Director Tower (looking North, -Z is top of "P")
  // Vertical stem on the West side (x = -14..-6), bowl on the East side (x = -6..+15, z = -15..+3)
  // 1) Vertical stem (2 columns x 12 rows = 24 marchers, z from -15 to +15)
  for (let r = 0; r < 12; r++) {
    const z = -15.0 + (r / 11) * 30.0;
    pts.push({ x: -13.5, z });
    pts.push({ x: -8.5, z });
  }
  // 2) Top serif & upper horizontal bar (x = -18..+12, z = -15..-11 -> 12 marchers)
  for (let i = 0; i < 6; i++) pts.push({ x: -17.0 + i * 5.2, z: -15.2 });
  for (let i = 0; i < 6; i++) pts.push({ x: -13.5 + i * 4.8, z: -11.5 });
  // 3) Right curved/angled outer bowl of "P" (x = +12..+15, z = -13..+1 -> 10 marchers)
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const z = -12.5 + t * 13.0;
    const bulge = Math.sin(t * Math.PI) * 2.4;
    pts.push({ x: 11.0 + bulge, z });
    pts.push({ x: 14.8 + bulge * 0.8, z });
  }
  // 4) Middle horizontal crossbar returning to stem (x = -4..+11, z = +0.5..+3.5 -> 8 marchers)
  for (let i = 0; i < 4; i++) pts.push({ x: -4.0 + i * 4.8, z: 0.6 });
  for (let i = 0; i < 4; i++) pts.push({ x: -4.0 + i * 4.8, z: 3.6 });
  // 5) Bottom serif at base of stem (x = -18..-4, z = +15.2 -> 4 marchers)
  for (let i = 0; i < 4; i++) pts.push({ x: -17.5 + i * 4.6, z: 15.2 });
  // 6) Flanking Color Guard arcs on far West & East wings (14 marchers -> total 72)
  for (let i = 0; i < 7; i++) {
    const t = (i / 6) - 0.5;
    pts.push({ x: -29.0 - Math.cos(t * 2.2) * 3.5, z: t * 28.0 });
    pts.push({ x: 28.5 + Math.cos(t * 2.2) * 3.5, z: t * 28.0 });
  }
  return pts.slice(0, 72);
}

// Formation 2: Regulation Parade Block Band (9 files x 8 ranks marching briskly across the yard lines)
function generateParadeBlockTargets() {
  const pts = [];
  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 9; file++) {
      pts.push({
        x: (file - 4) * 5.2,
        z: (rank - 3.5) * 3.8,
      });
    }
  }
  return pts;
}

// Formation 3: Dynamic Halftime Diamond + Backfield Sousaphone Arc + Sweeping Flag Wings
function generateDiamondArcTargets() {
  const pts = [];
  // Inner center drumline block (4x3 = 12)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      pts.push({ x: (c - 1.5) * 3.4, z: (r - 1) * 3.2 });
    }
  }
  // Outer rotating brass diamond (24 marchers)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const l1 = Math.abs(ca) + Math.abs(sa);
    pts.push({ x: (ca / l1) * 20.5, z: (sa / l1) * 14.5 });
  }
  // Backfield curved horn arc (22 marchers)
  for (let i = 0; i < 22; i++) {
    const t = (i / 21) * 2 - 1;
    pts.push({ x: t * 34.0, z: -15.5 + t * t * 7.5 });
  }
  // Front-field sweeping Color Guard crescent (14 marchers -> total 72)
  for (let i = 0; i < 14; i++) {
    const t = (i / 13) * 2 - 1;
    pts.push({ x: t * 32.0, z: 16.5 - t * t * 6.0 });
  }
  return pts.slice(0, 72);
}

// Paint the iconic "PURDUE / WORLD'S LARGEST DRUM" drumhead canvas (compact 256x256)
function createBigDrumHeadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  // Warm parchment drumhead
  g.fillStyle = '#f3ebd4';
  g.fillRect(0, 0, 256, 256);
  // Outer black & Old Gold rim rings
  g.strokeStyle = '#181a1e';
  g.lineWidth = 14;
  g.beginPath();
  g.arc(128, 128, 120, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = '#c8a65a';
  g.lineWidth = 8;
  g.beginPath();
  g.arc(128, 128, 108, 0, Math.PI * 2);
  g.stroke();
  // Bold Purdue Block P emblem in center
  g.fillStyle = '#c8a65a';
  g.strokeStyle = '#181a1e';
  g.lineWidth = 5;
  g.font = '900 84px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.strokeText('P', 128, 126);
  g.fillText('P', 128, 126);
  // Top & bottom curved-style lettering
  g.fillStyle = '#181a1e';
  g.font = '800 22px system-ui, sans-serif';
  g.fillText('PURDUE', 128, 56);
  g.font = '700 14px system-ui, sans-serif';
  g.fillText("WORLD'S LARGEST DRUM", 128, 198);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

// Build World's Largest Drum on its wheeled black & Old Gold carriage (~3.05m tall overall)
function buildWorldsLargestDrum(headTex) {
  const group = new T.Group();
  group.name = 'Purdue Worlds Largest Drum';

  const parts = [];
  // Steel carriage frame & 4 pneumatic wheels
  const wheelY = 0.28;
  for (const wx of [-0.95, 0.95]) {
    for (const wz of [-0.62, 0.62]) {
      parts.push(makeColorGeo(new T.CylinderGeometry(0.26, 0.26, 0.14, 10), '#1c1f24', wx, wheelY, wz, Math.PI / 2));
      parts.push(makeColorGeo(new T.CylinderGeometry(0.11, 0.11, 0.16, 8), '#cfb991', wx, wheelY, wz, Math.PI / 2));
    }
  }
  // Carriage rails + push handles
  parts.push(makeColorGeo(new T.BoxGeometry(2.3, 0.1, 1.18), '#1f2329', 0, 0.44, 0));
  parts.push(makeColorGeo(new T.BoxGeometry(2.7, 0.08, 0.08), '#cfb991', 0, 1.05, -0.58));
  parts.push(makeColorGeo(new T.BoxGeometry(2.7, 0.08, 0.08), '#cfb991', 0, 1.05, 0.58));
  for (const sx of [-1.25, 1.25]) {
    parts.push(makeColorGeo(new T.BoxGeometry(0.08, 0.65, 0.08), '#232830', sx, 0.74, -0.58));
    parts.push(makeColorGeo(new T.BoxGeometry(0.08, 0.65, 0.08), '#232830', sx, 0.74, 0.58));
  }
  // Cradle struts holding the massive 2.4m-diameter drum shell (drum center at y = 1.72m -> top ~2.95m!)
  const drumY = 1.74;
  const drumR = 1.22;
  const drumDepth = 1.08;
  for (const sx of [-1.05, 1.05]) {
    parts.push(makeColorGeo(new T.BoxGeometry(0.14, 1.25, 0.14), '#cfb991', sx, 1.08, -0.54));
    parts.push(makeColorGeo(new T.BoxGeometry(0.14, 1.25, 0.14), '#cfb991', sx, 1.08, 0.54));
  }
  // Giant matte-black drum shell with gleaming Old Gold tension hoops & diagonal lugs
  parts.push(makeColorGeo(new T.CylinderGeometry(drumR, drumR, drumDepth, 20), '#1b1f25', 0, drumY, 0, Math.PI / 2));
  parts.push(makeColorGeo(new T.CylinderGeometry(drumR + 0.04, drumR + 0.04, 0.12, 20), '#d4b36a', 0, drumY, -drumDepth * 0.46, Math.PI / 2));
  parts.push(makeColorGeo(new T.CylinderGeometry(drumR + 0.04, drumR + 0.04, 0.12, 20), '#d4b36a', 0, drumY, drumDepth * 0.46, Math.PI / 2));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const lx = Math.cos(a) * (drumR + 0.03);
    const ly = drumY + Math.sin(a) * (drumR + 0.03);
    parts.push(makeColorGeo(new T.CylinderGeometry(0.025, 0.025, drumDepth * 0.92, 5), '#e4c982', lx, ly, 0, Math.PI / 2));
  }

  const bodyGeo = mergeParts(parts);
  const bodyMat = new T.MeshLambertMaterial({ vertexColors: true });
  const bodyMesh = new T.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Twin painted drumheads (front +Z and back -Z)
  const headGeo = new T.CircleGeometry(drumR - 0.03, 20);
  const headMat = new T.MeshLambertMaterial({ map: headTex });
  const frontHead = new T.Mesh(headGeo, headMat);
  frontHead.position.set(0, drumY, drumDepth * 0.505);
  const backHead = new T.Mesh(headGeo, headMat);
  backHead.position.set(0, drumY, -drumDepth * 0.505);
  backHead.rotation.y = Math.PI;
  group.add(frontHead, backHead);

  // Two animated fluffy wool-head bass drum beaters on the front & back faces
  const beaterMat = new T.MeshLambertMaterial({ vertexColors: true });
  const beaterGeo = mergeParts([
    makeColorGeo(new T.CylinderGeometry(0.022, 0.022, 0.52, 6), '#c49b56', 0, 0.26, 0),
    makeColorGeo(new T.SphereGeometry(0.095, 8, 6), '#f5f2e8', 0, 0.52, 0),
  ]);
  const beaterFront = new T.Mesh(beaterGeo, beaterMat);
  beaterFront.position.set(0.35, drumY - 0.18, drumDepth * 0.58);
  const beaterBack = new T.Mesh(beaterGeo, beaterMat);
  beaterBack.position.set(-0.35, drumY - 0.18, -drumDepth * 0.58);
  group.add(beaterFront, beaterBack);

  return {
    group,
    beaterFront,
    beaterBack,
    dispose() {
      bodyGeo.dispose();
      bodyMat.dispose();
      headGeo.dispose();
      headMat.dispose();
      headTex.dispose();
      beaterGeo.dispose();
      beaterMat.dispose();
    },
  };
}

export function createMarchingBand(scene, world) {
  const cx = HULL_FIELD_CENTER.x;
  const cz = HULL_FIELD_CENTER.z;
  const fieldY = (x, z) => world.ground(x, z) + 0.28;

  const group = new T.Group();
  group.name = 'Purdue All-American Marching Band';
  group.visible = false;
  scene.add(group);

  // --- 1. Drill formations for the 72 field musicians ---
  const formBlockP = generateBlockPTargets();
  const formParade = generateParadeBlockTargets();
  const formDiamond = generateDiamondArcTargets();
  const formations = [formBlockP, formParade, formDiamond];

  // Assign sections across the 72 field performers:
  // 0..11: Sousaphones (12), 12..25: Drumline (14), 26..57: Brass (32), 58..71: Color Guard (14)
  const performers = [];
  for (let i = 0; i < 72; i++) {
    const section = i < 12 ? 'sousa' : i < 26 ? 'drum' : i < 58 ? 'brass' : 'guard';
    const shirts = SECTION_SHIRTS[section];
    performers.push({
      id: i,
      role: 'marcher',
      section,
      shirt: shirts[i % shirts.length],
      skin: SKIN_TONES[Math.floor(seeded(i * 7 + 3) * SKIN_TONES.length)],
      hair: HAIR_TONES[Math.floor(seeded(i * 11 + 5) * HAIR_TONES.length)],
      hasCap: section !== 'guard' && seeded(i * 13 + 1) > 0.22,
      capColor: i % 2 === 0 ? '#1b1f26' : '#cfb991',
      phase: seeded(i * 19 + 9) * 0.25,
      x: cx + formBlockP[i].x,
      z: cz + formBlockP[i].z,
      y: fieldY(cx + formBlockP[i].x, cz + formBlockP[i].z),
      yaw: 0,
    });
  }

  // Add 4 Big Bass Drum Crew members (indices 72..75)
  for (let k = 0; k < 4; k++) {
    performers.push({
      id: 72 + k,
      role: 'crew',
      section: 'crew',
      shirt: SECTION_SHIRTS.crew[k % 2],
      skin: SKIN_TONES[(k * 2 + 1) % SKIN_TONES.length],
      hair: HAIR_TONES[k % HAIR_TONES.length],
      hasCap: true,
      capColor: '#1b1f26',
      phase: k * 0.15,
      x: cx,
      z: cz + 21.5,
      y: fieldY(cx, cz + 21.5),
      yaw: 0,
      crewSlot: k,
    });
  }

  // Add Drum Major on the 50-yd front sideline podium (index 76)
  const dmX = cx;
  const dmZ = cz + 24.4;
  performers.push({
    id: 76,
    role: 'drumMajor',
    section: 'staff',
    shirt: '#cfb991',
    skin: '#c79678',
    hair: '#28201c',
    hasCap: true,
    capColor: '#1b1f26',
    phase: 0,
    x: dmX,
    z: dmZ,
    y: fieldY(dmX, dmZ) + 0.92, // atop 50-yd podium
    yaw: Math.PI, // facing North toward the band
  });

  // Add Band Director & 2 Assistant Directors up on the 3 South Steel Observation Towers (indices 77..79)
  // Matches exact tower coordinates in src/landmarks/sports-fields.js:1491-1509
  const southTowerZ = cz + 52.9 * 0.5 + 3.0;
  const towerDefs = [
    { x: cx,        z: southTowerZ, deck: 9.2, shirt: '#cfb991', label: 'Band Director' },
    { x: cx - 23.0, z: southTowerZ, deck: 7.0, shirt: '#232830', label: 'Assistant Director' },
    { x: cx + 23.0, z: southTowerZ, deck: 7.0, shirt: '#232830', label: 'Percussion Instructor' },
  ];
  for (let tIdx = 0; tIdx < towerDefs.length; tIdx++) {
    const td = towerDefs[tIdx];
    const baseTy = world.ground(td.x, td.z) + 0.22;
    performers.push({
      id: 77 + tIdx,
      role: 'director',
      section: 'staff',
      shirt: td.shirt,
      skin: SKIN_TONES[(tIdx * 3 + 2) % SKIN_TONES.length],
      hair: HAIR_TONES[(tIdx + 1) % HAIR_TONES.length],
      hasCap: true,
      capColor: '#cfb991',
      phase: tIdx * 0.4,
      x: td.x,
      z: td.z - 0.55,
      y: baseTy + td.deck + 0.14,
      yaw: Math.PI, // facing North (-Z) overlooking Hull Field
    });
  }

  const totalPeople = performers.length; // 80 total

  // --- 2. GPU-Instanced Character Parts (torso, head, limbs) ---
  const charMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ color: '#ffffff' }));
  const shirtGeo = new T.BoxGeometry(0.42, 0.54, 0.24);
  const shortsGeo = new T.BoxGeometry(0.40, 0.24, 0.24);
  const headGeo = new T.SphereGeometry(0.145, 7, 6);
  const capGeo = new T.BoxGeometry(0.28, 0.09, 0.30);
  const legGeo = new T.BoxGeometry(0.14, 0.66, 0.15);
  legGeo.translate(0, -0.33, 0);
  const armGeo = new T.BoxGeometry(0.11, 0.50, 0.11);
  armGeo.translate(0, -0.22, 0);

  const shirtInst = new T.InstancedMesh(shirtGeo, charMat, totalPeople);
  const shortsInst = new T.InstancedMesh(shortsGeo, charMat, totalPeople);
  const headInst = new T.InstancedMesh(headGeo, charMat, totalPeople);
  const capInst = new T.InstancedMesh(capGeo, charMat, totalPeople);
  const legInst = new T.InstancedMesh(legGeo, charMat, totalPeople * 2);
  const armInst = new T.InstancedMesh(armGeo, charMat, totalPeople * 2);

  const col = new T.Color();
  for (let i = 0; i < totalPeople; i++) {
    const p = performers[i];
    shirtInst.setColorAt(i, col.set(p.shirt));
    shortsInst.setColorAt(i, col.set('#1f232a'));
    headInst.setColorAt(i, col.set(p.skin));
    capInst.setColorAt(i, col.set(p.hasCap ? p.capColor : p.hair));
    // Legs: skin/sock/black-athletic blend
    legInst.setColorAt(i * 2, col.set(p.skin));
    legInst.setColorAt(i * 2 + 1, col.set(p.skin));
    // Arms: skin tone
    armInst.setColorAt(i * 2, col.set(p.skin));
    armInst.setColorAt(i * 2 + 1, col.set(p.skin));
  }
  for (const inst of [shirtInst, shortsInst, headInst, capInst, legInst, armInst]) {
    inst.instanceColor.needsUpdate = true;
    inst.frustumCulled = false;
    inst.castShadow = false;
    inst.receiveShadow = false;
    group.add(inst);
  }

  // --- 3. GPU-Instanced Instruments & Spinning Flags ---
  const propMat = new T.MeshLambertMaterial({ vertexColors: true });

  // Sousaphone: gleaming gold body coil + large white/gold front bell facing forward (+Z)
  const sousaGeo = mergeParts([
    makeColorGeo(new T.TorusGeometry(0.32, 0.075, 6, 12), '#d8b458', 0, 1.18, -0.02, 0, Math.PI * 0.18),
    makeColorGeo(new T.CylinderGeometry(0.34, 0.12, 0.36, 12), '#f2ead4', 0.14, 1.72, 0.24, Math.PI * 0.44),
    makeColorGeo(new T.TorusGeometry(0.34, 0.032, 6, 12), '#d8b458', 0.14, 1.74, 0.41, 0, 0),
  ]);
  const sousaInst = new T.InstancedMesh(sousaGeo, propMat, 12);
  sousaInst.frustumCulled = false;
  group.add(sousaInst);

  // Brass horn (trumpet/mellophone/trombone silhouette held forward at +Z)
  const hornGeo = mergeParts([
    makeColorGeo(new T.CylinderGeometry(0.025, 0.025, 0.56, 6), '#deb85c', 0, 1.38, 0.34, Math.PI * 0.48),
    makeColorGeo(new T.CylinderGeometry(0.11, 0.03, 0.16, 8), '#ebd07e', 0, 1.39, 0.64, Math.PI * 0.48),
  ]);
  const hornInst = new T.InstancedMesh(hornGeo, propMat, 32);
  hornInst.frustumCulled = false;
  group.add(hornInst);

  // Marching snare / tenor / bass drum on front harness
  const drumGeo = mergeParts([
    makeColorGeo(new T.CylinderGeometry(0.22, 0.22, 0.28, 10), '#1c2026', 0, 1.02, 0.34),
    makeColorGeo(new T.CylinderGeometry(0.23, 0.23, 0.04, 10), '#d4b262', 0, 1.15, 0.34),
    makeColorGeo(new T.CylinderGeometry(0.21, 0.21, 0.02, 10), '#f2efe6', 0, 1.17, 0.34),
    makeColorGeo(new T.BoxGeometry(0.05, 0.34, 0.04), '#e5e7ea', -0.14, 1.24, 0.18),
    makeColorGeo(new T.BoxGeometry(0.05, 0.34, 0.04), '#e5e7ea', 0.14, 1.24, 0.18),
  ]);
  const drumInst = new T.InstancedMesh(drumGeo, propMat, 14);
  drumInst.frustumCulled = false;
  group.add(drumInst);

  // Color Guard spinning flag (1.85m pole + sweeping Purdue Old Gold & Black silk pennant)
  const flagGeo = mergeParts([
    makeColorGeo(new T.CylinderGeometry(0.016, 0.016, 1.9, 6), '#dce0e6', 0, 0.45, 0),
    makeColorGeo(new T.BoxGeometry(0.02, 0.72, 0.96), '#e0be66', 0, 1.02, 0.48),
    makeColorGeo(new T.BoxGeometry(0.024, 0.22, 0.94), '#1a1d22', 0, 0.94, 0.48),
  ]);
  const flagInst = new T.InstancedMesh(flagGeo, propMat, 15); // 14 color guard + 1 drum major mace/flag
  flagInst.frustumCulled = false;
  group.add(flagInst);

  // --- 4. Purdue's World's Largest Drum ---
  const bigDrum = buildWorldsLargestDrum(createBigDrumHeadTexture());
  group.add(bigDrum.group);

  // --- 5. Sideline rehearsal equipment (50-yd podium, instrument cases, water coolers, yard pylons) ---
  const sideParts = [];
  // 50-yard silver Drum Major podium
  const py0 = fieldY(dmX, dmZ);
  sideParts.push(makeColorGeo(new T.BoxGeometry(1.5, 0.92, 1.35), '#8c949c', dmX, py0 + 0.46, dmZ));
  sideParts.push(makeColorGeo(new T.BoxGeometry(1.56, 0.08, 1.4), '#cfb991', dmX, py0 + 0.94, dmZ));
  sideParts.push(makeColorGeo(new T.BoxGeometry(1.54, 0.95, 0.08), '#262b33', dmX, py0 + 1.42, dmZ + 0.66));
  // Sideline Gatorade water jug coolers & folding tables along south sideline
  for (const ox of [-14.0, 14.0]) {
    const wx = cx + ox, wz = cz + 25.0, wy = fieldY(wx, wz);
    sideParts.push(makeColorGeo(new T.BoxGeometry(2.2, 0.78, 0.85), '#2b3038', wx, wy + 0.39, wz));
    sideParts.push(makeColorGeo(new T.CylinderGeometry(0.24, 0.22, 0.56, 8), '#d48628', wx - 0.55, wy + 1.06, wz));
    sideParts.push(makeColorGeo(new T.CylinderGeometry(0.24, 0.22, 0.56, 8), '#cfb991', wx + 0.55, wy + 1.06, wz));
  }
  // Rows of black molded instrument cases neatly lined along the north & south sidelines
  for (let i = 0; i < 16; i++) {
    const side = i < 8 ? 1 : -1;
    const ix = cx - 32 + (i % 8) * 9.0 + (side > 0 ? 1.5 : 0);
    const iz = cz + side * 25.2;
    const iy = fieldY(ix, iz);
    sideParts.push(makeColorGeo(new T.BoxGeometry(0.95, 0.28, 0.46), '#1d2026', ix, iy + 0.14, iz, 0, seeded(i) * 0.35));
    sideParts.push(makeColorGeo(new T.BoxGeometry(0.62, 0.24, 0.36), '#292e36', ix + 1.15, iy + 0.12, iz, 0, -seeded(i + 3) * 0.28));
  }
  // 4 corner orange rehearsal field pylons
  for (const [pxOff, pzOff] of [[-46, -24], [46, -24], [-46, 24], [46, 24]]) {
    const px = cx + pxOff, pz = cz + pzOff, py = fieldY(px, pz);
    sideParts.push(makeColorGeo(new T.BoxGeometry(0.16, 0.52, 0.16), '#ea6a20', px, py + 0.26, pz));
  }
  const sidelineGeo = mergeParts(sideParts);
  const sidelineMesh = new T.Mesh(sidelineGeo, propMat);
  sidelineMesh.matrixAutoUpdate = false;
  sidelineMesh.updateMatrix();
  group.add(sidelineMesh);

  // Reusable scratch objects (zero per-frame allocations; YXZ order so local pitch/roll follow yaw!)
  const dummy = new T.Object3D();
  dummy.rotation.order = 'YXZ';
  let activeCount = 0;

  function update(hour, t, camera) {
    const distSq = camera ? (camera.x - cx) ** 2 + (camera.z - cz) ** 2 : Infinity;
    const active = isMarchingBandHour(hour) && distSq < 245 * 245;
    group.visible = active;
    if (!active) {
      activeCount = 0;
      return 0;
    }
    activeCount = totalPeople;

    // 128 BPM marching beat clock
    const beat = t / BEAT_SEC;
    const stepPhase = beat * Math.PI; // alternates left/right foot every beat
    const cyclePos = t / SET_DURATION;
    const formIdx = Math.floor(cyclePos) % formations.length;
    const nextIdx = (formIdx + 1) % formations.length;
    const localSec = (cyclePos - Math.floor(cyclePos)) * SET_DURATION;
    const morphT = localSec > (SET_DURATION - MORPH_DURATION)
      ? smoothstep((localSec - (SET_DURATION - MORPH_DURATION)) / MORPH_DURATION)
      : 0;
    const curForm = formations[formIdx];
    const nxtForm = formations[nextIdx];

    // Gentle forward/backfield march-in-formation drift during holds (Parade Block marches E-W; Block P marches N-S)
    const holdWave = morphT === 0 ? Math.sin((localSec / (SET_DURATION - MORPH_DURATION)) * Math.PI * 2) : 0;
    const driftX = formIdx === 1 ? holdWave * 7.5 : 0;
    const driftZ = formIdx === 0 ? holdWave * 2.8 : 0;

    // World's Largest Drum patrols briskly back & forth along the 50-yd / south-front drill lane
    const drumTravelX = cx + Math.sin(t * 0.28) * 14.0;
    const drumTravelZ = cz + 21.0;
    const drumTravelY = fieldY(drumTravelX, drumTravelZ);
    const drumDir = Math.cos(t * 0.28) >= 0 ? 0 : Math.PI;
    bigDrum.group.position.set(drumTravelX, drumTravelY, drumTravelZ);
    bigDrum.group.rotation.y = drumDir * 0.0; // keep PURDUE drumhead facing south (+Z) & north (-Z)!
    // Animated beaters pounding on every downbeat!
    const beatStrike = Math.pow(Math.max(0, Math.sin(beat * Math.PI)), 3);
    bigDrum.beaterFront.rotation.x = -0.35 + beatStrike * 0.55;
    bigDrum.beaterBack.rotation.x = 0.35 - beatStrike * 0.55;

    let sousaIdx = 0;
    let hornIdx = 0;
    let drumIdx = 0;
    let flagIdx = 0;

    for (let i = 0; i < totalPeople; i++) {
      const p = performers[i];
      let px = p.x;
      let pz = p.z;
      let py = p.y;
      let yaw = p.yaw;
      let marching = false;

      if (p.role === 'marcher') {
        const a = curForm[i];
        const b = nxtForm[i];
        const lx = a.x + (b.x - a.x) * morphT + driftX * (1 - morphT);
        const lz = a.z + (b.z - a.z) * morphT + driftZ * (1 - morphT);
        px = cx + lx;
        pz = cz + lz;
        py = fieldY(px, pz);
        // Face travel direction during morph; face South (+Z, toward director tower) or march direction during hold
        if (morphT > 0.02 && morphT < 0.98) {
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          yaw = (dx * dx + dz * dz) > 0.2 ? Math.atan2(dx, dz) : 0;
        } else if (formIdx === 1) {
          yaw = Math.cos((localSec / (SET_DURATION - MORPH_DURATION)) * Math.PI * 2) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        } else {
          yaw = 0; // facing South toward the 50-yd director tower
        }
        marching = true;
      } else if (p.role === 'crew') {
        const slotOffsets = [
          [-1.55, -0.55],
          [1.55, -0.55],
          [-1.55, 0.55],
          [1.55, 0.55],
        ];
        const [ox, oz] = slotOffsets[p.crewSlot];
        px = drumTravelX + ox;
        pz = drumTravelZ + oz;
        py = fieldY(px, pz);
        yaw = Math.cos(t * 0.28) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        marching = true;
      }

      p.x = px;
      p.z = pz;
      p.y = py;
      p.yaw = yaw;

      const sinStep = marching ? Math.sin(stepPhase) : 0;
      const bounce = marching ? Math.abs(sinStep) * 0.055 : 0;
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);

      // Torso
      dummy.position.set(px, py + 1.08 + bounce, pz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      shirtInst.setMatrixAt(i, dummy.matrix);

      // Shorts
      dummy.position.set(px, py + 0.72 + bounce, pz);
      dummy.updateMatrix();
      shortsInst.setMatrixAt(i, dummy.matrix);

      // Head
      dummy.position.set(px, py + 1.52 + bounce, pz);
      dummy.updateMatrix();
      headInst.setMatrixAt(i, dummy.matrix);

      // Cap / Hair
      dummy.position.set(px, py + 1.63 + bounce, pz);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);

      // Legs (crisp Purdue high-step march!)
      const stride = marching ? sinStep * 0.72 : 0;
      for (let side = -1; side <= 1; side += 2) {
        const lx = px + cosY * (side * 0.11);
        const lz = pz - sinY * (side * 0.11);
        dummy.position.set(lx, py + 0.66 + bounce, lz);
        dummy.rotation.set(side * stride, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        legInst.setMatrixAt(i * 2 + (side < 0 ? 0 : 1), dummy.matrix);
      }

      // Arms (instrument hold, drumming, flag twirling, or conducting)
      for (let side = -1; side <= 1; side += 2) {
        const ax = px + cosY * (side * 0.25);
        const az = pz - sinY * (side * 0.25);
        let rx = 0;
        let rz = 0;
        if (p.role === 'director' || p.role === 'drumMajor') {
          // Crisp 2/4 march conducting pattern in sync with 128 BPM!
          rx = -1.25 - Math.sin(beat * Math.PI) * 0.42;
          rz = side * (0.28 + Math.cos(beat * Math.PI) * 0.25);
        } else if (p.section === 'brass' || p.section === 'sousa') {
          rx = -1.18 + Math.sin(beat * Math.PI * 0.5) * 0.08; // horns up!
          rz = -side * 0.14;
        } else if (p.section === 'drum') {
          rx = -0.82 - Math.abs(Math.sin(beat * Math.PI * 2 + (side < 0 ? 0 : Math.PI * 0.5))) * 0.32;
        } else if (p.section === 'guard') {
          rx = -1.1 + Math.sin(beat * Math.PI + p.phase) * 0.55;
          rz = side * 0.42;
        } else {
          rx = -0.75 + sinStep * 0.25 * side;
        }
        dummy.position.set(ax, py + 1.28 + bounce, az);
        dummy.rotation.set(rx, yaw, rz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        armInst.setMatrixAt(i * 2 + (side < 0 ? 0 : 1), dummy.matrix);
      }

      // Section Instruments / Flags
      if (p.section === 'sousa' && sousaIdx < 12) {
        dummy.position.set(px, py + bounce, pz);
        dummy.rotation.set(0, yaw, Math.sin(beat * Math.PI * 0.5) * 0.05);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        sousaInst.setMatrixAt(sousaIdx++, dummy.matrix);
      } else if (p.section === 'brass' && hornIdx < 32) {
        dummy.position.set(px, py + bounce, pz);
        dummy.rotation.set(Math.sin(beat * Math.PI * 0.5) * 0.04, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        hornInst.setMatrixAt(hornIdx++, dummy.matrix);
      } else if (p.section === 'drum' && drumIdx < 14) {
        dummy.position.set(px, py + bounce, pz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        drumInst.setMatrixAt(drumIdx++, dummy.matrix);
      } else if (p.section === 'guard' && flagIdx < 14) {
        // Spinning Old Gold & Black silk flags in synchronized figure-8 sweeps!
        const spin = beat * Math.PI + (i % 2) * Math.PI * 0.5;
        dummy.position.set(px + sinY * 0.35, py + 1.22 + bounce, pz + cosY * 0.35);
        dummy.rotation.set(Math.sin(spin) * 0.95, yaw, Math.cos(spin) * 1.15);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        flagInst.setMatrixAt(flagIdx++, dummy.matrix);
      } else if (p.role === 'drumMajor') {
        // Drum Major gleaming conducting baton/flag spin
        dummy.position.set(px + sinY * 0.32, py + 1.38, pz + cosY * 0.32);
        dummy.rotation.set(0.35, yaw, Math.sin(beat * Math.PI) * 0.75);
        dummy.scale.set(0.65, 0.72, 0.25);
        dummy.updateMatrix();
        flagInst.setMatrixAt(14, dummy.matrix);
      }
    }

    shirtInst.instanceMatrix.needsUpdate = true;
    shortsInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    legInst.instanceMatrix.needsUpdate = true;
    armInst.instanceMatrix.needsUpdate = true;
    sousaInst.instanceMatrix.needsUpdate = true;
    hornInst.instanceMatrix.needsUpdate = true;
    drumInst.instanceMatrix.needsUpdate = true;
    flagInst.instanceMatrix.needsUpdate = true;

    return activeCount;
  }

  // Interactive sideline Talk [C] spots during 3-5 PM rehearsal (exact neighborhood.js nearby contract)
  const talkSpots = [
    {
      position: new T.Vector3(dmX, fieldY(dmX, dmZ), dmZ),
      profile: {
        name: 'AAMB Drum Major',
        major: { name: 'All-American Marching Band' },
        complaint: '3 to 5 PM on Hull Field every single day — Block P pregame drill has to be razor sharp before Saturday at Ross-Ade!',
        reply: 'Stick around for the next set change — wait till the Sousaphones and the World’s Largest Drum hit the 50-yard line!',
      },
    },
    {
      position: new T.Vector3(cx, fieldY(cx, southTowerZ - 2.0), southTowerZ - 2.0),
      profile: {
        name: 'Band Director',
        major: { name: 'Purdue Bands & Orchestras' },
        complaint: 'Reset back to Set 12! Brass, horns up on count one — I want to hear Hail Purdue all the way over at Shreve and Earhart!',
        reply: 'Hull Field gets hot in August and freezing in November, but the All-American Marching Band never misses 3 to 5.',
      },
    },
  ];
  const bigDrumTalk = {
    position: new T.Vector3(cx, fieldY(cx, cz + 21.0), cz + 21.0),
    profile: {
      name: 'Big Bass Drum Crew',
      major: { name: 'All-American Marching Band' },
      complaint: 'Rolling the World’s Largest Drum across Hull Field from 3 to 5 is the best arm workout on campus — way better than the CoRec.',
      reply: 'Ten feet tall, built in 1921, and still shaking Ross-Ade every fall. Boiler Up!',
    },
  };

  function nearby(player, rangeSq = 20.25) {
    if (!group.visible || !player) return null;
    bigDrumTalk.position.copy(bigDrum.group.position);
    let best = null;
    let bestSq = rangeSq;
    for (let i = 0; i < talkSpots.length; i++) {
      const s = talkSpots[i];
      const d = player.distanceToSquared(s.position);
      if (d < bestSq) {
        bestSq = d;
        best = s;
      }
    }
    const drumSq = player.distanceToSquared(bigDrumTalk.position);
    if (drumSq < bestSq) {
      best = bigDrumTalk;
    }
    return best;
  }

  function dispose() {
    for (const inst of [shirtInst, shortsInst, headInst, capInst, legInst, armInst, sousaInst, hornInst, drumInst, flagInst]) {
      inst.geometry.dispose();
    }
    charMat.dispose();
    propMat.dispose();
    sidelineGeo.dispose();
    bigDrum.dispose();
  }

  return {
    update,
    nearby,
    dispose,
    count: () => activeCount,
    center: HULL_FIELD_CENTER,
  };
}
