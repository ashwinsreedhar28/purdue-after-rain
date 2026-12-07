import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { enhanceCharacterMaterial } from './character-lighting.js';
import { punchFlag, waveFlag } from './emotes.js';

export const PROFILE_STORAGE_KEY = 'purdue-character-v1';

export const GENDERS = [
  { id: 'male', label: 'Male' },
  { id: 'female', label: 'Female' },
  { id: 'neutral', label: 'Neutral' },
];

export const BUILDS = [
  { id: 'compact', label: 'Compact', scaleY: 0.94, scaleXZ: 0.96 },
  { id: 'average', label: 'Average', scaleY: 1.0, scaleXZ: 1.0 },
  { id: 'tall', label: 'Tall', scaleY: 1.07, scaleXZ: 1.02 },
];

export const SKIN_TONES = [
  { id: '#f2ccb0', label: 'Porcelain' },
  { id: '#dfb18e', label: 'Warm Fair' },
  { id: '#c6906d', label: 'Golden Tan' },
  { id: '#ac765b', label: 'Caramel' },
  { id: '#8f5d44', label: 'Bronze' },
  { id: '#704531', label: 'Chestnut' },
  { id: '#523123', label: 'Deep Espresso' },
  { id: '#3b2218', label: 'Rich Ebony' },
];

export const HAIR_STYLES = [
  { id: 'short', label: 'Short Crop' },
  { id: 'buzz', label: 'Buzz / Fade' },
  { id: 'part', label: 'Side Part' },
  { id: 'curly', label: 'Curly / Afro' },
  { id: 'waves', label: 'Messy Waves' },
  { id: 'bob', label: 'Chin Bob' },
  { id: 'shoulder', label: 'Shoulder Length' },
  { id: 'long', label: 'Long Flowing' },
  { id: 'ponytail', label: 'High Ponytail' },
  { id: 'bun', label: 'Top Bun' },
];

export const HAIR_COLORS = [
  { id: '#1b1716', label: 'Jet Black' },
  { id: '#35251e', label: 'Espresso' },
  { id: '#5c3b28', label: 'Warm Chestnut' },
  { id: '#8b4428', label: 'Auburn' },
  { id: '#b88948', label: 'Honey Blonde' },
  { id: '#dfd0a8', label: 'Platinum' },
  { id: '#9ca2aa', label: 'Silver' },
  { id: '#cfb991', label: 'Purdue Gold' },
  { id: '#7d222c', label: 'Crimson' },
  { id: '#25406b', label: 'Midnight Blue' },
];

export const FACIAL_HAIR = [
  { id: 'none', label: 'None' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'beard', label: 'Full Beard' },
  { id: 'goatee', label: 'Goatee' },
  { id: 'mustache', label: 'Mustache' },
];

export const TOP_STYLES = [
  { id: 'hoodie', label: 'Purdue Hoodie' },
  { id: 'varsity', label: 'Varsity Jacket' },
  { id: 'sweater', label: 'Crewneck' },
  { id: 'vest', label: 'Puffer Vest' },
  { id: 'tee', label: 'Campus Tee' },
  { id: 'quarterzip', label: 'Quarter-Zip' },
];

// First 3 entries match legacy jacketColors so existing presets & multiplayer stay synced.
export const TOP_COLORS = [
  { id: '#d4b782', label: 'Old Gold' },
  { id: '#8a5963', label: 'Plum' },
  { id: '#79949d', label: 'Slate' },
  { id: '#1f2328', label: 'Boiler Black' },
  { id: '#dfd7c8', label: 'Cream' },
  { id: '#2b3d54', label: 'Navy' },
  { id: '#3b5949', label: 'Forest' },
  { id: '#7c2d36', label: 'Burgundy' },
  { id: '#a85d3c', label: 'Rust' },
  { id: '#4a525c', label: 'Charcoal' },
  { id: '#6b7f73', label: 'Sage' },
  { id: '#ede9e0', label: 'White' },
];

export const BOTTOM_STYLES = [
  { id: 'jeans', label: 'Jeans / Chinos' },
  { id: 'joggers', label: 'Joggers' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'skirt', label: 'Pleated Skirt' },
];

export const BOTTOM_COLORS = [
  { id: '#27323d', label: 'Dark Denim' },
  { id: '#4f6d8a', label: 'Light Denim' },
  { id: '#1f2226', label: 'Jet Black' },
  { id: '#a8977a', label: 'Khaki' },
  { id: '#444950', label: 'Charcoal' },
  { id: '#25344b', label: 'Navy' },
  { id: '#4c5844', label: 'Olive' },
  { id: '#ddd5c5', label: 'Cream' },
];

export const SHOE_STYLES = [
  { id: 'sneakers', label: 'Sneakers' },
  { id: 'hightops', label: 'High-Tops' },
  { id: 'boots', label: 'Campus Boots' },
  { id: 'runners', label: 'Runners' },
];

export const SHOE_COLORS = [
  { id: '#24292e', label: 'Black' },
  { id: '#ebe7de', label: 'White' },
  { id: '#c9a65d', label: 'Old Gold' },
  { id: '#7c2d36', label: 'Crimson' },
  { id: '#3d556e', label: 'Navy' },
  { id: '#6b4c35', label: 'Tan' },
];

export const HEADWEAR = [
  { id: 'none', label: 'None' },
  { id: 'cap', label: 'Purdue Cap' },
  { id: 'beanieGold', label: 'Old Gold Beanie' },
  { id: 'beanieDark', label: 'Charcoal Beanie' },
  { id: 'bucket', label: 'Bucket Hat' },
  { id: 'headphones', label: 'Headphones' },
];

export const EYEWEAR = [
  { id: 'none', label: 'None' },
  { id: 'glasses', label: 'Classic Glasses' },
  { id: 'round', label: 'Round Frames' },
  { id: 'shades', label: 'Wayfarers' },
  { id: 'aviators', label: 'Aviators' },
];

export const BAGS = [
  { id: 'backpack', label: 'Backpack' },
  { id: 'goldpack', label: 'Gold-Trim Pack' },
  { id: 'tote', label: 'Campus Tote' },
  { id: 'scarfpack', label: 'Scarf + Pack' },
  { id: 'none', label: 'None' },
];

export const BAG_COLORS = [
  { id: '#262c30', label: 'Charcoal' },
  { id: '#b89552', label: 'Old Gold' },
  { id: '#2b3e52', label: 'Navy' },
  { id: '#6e343c', label: 'Burgundy' },
  { id: '#3d5245', label: 'Olive' },
  { id: '#c9bfb0', label: 'Sand' },
];

export const PRESETS = [
  {
    label: 'Boiler Classic',
    data: {
      gender: 'neutral', build: 'average', skin: '#ac765b', hairStyle: 'short', hairColor: '#35251e',
      facialHair: 'none', topStyle: 'hoodie', topColor: '#d4b782', crest: true,
      bottomStyle: 'jeans', bottomColor: '#27323d', shoeStyle: 'sneakers', shoeColor: '#24292e',
      hat: 'none', eyewear: 'none', bag: 'goldpack', bagColor: '#262c30',
    },
  },
  {
    label: 'Engineering Chic',
    data: {
      gender: 'female', build: 'average', skin: '#dfb18e', hairStyle: 'ponytail', hairColor: '#5c3b28',
      facialHair: 'none', topStyle: 'quarterzip', topColor: '#1f2328', crest: true,
      bottomStyle: 'skirt', bottomColor: '#444950', shoeStyle: 'hightops', shoeColor: '#ebe7de',
      hat: 'none', eyewear: 'round', bag: 'tote', bagColor: '#c9bfb0',
    },
  },
  {
    label: 'Game Day',
    data: {
      gender: 'male', build: 'tall', skin: '#8f5d44', hairStyle: 'buzz', hairColor: '#1b1716',
      facialHair: 'beard', topStyle: 'varsity', topColor: '#1f2328', crest: true,
      bottomStyle: 'joggers', bottomColor: '#1f2226', shoeStyle: 'hightops', shoeColor: '#c9a65d',
      hat: 'cap', eyewear: 'shades', bag: 'none', bagColor: '#262c30',
    },
  },
  {
    label: 'Chauncey Night',
    data: {
      gender: 'female', build: 'compact', skin: '#c6906d', hairStyle: 'long', hairColor: '#1b1716',
      facialHair: 'none', topStyle: 'vest', topColor: '#8a5963', crest: false,
      bottomStyle: 'jeans', bottomColor: '#1f2226', shoeStyle: 'boots', shoeColor: '#6b4c35',
      hat: 'beanieGold', eyewear: 'none', bag: 'scarfpack', bagColor: '#262c30',
    },
  },
  {
    label: 'CoRec Athlete',
    data: {
      gender: 'male', build: 'average', skin: '#f2ccb0', hairStyle: 'waves', hairColor: '#b88948',
      facialHair: 'stubble', topStyle: 'tee', topColor: '#d4b782', crest: true,
      bottomStyle: 'shorts', bottomColor: '#1f2226', shoeStyle: 'runners', shoeColor: '#ebe7de',
      hat: 'headphones', eyewear: 'none', bag: 'backpack', bagColor: '#2b3e52',
    },
  },
];

export const DEFAULT_PROFILE = Object.freeze({
  name: '',
  gender: 'neutral',
  build: 'average',
  skin: '#ac765b',
  hairStyle: 'short',
  hairColor: '#35251e',
  facialHair: 'none',
  topStyle: 'hoodie',
  topColor: '#d4b782',
  crest: true,
  bottomStyle: 'jeans',
  bottomColor: '#27323d',
  shoeStyle: 'sneakers',
  shoeColor: '#24292e',
  hat: 'none',
  eyewear: 'none',
  bag: 'goldpack',
  bagColor: '#262c30',
  showTag: true,
});

