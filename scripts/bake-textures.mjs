import sharp from 'sharp';
import { mkdir, stat } from 'node:fs/promises';

const size = 512, S = size / 256, tau = Math.PI * 2;
const folder = new URL('../assets/materials/', import.meta.url);
await mkdir(folder, { recursive: true });

const fract = n => n - Math.floor(n);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const smooth = t => t * t * (3 - 2 * t);
const wrap = (i, n) => ((i % n) + n) % n;
const hash = (a, b, s) => ((Math.imul((a + 37 * b + s) ^ 0x9e3779b9, 1597334677) >>> 13) % 8191) / 8190;

function noise(x, y, n, seed) {
  const u = x * n, v = y * n, i = Math.floor(u), j = Math.floor(v);
  const q = smooth(fract(u)), r = smooth(fract(v));
  const h = (a, b) => hash(wrap(a, n), wrap(b, n), seed);
  const top = h(i, j) * (1 - q) + h(i + 1, j) * q;
  return top * (1 - r) + (h(i, j + 1) * (1 - q) + h(i + 1, j + 1) * q) * r - .5;
}

function anisoNoise(x, y, nx, ny, seed) {
  const u = x * nx, v = y * ny, i = Math.floor(u), j = Math.floor(v);
  const q = smooth(fract(u)), r = smooth(fract(v));
  const h = (a, b) => hash(wrap(a, nx), wrap(b, ny), seed);
  const top = h(i, j) * (1 - q) + h(i + 1, j) * q;
  return top * (1 - r) + (h(i, j + 1) * (1 - q) + h(i + 1, j + 1) * q) * r - .5;
}

// Stylized-PBR masonry courses with recessed mortar, top-left chamfer bevel, and per-unit kiln/quarry patina.
function masonry(x, y, nx, ny, opts) {
  const {
    mortarDepth = -34,
    jointX = .045,
    jointY = .07,
    bevel = 7,
    toneSpread = 24,
    stagger = .5,
    seed = 24,
  } = opts;
  const row = Math.floor(y * ny);
  const uRaw = x * nx + (row % 2) * stagger;
  const col = wrap(Math.floor(uRaw), nx);
  const fx = fract(uRaw), fy = fract(y * ny);
  const edgeX = Math.min(fx, 1 - fx) / jointX;
  const edgeY = Math.min(fy, 1 - fy) / jointY;
  const edge = Math.min(edgeX, edgeY);
  const mortarMask = 1 - smooth(clamp(edge, 0, 1));

  // Crisp upper/left bevel highlight & lower/right subtle lip shadow inside each unit.
  const topLip = smooth(clamp((fy - jointY) / .14, 0, 1)) * (1 - smooth(clamp((fy - jointY - .14) / .18, 0, 1)));
  const botLip = smooth(clamp((1 - fy - jointY) / .14, 0, 1)) * (1 - smooth(clamp((1 - fy - jointY - .14) / .16, 0, 1)));
  const leftLip = smooth(clamp((fx - jointX) / .11, 0, 1)) * (1 - smooth(clamp((fx - jointX - .11) / .14, 0, 1)));
  const relief = (1 - mortarMask) * (bevel * (topLip * .85 + leftLip * .4) - bevel * .55 * botLip);

  // Per-unit tone plus gentle gradient across each block for hand-fired / dressed depth.
  const h1 = hash(col, wrap(row, ny), seed) - .5;
  const h2 = hash(col, wrap(row, ny), seed + 37) - .5;
  const intra = (fx - .5) * h2 * 10 + (fy - .5) * -5;
  const mortarSpeckle = mortarMask * noise(x, y, 72, seed + 91) * 10;

  return (1 - mortarMask) * (h1 * toneSpread + intra) + relief + mortarMask * mortarDepth + mortarSpeckle;
}

