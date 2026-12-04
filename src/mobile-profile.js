import * as T from 'three';

export const isTouchDevice =
  typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;

const TEXTURE_SLOTS = [
  'map', 'emissiveMap', 'alphaMap', 'roughnessMap', 'metalnessMap',
  'bumpMap', 'normalMap', 'aoMap', 'lightMap', 'specularMap',
];

const compacted = new WeakSet();
const compactedGeos = new WeakSet();

export function yieldFrame() {
  return new Promise(resolve => {
    if (typeof requestAnimationFrame === 'function') {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      requestAnimationFrame(finish);
      setTimeout(finish, 48);
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function collectMaterials(obj, out) {
  if (!obj) return;
  if (obj.material) {
    if (Array.isArray(obj.material)) {
      for (let i = 0; i < obj.material.length; i++) {
        if (obj.material[i]) out.add(obj.material[i]);
      }
    } else {
      out.add(obj.material);
    }
  }
}

function collectTexturesFromMaterial(mat, out) {
  for (let i = 0; i < TEXTURE_SLOTS.length; i++) {
    const tex = mat[TEXTURE_SLOTS[i]];
    if (tex && tex.isTexture) out.add(tex);
  }
  if (mat.uniforms) {
    for (const u of Object.values(mat.uniforms)) {
      if (u && u.value && u.value.isTexture) out.add(u.value);
    }
  }
}

/**
 * Mobile-only memory compactor for static CanvasTextures.
 * Halves oversized procedural canvases (clamped to maxDim), disables mipmaps on
 * non-repeating procedural canvases, and zeroes the original oversized canvas
 * backing stores immediately so iOS WebKit reclaims IOSurface RAM.
 * Complete no-op on desktop (!isTouchDevice).
 */
export function compactMobileTextures(root, opts = {}) {
  if (!isTouchDevice || !root || typeof document === 'undefined') return 0;
  const scale = opts.scale ?? 0.5;
  const maxDim = opts.maxDim ?? 384;
  const minThreshold = opts.minThreshold ?? 128;

  const materials = new Set();
  root.traverse(obj => collectMaterials(obj, materials));

  const textures = new Set();
  for (const mat of materials) collectTexturesFromMaterial(mat, textures);

  // Group uncompacted static CanvasTextures by their backing HTMLCanvasElement
  // so shared canvases are downscaled once before releasing the original surface.
  const byCanvas = new Map();
  for (const tex of textures) {
    if (compacted.has(tex)) continue;
    if (tex.userData?.noMobileCompact) {
      compacted.add(tex);
      continue;
    }
    const img = tex.image;
    const isCanvas = typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement;
    if (!isCanvas) continue;
    if (img.isConnected) {
      compacted.add(tex);
      continue;
    }
    if (img.width <= 0 || img.height <= 0) {
      compacted.add(tex);
      continue;
    }
    let list = byCanvas.get(img);
    if (!list) {
      list = [];
      byCanvas.set(img, list);
    }
    list.push(tex);
  }

  let freedBytes = 0;
  for (const [orig, list] of byCanvas.entries()) {
    const w = orig.width;
    const h = orig.height;
    const repeating = list.some(t => t.wrapS === T.RepeatWrapping || t.wrapT === T.RepeatWrapping);

    // Compute target mobile dimensions
    let nw = w;
    let nh = h;
    if (Math.max(w, h) > minThreshold) {
      const capFactor = Math.min(scale, maxDim / Math.max(w, h));
      nw = Math.max(32, Math.round((w * capFactor) / 2) * 2);
      nh = Math.max(32, Math.round((h * capFactor) / 2) * 2);
    }

    if (nw < w || nh < h) {
      const small = document.createElement('canvas');
      small.width = nw;
      small.height = nh;
      const ctx = small.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(orig, 0, 0, nw, nh);
        for (const tex of list) {
          tex.image = small;
          if (!repeating) {
            tex.generateMipmaps = false;
            tex.minFilter = T.LinearFilter;
          }
          tex.anisotropy = 1;
          tex.needsUpdate = true;
          compacted.add(tex);
        }
        freedBytes += (w * h - nw * nh) * 4;
        // Release iOS WebKit IOSurface backing store immediately
        orig.width = 0;
        orig.height = 0;
        continue;
      }
    }

    for (const tex of list) {
      if (!repeating && tex.generateMipmaps) {
        tex.generateMipmaps = false;
        tex.minFilter = T.LinearFilter;
        tex.needsUpdate = true;
      }
      tex.anisotropy = 1;
      compacted.add(tex);
    }
  }

  return freedBytes;
}

/**
 * Static geometry compactor (safe on both desktop & mobile — zero visual loss).
 * Quantizes static Float32 vertex colors -> normalized Uint8 (4x smaller) and
 * static Float32 unit normals -> normalized Int8 (4x smaller), slashing BOTH
 * JS heap RAM and GPU VBO VRAM before WebGL uploads them.
 */
export function compactStaticGeometries(root) {
  if (!root) return 0;
  const geos = new Set();
  root.traverse(obj => {
    if (obj.geometry && obj.geometry.isBufferGeometry && !compactedGeos.has(obj.geometry)) {
      geos.add(obj.geometry);
    }
  });

  let savedBytes = 0;
  for (const geo of geos) {
    compactedGeos.add(geo);
    const attrs = geo.attributes;
    if (!attrs) continue;

    // 1. Static vertex color: Float32 [0..1] -> normalized Uint8 (12 B -> 3 B per vertex)
    const color = attrs.color;
    if (
      color &&
      color.isBufferAttribute &&
      !color.isInterleavedBufferAttribute &&
      !color.isInstancedBufferAttribute &&
      color.itemSize === 3 &&
      color.count >= 2048 &&
      color.array instanceof Float32Array &&
      color.usage === T.StaticDrawUsage
    ) {
      const src = color.array;
      let ok = true;
      for (let i = 0; i < src.length; i++) {
        const v = src[i];
        if (!(v >= -0.001 && v <= 1.001)) { ok = false; break; }
      }
      if (ok) {
        const dst = new Uint8Array(src.length);
        for (let i = 0; i < src.length; i++) {
          const v = src[i];
          dst[i] = v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255);
        }
        geo.setAttribute('color', new T.BufferAttribute(dst, 3, true));
        savedBytes += src.byteLength - dst.byteLength;
      }
    }

    // 2. Static unit normals: Float32 [-1..1] -> normalized Int8 (12 B -> 3 B per vertex)
    const normal = attrs.normal;
    if (
      normal &&
      normal.isBufferAttribute &&
      !normal.isInterleavedBufferAttribute &&
      !normal.isInstancedBufferAttribute &&
      normal.itemSize === 3 &&
      normal.count >= 2048 &&
      normal.array instanceof Float32Array &&
      normal.usage === T.StaticDrawUsage
    ) {
      const src = normal.array;
      let ok = true;
      for (let i = 0; i < src.length; i++) {
        const v = src[i];
        if (!(v >= -1.02 && v <= 1.02)) { ok = false; break; }
      }
      if (ok) {
        const dst = new Int8Array(src.length);
        for (let i = 0; i < src.length; i++) {
          const v = Math.round(src[i] * 127);
          dst[i] = v < -127 ? -127 : v > 127 ? 127 : v;
        }
        geo.setAttribute('normal', new T.BufferAttribute(dst, 3, true));
        savedBytes += src.byteLength - dst.byteLength;
      }
    }
  }
  return savedBytes;
}

export function compactMobileGeometries(root) {
  if (!isTouchDevice || !root) return 0;
  return compactStaticGeometries(root);
}

export function compactMobileScene(root, opts) {
  if (!isTouchDevice || !root) return;
  compactMobileTextures(root, opts);
  compactStaticGeometries(root);
}

/**
 * Creates a proximity-deferred landmark wrapper.
 * By default defers on touch devices (`defer = isTouchDevice`); callers may also
 * pass `{ defer: true, radiusScale: 1.7 }` on desktop to keep far fog-hidden districts
 * off initial boot/RAM without visible pop-in.
 */
export function createLazyRegistry(scene, { defer = isTouchDevice, radiusScale = 1 } = {}) {
  const entries = [];

  function register({ name, x = 0, z = 0, points = null, radius = 460, build, compactOpts, paintableGroup = true }) {
    if (!defer) {
      const result = build(scene);
      return {
        name,
        built: true,
        result,
        ensure: () => result,
        update(...args) {
          if (typeof result === 'function') return result(...args);
          if (result && typeof result.update === 'function') return result.update(...args);
        },
      };
    }

    const holder = new T.Group();
    holder.name = 'lazy:' + name;
    if (paintableGroup) scene.add(holder);

    const anchors = points && points.length ? points : [[x, z]];
    const entry = {
      name,
      anchors,
      radius: radius * radiusScale,
      built: false,
      result: null,
      holder,
      ensure() {
        if (entry.built) return entry.result;
        entry.built = true;
        if (!holder.parent) scene.add(holder);
        entry.result = build(holder);
        if (isTouchDevice) compactMobileScene(holder, compactOpts);
        else compactStaticGeometries(holder);
        return entry.result;
      },
      update(...args) {
        if (!entry.built) return;
        const r = entry.result;
        if (typeof r === 'function') return r(...args);
        if (r && typeof r.update === 'function') return r.update(...args);
      },
    };
    entries.push(entry);
    return entry;
  }

  function updateProximity(px, pz, { maxBuilds = 1, pad = 0 } = {}) {
    if (!defer || !entries.length) return 0;
    let builtCount = 0;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (e.built) continue;
      const lim = e.radius + pad;
      const lim2 = lim * lim;
      let near = false;
      for (let j = 0; j < e.anchors.length; j++) {
        const dx = px - e.anchors[j][0];
        const dz = pz - e.anchors[j][1];
        if (dx * dx + dz * dz <= lim2) {
          near = true;
          break;
        }
      }
      if (near) {
        e.ensure();
        builtCount++;
        if (builtCount >= maxBuilds) break;
      }
    }
    return builtCount;
  }

  function stats() {
    let built = 0;
    for (let i = 0; i < entries.length; i++) if (entries[i].built) built++;
    return { total: entries.length, built, deferred: entries.length - built };
  }

  return { register, updateProximity, stats };
}

/**
 * Audits actual geometry, GPU texture, and live 2D <canvas> backing-store bytes.
 */
export function measureSceneMemory(scene, renderer, extraTextures = []) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const canvases = new Set();
  let instanceBytes = 0;

  const geoOwners = new Map();
  if (scene) {
    scene.traverse(obj => {
      if (obj.geometry && obj.geometry.isBufferGeometry) {
        geometries.add(obj.geometry);
        if (!geoOwners.has(obj.geometry)) {
          geoOwners.set(obj.geometry, obj.name || obj.parent?.name || obj.type);
        }
      }
      if (obj.isInstancedMesh) {
        if (obj.instanceMatrix?.array) instanceBytes += obj.instanceMatrix.array.byteLength;
        if (obj.instanceColor?.array) instanceBytes += obj.instanceColor.array.byteLength;
      }
      collectMaterials(obj, materials);
    });
  }

  for (const mat of materials) collectTexturesFromMaterial(mat, textures);
  for (let i = 0; i < extraTextures.length; i++) {
    const tex = extraTextures[i];
    if (tex && tex.isTexture) textures.add(tex);
  }

  let geometryBytes = instanceBytes;
  const biggestGeos = [];
  const geoBuckets = new Map();
  for (const geo of geometries) {
    let gBytes = 0;
    if (geo.index?.array) gBytes += geo.index.array.byteLength;
    for (const attr of Object.values(geo.attributes || {})) {
      if (attr?.array) gBytes += attr.array.byteLength;
    }
    geometryBytes += gBytes;
    const key = Object.keys(geo.attributes || {}).sort().join(',') || 'empty';
    const cur = geoBuckets.get(key) || { count: 0, bytes: 0 };
    cur.count++;
    cur.bytes += gBytes;
    geoBuckets.set(key, cur);
    if (gBytes >= 1024 * 1024) {
      biggestGeos.push({
        name: geoOwners.get(geo) || 'mesh',
        mb: +(gBytes / 1048576).toFixed(2),
        verts: geo.attributes?.position?.count || 0,
        attrs: Object.keys(geo.attributes || {}).join(','),
      });
    }
  }
  biggestGeos.sort((a, b) => b.mb - a.mb);
  const geoByAttrs = [...geoBuckets.entries()]
    .map(([attrs, v]) => ({ attrs, count: v.count, mb: +(v.bytes / 1048576).toFixed(2) }))
    .sort((a, b) => b.mb - a.mb)
    .slice(0, 10);

  let textureGpuBytes = 0;
  let canvasBytes = 0;
  const biggest = [];

  for (const tex of textures) {
    const img = tex.image;
    if (!img) continue;
    const w = img.width || img.videoWidth || 0;
    const h = img.height || img.videoHeight || 0;
    if (w <= 0 || h <= 0) continue;
    const baseBytes = w * h * 4;
    const gpuBytes = Math.round(baseBytes * (tex.generateMipmaps ? 1.333 : 1));
    textureGpuBytes += gpuBytes;
    const isCanvas = typeof HTMLCanvasElement !== 'undefined' && img instanceof HTMLCanvasElement;
    if (isCanvas && !canvases.has(img)) {
      canvases.add(img);
      canvasBytes += baseBytes;
    }
    if (baseBytes >= 256 * 256 * 4) {
      biggest.push({ w, h, mb: +(baseBytes / 1048576).toFixed(2), canvas: isCanvas, mip: !!tex.generateMipmaps });
    }
  }

  biggest.sort((a, b) => b.mb - a.mb);

  const geometryMB = +(geometryBytes / 1048576).toFixed(2);
  const textureGpuMB = +(textureGpuBytes / 1048576).toFixed(2);
  const canvasMB = +(canvasBytes / 1048576).toFixed(2);

  return {
    touch: isTouchDevice,
    geometries: geometries.size,
    geometryMB,
    textures: textures.size,
    textureGpuMB,
    canvasCount: canvases.size,
    canvasMB,
    totalTrackedMB: +(geometryMB + textureGpuMB + canvasMB).toFixed(2),
    biggest: biggest.slice(0, 8),
    biggestGeos: biggestGeos.slice(0, 12),
    geoByAttrs,
    renderer: renderer ? {
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    } : null,
  };
}