const pick = (list, value, fallback) => (list.some(item => item.id === value) ? value : fallback);

export function sanitizeName(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
}

export function normalizeProfile(raw = {}, legacyJacket = null) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fallbackTop = pick(TOP_COLORS, legacyJacket, DEFAULT_PROFILE.topColor);
  return {
    name: sanitizeName(src.name ?? ''),
    gender: pick(GENDERS, src.gender, DEFAULT_PROFILE.gender),
    build: pick(BUILDS, src.build, DEFAULT_PROFILE.build),
    skin: pick(SKIN_TONES, src.skin, DEFAULT_PROFILE.skin),
    hairStyle: pick(HAIR_STYLES, src.hairStyle, DEFAULT_PROFILE.hairStyle),
    hairColor: pick(HAIR_COLORS, src.hairColor, DEFAULT_PROFILE.hairColor),
    facialHair: pick(FACIAL_HAIR, src.facialHair, DEFAULT_PROFILE.facialHair),
    topStyle: pick(TOP_STYLES, src.topStyle, DEFAULT_PROFILE.topStyle),
    topColor: pick(TOP_COLORS, src.topColor, fallbackTop),
    crest: typeof src.crest === 'boolean' ? src.crest : DEFAULT_PROFILE.crest,
    bottomStyle: pick(BOTTOM_STYLES, src.bottomStyle, DEFAULT_PROFILE.bottomStyle),
    bottomColor: pick(BOTTOM_COLORS, src.bottomColor, DEFAULT_PROFILE.bottomColor),
    shoeStyle: pick(SHOE_STYLES, src.shoeStyle, DEFAULT_PROFILE.shoeStyle),
    shoeColor: pick(SHOE_COLORS, src.shoeColor, DEFAULT_PROFILE.shoeColor),
    hat: pick(HEADWEAR, src.hat, DEFAULT_PROFILE.hat),
    eyewear: pick(EYEWEAR, src.eyewear, DEFAULT_PROFILE.eyewear),
    bag: pick(BAGS, src.bag, DEFAULT_PROFILE.bag),
    bagColor: pick(BAG_COLORS, src.bagColor, DEFAULT_PROFILE.bagColor),
    showTag: typeof src.showTag === 'boolean' ? src.showTag : DEFAULT_PROFILE.showTag,
  };
}

export function loadProfile(storage = globalThis.localStorage) {
  const legacyJacket = storage?.getItem?.('purdue-jacket') || null;
  try {
    const saved = storage?.getItem?.(PROFILE_STORAGE_KEY);
    if (!saved) return normalizeProfile({}, legacyJacket);
    return normalizeProfile(JSON.parse(saved), legacyJacket);
  } catch {
    return normalizeProfile({}, legacyJacket);
  }
}

export function saveProfile(profile, storage = globalThis.localStorage) {
  const clean = normalizeProfile(profile);
  try {
    storage?.setItem?.(PROFILE_STORAGE_KEY, JSON.stringify(clean));
    if (['#d4b782', '#8a5963', '#79949d'].includes(clean.topColor)) {
      storage?.setItem?.('purdue-jacket', clean.topColor);
    }
  } catch { /* private browsing */ }
  return clean;
}

const CODE_FIELDS = [
  ['gender', GENDERS],
  ['build', BUILDS],
  ['skin', SKIN_TONES],
  ['hairStyle', HAIR_STYLES],
  ['hairColor', HAIR_COLORS],
  ['facialHair', FACIAL_HAIR],
  ['topStyle', TOP_STYLES],
  ['topColor', TOP_COLORS],
  ['bottomStyle', BOTTOM_STYLES],
  ['bottomColor', BOTTOM_COLORS],
  ['shoeStyle', SHOE_STYLES],
  ['shoeColor', SHOE_COLORS],
  ['hat', HEADWEAR],
  ['eyewear', EYEWEAR],
  ['bag', BAGS],
  ['bagColor', BAG_COLORS],
];

export function encodeProfile(profile) {
  const p = normalizeProfile(profile);
  let out = '';
  for (const [key, list] of CODE_FIELDS) {
    const idx = Math.max(0, list.findIndex(item => item.id === p[key]));
    out += idx.toString(36);
  }
  out += (p.crest ? 1 : 0).toString(36);
  return out;
}

export function decodeProfile(code, name = '') {
  if (typeof code !== 'string' || code.length < CODE_FIELDS.length) {
    return normalizeProfile({ name });
  }
  const data = { name: sanitizeName(name) };
  for (let i = 0; i < CODE_FIELDS.length; i++) {
    const [key, list] = CODE_FIELDS[i];
    const idx = parseInt(code[i], 36);
    data[key] = Number.isFinite(idx) && list[idx] ? list[idx].id : DEFAULT_PROFILE[key];
  }
  if (code.length > CODE_FIELDS.length) {
    data.crest = code[CODE_FIELDS.length] !== '0';
  }
  return normalizeProfile(data);
}

const LEGACY_RGB = [
  new T.Color('#d4b782'),
  new T.Color('#8a5963'),
  new T.Color('#79949d'),
];

export function legacyCoatIndex(profile) {
  const c = new T.Color(normalizeProfile(profile).topColor);
  let best = 0, bestDist = Infinity;
  for (let i = 0; i < LEGACY_RGB.length; i++) {
    const l = LEGACY_RGB[i];
    const d = (c.r - l.r) ** 2 + (c.g - l.g) ** 2 + (c.b - l.b) ** 2;
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return best;
}

// --- 3D Sculpted Procedural Character Builder (6 draw calls total) ---

const sharedDetailMat = enhanceCharacterMaterial(new T.MeshLambertMaterial({ vertexColors: true }));

function shadeHex(hex, mul) {
  const c = new T.Color(hex);
  c.multiplyScalar(mul);
  return c;
}

function mixHex(a, b, t) {
  return new T.Color(a).lerp(new T.Color(b), t);
}

function coloredPart(source, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = source.index ? source.toNonIndexed() : source;
  if (g !== source) source.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  if (x || y || z) g.translate(x, y, z);
  const c = color instanceof T.Color ? color : new T.Color(color);
  const data = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < data.length; i += 3) c.toArray(data, i);
  g.setAttribute('color', new T.BufferAttribute(data, 3));
  return g;
}

function mergeParts(parts) {
  const merged = mergeGeometries(parts);
  for (let i = 0; i < parts.length; i++) parts[i].dispose();
  return merged;
}

function frameMetrics(gender) {
  if (gender === 'male') {
    return {
      shoulderX: 0.242, hipX: 0.106, torsoSX: 1.09, torsoSZ: 1.04,
      waistSX: 0.96, hipSX: 1.0, armR: 0.058, legR: 0.074, headScale: 1.01,
    };
  }
  if (gender === 'female') {
    return {
      shoulderX: 0.205, hipX: 0.100, torsoSX: 0.90, torsoSZ: 0.94,
      waistSX: 0.78, hipSX: 1.06, armR: 0.047, legR: 0.065, headScale: 0.97,
    };
  }
  return {
    shoulderX: 0.225, hipX: 0.105, torsoSX: 1.0, torsoSZ: 1.0,
    waistSX: 0.92, hipSX: 1.0, armR: 0.053, legR: 0.070, headScale: 1.0,
  };
}

