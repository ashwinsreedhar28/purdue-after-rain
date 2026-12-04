import * as T from 'three';

const rainRange = 54, rainDepth = 30, maxRain = 920;
const rainTierCounts = [385, 700, maxRain];

const snowRange = 42, snowDepth = 24, maxSnow = 4400;
const snowTierCounts = [1500, 3000, maxSnow];

const mod = T.MathUtils.euclideanModulo;

const rainDayColor = new T.Color('#bfd6ea');
const rainNightColor = new T.Color('#8ea8c4');
const snowDayColor = new T.Color('#f4f8ff');
const snowNightColor = new T.Color('#dde8fa');

// Build a 128x128 2x2 snowflake sprite atlas with 4 distinct natural snow archetypes:
//  (0,0) delicate 6-branch stellar dendrite  | (1,0) fluffy irregular cotton-ball cluster
//  (0,1) soft hexagonal crystal plate        | (1,1) fine airy powder fleck
function buildSnowAtlas() {
  const tile = 64, size = tile * 2;
  const pixels = new Uint8Array(size * size * 4);
  const half = (tile - 1) * .5;
  const sector = Math.PI / 3;
  const smooth = (a, b, x) => {
    const t = T.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const kind = ty * 2 + tx;
      for (let py = 0; py < tile; py++) {
        for (let px = 0; px < tile; px++) {
          const dx = (px - half) / half;
          const dy = (py - half) / half;
          const r = Math.hypot(dx, dy);
          let alpha = 0;
          let core = 0;

          if (kind === 0) {
            // 6-branch stellar dendrite with delicate side barbs + soft frost core
            const ang = Math.atan2(dy, dx);
            const a = Math.abs(mod(ang + sector * .5, sector) - sector * .5);
            const tRay = r * Math.cos(a);
            const dRay = r * Math.sin(a);
            const armWidth = .095 - .055 * T.MathUtils.clamp(tRay / .86, 0, 1);
            const mainArm = (1 - smooth(armWidth * .45, armWidth * 1.45, dRay)) * (1 - smooth(.74, .88, tRay)) * smooth(-.02, .05, tRay);

            // Side barbs branching at 60 degrees along each arm
            let barbs = 0;
            for (const base of [.32, .56]) {
              const bx = tRay - base;
              const by = dRay;
              // Project along 60-degree barb vector (cos60=0.5, sin60=0.866)
              const bAlong = bx * .5 + by * .866025;
              const bPerp = Math.abs(-bx * .866025 + by * .5);
              const bLen = base < .45 ? .24 : .17;
              const barb = (1 - smooth(.022, .068, bPerp)) * smooth(0, .035, bAlong) * (1 - smooth(bLen * .65, bLen, bAlong));
              barbs = Math.max(barbs, barb);
            }

            const centerGlow = Math.exp(-r * r * 5.2) * .72;
            const halo = Math.exp(-r * r * 2.4) * .22 * (1 - smooth(.70, .90, r));
            alpha = Math.min(1, Math.max(mainArm * .92, barbs * .78, centerGlow) + halo);
            core = Math.max(mainArm, centerGlow);
          } else if (kind === 1) {
            // Soft fluffy irregular clumped snow puff
            const blobs = [
              [0, 0, .56, .82],
              [.24, .14, .44, .68],
              [-.23, .17, .42, .65],
              [.04, -.24, .45, .70],
              [-.18, -.16, .34, .54],
            ];
            let acc = 0;
            for (const [cx, cy, rad, w] of blobs) {
              const d = Math.hypot(dx - cx, dy - cy) / rad;
              const s = 1 - smooth(.12, 1.0, d);
              acc = 1 - (1 - acc) * (1 - s * w);
            }
            const mask = 1 - smooth(.76, .92, r);
            alpha = acc * mask;
            core = Math.exp(-r * r * 3.8) * .85;
          } else if (kind === 2) {
            // Soft faceted hexagonal crystal plate with luminous rim
            const h = Math.max(Math.abs(dx) * .866025 + Math.abs(dy) * .5, Math.abs(dy));
            const plate = (1 - smooth(.56, .84, h)) * .78;
            const rim = Math.exp(-Math.pow((h - .54) / .11, 2)) * .32;
            const center = Math.exp(-r * r * 6.0) * .68;
            alpha = Math.min(1, plate + rim + center) * (1 - smooth(.80, .92, r));
            core = Math.min(1, center + rim * .9);
          } else {
            // Fine airy asymmetric powder fleck
            const ex = dx * 1.12, ey = dy * .92;
            const er = Math.hypot(ex, ey);
            const ang = Math.atan2(ey, ex);
            const organic = .86 + .12 * Math.cos(ang * 3 + .7) + .06 * Math.sin(ang * 5 - .4);
            const soft = 1 - smooth(.08, organic, er);
            alpha = soft * soft * (1 - smooth(.78, .92, r));
            core = Math.exp(-er * er * 5.0);
          }

          const lum = Math.round(234 + 21 * T.MathUtils.clamp(core, 0, 1));
          const ox = tx * tile + px;
          const oy = ty * tile + py;
          const idx = (oy * size + ox) * 4;
          pixels[idx] = lum;
          pixels[idx + 1] = Math.min(255, lum + 3);
          pixels[idx + 2] = 255;
          pixels[idx + 3] = Math.round(255 * T.MathUtils.clamp(alpha, 0, 1));
        }
      }
    }
  }

  const tex = new T.DataTexture(pixels, size, size);
  tex.minFilter = T.LinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const snowVertexShader = /* glsl */ `
  attribute vec4 aSeed;
  attribute vec4 aStyle;

  uniform vec3 uCamPos;
  uniform vec2 uWindOffset;
  uniform float uTime;
  uniform float uPointScale;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vShade;
  varying float vAngle;
  varying float vTile;

  void main() {
    vec3 box = vec3(${snowRange.toFixed(1)}, ${snowDepth.toFixed(1)}, ${snowRange.toFixed(1)});
    vec3 boxCenter = vec3(uCamPos.x, uCamPos.y + 4.0, uCamPos.z);

    // Buoyancy: lighter flakes fall very slowly (0.36 m/s) and flutter wider;
    // heavier clumped flakes settle softly around ~1.05 m/s.
    float weight = aSeed.x;
    float phase = aSeed.y;
    float freq = aSeed.z;
    float gustScale = aSeed.w;

    float fallSpeed = mix(0.36, 1.08, weight);
    float windCarry = mix(1.22, 0.72, weight) * gustScale;

    vec3 drifted = vec3(
      position.x + uWindOffset.x * windCarry,
      position.y - uTime * fallSpeed,
      position.z + uWindOffset.y * windCarry
    );

    // Wrap cleanly inside the camera-centered snow volume.
    vec3 rel = mod(drifted - (boxCenter - box * 0.5), box) - box * 0.5;

    // Multi-harmonic 3D fluttering, swaying, and gentle air-current hovering.
    float flutterAmp = mix(1.38, 0.52, weight);
    float t1 = uTime * freq + phase;
    float t2 = uTime * (freq * 1.71) - phase * 1.37;
    float swayX = sin(t1) * flutterAmp + cos(t2) * flutterAmp * 0.42;
    float swayZ = cos(t1 * 0.86 + 0.85) * flutterAmp + sin(t2 * 1.13) * flutterAmp * 0.42;
    float hoverY = sin(t1 * 0.91 + 1.4) * mix(0.30, 0.09, weight);

    vec3 worldPos = boxCenter + rel + vec3(swayX, hoverY, swayZ);
    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float camDist = length(mvPos.xyz);
    vec3 boxN = abs(rel) / (box * 0.5);
    float edgeFade = smoothstep(1.0, 0.76, max(max(boxN.x, boxN.z), boxN.y));
    float nearFade = smoothstep(0.85, 2.6, camDist);
    float farFade = smoothstep(23.5, 8.5, camDist);

    // Perspective size clamped in CSS-consistent pixels across 1x/2x/mobile displays.
    gl_PointSize = clamp(aStyle.x * uPointScale / max(1.2, -mvPos.z), 1.6 * uPixelRatio, 18.0 * uPixelRatio);

    // Gentle crystal facet shimmer & independent flake tumbling.
    float shimmer = 0.92 + 0.08 * sin(uTime * (1.7 + abs(aStyle.z) * 0.65) + phase * 2.1);
    vShade = aStyle.w * shimmer;
    vAlpha = edgeFade * nearFade * (0.28 + 0.72 * farFade);
    vAngle = phase + uTime * aStyle.z;
    vTile = aStyle.y;
  }
`;

const snowFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uColor;
  uniform float uOpacity;

  varying float vAlpha;
  varying float vShade;
  varying float vAngle;
  varying float vTile;

  void main() {
    vec2 centered = gl_PointCoord - 0.5;
    float c = cos(vAngle);
    float s = sin(vAngle);
    vec2 rot = vec2(c * centered.x - s * centered.y, s * centered.x + c * centered.y) + 0.5;
    if (rot.x < 0.02 || rot.x > 0.98 || rot.y < 0.02 || rot.y > 0.98) discard;

    float col = mod(vTile, 2.0);
    float row = floor(vTile * 0.5);
    vec2 uv = (vec2(col, row) + clamp(rot, 0.03, 0.97)) * 0.5;

    vec4 tex = texture2D(uMap, uv);
    float a = tex.a * vAlpha * uOpacity;
    if (a < 0.015) discard;
    gl_FragColor = vec4(uColor * tex.rgb * vShade, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function precipitation(scene) {
  const flake = buildSnowAtlas();

  const snowUniforms = {
    uMap: { value: flake },
    uColor: { value: snowDayColor.clone() },
    uOpacity: { value: 0 },
    uCamPos: { value: new T.Vector3() },
    uWindOffset: { value: new T.Vector2() },
    uTime: { value: 0 },
    uPointScale: { value: 600 },
    uPixelRatio: { value: 1 },
  };

  const snowMaterial = new T.ShaderMaterial({
    uniforms: snowUniforms,
    vertexShader: snowVertexShader,
    fragmentShader: snowFragmentShader,
    transparent: true,
    depthWrite: false,
  });

  const rainMaterial = new T.LineBasicMaterial({
    color: '#bfd6ea',
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });

  // Static GPU attributes for snow (zero per-frame CPU loop or buffer uploads).
  const snowPositions = new Float32Array(maxSnow * 3);
  const snowSeeds = new Float32Array(maxSnow * 4);
  const snowStyles = new Float32Array(maxSnow * 4);
  for (let i = 0; i < maxSnow; i++) {
    // Low-discrepancy quasi-random coordinates across the snow box.
    const h1 = (i * .6180339887 + .13) % 1;
    const h2 = (i * .7548776662 + .29) % 1;
    const h3 = (i * .5698402910 + .47) % 1;
    const h4 = (i * .4142135624 + .07) % 1;
    const h5 = (i * .3819660113 + .19) % 1;
    const h6 = (i * .8392867552 + .31) % 1;

    snowPositions[i * 3] = h1 * snowRange;
    snowPositions[i * 3 + 1] = h2 * snowDepth;
    snowPositions[i * 3 + 2] = h3 * snowRange;

    // Multi-scale realistic snow size spectrum:
    // ~50% fine drifting powder, ~35% medium flakes, ~15% larger fluffy tumbling flakes.
    let worldSize, weight, tile;
    if (h4 < .50) {
      const t = h4 / .50;
      worldSize = .048 + t * .034;
      weight = .05 + h5 * .38;
      tile = h6 < .65 ? 3 : 2;
    } else if (h4 < .85) {
      const t = (h4 - .50) / .35;
      worldSize = .082 + t * .044;
      weight = .28 + h5 * .44;
      tile = h6 < .45 ? 0 : (h6 < .80 ? 1 : 2);
    } else {
      const t = (h4 - .85) / .15;
      worldSize = .126 + t * .050;
      weight = .55 + h5 * .45;
      tile = h6 < .55 ? 1 : 0;
    }

    const phase = h6 * Math.PI * 2;
    const flutterFreq = .55 + ((i * .271828) % 1) * .85;
    const gustScale = .72 + ((i * .693147) % 1) * .56;
    snowSeeds[i * 4] = weight;
    snowSeeds[i * 4 + 1] = phase;
    snowSeeds[i * 4 + 2] = flutterFreq;
    snowSeeds[i * 4 + 3] = gustScale;

    const spinDir = (i & 1) ? 1 : -1;
    const spinSpeed = spinDir * (.35 + ((i * .314159) % 1) * 1.15);
    const shade = .90 + .10 * h5;
    snowStyles[i * 4] = worldSize;
    snowStyles[i * 4 + 1] = tile;
    snowStyles[i * 4 + 2] = spinSpeed;
    snowStyles[i * 4 + 3] = shade;
  }

  const snowGeometry = new T.BufferGeometry();
  snowGeometry.setAttribute('position', new T.BufferAttribute(snowPositions, 3));
  snowGeometry.setAttribute('aSeed', new T.BufferAttribute(snowSeeds, 4));
  snowGeometry.setAttribute('aStyle', new T.BufferAttribute(snowStyles, 4));
  const snow = new T.Points(snowGeometry, snowMaterial);
  snow.visible = false;
  snow.frustumCulled = false;
  const drawingSize = new T.Vector2();
  snow.onBeforeRender = (renderer, _scene, camera) => {
    renderer.getDrawingBufferSize(drawingSize);
    const projY = camera.projectionMatrix.elements[5] || 1.9;
    snowUniforms.uPointScale.value = drawingSize.y * .5 * projY;
    snowUniforms.uPixelRatio.value = renderer.getPixelRatio() || 1;
  };
  scene.add(snow);

  // Rain streaks (unchanged crisp diagonal velocity streaks).
  const rainSeeds = new Float32Array(maxRain * 5);
  const rainColors = new Float32Array(maxRain * 6);
  for (let i = 0; i < maxRain; i++) {
    const o = i * 5;
    const drift = (i * .414214) % 1;
    const variation = (i * .381966 + .17) % 1;
    rainSeeds[o] = ((i * .618034) % 1) * rainRange;
    rainSeeds[o + 1] = ((i * .707107) % 1) * rainDepth;
    rainSeeds[o + 2] = ((i * .754878) % 1) * rainRange;
    rainSeeds[o + 3] = drift;
    rainSeeds[o + 4] = variation;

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

  const rainGeometry = new T.BufferGeometry();
  rainGeometry.setAttribute('position', new T.BufferAttribute(new Float32Array(maxRain * 2 * 3), 3).setUsage(T.DynamicDrawUsage));
  rainGeometry.setAttribute('color', new T.BufferAttribute(rainColors, 3));
  const rain = new T.LineSegments(rainGeometry, rainMaterial);
  rain.visible = false;
  rain.frustumCulled = false;
  scene.add(rain);

  function update(weather, camera, time, light, tier = 1) {
    const { kind, strength } = weather;
    snow.visible = kind === 'snow' && strength > 0;
    rain.visible = kind === 'rain' && strength > 0;
    if (!snow.visible && !rain.visible) return;

    const tierIndex = tier <= 0 ? 0 : tier >= 2 ? 2 : 1;
    const daylight = T.MathUtils.clamp(light, 0, 1);

    if (rain.visible) {
      const activeCount = rainTierCounts[tierIndex];
      const attr = rain.geometry.attributes.position;
      const { x, y, z } = camera.position;
      const left = x - rainRange * .5, front = z - rainRange * .5, bottom = y - 8;
      rainMaterial.color.copy(rainNightColor).lerp(rainDayColor, daylight);
      rainMaterial.opacity = strength * (.34 + .12 * daylight) * (.78 + .22 * daylight);
      const windX = 2.9 + Math.sin(time * .62) * .65;
      const windZ = .55 + Math.cos(time * .47) * .25;
      const slantX = -.15 - Math.sin(time * .62) * .04;
      const slantZ = -.032;
      for (let i = 0; i < activeCount; i++) {
        const o = i * 5;
        const drift = rainSeeds[o + 3], variation = rainSeeds[o + 4];
        const pace = 13.5 + drift * 4.8;
        const px = left + mod(rainSeeds[o] + time * windX - left, rainRange);
        const py = bottom + mod(rainSeeds[o + 1] - time * pace - bottom, rainDepth);
        const pz = front + mod(rainSeeds[o + 2] + time * windZ - front, rainRange);
        const streak = .68 + variation * .46;
        const idx = i * 2;
        attr.setXYZ(idx, px, py, pz);
        attr.setXYZ(idx + 1, px + slantX * streak, py + streak, pz + slantZ * streak);
      }
      rain.geometry.setDrawRange(0, activeCount * 2);
      attr.needsUpdate = true;
    } else {
      const activeCount = snowTierCounts[tierIndex];
      snowUniforms.uColor.value.copy(snowNightColor).lerp(snowDayColor, daylight).multiplyScalar(1.08 + .14 * daylight);
      snowUniforms.uOpacity.value = strength * (.82 + .14 * daylight);
      snowUniforms.uCamPos.value.copy(camera.position);
      // Gentle shifting, swirling macro breeze (curving slowly, never a stiff diagonal slant).
      snowUniforms.uWindOffset.value.set(
        Math.sin(time * .085) * 3.2 + Math.sin(time * .19 + 1.1) * 1.1,
        Math.cos(time * .072) * 2.8 + Math.sin(time * .16 + 2.4) * 1.0
      );
      snowUniforms.uTime.value = time;
      snow.geometry.setDrawRange(0, activeCount);
    }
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
