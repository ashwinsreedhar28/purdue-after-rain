import * as T from 'three';

const range = 54, depth = 30, maxCount = 920;
const tierCounts = [385, 700, maxCount];
const mod = T.MathUtils.euclideanModulo;

const rainDayColor = new T.Color('#bfd6ea');
const rainNightColor = new T.Color('#8ea8c4');
const snowDayColor = new T.Color('#f2f7ff');
const snowNightColor = new T.Color('#dce6f6');

export function precipitation(scene) {
  // 32x32 soft crystalline snow flake texture with delicate 6-fold star core.
  const texSize = 32;
  const snowPixels = new Uint8Array(texSize * texSize * 4);
  const half = (texSize - 1) * .5;
  for (let y = 0; y < texSize; y++) {
    for (let x = 0; x < texSize; x++) {
      const dx = (x - half) / half, dy = (y - half) / half;
      const r = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const crystal = .88 + .12 * Math.cos(angle * 6);
      const soft = T.MathUtils.clamp(1 - r / crystal, 0, 1);
      const alpha = soft * soft * (3 - 2 * soft);
      const core = T.MathUtils.clamp(1 - r * 1.85, 0, 1);
      const lum = Math.round(230 + 25 * core);
      const i = (y * texSize + x) * 4;
      snowPixels[i] = lum;
      snowPixels[i + 1] = Math.min(255, lum + 3);
      snowPixels[i + 2] = 255;
      snowPixels[i + 3] = Math.round(255 * alpha);
    }
  }
  const flake = new T.DataTexture(snowPixels, texSize, texSize);
  flake.minFilter = T.LinearFilter;
  flake.magFilter = T.LinearFilter;
  flake.needsUpdate = true;

  const snowMaterial = new T.PointsMaterial({
    color: '#f2f7ff',
    map: flake,
    size: .20,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    alphaTest: .02,
  });
  const rainMaterial = new T.LineBasicMaterial({
    color: '#bfd6ea',
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });

  // Flat seed stride (5 floats per particle): sx, sy, sz, drift, variation
  const seeds = new Float32Array(maxCount * 5);
  const snowColors = new Float32Array(maxCount * 3);
  const rainColors = new Float32Array(maxCount * 6);
  for (let i = 0; i < maxCount; i++) {
    const o = i * 5;
    const drift = (i * .414214) % 1;
    const variation = (i * .381966 + .17) % 1;
    seeds[o] = ((i * .618034) % 1) * range;
    seeds[o + 1] = ((i * .707107) % 1) * depth;
    seeds[o + 2] = ((i * .754878) % 1) * range;
    seeds[o + 3] = drift;
    seeds[o + 4] = variation;

    // Gentle per-flake brightness variation for depth.
    const sb = .78 + .22 * variation;
    snowColors[i * 3] = sb;
    snowColors[i * 3 + 1] = sb;
    snowColors[i * 3 + 2] = Math.min(1, sb + .04);

    // Per-streak gradient: bright overcast catchlight at top, softer feathered tip at bottom.
    const head = .46 + .28 * variation;
    const tail = .78 + .22 * variation;
    const r0 = i * 6;
    rainColors[r0] = head * .92;
    rainColors[r0 + 1] = head * .97;
    rainColors[r0 + 2] = head;
    rainColors[r0 + 3] = tail * .95;
    rainColors[r0 + 4] = tail * .99;
    rainColors[r0 + 5] = tail;
  }

  function layer(vertexCount, Mesh, material, colors) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(vertexCount * 3), 3).setUsage(T.DynamicDrawUsage));
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    const mesh = new Mesh(geometry, material);
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }

  const snow = layer(maxCount, T.Points, snowMaterial, snowColors);
  const rain = layer(maxCount * 2, T.LineSegments, rainMaterial, rainColors);

  function update(weather, camera, time, light, tier = 1) {
    const { kind, strength } = weather;
    snow.visible = kind === 'snow' && strength > 0;
    rain.visible = kind === 'rain' && strength > 0;
    if (!snow.visible && !rain.visible) return;

    const raining = rain.visible;
    const mesh = raining ? rain : snow;
    const tierIndex = tier <= 0 ? 0 : tier >= 2 ? 2 : 1;
    const activeCount = tierCounts[tierIndex];
    const attr = mesh.geometry.attributes.position;
    const { x, y, z } = camera.position;
    const left = x - range * .5, front = z - range * .5, bottom = y - 8;
    const daylight = T.MathUtils.clamp(light, 0, 1);

    if (raining) {
      rainMaterial.color.copy(rainNightColor).lerp(rainDayColor, daylight);
      rainMaterial.opacity = strength * (.34 + .12 * daylight) * (.78 + .22 * daylight);
      const windX = 2.9 + Math.sin(time * .62) * .65;
      const windZ = .55 + Math.cos(time * .47) * .25;
      const slantX = -.15 - Math.sin(time * .62) * .04;
      const slantZ = -.032;
      for (let i = 0; i < activeCount; i++) {
        const o = i * 5;
        const drift = seeds[o + 3], variation = seeds[o + 4];
        const pace = 13.5 + drift * 4.8;
        const px = left + mod(seeds[o] + time * windX - left, range);
        const py = bottom + mod(seeds[o + 1] - time * pace - bottom, depth);
        const pz = front + mod(seeds[o + 2] + time * windZ - front, range);
        const streak = .68 + variation * .46;
        const idx = i * 2;
        attr.setXYZ(idx, px, py, pz);
        attr.setXYZ(idx + 1, px + slantX * streak, py + streak, pz + slantZ * streak);
      }
      mesh.geometry.setDrawRange(0, activeCount * 2);
    } else {
      snowMaterial.color.copy(snowNightColor).lerp(snowDayColor, daylight);
      // Gentle luminous presence under evening/streetlamp light without harsh washout.
      snowMaterial.opacity = strength * (.76 + .16 * daylight);
      for (let i = 0; i < activeCount; i++) {
        const o = i * 5;
        const drift = seeds[o + 3], variation = seeds[o + 4];
        const pace = .82 + drift * 1.45;
        const phase = i * 1.37 + variation * 6.283;
        const swirlSpeed = .85 + variation * .75;
        const swirlX = Math.sin(time * swirlSpeed + phase) * (.42 + variation * .36);
        const swirlZ = Math.cos(time * swirlSpeed * .82 + phase) * (.34 + drift * .32);
        const px = left + mod(seeds[o] + time * (.58 + drift * .35) + swirlX - left, range);
        const py = bottom + mod(seeds[o + 1] - time * pace - bottom, depth);
        const pz = front + mod(seeds[o + 2] + time * (.22 + drift * .55) + swirlZ - front, range);
        attr.setXYZ(i, px, py, pz);
      }
      mesh.geometry.setDrawRange(0, activeCount);
    }
    attr.needsUpdate = true;
  }

  update.dispose = () => {
    snow.geometry.dispose();
    rain.geometry.dispose();
    snowMaterial.dispose();
    rainMaterial.dispose();
    flake.dispose();
    scene.remove(snow, rain);
  };

  return update;
}