// Crisp tileable mineral-grain / micro-pebble noise for realistic asphalt aggregate & stone grit.
function pebbleNoise(x, y, n, seed) {
  const u = x * n, v = y * n, i = Math.floor(u), j = Math.floor(v);
  let best = 1.6, second = 1.6, cellVal = .5;
  for (let dj = -1; dj <= 1; dj++) {
    for (let di = -1; di <= 1; di++) {
      const ci = wrap(i + di, n), cj = wrap(j + dj, n);
      const px = i + di + .15 + .7 * hash(ci, cj, seed);
      const py = j + dj + .15 + .7 * hash(ci, cj, seed + 43);
      const dx = u - px, dy = v - py;
      const d = dx * dx + dy * dy;
      if (d < best) {
        second = best;
        best = d;
        cellVal = hash(ci, cj, seed + 97);
      } else if (d < second) {
        second = d;
      }
    }
  }
  const ridge = clamp(Math.sqrt(second) - Math.sqrt(best), 0, .6);
  return (cellVal - .5) * 1.15 + (ridge - .18) * .85;
}

const patterns = {
  // Classic Purdue running-bond red brick: deep recessed mortar, kiln-fired variation, occasional clinker bricks, crisp bevels.
  brick: (x, y) => {
    const face = anisoNoise(x, y, 36, 18, 9) * 10 + noise(x, y, 96, 15) * 9 + noise(x, y, 6, 11) * 8;
    const ny = 24, nx = 8;
    const row = Math.floor(y * ny);
    const col = wrap(Math.floor(x * nx + (row % 2) * .5), nx);
    const clinker = hash(col, wrap(row, ny), 131) > .88 ? -14 : 0;
    const pitting = -Math.max(0, noise(x, y, 120, 41) - .26) * 18;
    return face + pitting + clinker + masonry(x, y, nx, ny, {
      mortarDepth: -44, jointX: .05, jointY: .10, bevel: 7.5, toneSpread: 30, stagger: .5, seed: 24,
    });
  },

  // Authentic Indiana Bedford limestone: dressed ashlar blocks with fine oolitic sedimentary bedding & subtle quarry veining.
  limestone: (x, y) => {
    const bedding = anisoNoise(x, y, 6, 34, 12) * 14 + anisoNoise(x, y, 16, 68, 17) * 10 + noise(x, y, 80, 21) * 7;
    const oolite = pebbleNoise(x, y, 42, 67) * 5.5;
    const vein = Math.sin(tau * (3 * y + noise(x, y, 5, 19) * .28)) * 3.5;
    return bedding + oolite + vein + masonry(x, y, 4, 9, {
      mortarDepth: -29, jointX: .028, jointY: .046, bevel: 6.2, toneSpread: 21, stagger: .42, seed: 14,
    });
  },

  // Brushed light-grey sidewalk concrete: clean broom-finish striations, fine sand aggregate, subtle troweled joints.
  concrete: (x, y) => {
    const mottle = noise(x, y, 4, 27) * 12 + noise(x, y, 16, 28) * 10;
    const broom = anisoNoise(x, y, 120, 24, 31) * 11 + noise(x, y, 96, 33) * 8;
    const grit = pebbleNoise(x, y, 56, 39) * 5.5;
    const jx = Math.min(fract(x * 2), 1 - fract(x * 2));
    const jy = Math.min(fract(y * 2), 1 - fract(y * 2));
    const joint = 1 - smooth(clamp(Math.min(jx, jy) / .012, 0, 1));
    return mottle + broom + grit - joint * 11;
  },

  // Collegiate Gothic roof slate: overlapping courses with subtle lap shadow & fine cleaved stone striation.
  slate: (x, y) => {
    const cleavage = anisoNoise(x, y, 14, 52, 51) * 13 + noise(x, y, 68, 55) * 9;
    const ny = 12, fy = fract(y * ny);
    const lapShadow = -12 * (1 - smooth(clamp(fy / .22, 0, 1)));
    return cleavage + lapShadow + masonry(x, y, 9, ny, {
      mortarDepth: -26, jointX: .034, jointY: .05, bevel: 4, toneSpread: 24, stagger: .5, seed: 12,
    });
  },

  // Crisp mineral-aggregate asphalt: micro-pebble crushed stone contrast, subtle quartz flecks & weathered wheel-path wear.
  asphalt: (x, y) => {
    const tracks = Math.cos(tau * 2 * x) * 4.5 + noise(x, y, 4, 77) * 9;
    const weathered = noise(x, y, 14, 79) * 11;
    const pebbles = pebbleNoise(x, y, 54, 53) * 17 + noise(x, y, 112, 61) * 16;
    const quartzFleck = Math.max(0, noise(x, y, 108, 83) - .24) * 28;
    const darkBinder = -Math.max(0, -noise(x, y, 42, 91) - .22) * 16;
    return tracks + weathered + pebbles + quartzFleck + darkBinder;
  },

  // Crisp Purdue campus clay brick pavers (Centennial Mall / Bell Tower / Engineering Mall): sharp running-bond course relief & bevels.
  pavers: (x, y) => {
    const clay = anisoNoise(x, y, 28, 18, 22) * 8 + noise(x, y, 88, 25) * 8 + pebbleNoise(x, y, 48, 29) * 4.5;
    return clay + masonry(x, y, 10, 20, {
      mortarDepth: -34, jointX: .055, jointY: .072, bevel: 7.5, toneSpread: 28, stagger: .5, seed: 20,
    });
  },

  // Painterly campus lawn: rolling subtle turf tone, fine directional blade texture, soft mowing stripe whisper.
  turf: (x, y) => {
    const clumps = noise(x, y, 5, 29) * 18 + noise(x, y, 18, 30) * 15;
    const blades = anisoNoise(x, y, 72, 32, 4) * 16 + noise(x, y, 110, 7) * 10;
    const stripe = Math.sin(tau * (2 * x + .5 * y)) * 4.5;
    return clumps + blades + stripe;
  },

  // Deep furrowed Midwest tree bark: warped vertical fissures, plated ridges, fine lenticel grain.
  bark: (x, y) => {
    const warp = noise(x, y, 4, 45) * .65 + noise(x, y, 10, 49) * .25;
    const ridgeWave = Math.sin(tau * (16 * x + warp));
    const furrow = ridgeWave < -.25 ? (ridgeWave + .25) * 34 : ridgeWave * 14;
    const plates = anisoNoise(x, y, 24, 9, 81) * 15 + noise(x, y, 72, 52) * 9;
    return furrow + plates;
  },

  // Stylized boxwood / campus hedge: layered rounded leaf tufts with dappled interior shadows.
  hedge: (x, y) => {
    const tufts = Math.sin(tau * (9 * x + noise(x, y, 7, 14) * .6)) * Math.cos(tau * (9 * y + noise(x, y, 7, 19) * .6)) * 14;
    const dapples = noise(x, y, 22, 25) * 20 + noise(x, y, 58, 31) * 16 + noise(x, y, 6, 12) * 10;
    return tufts + dapples;
  },
};