function buildTorsoGeometry(p, m) {
  const parts = [];
  const top = new T.Color(p.topColor);
  const topDark = shadeHex(p.topColor, 0.80);
  const topLight = mixHex(p.topColor, '#f2eadc', 0.24);
  const underShirt = p.topColor === '#dfd7c8' || p.topColor === '#ede9e0' ? '#242930' : '#ebe4d6';
  const skin = new T.Color(p.skin);
  const neckShade = shadeHex(p.skin, 0.92);

  // Neck
  parts.push(coloredPart(new T.CylinderGeometry(0.056, 0.064, 0.11, 8), neckShade, 0, 1.49, 0.01));

  // Upper chest + waist contour (distinct silhouette for Male / Female / Neutral)
  if (p.gender === 'female') {
    // Contoured upper torso + cinched waist + softly flared hip/pelvis
    parts.push(
      coloredPart(new T.CylinderGeometry(0.172, 0.136, 0.27, 10), top, 0, 1.31, 0, 0, 0, 0, 1.02, 1, 0.84),
      coloredPart(new T.SphereGeometry(0.168, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), top, 0, 1.38, 0, 0, 0, 0, 1.04, 0.72, 0.85),
      // Subtle contoured chest shaping
      coloredPart(new T.SphereGeometry(0.115, 8, 6), topLight, 0, 1.31, 0.068, 0, 0, 0, 1.24, 0.76, 0.76),
      // Waist to lower hem
      coloredPart(new T.CylinderGeometry(0.136, 0.174, 0.24, 10), top, 0, 1.06, 0, 0, 0, 0, 1.04, 1, 0.86),
    );
  } else if (p.gender === 'male') {
    // Broader athletic V-taper shoulders & chest
    parts.push(
      coloredPart(new T.CylinderGeometry(0.212, 0.178, 0.31, 10), top, 0, 1.30, 0, 0, 0, 0, 1.04, 1, 0.86),
      coloredPart(new T.SphereGeometry(0.206, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52), top, 0, 1.39, 0, 0, 0, 0, 1.05, 0.62, 0.86),
      coloredPart(new T.CylinderGeometry(0.176, 0.174, 0.22, 10), top, 0, 1.05, 0, 0, 0, 0, 1.0, 1, 0.86),
    );
  } else {
    parts.push(
      coloredPart(new T.CapsuleGeometry(0.190, 0.28, 3, 10), top, 0, 1.19, 0, 0, 0, 0, 1.0, 1, 0.90),
    );
  }

  // Top style details
  if (p.topStyle === 'hoodie') {
    parts.push(
      coloredPart(new T.TorusGeometry(0.118 * m.torsoSX, 0.040, 6, 12), topDark, 0, 1.47, -0.01, Math.PI / 2),
      coloredPart(new T.BoxGeometry(0.21 * m.torsoSX, 0.11, 0.11), topDark, 0, 1.43, -0.145, -0.22),
      // Kangaroo pocket
      coloredPart(new T.BoxGeometry(0.22 * m.waistSX, 0.13, 0.036), topDark, 0, 1.04, 0.155 * m.torsoSZ),
      // Drawstrings
      coloredPart(new T.BoxGeometry(0.012, 0.16, 0.012), '#ebe6da', -0.045, 1.36, 0.165 * m.torsoSZ),
      coloredPart(new T.BoxGeometry(0.012, 0.16, 0.012), '#ebe6da', 0.045, 1.36, 0.165 * m.torsoSZ),
    );
  } else if (p.topStyle === 'varsity') {
    const trim = p.topColor === '#d4b782' ? '#1f2328' : '#d4b782';
    parts.push(
      // Striped varsity collar & hem
      coloredPart(new T.TorusGeometry(0.105 * m.torsoSX, 0.026, 6, 12), trim, 0, 1.46, 0.01, Math.PI / 2),
      coloredPart(new T.CylinderGeometry(0.178 * m.waistSX, 0.182 * m.hipSX, 0.055, 10), trim, 0, 0.96, 0, 0, 0, 0, 1, 1, 0.88),
      // Front snap placket
      coloredPart(new T.BoxGeometry(0.028, 0.44, 0.022), trim, 0, 1.21, 0.164 * m.torsoSZ),
    );
  } else if (p.topStyle === 'sweater') {
    parts.push(
      coloredPart(new T.TorusGeometry(0.098 * m.torsoSX, 0.024, 6, 12), topDark, 0, 1.465, 0.01, Math.PI / 2),
      coloredPart(new T.CylinderGeometry(0.175 * m.waistSX, 0.178 * m.hipSX, 0.048, 10), topDark, 0, 0.965, 0, 0, 0, 0, 1, 1, 0.88),
    );
  } else if (p.topStyle === 'vest') {
    // Quilted puffer baffles + collar over contrast undershirt
    parts.push(
      coloredPart(new T.CylinderGeometry(0.105 * m.torsoSX, 0.115 * m.torsoSX, 0.07, 10), topDark, 0, 1.48, 0),
      coloredPart(new T.BoxGeometry(0.018, 0.44, 0.020), '#20242a', 0, 1.21, 0.174 * m.torsoSZ),
    );
    for (const by of [1.06, 1.18, 1.30, 1.40]) {
      parts.push(coloredPart(new T.TorusGeometry(0.170 * m.torsoSX, 0.022, 6, 12), topLight, 0, by, 0, Math.PI / 2, 0, 0, 1, 0.85, 1));
    }
  } else if (p.topStyle === 'tee') {
    parts.push(
      coloredPart(new T.TorusGeometry(0.092 * m.torsoSX, 0.018, 6, 12), topDark, 0, 1.46, 0.01, Math.PI / 2),
      // Subtle collarbone V-dip
      coloredPart(new T.BoxGeometry(0.08, 0.04, 0.03), skin, 0, 1.45, 0.125 * m.torsoSZ),
    );
  } else if (p.topStyle === 'quarterzip') {
    parts.push(
      coloredPart(new T.CylinderGeometry(0.092 * m.torsoSX, 0.105 * m.torsoSX, 0.095, 10), topDark, 0, 1.485, 0.005),
      coloredPart(new T.BoxGeometry(0.020, 0.18, 0.020), '#d4b782', 0, 1.39, 0.164 * m.torsoSZ),
      coloredPart(new T.BoxGeometry(0.034, 0.022, 0.024), '#e8cb8a', 0, 1.30, 0.168 * m.torsoSZ),
    );
  }

  // Optional Purdue "P" varsity chest crest (left chest, crisp hollow block P)
  if (p.crest) {
    const crestBg = p.topColor === '#1f2328' ? '#2c3138' : '#1c2026';
    const crestFg = '#e5c682';
    const cx = 0.072 * m.torsoSX;
    const cz = (p.gender === 'female' ? 0.158 : 0.172) * m.torsoSZ;
    parts.push(
      coloredPart(new T.BoxGeometry(0.072, 0.078, 0.012), crestBg, cx, 1.325, cz),
      // Left vertical stem of "P"
      coloredPart(new T.BoxGeometry(0.015, 0.056, 0.016), crestFg, cx - 0.016, 1.325, cz + 0.004),
      // Top bar, middle bar, and right vertical of the upper bowl of "P"
      coloredPart(new T.BoxGeometry(0.036, 0.012, 0.016), crestFg, cx + 0.004, 1.347, cz + 0.004),
      coloredPart(new T.BoxGeometry(0.036, 0.012, 0.016), crestFg, cx + 0.004, 1.324, cz + 0.004),
      coloredPart(new T.BoxGeometry(0.013, 0.032, 0.016), crestFg, cx + 0.017, 1.336, cz + 0.004),
    );
  }

  // Pelvis / waistband / skirt
  const bottom = new T.Color(p.bottomColor);
  const bottomDark = shadeHex(p.bottomColor, 0.80);
  if (p.bottomStyle === 'skirt') {
    // Pleated campus skirt flaring cleanly from waist down to mid-thigh
    parts.push(
      coloredPart(new T.CylinderGeometry(0.152 * m.hipSX, 0.245 * m.hipSX, 0.34, 14), bottom, 0, 0.80, 0, 0, 0, 0, 1.0, 1, 0.90),
      coloredPart(new T.CylinderGeometry(0.158 * m.hipSX, 0.158 * m.hipSX, 0.045, 12), bottomDark, 0, 0.96, 0, 0, 0, 0, 1.0, 1, 0.90),
    );
    // Subtle vertical pleat ribs around skirt
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      parts.push(coloredPart(
        new T.BoxGeometry(0.014, 0.32, 0.022), bottomDark,
        Math.sin(a) * 0.195 * m.hipSX, 0.79, Math.cos(a) * 0.175 * m.hipSX,
        0, a, 0,
      ));
    }
  } else {
    // Hip/pelvis block matching pants/shorts
    parts.push(
      coloredPart(new T.CylinderGeometry(0.168 * m.hipSX, 0.158 * m.hipSX, 0.14, 10), bottom, 0, 0.90, 0, 0, 0, 0, 1.02, 1, 0.86),
      coloredPart(new T.BoxGeometry(0.32 * m.hipSX, 0.026, 0.25 * m.torsoSZ), '#202226', 0, 0.965, 0),
      coloredPart(new T.BoxGeometry(0.045, 0.032, 0.02), '#d4b782', 0, 0.965, 0.132 * m.torsoSZ),
    );
  }

  // Bag / Accessory
  const bagCol = new T.Color(p.bagColor);
  const bagTrim = mixHex(p.bagColor, '#eef0f2', 0.20);
  const packZ = p.gender === 'female' ? -0.185 : -0.205;
  if (p.bag === 'backpack' || p.bag === 'goldpack' || p.bag === 'scarfpack') {
    const zipCol = p.bag === 'goldpack' ? '#e0be77' : '#aeb5be';
    parts.push(
      coloredPart(new T.BoxGeometry(0.27, 0.32, 0.14), bagCol, 0, 1.24, packZ),
      coloredPart(new T.BoxGeometry(0.245, 0.072, 0.13), bagTrim, 0, 1.39, packZ + 0.004),
      coloredPart(new T.BoxGeometry(0.215, 0.135, 0.048), bagTrim, 0, 1.17, packZ - 0.074),
      coloredPart(new T.BoxGeometry(0.19, 0.022, 0.016), zipCol, 0, 1.235, packZ - 0.098),
      // Straps
      coloredPart(new T.BoxGeometry(0.038, 0.29, 0.034), bagTrim, -0.112 * m.torsoSX, 1.27, 0.152 * m.torsoSZ),
      coloredPart(new T.BoxGeometry(0.038, 0.29, 0.034), bagTrim, 0.112 * m.torsoSX, 1.27, 0.152 * m.torsoSZ),
    );
    if (p.bag === 'scarfpack') {
      const scarf = p.topColor === '#d4b782' ? '#7d2834' : '#d4b782';
      parts.push(
        coloredPart(new T.TorusGeometry(0.125 * m.torsoSX, 0.036, 6, 12), scarf, 0, 1.49, 0.01, Math.PI / 2),
        coloredPart(new T.BoxGeometry(0.078, 0.22, 0.034), scarf, 0.065, 1.36, 0.175 * m.torsoSZ, 0, 0, -0.08),
      );
    }
  } else if (p.bag === 'tote') {
    // Stylish campus tote slung on left hip + diagonal strap across torso
    parts.push(
      coloredPart(new T.BoxGeometry(0.075, 0.25, 0.24), bagCol, -0.22 * m.hipSX, 0.98, -0.02),
      coloredPart(new T.BoxGeometry(0.080, 0.035, 0.245), '#d4b782', -0.22 * m.hipSX, 1.09, -0.02),
      coloredPart(new T.BoxGeometry(0.034, 0.44, 0.028), bagTrim, -0.02, 1.24, 0.165 * m.torsoSZ, 0, 0, -0.55),
      coloredPart(new T.BoxGeometry(0.034, 0.44, 0.028), bagTrim, -0.02, 1.24, -0.155 * m.torsoSZ, 0, 0, -0.55),
    );
  }

  return mergeParts(parts);
}

