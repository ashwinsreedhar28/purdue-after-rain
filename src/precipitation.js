import * as T from 'three';

const range = 53, depth = 30, count = 680;
const mod = T.MathUtils.euclideanModulo;

export function precipitation(scene) {
  const snowPixels = new Uint8Array(24 * 24 * 4);
  for (let i = 0; i < snowPixels.length; i += 4) {
    const pixel = i >> 2, radius = Math.hypot(pixel % 24 - 11.5, Math.floor(pixel / 24) - 11.5);
    snowPixels.fill(255, i, i + 3);
    snowPixels[i + 3] = 255 * T.MathUtils.clamp((11.5 - radius) / 4, 0, 1);
  }
  const flake = new T.DataTexture(snowPixels, 24, 24);
  flake.needsUpdate = true;
  const snowMaterial = new T.PointsMaterial({ color: '#f0f5ff', map: flake, size: .18, transparent: true, depthWrite: false, alphaTest: .035 });
  const rainMaterial = new T.LineBasicMaterial({ color: '#a9c1d7', transparent: true, depthWrite: false });
  function layer(size, Mesh, material) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(size * 3), 3).setUsage(T.DynamicDrawUsage));
    const mesh = new Mesh(geometry, material);
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const snow = layer(count, T.Points, snowMaterial);
  const rain = layer(count * 2, T.LineSegments, rainMaterial);
  const seeds = Array.from({ length: count }, (_, i) => [
    (i * .618034 % 1) * range, (i * .707107 % 1) * depth, (i * .754878 % 1) * range,
    (i * .414214 % 1),
  ]);
  return (weather, camera, time, light) => {
    const { kind, strength } = weather;
    snow.visible = kind === 'snow' && strength > 0;
    rain.visible = kind === 'rain' && strength > 0;
    if (!snow.visible && !rain.visible) return;
    const raining = rain.visible;
    const mesh = raining ? rain : snow;
    const attr = mesh.geometry.attributes.position;
    const { x, y, z } = camera.position;
    const left = x - range / 2, front = z - range / 2, bottom = y - 8;
    mesh.material.opacity = strength * (raining ? .37 : .86) * (.72 + .28 * light);
    for (let i = 0; i < count; i++) {
      const [sx, sy, sz, drift] = seeds[i];
      const pace = raining ? 12 + drift * 4 : .95 + drift * 1.5;
      const px = left + mod(sx + time * (raining ? 2.7 : .65) + Math.sin(time + i) * (raining ? 0 : .44) - left, range);
      const py = bottom + mod(sy - time * pace - bottom, depth);
      const pz = front + mod(sz + time * (raining ? .45 : drift * .75) - front, range);
      if (raining) {
        attr.setXYZ(i * 2, px, py, pz);
        attr.setXYZ(i * 2 + 1, px - .12, py + .78, pz - .025);
      } else attr.setXYZ(i, px, py, pz);
    }
    attr.needsUpdate = true;
  };
}