let totalBytes = 0;

async function save(name, rgba, hasAlpha = false, quality = 82) {
  const path = new URL(name + '.webp', folder);
  let q = quality;
  while (q >= 50) {
    await sharp(rgba, { raw: { width: size, height: size, channels: hasAlpha ? 4 : 3 } })
      .webp({ quality: q, alphaQuality: hasAlpha ? Math.min(88, q + 4) : 85, effort: 5 })
      .toFile(decodeURIComponent(path.pathname));
    const bytes = (await stat(path)).size;
    if (bytes < 39500) {
      totalBytes += bytes;
      console.log(name, bytes, 'q=' + q);
      return;
    }
    q -= 5;
  }
  throw Error(name + ' exceeds 40 KB');
}

for (const [name, sample] of Object.entries(patterns)) {
  const buffer = Buffer.alloc(size * size * 3);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const val = Math.round(clamp(171 + sample(col / size, row / size), 0, 255));
      const i = (row * size + col) * 3;
      buffer[i] = buffer[i + 1] = buffer[i + 2] = val;
    }
  }
  await save(name, buffer);
}

// Painterly layered foliage cards: inner shaded crown -> mid canopy -> sunlit outer crown tips.
for (const needles of [false, true]) {
  const out = Buffer.alloc(size * size * 4);
  const depthBuf = new Float32Array(size * size);

  const drawLeaf = (x, y, rx, ry, angle, baseLight, depth, isNeedle) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    const margin = Math.ceil(Math.max(rx, ry) + 2);
    const y0 = Math.max(0, Math.floor(y - margin)), y1 = Math.min(size, Math.ceil(y + margin));
    const x0 = Math.max(0, Math.floor(x - margin)), x1 = Math.min(size, Math.ceil(x + margin));
    for (let j = y0; j < y1; j++) {
      for (let i = x0; i < x1; i++) {
        const a = i - x, b = j - y;
        const u = (a * c - b * s) / rx;
        const v = (a * s + b * c) / ry;
        // Slightly tapered botanical leaf silhouette (pointed tip at +v, fuller base at -v).
        const taper = isNeedle ? (1 - .28 * clamp(v, 0, 1)) : (1 - .22 * clamp(v, 0, 1) + .08 * clamp(-v, 0, 1));
        const ut = u / Math.max(.35, taper);
        const d = ut * ut + v * v;
        if (d >= 1) continue;
        const edgeAlpha = clamp((1 - d) * (isNeedle ? 4.4 : 5.2), 0, 1);
        const alpha = Math.round(255 * edgeAlpha);
        const idx = j * size + i;
        const pixel = idx * 4;
        if (depth < depthBuf[idx] && out[pixel + 3] > 215) continue;
        if (depth === depthBuf[idx] && alpha <= out[pixel + 3]) continue;
        const midrib = isNeedle ? (1 - clamp(Math.abs(ut) * 2.2, 0, 1)) * 14 : (1 - clamp(Math.abs(ut) * 5.5, 0, 1)) * 9;
        const cupShade = 16 * (1 - d) + 12 * v;
        const light = clamp(Math.round(baseLight + cupShade + midrib), 82, 246);
        if (out[pixel + 3] > 0 && alpha < 235) {
          const blend = alpha / 255;
          const inv = 1 - blend;
          const r = clamp(Math.round(light * blend + out[pixel] * inv), 0, 255);
          const na = Math.max(out[pixel + 3], alpha);
          out[pixel] = out[pixel + 1] = out[pixel + 2] = r;
          out[pixel + 3] = na;
        } else {
          out[pixel] = out[pixel + 1] = out[pixel + 2] = light;
          out[pixel + 3] = Math.max(out[pixel + 3], alpha);
          if (alpha > 190) depthBuf[idx] = depth;
        }
      }
    }
  };

  // Subtle internal branch twigs anchoring the spray so gaps feel organic.
  const drawTwig = (x0, y0, x1, y1, radius, tone) => {
    const sx0 = x0 * S, sy0 = y0 * S, sx1 = x1 * S, sy1 = y1 * S, sr = radius * S;
    const steps = Math.ceil(Math.hypot(sx1 - sx0, sy1 - sy0));
    for (let s = 0; s <= steps; s++) {
      const t = s / Math.max(1, steps);
      const px = sx0 + (sx1 - sx0) * t, py = sy0 + (sy1 - sy0) * t;
      const r = sr * (1 - t * .55);
      for (let j = Math.max(0, Math.floor(py - r - 1)); j <= Math.min(size - 1, Math.ceil(py + r + 1)); j++) {
        for (let i = Math.max(0, Math.floor(px - r - 1)); i <= Math.min(size - 1, Math.ceil(px + r + 1)); i++) {
          const dist = Math.hypot(i - px, j - py);
          const a = Math.round(255 * clamp((r - dist + .6) * 1.6, 0, 1));
          const pixel = (j * size + i) * 4;
          if (a > out[pixel + 3]) {
            out[pixel] = out[pixel + 1] = out[pixel + 2] = tone;
            out[pixel + 3] = a;
            depthBuf[j * size + i] = .05;
          }
        }
      }
    }
  };

  if (needles) {
    drawTwig(128, 224, 128, 34, 3.4, 96);
    for (let b = 0; b < 6; b++) {
      const y = 76 + b * 24, span = 18 + b * 8.5;
      drawTwig(128, y + 6, 128 - span, y - 8, 2.0, 102);
      drawTwig(128, y + 6, 128 + span, y - 8, 2.0, 102);
    }
  } else {
    drawTwig(128, 234, 128, 72, 2.8, 102);
    drawTwig(128, 170, 74, 118, 2.0, 106);
    drawTwig(128, 162, 184, 112, 2.0, 106);
    drawTwig(128, 122, 92, 74, 1.6, 110);
    drawTwig(128, 118, 168, 70, 1.6, 110);
  }

  // Three painterly crown layers: back (inner AO), mid (body), front (sunlit outer tips).
  const layers = needles
    ? [
      { count: 300, depth: .3, lightBase: 118, lightSpan: 34, scale: 1.08, seed: 31 },
      { count: 370, depth: .6, lightBase: 152, lightSpan: 38, scale: 1.0, seed: 73 },
      { count: 270, depth: .9, lightBase: 184, lightSpan: 36, scale: .88, seed: 119 },
    ]
    : [
      { count: 270, depth: .3, lightBase: 116, lightSpan: 32, scale: 1.12, seed: 17 },
      { count: 350, depth: .6, lightBase: 154, lightSpan: 38, scale: 1.0, seed: 59 },
      { count: 250, depth: .9, lightBase: 188, lightSpan: 34, scale: .86, seed: 103 },
    ];

  for (const layer of layers) {
    for (let index = 0; index < layer.count; index++) {
      const spread = hash(index, 3, layer.seed + 85);
      const angle = index * 2.399963 + layer.seed * .13;
      const radius = Math.sqrt(spread);
      const x = 128 + Math.cos(angle) * radius * (needles ? 76 : 114);
      const y = (needles ? 134 : 130) + Math.sin(angle) * radius * 108;
      const outline = needles
        ? (.80 + .12 * Math.sin(angle * 7) + .06 * Math.cos(angle * 15))
        : (.78 + .15 * Math.sin(angle * 5) + .09 * Math.cos(angle * 11));
      if (radius > outline) continue;
      if (needles && Math.abs(x - 128) > (y - 14) * .42) continue;

      const skyLift = clamp((136 - y) / 115, -.4, .75) * 20 + radius * 14;
      const a = needles
        ? Math.atan2(y - 148, x - 128) + (hash(index, 5, layer.seed) - .5) * .95
        : angle + (hash(index, 5, layer.seed) - .5) * 1.45;
      const width = ((needles ? 1.85 : 5.0) + hash(index, 1, layer.seed + 29) * (needles ? 1.65 : 4.2)) * layer.scale;
      const length = ((needles ? 12.0 : 7.4) + hash(index, 1, layer.seed + 92) * (needles ? 7.5 : 7.2)) * layer.scale;
      const tone = layer.lightBase + hash(index, 4, layer.seed + 77) * layer.lightSpan + skyLift;
      drawLeaf(x * S, y * S, width * S, length * S, a, tone, layer.depth, needles);
    }
  }
  await save(needles ? 'conifer-needles' : 'leaf-spray', out, true, 82);
}

if (totalBytes > 1500000) throw Error('Total material payload exceeds 1.5 MB');
console.log('Total materials bytes:', totalBytes);