function buildHeadGeometry(p, m) {
  const parts = [];
  const hs = m.headScale;
  const skin = new T.Color(p.skin);
  const earCol = shadeHex(p.skin, 0.94);
  const hair = new T.Color(p.hairColor);
  const hairDark = shadeHex(p.hairColor, 0.80);

  // Sculpted head + ears
  parts.push(
    coloredPart(new T.IcosahedronGeometry(0.136 * hs, 2), skin, 0, 1.65, 0.022),
    coloredPart(new T.SphereGeometry(0.026 * hs, 6, 5), earCol, -0.132 * hs, 1.645, 0.015),
    coloredPart(new T.SphereGeometry(0.026 * hs, 6, 5), earCol, 0.132 * hs, 1.645, 0.015),
  );

  // Eyes, brows, subtle nose & mouth/blush
  const eyeY = 1.660;
  const eyeZ = 0.022 + 0.128 * hs;
  parts.push(
    coloredPart(new T.SphereGeometry(0.016, 6, 5), '#17191e', -0.046 * hs, eyeY, eyeZ),
    coloredPart(new T.SphereGeometry(0.016, 6, 5), '#17191e', 0.046 * hs, eyeY, eyeZ),
    // Eyebrows
    coloredPart(new T.BoxGeometry(0.036, 0.009, 0.012), hairDark, -0.046 * hs, eyeY + 0.030, eyeZ - 0.004, 0, 0, 0.06),
    coloredPart(new T.BoxGeometry(0.036, 0.009, 0.012), hairDark, 0.046 * hs, eyeY + 0.030, eyeZ - 0.004, 0, 0, -0.06),
    // Subtle nose bridge
    coloredPart(new T.SphereGeometry(0.015, 6, 5), shadeHex(p.skin, 0.91), 0, eyeY - 0.024, eyeZ + 0.008),
  );

  if (p.gender === 'female') {
    const blush = mixHex(p.skin, '#d87c7c', 0.30);
    const lip = mixHex(p.skin, '#b85c62', 0.45);
    parts.push(
      // Lashes
      coloredPart(new T.BoxGeometry(0.018, 0.006, 0.008), '#14161a', -0.058 * hs, eyeY + 0.008, eyeZ - 0.002, 0, 0, 0.25),
      coloredPart(new T.BoxGeometry(0.018, 0.006, 0.008), '#14161a', 0.058 * hs, eyeY + 0.008, eyeZ - 0.002, 0, 0, -0.25),
      // Soft cheek blush & lip tint
      coloredPart(new T.SphereGeometry(0.020, 6, 5), blush, -0.075 * hs, eyeY - 0.026, eyeZ - 0.016),
      coloredPart(new T.SphereGeometry(0.020, 6, 5), blush, 0.075 * hs, eyeY - 0.026, eyeZ - 0.016),
      coloredPart(new T.BoxGeometry(0.042, 0.010, 0.012), lip, 0, eyeY - 0.058, eyeZ - 0.006),
    );
  } else {
    parts.push(
      coloredPart(new T.BoxGeometry(0.040, 0.008, 0.010), shadeHex(p.skin, 0.72), 0, eyeY - 0.058, eyeZ - 0.008),
    );
  }

  // Facial Hair
  if (p.facialHair === 'stubble') {
    const stub = mixHex(p.skin, p.hairColor, 0.42);
    parts.push(
      coloredPart(new T.SphereGeometry(0.130 * hs, 8, 6, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44), stub, 0, 1.646, 0.028),
    );
  } else if (p.facialHair === 'beard') {
    parts.push(
      coloredPart(new T.SphereGeometry(0.137 * hs, 9, 6, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), hairDark, 0, 1.642, 0.032),
      coloredPart(new T.BoxGeometry(0.082, 0.022, 0.024), hairDark, 0, eyeY - 0.042, eyeZ + 0.002),
    );
  } else if (p.facialHair === 'goatee') {
    parts.push(
      coloredPart(new T.BoxGeometry(0.068, 0.020, 0.022), hairDark, 0, eyeY - 0.042, eyeZ + 0.002),
      coloredPart(new T.SphereGeometry(0.048, 7, 5), hairDark, 0, eyeY - 0.082, eyeZ - 0.016, 0, 0, 0, 1.0, 0.9, 0.75),
    );
  } else if (p.facialHair === 'mustache') {
    parts.push(
      coloredPart(new T.BoxGeometry(0.076, 0.018, 0.020), hairDark, 0, eyeY - 0.040, eyeZ + 0.004),
    );
  }

  // Hairstyles (adapt crown height cleanly if wearing a snug hat)
  const snugHat = p.hat === 'cap' || p.hat === 'beanieGold' || p.hat === 'beanieDark' || p.hat === 'bucket';
  const crownR = (snugHat ? 0.138 : 0.143) * hs;

  if (p.hairStyle === 'buzz') {
    parts.push(
      coloredPart(new T.SphereGeometry(0.139 * hs, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.52), hairDark, 0, 1.656, 0.018),
    );
  } else if (p.hairStyle === 'short') {
    parts.push(
      coloredPart(new T.SphereGeometry(crownR, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56), hair, 0, 1.662, 0.016),
      coloredPart(new T.SphereGeometry(0.132 * hs, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.50), hair, 0, 1.635, -0.020, -0.38),
    );
  } else if (p.hairStyle === 'part') {
    parts.push(
      coloredPart(new T.SphereGeometry(crownR, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), hair, 0, 1.664, 0.014),
      coloredPart(new T.SphereGeometry(0.130 * hs, 8, 6), hairDark, 0, 1.635, -0.026, -0.35),
    );
    if (!snugHat) {
      parts.push(
        coloredPart(new T.BoxGeometry(0.175 * hs, 0.048, 0.088), hair, 0.018, 1.745, 0.082, 0.16, 0, -0.14),
      );
    }
  } else if (p.hairStyle === 'curly') {
    parts.push(
      coloredPart(new T.SphereGeometry(crownR * (snugHat ? 1.01 : 1.15), 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.68), hair, 0, 1.682, 0.008),
    );
    if (!snugHat) {
      for (const [cx, cy, cz, cr] of [
        [-0.095, 1.74, 0.06, 0.056], [0.095, 1.74, 0.06, 0.056], [0, 1.79, 0.03, 0.064],
        [-0.115, 1.68, -0.03, 0.056], [0.115, 1.68, -0.03, 0.056], [0, 1.73, -0.09, 0.062],
      ]) {
        parts.push(coloredPart(new T.IcosahedronGeometry(cr * hs, 1), hair, cx * hs, cy, cz * hs));
      }
    }
  } else if (p.hairStyle === 'waves') {
    parts.push(
      coloredPart(new T.SphereGeometry(crownR * 1.04, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 1.670, 0.012),
      coloredPart(new T.BoxGeometry(0.19 * hs, 0.055, 0.075), hair, 0, 1.732, 0.105, 0.24),
      coloredPart(new T.SphereGeometry(0.126 * hs, 8, 6), hairDark, 0, 1.622, -0.048),
    );
  } else if (p.hairStyle === 'bob') {
    parts.push(
      coloredPart(new T.SphereGeometry(crownR * 1.03, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 1.666, 0.012),
      coloredPart(new T.BoxGeometry(0.052, 0.175, 0.125), hair, -0.125 * hs, 1.595, -0.006),
      coloredPart(new T.BoxGeometry(0.052, 0.175, 0.125), hair, 0.125 * hs, 1.595, -0.006),
      coloredPart(new T.BoxGeometry(0.24 * hs, 0.185, 0.095), hairDark, 0, 1.585, -0.088),
      coloredPart(new T.BoxGeometry(0.16 * hs, 0.038, 0.055), hair, 0, 1.734, 0.108, 0.18),
    );
  } else if (p.hairStyle === 'shoulder') {
    parts.push(
      coloredPart(new T.SphereGeometry(crownR * 1.03, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 1.668, 0.012),
      coloredPart(new T.CapsuleGeometry(0.042, 0.21, 2, 6), hair, -0.126 * hs, 1.555, 0.004, 0, 0, 0.06),
      coloredPart(new T.CapsuleGeometry(0.042, 0.21, 2, 6), hair, 0.126 * hs, 1.555, 0.004, 0, 0, -0.06),
      coloredPart(new T.BoxGeometry(0.25 * hs, 0.27, 0.092), hairDark, 0, 1.535, -0.092),
    );
  } else if (p.hairStyle === 'long') {
    parts.push(
      coloredPart(new T.SphereGeometry(crownR * 1.04, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, 0, 1.668, 0.012),
      // Face-framing front locks
      coloredPart(new T.CapsuleGeometry(0.040, 0.28, 2, 6), hair, -0.124 * hs, 1.515, 0.025, 0, 0, 0.05),
      coloredPart(new T.CapsuleGeometry(0.040, 0.28, 2, 6), hair, 0.124 * hs, 1.515, 0.025, 0, 0, -0.05),
      // Flowing back drape down to mid-back
      coloredPart(new T.BoxGeometry(0.26 * hs, 0.42, 0.088), hairDark, 0, 1.455, -0.098, 0.06),
      coloredPart(new T.BoxGeometry(0.22 * hs, 0.12, 0.070), hair, 0, 1.245, -0.112),
    );
  } else if (p.hairStyle === 'ponytail') {
    parts.push(
      coloredPart(new T.SphereGeometry(crownR * 1.02, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.64), hair, 0, 1.665, 0.014),
      // Hair tie (Purdue Gold) + cascading ponytail
      coloredPart(new T.TorusGeometry(0.036, 0.012, 6, 10), '#d4b782', 0, 1.69, -0.125, 0.45),
      coloredPart(new T.CapsuleGeometry(0.052, 0.23, 3, 7), hair, 0, 1.555, -0.165, 0.24),
    );
  } else if (p.hairStyle === 'bun') {
    parts.push(
      coloredPart(new T.SphereGeometry(crownR * 1.02, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.64), hair, 0, 1.665, 0.014),
    );
    if (!snugHat) {
      parts.push(
        coloredPart(new T.TorusGeometry(0.042, 0.011, 6, 10), '#d4b782', 0, 1.795, -0.022, Math.PI / 2),
        coloredPart(new T.SphereGeometry(0.064 * hs, 8, 6), hair, 0, 1.835, -0.028),
      );
    } else {
      parts.push(coloredPart(new T.SphereGeometry(0.056 * hs, 8, 6), hair, 0, 1.635, -0.140));
    }
  }

  // Eyewear
  const glassZ = eyeZ + 0.012;
  if (p.eyewear === 'glasses') {
    parts.push(
      coloredPart(new T.BoxGeometry(0.056, 0.038, 0.010), '#1f2329', -0.048 * hs, eyeY, glassZ),
      coloredPart(new T.BoxGeometry(0.056, 0.038, 0.010), '#1f2329', 0.048 * hs, eyeY, glassZ),
      coloredPart(new T.BoxGeometry(0.042, 0.024, 0.012), '#9bb6c9', -0.048 * hs, eyeY, glassZ + 0.002),
      coloredPart(new T.BoxGeometry(0.042, 0.024, 0.012), '#9bb6c9', 0.048 * hs, eyeY, glassZ + 0.002),
      coloredPart(new T.BoxGeometry(0.032, 0.009, 0.010), '#1f2329', 0, eyeY + 0.004, glassZ),
      coloredPart(new T.BoxGeometry(0.008, 0.010, 0.12), '#1f2329', -0.088 * hs, eyeY + 0.004, glassZ - 0.06),
      coloredPart(new T.BoxGeometry(0.008, 0.010, 0.12), '#1f2329', 0.088 * hs, eyeY + 0.004, glassZ - 0.06),
    );
  } else if (p.eyewear === 'round') {
    parts.push(
      coloredPart(new T.TorusGeometry(0.026, 0.0045, 5, 12), '#d4b782', -0.048 * hs, eyeY, glassZ),
      coloredPart(new T.TorusGeometry(0.026, 0.0045, 5, 12), '#d4b782', 0.048 * hs, eyeY, glassZ),
      coloredPart(new T.BoxGeometry(0.030, 0.006, 0.008), '#d4b782', 0, eyeY + 0.002, glassZ),
      coloredPart(new T.BoxGeometry(0.006, 0.007, 0.115), '#d4b782', -0.082 * hs, eyeY + 0.002, glassZ - 0.058),
      coloredPart(new T.BoxGeometry(0.006, 0.007, 0.115), '#d4b782', 0.082 * hs, eyeY + 0.002, glassZ - 0.058),
    );
  } else if (p.eyewear === 'shades') {
    parts.push(
      coloredPart(new T.BoxGeometry(0.062, 0.040, 0.012), '#15181c', -0.048 * hs, eyeY, glassZ),
      coloredPart(new T.BoxGeometry(0.062, 0.040, 0.012), '#15181c', 0.048 * hs, eyeY, glassZ),
      coloredPart(new T.BoxGeometry(0.034, 0.011, 0.012), '#15181c', 0, eyeY + 0.008, glassZ),
      coloredPart(new T.BoxGeometry(0.010, 0.012, 0.125), '#15181c', -0.088 * hs, eyeY + 0.006, glassZ - 0.06),
      coloredPart(new T.BoxGeometry(0.010, 0.012, 0.125), '#15181c', 0.088 * hs, eyeY + 0.006, glassZ - 0.06),
    );
  } else if (p.eyewear === 'aviators') {
    parts.push(
      coloredPart(new T.CylinderGeometry(0.028, 0.024, 0.010, 8), '#233138', -0.048 * hs, eyeY - 0.003, glassZ, Math.PI / 2),
      coloredPart(new T.CylinderGeometry(0.028, 0.024, 0.010, 8), '#233138', 0.048 * hs, eyeY - 0.003, glassZ, Math.PI / 2),
      coloredPart(new T.BoxGeometry(0.095, 0.006, 0.010), '#d4b782', 0, eyeY + 0.022, glassZ),
      coloredPart(new T.BoxGeometry(0.030, 0.005, 0.010), '#d4b782', 0, eyeY + 0.006, glassZ),
    );
  }

  // Headwear
  if (p.hat === 'cap') {
    parts.push(
      coloredPart(new T.SphereGeometry(0.146 * hs, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.54), '#23282e', 0, 1.674, 0.018),
      coloredPart(new T.BoxGeometry(0.188 * hs, 0.022, 0.135), '#c9a45c', 0, 1.716, 0.135, 0.08),
      coloredPart(new T.BoxGeometry(0.052, 0.046, 0.016), '#e0be77', 0, 1.752, 0.152),
    );
  } else if (p.hat === 'beanieGold') {
    parts.push(
      coloredPart(new T.SphereGeometry(0.146 * hs, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), '#c7a259', 0, 1.680, 0.016, -0.12),
      coloredPart(new T.CylinderGeometry(0.144 * hs, 0.148 * hs, 0.052, 12), '#26292e', 0, 1.704, 0.015, -0.12),
      coloredPart(new T.IcosahedronGeometry(0.040, 1), '#dfd4bd', 0, 1.835, -0.005),
    );
  } else if (p.hat === 'beanieDark') {
    parts.push(
      coloredPart(new T.SphereGeometry(0.146 * hs, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), '#2d333a', 0, 1.680, 0.016, -0.10),
      coloredPart(new T.CylinderGeometry(0.144 * hs, 0.148 * hs, 0.048, 12), '#b8944f', 0, 1.702, 0.016, -0.10),
      coloredPart(new T.IcosahedronGeometry(0.036, 1), '#2d333a', 0, 1.830, -0.002),
    );
  } else if (p.hat === 'bucket') {
    parts.push(
      coloredPart(new T.CylinderGeometry(0.128 * hs, 0.148 * hs, 0.11, 12), '#cfc2a6', 0, 1.755, 0.016),
      coloredPart(new T.CylinderGeometry(0.149 * hs, 0.210 * hs, 0.036, 14), '#c4b596', 0, 1.708, 0.016),
      coloredPart(new T.CylinderGeometry(0.146 * hs, 0.148 * hs, 0.022, 12), '#24292e', 0, 1.724, 0.016),
    );
  } else if (p.hat === 'headphones') {
    parts.push(
      coloredPart(new T.TorusGeometry(0.148 * hs, 0.018, 6, 14, Math.PI), '#23282e', 0, 1.665, 0.018),
      coloredPart(new T.CylinderGeometry(0.044, 0.044, 0.036, 10), '#d4b782', -0.152 * hs, 1.655, 0.018, 0, 0, Math.PI / 2),
      coloredPart(new T.CylinderGeometry(0.044, 0.044, 0.036, 10), '#d4b782', 0.152 * hs, 1.655, 0.018, 0, 0, Math.PI / 2),
      coloredPart(new T.CylinderGeometry(0.036, 0.036, 0.026, 8), '#1c2026', -0.136 * hs, 1.655, 0.018, 0, 0, Math.PI / 2),
      coloredPart(new T.CylinderGeometry(0.036, 0.036, 0.026, 8), '#1c2026', 0.136 * hs, 1.655, 0.018, 0, 0, Math.PI / 2),
    );
  }

  return mergeParts(parts);
}

function buildLegGeometry(p, m) {
  const parts = [];
  const bottom = new T.Color(p.bottomColor);
  const bottomDark = shadeHex(p.bottomColor, 0.82);
  const skin = new T.Color(p.skin);
  const shoe = new T.Color(p.shoeColor);
  const sole = p.shoeColor === '#ebe7de' ? '#d4d0c7' : '#ebe7de';
  const r = m.legR;

  if (p.bottomStyle === 'shorts') {
    // Upper shorts + bare lower leg + white crew socks
    parts.push(
      coloredPart(new T.CapsuleGeometry(r * 1.06, 0.23, 2, 7), bottom, 0, -0.16, 0),
      coloredPart(new T.CapsuleGeometry(r * 0.86, 0.34, 2, 7), skin, 0, -0.44, 0),
      coloredPart(new T.CylinderGeometry(r * 0.90, r * 0.88, 0.12, 8), '#ece8df', 0, -0.64, 0),
    );
  } else if (p.bottomStyle === 'skirt') {
    // Bare legs under skirt + white crew socks
    parts.push(
      coloredPart(new T.CapsuleGeometry(r * 0.90, 0.50, 2, 7), skin, 0, -0.33, 0),
      coloredPart(new T.CylinderGeometry(r * 0.92, r * 0.90, 0.13, 8), '#ece8df', 0, -0.635, 0),
    );
  } else if (p.bottomStyle === 'joggers') {
    parts.push(
      coloredPart(new T.CapsuleGeometry(r * 1.02, 0.50, 2, 7), bottom, 0, -0.29, 0),
      coloredPart(new T.CylinderGeometry(r * 0.88, r * 0.82, 0.09, 8), bottomDark, 0, -0.63, 0),
    );
  } else {
    // Jeans / chinos
    parts.push(
      coloredPart(new T.CapsuleGeometry(r, 0.55, 2, 7), bottom, 0, -0.31, 0),
      coloredPart(new T.CylinderGeometry(r * 1.06, r * 1.10, 0.065, 8), bottomDark, 0, -0.64, 0),
    );
  }

  // Footwear
  if (p.shoeStyle === 'hightops') {
    parts.push(
      coloredPart(new T.CylinderGeometry(r * 1.04, r * 1.06, 0.11, 8), shoe, 0, -0.69, 0.01),
      coloredPart(new T.BoxGeometry(0.146, 0.072, 0.258), shoe, 0, -0.752, 0.058),
      coloredPart(new T.BoxGeometry(0.152, 0.030, 0.268), sole, 0, -0.796, 0.058),
    );
  } else if (p.shoeStyle === 'boots') {
    parts.push(
      coloredPart(new T.CylinderGeometry(r * 1.12, r * 1.08, 0.16, 8), shoe, 0, -0.67, 0.008),
      coloredPart(new T.BoxGeometry(0.152, 0.080, 0.266), shoe, 0, -0.748, 0.056),
      coloredPart(new T.BoxGeometry(0.158, 0.036, 0.274), '#1c1e22', 0, -0.794, 0.056),
    );
  } else if (p.shoeStyle === 'runners') {
    parts.push(
      coloredPart(new T.BoxGeometry(0.140, 0.064, 0.265), shoe, 0, -0.750, 0.062),
      coloredPart(new T.BoxGeometry(0.128, 0.038, 0.11), '#d4b782', 0, -0.724, 0.02),
      coloredPart(new T.BoxGeometry(0.150, 0.036, 0.278), '#f4f2ec', 0, -0.792, 0.062),
    );
  } else {
    parts.push(
      coloredPart(new T.BoxGeometry(0.146, 0.072, 0.255), shoe, 0, -0.752, 0.058),
      coloredPart(new T.BoxGeometry(0.132, 0.042, 0.11), shoe, 0, -0.722, 0.02),
      coloredPart(new T.BoxGeometry(0.152, 0.028, 0.265), sole, 0, -0.796, 0.058),
    );
  }

  return mergeParts(parts);
}

function buildArmGeometry(p, m) {
  const parts = [];
  const r = m.armR;
  const skin = new T.Color(p.skin);
  let sleeve = new T.Color(p.topColor);
  if (p.topStyle === 'varsity') {
    sleeve = p.topColor === '#dfd7c8' || p.topColor === '#ede9e0' ? new T.Color('#1f2328') : new T.Color('#e6dfd1');
  } else if (p.topStyle === 'vest') {
    sleeve = p.topColor === '#dfd7c8' || p.topColor === '#ede9e0' ? new T.Color('#272d36') : new T.Color('#ece6da');
  }
  const cuff = shadeHex('#' + sleeve.getHexString(), 0.84);

  if (p.topStyle === 'tee') {
    parts.push(
      coloredPart(new T.CapsuleGeometry(r * 1.12, 0.14, 2, 6), sleeve, 0, -0.09, 0),
      coloredPart(new T.CapsuleGeometry(r * 0.90, 0.28, 2, 6), skin, 0, -0.29, 0),
    );
  } else {
    parts.push(
      coloredPart(new T.CapsuleGeometry(r, 0.41, 2, 6), sleeve, 0, -0.22, 0),
      coloredPart(new T.CylinderGeometry(r * 1.08, r * 1.12, 0.058, 8), cuff, 0, -0.42, 0),
    );
  }
  // Hand merged right into the arm segment (-2 draw calls!)
  parts.push(coloredPart(new T.IcosahedronGeometry(r * 0.90, 1), skin, 0, -0.47, 0.01));
  return mergeParts(parts);
}

function makeNameSprite(name) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);
  ctx.font = '700 26px system-ui, -apple-system, Segoe UI, sans-serif';
  const textW = Math.min(224, Math.ceil(ctx.measureText(name).width));
  const pillW = Math.max(76, textW + 28);
  const pillH = 40;
  const x = (256 - pillW) / 2;
  const y = 12;
  ctx.fillStyle = 'rgba(15, 20, 27, 0.82)';
  ctx.strokeStyle = 'rgba(223, 185, 120, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, pillW, pillH, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f6efe2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 128, y + pillH / 2 + 1, 224);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = T.LinearFilter;
  const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new T.Sprite(mat);
  sprite.scale.set(1.32, 0.33, 1);
  // Critical: keep overhead nameplate sprites invisible to spray-paint raycasting
  sprite.raycast = () => {};
  return {
    sprite,
    dispose() {
      tex.dispose();
      mat.dispose();
      canvas.width = 0;
      canvas.height = 0;
    },
  };
}

export function customPerson(initialProfile = DEFAULT_PROFILE, options = {}) {
  const showNameTag = options.showNameTag !== false;
  let profile = normalizeProfile(initialProfile);

  const model = new T.Group();
  const rig = new T.Group();
  model.add(rig);
  const torso = new T.Group();
  rig.add(torso);

  const torsoMesh = new T.Mesh(new T.BufferGeometry(), sharedDetailMat);
  const headMesh = new T.Mesh(new T.BufferGeometry(), sharedDetailMat);
  torso.add(torsoMesh, headMesh);

  const pivots = [];
  const legMeshes = [];
  const armMeshes = [];
  for (const side of [-1, 1]) {
    const hip = new T.Group();
    const shoulder = new T.Group();
    const legMesh = new T.Mesh(new T.BufferGeometry(), sharedDetailMat);
    const armMesh = new T.Mesh(new T.BufferGeometry(), sharedDetailMat);
    hip.add(legMesh);
    shoulder.add(armMesh);
    rig.add(hip);
    torso.add(shoulder);
    pivots.push([hip, shoulder]);
    legMeshes.push(legMesh);
    armMeshes.push(armMesh);
  }

  let sharedLegGeo = null;
  let sharedArmGeo = null;
  let nameBadge = null;
  let lastDist = 0;
  let sprintBlend = 0;
  let stairBlend = 0;

  function disposeSegmentGeos() {
    torsoMesh.geometry?.dispose?.();
    headMesh.geometry?.dispose?.();
    sharedLegGeo?.dispose?.();
    sharedArmGeo?.dispose?.();
    sharedLegGeo = null;
    sharedArmGeo = null;
  }

  function clearNameBadge() {
    if (!nameBadge) return;
    torso.remove(nameBadge.sprite);
    nameBadge.dispose();
    nameBadge = null;
  }

  function applyProfile(next) {
    profile = normalizeProfile(next);
    const m = frameMetrics(profile.gender);
    const build = BUILDS.find(b => b.id === profile.build) || BUILDS[1];

    disposeSegmentGeos();
    torsoMesh.geometry = buildTorsoGeometry(profile, m);
    headMesh.geometry = buildHeadGeometry(profile, m);
    sharedLegGeo = buildLegGeometry(profile, m);
    sharedArmGeo = buildArmGeometry(profile, m);
    for (const lm of legMeshes) lm.geometry = sharedLegGeo;
    for (const am of armMeshes) am.geometry = sharedArmGeo;

    pivots[0][0].position.set(-m.hipX, 0.88, 0);
    pivots[1][0].position.set(m.hipX, 0.88, 0);
    pivots[0][1].position.set(-m.shoulderX, 1.39, 0);
    pivots[1][1].position.set(m.shoulderX, 1.39, 0);

    rig.scale.set(build.scaleXZ, build.scaleY, build.scaleXZ);

    clearNameBadge();
    if (showNameTag && profile.name && profile.showTag) {
      nameBadge = makeNameSprite(profile.name);
      nameBadge.sprite.position.set(0, profile.hat !== 'none' || profile.hairStyle === 'bun' ? 2.08 : 1.98, 0);
      torso.add(nameBadge.sprite);
    }
  }

  applyProfile(profile);

  // Compatibility shim for legacy coat.color.set(hex) callers
  const coat = {
    color: {
      set(hex) {
        const clean = typeof hex === 'string' ? hex : '#' + new T.Color(hex).getHexString();
        if (clean.toLowerCase() === profile.topColor.toLowerCase()) return;
        applyProfile({ ...profile, topColor: clean });
      },
    },
  };

  function height(amount) {
    torso.position.y = -amount * 0.38;
    torso.position.z = amount * 0.10;
    for (let i = 0; i < 2; i++) {
      const hip = pivots[i][0];
      hip.position.y = 0.88 - amount * 0.31;
      hip.scale.y = 1 - amount * 0.34;
    }
  }

  function pose(distance, moving, air = false, crouch = 0, action = 0, elapsed = 0, stairMotion = 0) {
    height(crouch);
    const delta = Math.abs(distance - lastDist);
    lastDist = distance;
    const rawSprint = moving && !air && crouch < 0.2 && delta > 0.001 && delta < 1
      ? T.MathUtils.clamp((delta - 0.095) / 0.095, 0, 1) : 0;
    sprintBlend += (rawSprint - sprintBlend) * 0.22;
    stairBlend += ((moving && !air ? stairMotion : 0) - stairBlend) * 0.3;
    const climbing = Math.max(0, stairBlend);
    const descending = Math.max(0, -stairBlend);

    const strideAmp = (0.48 + sprintBlend * 0.22) - crouch * 0.18;
    const phase = distance * (4.6 - sprintBlend * 0.45);
    const stride = moving ? Math.sin(phase) : 0;
    const bob = air ? 0 : moving
      ? Math.abs(stride) * (0.032 + sprintBlend * 0.026) * (1 - crouch * 0.5)
      : (Number.isFinite(elapsed) ? Math.sin(elapsed * 2.1) * 0.006 : 0);

    torso.position.y = -crouch * 0.38 + bob;
    torso.position.z = crouch * 0.10;
    torso.rotation.x = air ? 0.18 : moving ? (0.045 + sprintBlend * 0.15) * (1 - crouch * 0.4) + crouch * 0.22 : crouch * 0.24;
    torso.rotation.x += climbing * 0.23 - descending * 0.11;
    torso.rotation.y = air ? 0 : moving ? -stride * (0.09 + sprintBlend * 0.07) : 0;
    torso.rotation.z = air ? 0 : moving ? stride * 0.028 : 0;

    for (let i = 0; i < 2; i++) {
      const hip = pivots[i][0], shoulder = pivots[i][1];
      const step = moving ? Math.sin(phase + i * Math.PI) * strideAmp : 0;
      if (air) {
        hip.rotation.x = i === 0 ? -0.34 : 0.28;
        shoulder.rotation.x = i === 0 ? -1.45 : -0.78;
        shoulder.rotation.z = i === 0 ? -0.18 : 0.18;
      } else {
        const swing = Math.max(0, -step);
        hip.rotation.x = step - crouch * 0.34 - swing * climbing * 0.7 + step * descending * 0.22;
        hip.scale.y *= 1 - swing * (climbing * 0.37 + descending * 0.20);
        shoulder.rotation.x = -step * (0.86 + sprintBlend * 0.24) - descending * 0.23;
        shoulder.rotation.z = moving ? (i === 0 ? -0.055 : 0.055) : (i === 0 ? -0.04 : 0.04);
      }
    }

    const left = pivots[0][1], right = pivots[1][1];
    if (action === punchFlag) {
      const reach = T.MathUtils.smoothstep(elapsed, 0.03, 0.15) * (1 - T.MathUtils.smoothstep(elapsed, 0.21, 0.43));
      right.rotation.x = T.MathUtils.lerp(right.rotation.x, -1.78, reach);
      right.rotation.z = -0.16 * reach;
      left.rotation.x -= reach * 0.58;
      torso.rotation.y -= reach * 0.32;
      torso.rotation.x += reach * 0.12;
    } else if (action === waveFlag) {
      const raised = T.MathUtils.smoothstep(elapsed, 0, 0.18) * (1 - T.MathUtils.smoothstep(elapsed, 0.91, 1.18));
      right.rotation.x = -0.28 * raised;
      right.rotation.z = raised * (2.52 + Math.sin(elapsed * 26) * 0.28);
      torso.rotation.z -= raised * 0.07;
    }
  }

  function ride(distance) {
    height(0);
    const bob = Math.sin(distance * 0.94) * 0.035;
    torso.position.y = bob * 0.55;
    torso.position.z = 0;
    torso.rotation.set(0.10, 0, Math.sin(distance * 0.47) * 0.025);
    for (let i = 0; i < 2; i++) {
      const hip = pivots[i][0], shoulder = pivots[i][1];
      hip.rotation.x = i === 0 ? 0.24 : -0.22;
      shoulder.rotation.x = -0.98 + bob;
      shoulder.rotation.z = i === 0 ? 0.17 : -0.17;
    }
  }

  function sit(elapsed = 0, dangle = false, action = 0, actionElapsed = 0) {
    torso.position.y = -0.36 + Math.sin(elapsed * 1.8) * 0.006;
    torso.position.z = -0.02;
    torso.rotation.set(-0.04, Math.sin(elapsed * 0.65) * 0.04, 0);
    for (let i = 0; i < 2; i++) {
      const hip = pivots[i][0], shoulder = pivots[i][1];
      hip.position.y = 0.52;
      hip.scale.y = 0.74;
      const swing = dangle ? Math.sin(elapsed * 2.1 + i * Math.PI) * 0.14 : 0;
      hip.rotation.x = -1.42 + swing;
      shoulder.rotation.x = -0.52 + Math.sin(elapsed * 1.4 + i) * 0.03;
      shoulder.rotation.z = i === 0 ? -0.16 : 0.16;
    }
    if (action === waveFlag) {
      const right = pivots[1][1];
      const raised = T.MathUtils.smoothstep(actionElapsed, 0, 0.18) * (1 - T.MathUtils.smoothstep(actionElapsed, 0.91, 1.18));
      right.rotation.x = -0.28 * raised;
      right.rotation.z = raised * (2.52 + Math.sin(actionElapsed * 26) * 0.28);
      torso.rotation.z -= raised * 0.07;
    }
  }

  function dive(phase = 'arc', t = 0) {
    if (phase === 'arc') {
      torso.position.set(0, 0, 0);
      torso.rotation.set(0.38 + t * 1.32, 0, 0);
      for (let i = 0; i < 2; i++) {
        const hip = pivots[i][0], shoulder = pivots[i][1];
        hip.position.y = 0.88;
        hip.scale.y = 1;
        hip.rotation.x = 0.45 + t * 0.35;
        shoulder.rotation.x = -2.85;
        shoulder.rotation.z = i === 0 ? -0.14 : 0.14;
      }
    } else {
      torso.position.set(0, -0.24 + Math.sin(t * 3.6) * 0.04, 0);
      torso.rotation.set(0.14, Math.sin(t * 2.1) * 0.09, Math.sin(t * 1.8) * 0.04);
      for (let i = 0; i < 2; i++) {
        const hip = pivots[i][0], shoulder = pivots[i][1];
        hip.position.y = 0.62;
        hip.scale.y = 0.82;
        hip.rotation.x = Math.sin(t * 7.2 + i * Math.PI) * 0.45 - 0.18;
        shoulder.rotation.x = -0.95 + Math.sin(t * 4.2 + i * Math.PI) * 0.38;
        shoulder.rotation.z = (i === 0 ? -0.46 : 0.46) + Math.cos(t * 4.2) * (i === 0 ? -0.22 : 0.22);
      }
    }
  }

  function dance(elapsed = 0, beatHz = 124 / 60) {
    height(0);
    const beat = elapsed * beatHz;
    const beatFrac = beat - Math.floor(beat);
    const pulse = Math.pow(1 - beatFrac, 2.5);
    const beatRad = beat * Math.PI * 2;
    const halfBeatRad = beat * Math.PI;
    const bounce = Math.abs(Math.sin(halfBeatRad));

    // Rhythmic hip bounce + shoulder groove
    torso.position.y = bounce * 0.085 - 0.025;
    torso.position.z = 0;
    torso.rotation.set(
      0.04 + pulse * 0.09,
      Math.sin(halfBeatRad) * 0.24,
      Math.sin(halfBeatRad) * 0.13
    );

    // Alternate between overhead hype pumps and disco sky-points every 8 beats
    const discoMode = Math.floor(beat / 8) % 2 === 1;
    const swap = Math.sin(halfBeatRad * 0.5) > 0;

    for (let i = 0; i < 2; i++) {
      const hip = pivots[i][0], shoulder = pivots[i][1];
      const sgn = i === 0 ? -1 : 1;
      hip.position.y = 0.88 + bounce * 0.04;
      hip.scale.y = 1 - bounce * 0.05;
      hip.rotation.x = Math.sin(beatRad + i * Math.PI) * 0.34;

      if (discoMode) {
        const raised = (i === 0) === swap;
        shoulder.rotation.x = raised ? (-2.62 + pulse * 0.28) : -0.68;
        shoulder.rotation.z = raised ? (sgn * 0.52) : (sgn * 0.20);
      } else {
        shoulder.rotation.x = -2.18 + Math.sin(beatRad + i * Math.PI) * 0.62;
        shoulder.rotation.z = sgn * (0.42 + bounce * 0.36);
      }
    }
  }

  function gesture(left, right, leftSpread, rightSpread) {
    pivots[0][1].rotation.x = left;
    pivots[1][1].rotation.x = right;
    pivots[0][1].rotation.z = leftSpread;
    pivots[1][1].rotation.z = rightSpread;
  }

  function relaxed() {
    height(0);
    torso.position.set(0, 0, 0);
    torso.rotation.set(0, 0, 0);
    pivots[0][1].rotation.z = 0;
    pivots[1][1].rotation.z = 0;
  }

  function dispose() {
    disposeSegmentGeos();
    clearNameBadge();
  }

  return {
    model,
    coat,
    pose,
    ride,
    sit,
    dive,
    dance,
    gesture,
    relaxed,
    dispose,
    applyProfile,
    getProfile: () => ({ ...profile }),
  };
}

// --- Interactive Character Studio Modal + Lazy 3D Preview Renderer ---

export function createCharacterCustomizer({ dialog, initialProfile, onChange, onClose }) {
  let current = normalizeProfile(initialProfile);
  let activeTab = 'identity';
  let previewAnim = 'idle';
  let previewYaw = 0.28;
  let dragging = false;
  let lastX = 0;

  let renderer = null;
  let previewScene = null;
  let previewCam = null;
  let previewAvatar = null;
  let stageMesh = null;
  let rafId = 0;
  let animTime = 0;
  let walkDist = 0;
  let lastFrame = 0;

  const canvas = dialog.querySelector('#char-preview');
  const presetsRow = dialog.querySelector('#char-presets');
  const tabsRow = dialog.querySelector('#char-tabs');
  const fieldsBox = dialog.querySelector('#char-fields');
  const animRow = dialog.querySelector('#char-anim-modes');
  const randomBtn = dialog.querySelector('#char-random');
  const resetBtn = dialog.querySelector('#char-reset');
  const doneBtn = dialog.querySelector('#char-save');

  function emit() {
    current = saveProfile(current);
    previewAvatar?.applyProfile(current);
    onChange?.(current);
  }

  function updateField(key, value) {
    current = normalizeProfile({ ...current, [key]: value });
    emit();
    renderFields();
  }

  function addSection(title) {
    const sec = document.createElement('div');
    sec.className = 'char-section';
    const h = document.createElement('div');
    h.className = 'char-label';
    h.textContent = title;
    sec.append(h);
    fieldsBox.append(sec);
    return sec;
  }

  function addChips(title, key, list) {
    const sec = addSection(title);
    const grid = document.createElement('div');
    grid.className = 'char-chips';
    for (const item of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'char-chip';
      btn.textContent = item.label;
      btn.setAttribute('aria-pressed', String(current[key] === item.id));
      btn.addEventListener('click', () => updateField(key, item.id));
      grid.append(btn);
    }
    sec.append(grid);
  }

  function addSwatches(title, key, list) {
    const sec = addSection(title);
    const grid = document.createElement('div');
    grid.className = 'char-swatches';
    for (const item of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'char-swatch';
      btn.title = item.label;
      btn.setAttribute('aria-label', `${title}: ${item.label}`);
      btn.setAttribute('aria-pressed', String(current[key].toLowerCase() === item.id.toLowerCase()));
      btn.style.setProperty('--swatch', item.id);
      btn.addEventListener('click', () => updateField(key, item.id));
      grid.append(btn);
    }
    sec.append(grid);
  }

  function addToggle(title, key, description) {
    const sec = addSection(title);
    const row = document.createElement('label');
    row.className = 'char-toggle';
    const span = document.createElement('span');
    span.textContent = description;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = Boolean(current[key]);
    input.addEventListener('change', () => updateField(key, input.checked));
    row.append(span, input);
    sec.append(row);
  }

  function renderFields() {
    fieldsBox.replaceChildren();
    if (activeTab === 'identity') {
      const sec = addSection('Display Name');
      const input = document.createElement('input');
      input.id = 'char-name-input';
      input.type = 'text';
      input.maxLength = 20;
      input.placeholder = 'Boilermaker name (optional)';
      input.autocomplete = 'off';
      input.value = current.name;
      input.addEventListener('input', () => {
        current = normalizeProfile({ ...current, name: input.value });
        emit();
      });
      sec.append(input);
      addToggle('Overhead Name Tag', 'showTag', 'Show name pill above your character');
      addChips('Body / Presentation', 'gender', GENDERS);
      addChips('Height & Frame', 'build', BUILDS);
      addSwatches('Skin Tone', 'skin', SKIN_TONES);
    } else if (activeTab === 'hair') {
      addChips('Hairstyle', 'hairStyle', HAIR_STYLES);
      addSwatches('Hair Color', 'hairColor', HAIR_COLORS);
      addChips('Facial Hair', 'facialHair', FACIAL_HAIR);
      addChips('Eyewear', 'eyewear', EYEWEAR);
    } else if (activeTab === 'outfit') {
      addChips('Top Style', 'topStyle', TOP_STYLES);
      addSwatches('Top Color', 'topColor', TOP_COLORS);
      addToggle('Purdue Crest', 'crest', 'Gold & black "P" chest emblem');
      addChips('Bottoms', 'bottomStyle', BOTTOM_STYLES);
      addSwatches('Bottoms Color', 'bottomColor', BOTTOM_COLORS);
      addChips('Footwear', 'shoeStyle', SHOE_STYLES);
      addSwatches('Shoe Color', 'shoeColor', SHOE_COLORS);
    } else {
      addChips('Headwear', 'hat', HEADWEAR);
      addChips('Bag & Accessories', 'bag', BAGS);
      addSwatches('Bag Color', 'bagColor', BAG_COLORS);
    }
  }

  function startPreview() {
    if (renderer || !canvas) return;
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    previewScene = new T.Scene();
    previewCam = new T.PerspectiveCamera(34, 300 / 390, 0.1, 25);
    previewCam.position.set(0, 1.34, 4.10);
    previewCam.lookAt(0, 1.05, 0);

    const hemi = new T.HemisphereLight('#fff6e4', '#394657', 1.15);
    const key = new T.DirectionalLight('#fff2da', 1.45);
    key.position.set(2.4, 4.2, 3.0);
    const rim = new T.DirectionalLight('#b9d6f4', 0.65);
    rim.position.set(-2.6, 2.4, -2.5);
    previewScene.add(hemi, key, rim);

    // Purdue gold turntable pedestal
    const pedGroup = new T.Group();
    const baseGeo = new T.CylinderGeometry(0.68, 0.74, 0.08, 32);
    const baseMat = new T.MeshLambertMaterial({ color: '#1b212a' });
    const ringGeo = new T.TorusGeometry(0.68, 0.018, 8, 36);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new T.MeshBasicMaterial({ color: '#dfb978' });
    pedGroup.add(new T.Mesh(baseGeo, baseMat), new T.Mesh(ringGeo, ringMat));
    pedGroup.position.y = -0.04;
    previewScene.add(pedGroup);
    stageMesh = {
      group: pedGroup,
      dispose() {
        baseGeo.dispose(); baseMat.dispose(); ringGeo.dispose(); ringMat.dispose();
      },
    };

    previewAvatar = customPerson(current, { showNameTag: true });
    previewAvatar.model.rotation.y = previewYaw;
    previewScene.add(previewAvatar.model);

    lastFrame = performance.now();
    const tick = now => {
      if (!renderer) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
      lastFrame = now;
      animTime += dt;

      const rect = canvas.getBoundingClientRect();
      const w = Math.max(180, Math.round(rect.width || 280));
      const h = Math.max(220, Math.round(rect.height || 360));
      if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
        renderer.setSize(w, h, false);
        previewCam.aspect = w / h;
        previewCam.updateProjectionMatrix();
      }

      if (!dragging) previewYaw += dt * 0.22;
      previewAvatar.model.rotation.y = previewYaw;

      if (previewAnim === 'walk') {
        walkDist += dt * 2.1;
        previewAvatar.pose(walkDist, true, false, 0, 0, animTime);
      } else if (previewAnim === 'wave') {
        previewAvatar.pose(0, false, false, 0, waveFlag, animTime % 1.6);
      } else {
        previewAvatar.pose(0, false, false, 0, 0, animTime);
      }
      renderer.render(previewScene, previewCam);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopPreview() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    previewAvatar?.dispose();
    previewAvatar = null;
    stageMesh?.dispose();
    stageMesh = null;
    if (renderer) {
      renderer.dispose();
      try { renderer.forceContextLoss(); } catch { /* ignore */ }
      renderer = null;
    }
    previewScene = null;
    previewCam = null;
  }

  // Wire presets
  presetsRow.replaceChildren();
  for (const preset of PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = preset.label;
    btn.addEventListener('click', () => {
      current = normalizeProfile({ ...current, ...preset.data });
      emit();
      renderFields();
    });
    presetsRow.append(btn);
  }

  // Wire tabs
  for (const tabBtn of tabsRow.querySelectorAll('[data-tab]')) {
    tabBtn.addEventListener('click', () => {
      activeTab = tabBtn.dataset.tab;
      for (const b of tabsRow.querySelectorAll('[data-tab]')) {
        b.setAttribute('aria-selected', String(b === tabBtn));
      }
      renderFields();
    });
  }

  // Wire animation buttons
  for (const btn of animRow.querySelectorAll('[data-anim]')) {
    btn.addEventListener('click', () => {
      previewAnim = btn.dataset.anim;
      animTime = 0;
      for (const b of animRow.querySelectorAll('[data-anim]')) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
    });
  }

  // Drag to rotate 3D preview
  canvas.addEventListener('pointerdown', e => {
    dragging = true;
    lastX = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    previewYaw += (e.clientX - lastX) * 0.013;
    lastX = e.clientX;
  });
  const endDrag = () => { dragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // Randomize & Reset
  const rand = list => list[Math.floor(Math.random() * list.length)].id;
  randomBtn.addEventListener('click', () => {
    const gender = rand(GENDERS);
    const allowBeard = gender !== 'female' && Math.random() < 0.35;
    const allowSkirt = gender !== 'male';
    const bottomPool = allowSkirt ? BOTTOM_STYLES : BOTTOM_STYLES.filter(b => b.id !== 'skirt');
    current = normalizeProfile({
      name: current.name,
      showTag: current.showTag,
      gender,
      build: rand(BUILDS),
      skin: rand(SKIN_TONES),
      hairStyle: rand(HAIR_STYLES),
      hairColor: rand(HAIR_COLORS.slice(0, 7)),
      facialHair: allowBeard ? rand(FACIAL_HAIR) : 'none',
      topStyle: rand(TOP_STYLES),
      topColor: rand(TOP_COLORS),
      crest: Math.random() < 0.72,
      bottomStyle: rand(bottomPool),
      bottomColor: rand(BOTTOM_COLORS),
      shoeStyle: rand(SHOE_STYLES),
      shoeColor: rand(SHOE_COLORS),
      hat: Math.random() < 0.55 ? 'none' : rand(HEADWEAR),
      eyewear: Math.random() < 0.65 ? 'none' : rand(EYEWEAR),
      bag: rand(BAGS),
      bagColor: rand(BAG_COLORS),
    });
    emit();
    renderFields();
  });

  resetBtn.addEventListener('click', () => {
    current = normalizeProfile({ ...DEFAULT_PROFILE, name: current.name });
    emit();
    renderFields();
  });

  doneBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    stopPreview();
    onClose?.(current);
  });

  renderFields();

  return {
    getProfile: () => ({ ...current }),
    setProfile(next) {
      current = normalizeProfile(next);
      previewAvatar?.applyProfile(current);
      if (dialog.open) renderFields();
    },
    open() {
      renderFields();
      if (!dialog.open) dialog.showModal();
      startPreview();
    },
    close() {
      if (dialog.open) dialog.close();
      stopPreview();
    },
  };
}
