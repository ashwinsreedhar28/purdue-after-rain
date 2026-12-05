import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ALL_EAST_BRIDGE_SPANS, projectOntoSpan } from './east-bridges.js';

// Living Wabash River & East-Side Levee Ponds:
// 1. Animated GLSL water surface for the Wabash River + North/South Levee Ponds (1 draw call, 0 textures)
// 2. Live animated Purdue Crew 8-oared racing shells (2) + recreational kayaks (3) with oscillating oars/paddles (1 draw call)
//    + translucent frothy V-wake ribbons (1 draw call)
// 3. Riparian weathered limestone riprap boulders, floodwall coping & Wabash Heritage Trail mileposts (1 draw call)

const P = {
  limestone: '#cfc5b0',
  stoneLight: '#ded6c3',
  stoneDark: '#9e9583',
  riprapA: '#a89f8e',
  riprapB: '#8c867b',
  riprapC: '#bcb4a3',
  mudBank: '#6c5a44',
  siltBank: '#7e6a50',
  gravelBank: '#8a8072',
  driftwood: '#7c6f5e',
  driftwoodDark: '#5b5043',
  concrete: '#b4afa4',
  cedar: '#765338',
  cedarDark: '#5b3f29',
  gold: '#cfb991',
  goldBright: '#e6ca86',
  black: '#1a1d22',
  white: '#ece9e1',
  skin: '#dfb897',
  skinWarm: '#c69572',
  kayakRed: '#c84b38',
  kayakGold: '#dfb348',
  kayakTeal: '#2d8294',
  lifeVest: '#d96a2b',
  trailGreen: '#3b6247',
};

function makeBatch() {
  const parts = [];
  function add(source, color, finish = 0) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    g.deleteAttribute('uv');
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tags = new Uint8Array(count).fill(finish);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('finish', new T.BufferAttribute(tags, 1));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, color, finish = 0, yaw = 0, pitch = 0, roll = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (pitch) g.rotateX(pitch);
    if (roll) g.rotateZ(roll);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function cyl(rt, rb, h, segs, x, y, z, color, finish = 0, yaw = 0, tiltX = 0, tiltZ = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (tiltX) g.rotateX(tiltX);
    if (tiltZ) g.rotateZ(tiltZ);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, finish);
  }
  function rock(r, sx, sy, sz, x, y, z, color, yaw = 0, pitch = 0) {
    const g = new T.DodecahedronGeometry(r, 0);
    g.scale(sx, sy, sz);
    if (pitch) g.rotateX(pitch);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, color, 3);
  }
  function build(material, name) {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    merged.computeBoundingSphere();
    const mesh = new T.Mesh(merged, material);
    mesh.name = name;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }
  return { add, box, cyl, rock, build };
}

function ringBounds(ring) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ };
}

function distToRingEdge(x, z, ring) {
  let minSq = Infinity;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % n];
    const abx = bx - ax, abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    let t = lenSq > 1e-6 ? ((x - ax) * abx + (z - az) * abz) / lenSq : 0;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const dx = x - (ax + abx * t);
    const dz = z - (az + abz * t);
    const dSq = dx * dx + dz * dz;
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
}

function riverXSpanAtZ(ring, z) {
  const xs = [];
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const [x1, z1] = ring[i];
    const [x2, z2] = ring[(i + 1) % n];
    if ((z1 <= z && z2 > z) || (z2 <= z && z1 > z)) {
      xs.push(x1 + ((z - z1) / (z2 - z1)) * (x2 - x1));
    }
  }
  if (xs.length < 2) return null;
  xs.sort((a, b) => a - b);
  return [xs[0], xs[xs.length - 1]];
}

const wabashWaterY = z => -33.62 - T.MathUtils.clamp((z + 1040) / 2380, 0, 1) * 0.48;

// ============================================================================
// 1. ANIMATED GLSL WABASH RIVER & LEVEE PONDS SURFACE (1 draw call, 0 textures)
// ============================================================================
function buildWaterSurface(eastWaterRings, world) {
  const baseGround = world.baseGround || world.ground;
  const positions = [];
  const shores = [];
  const pondFlags = [];

  const maxEdgeSq = 28 * 28;

  for (const { ring, isPond } of eastWaterRings) {
    if (!ring || ring.length < 3) continue;
    const shape = new T.Shape();
    shape.moveTo(ring[0][0], -ring[0][1]);
    for (let i = 1; i < ring.length; i++) shape.lineTo(ring[i][0], -ring[i][1]);
    shape.closePath();

    const rawGeo = new T.ShapeGeometry(shape);
    rawGeo.rotateX(-Math.PI * 0.5);
    const flat = rawGeo.toNonIndexed();
    rawGeo.dispose();
    const pos = flat.attributes.position;

    // Cache shore distance per quantized vertex coordinate to keep build <2ms
    const shoreCache = new Map();
    const shoreAt = (x, z) => {
      const key = `${Math.round(x * 2)},${Math.round(z * 2)}`;
      let v = shoreCache.get(key);
      if (v === undefined) {
        const d = distToRingEdge(x, z, ring);
        v = T.MathUtils.clamp(d / (isPond ? 10.0 : 18.0), 0, 1);
        shoreCache.set(key, v);
      }
      return v;
    };

    // Flat pond waterline derived from interior DEM minimum (never climbing embankments)
    let pondY = -33.2;
    if (isPond) {
      let minY = Infinity;
      for (let i = 0; i < ring.length; i++) {
        minY = Math.min(minY, baseGround(ring[i][0], ring[i][1]));
      }
      pondY = Math.min(minY + 0.34, -32.65);
    }

    const pondVal = isPond ? 1.0 : 0.0;

    function emitTri(a, b, c, depth = 0) {
      const dab = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
      const dbc = (b[0] - c[0]) ** 2 + (b[1] - c[1]) ** 2;
      const dca = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2;
      const maxD = Math.max(dab, dbc, dca);

      const split = depth < 10 && maxD > maxEdgeSq;
      if (split) {
        if (dab >= dbc && dab >= dca) {
          const m = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5];
          emitTri(a, m, c, depth + 1);
          emitTri(m, b, c, depth + 1);
        } else if (dbc >= dab && dbc >= dca) {
          const m = [(b[0] + c[0]) * 0.5, (b[1] + c[1]) * 0.5];
          emitTri(b, m, a, depth + 1);
          emitTri(m, c, a, depth + 1);
        } else {
          const m = [(c[0] + a[0]) * 0.5, (c[1] + a[1]) * 0.5];
          emitTri(c, m, b, depth + 1);
          emitTri(m, a, b, depth + 1);
        }
        return;
      }

      for (const p of [a, b, c]) {
        const y = isPond ? pondY : wabashWaterY(p[1]);
        positions.push(p[0], y, p[1]);
        shores.push(shoreAt(p[0], p[1]));
        pondFlags.push(pondVal);
      }
    }

    for (let i = 0; i < pos.count; i += 3) {
      emitTri(
        [pos.getX(i), pos.getZ(i)],
        [pos.getX(i + 1), pos.getZ(i + 1)],
        [pos.getX(i + 2), pos.getZ(i + 2)],
        0
      );
    }
    flat.dispose();
  }

  if (!positions.length) return null;

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aShore', new T.Float32BufferAttribute(shores, 1));
  geo.setAttribute('aPond', new T.Float32BufferAttribute(pondFlags, 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  const uniforms = T.UniformsUtils.merge([
    T.UniformsLib.fog,
    {
      uTime: { value: 0 },
      uEvening: world.evening || { value: 0.2 },
      uSnow: world.snowCover || { value: 0 },
      uSky: world.groundFX?.wetSky || { value: new T.Color('#6c88a8') },
      uHorizon: world.groundFX?.wetHorizon || { value: new T.Color('#bdd0df') },
    },
  ]);
  // Rebind live uniform references (UniformsUtils.merge clones plain objects!)
  if (world.evening) uniforms.uEvening = world.evening;
  if (world.snowCover) uniforms.uSnow = world.snowCover;
  if (world.groundFX?.wetSky) uniforms.uSky = world.groundFX.wetSky;
  if (world.groundFX?.wetHorizon) uniforms.uHorizon = world.groundFX.wetHorizon;

  const mat = new T.ShaderMaterial({
    uniforms,
    fog: true,
    transparent: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `
      attribute float aShore;
      attribute float aPond;
      varying vec3 vWorld;
      varying float vShore;
      varying float vPond;
      #include <fog_pars_vertex>
      void main() {
        vShore = aShore;
        vPond = aPond;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uEvening;
      uniform float uSnow;
      uniform vec3 uSky;
      uniform vec3 uHorizon;
      varying vec3 vWorld;
      varying float vShore;
      varying float vPond;
      #include <fog_pars_fragment>

      // Distance from 2D point p to segment a-b
      float segDist(vec2 p, vec2 a, vec2 b) {
        vec2 ab = b - a;
        float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 0.0001), 0.0, 1.0);
        return length((p - a) - ab * h);
      }

      // Smooth procedural hash-free trigonometric wave octaves for SSW river current
      vec2 riverWaveGrad(vec2 p, float t, float flowScale) {
        // Primary SSW river direction (-0.34, 0.94)
        vec2 flow = vec2(-0.34, 0.94) * (t * 2.15 * flowScale);
        vec2 q = p - flow;

        // Octave 1: broad river swell
        float a1 = q.x * 0.21 + q.y * 0.13 + t * 0.65;
        float b1 = q.x * 0.14 - q.y * 0.24 - t * 0.48;
        vec2 g1 = vec2(cos(a1) * 0.21 + cos(b1) * 0.14, cos(a1) * 0.13 - cos(b1) * 0.24);

        // Octave 2: diagonal wind chop
        vec2 q2 = p - flow * 1.45;
        float a2 = q2.x * 0.56 - q2.y * 0.42 + t * 1.35;
        float b2 = q2.x * 0.39 + q2.y * 0.62 - t * 1.10;
        vec2 g2 = vec2(cos(a2) * 0.56 + cos(b2) * 0.39, -cos(a2) * 0.42 + cos(b2) * 0.62) * 0.52;

        // Octave 3: fine sparkling capillary ripples
        vec2 q3 = p - flow * 1.85;
        float a3 = q3.x * 1.35 + q3.y * 1.08 + t * 2.20;
        float b3 = q3.x * 0.94 - q3.y * 1.48 - t * 1.95;
        vec2 g3 = vec2(cos(a3) * 1.35 + cos(b3) * 0.94, cos(a3) * 1.08 - cos(b3) * 1.48) * 0.22;

        return (g1 + g2 + g3) * 0.085;
      }

      void main() {
        vec2 xz = vWorld.xz;
        float snow = clamp(uSnow, 0.0, 1.0);
        float dusk = smoothstep(0.16, 0.74, uEvening);

        // Winter ice cover: ponds freeze faster, river develops shoreline ice shelves + mid-channel slush
        float iceNoise = 0.5 + 0.5 * sin(xz.x * 0.095 + sin(xz.y * 0.075) * 1.8) * cos(xz.y * 0.082 - xz.x * 0.045);
        float riverIce = smoothstep(0.28, 0.88, snow) * clamp((1.0 - vShore) * 0.92 + iceNoise * 0.48, 0.0, 0.82);
        float pondIce = smoothstep(0.16, 0.68, snow) * (0.72 + 0.28 * iceNoise);
        float ice = mix(riverIce, pondIce, vPond);

        // Flowing water normal (damped gently by winter ice & calm ponds)
        float flowScale = mix(1.0, 0.14, vPond) * (1.0 - ice * 0.72);
        vec2 grad = riverWaveGrad(xz, uTime, flowScale) * 1.65 * (1.0 - ice * 0.78);
        vec3 n = normalize(vec3(grad.x, 1.0, grad.y));

        vec3 viewDir = normalize(cameraPosition - vWorld);
        float ndotv = clamp(dot(n, viewDir), 0.0, 1.0);
        // Realistic wet Fresnel sheen while keeping rich murky muddy clay-brown water body
        float fresnel = 0.04 + 0.36 * pow(1.0 - ndotv, 3.8);

        // Authentic murky Indiana Wabash River clay/mud/silt brown palette in LINEAR RGB (for colorspace_fragment)
        vec2 siltUv = xz - vec2(-0.34, 0.94) * (uTime * 1.45 * flowScale);
        float eddy1 = 0.5 + 0.5 * sin(siltUv.x * 0.075 + sin(siltUv.y * 0.055 + uTime * 0.18) * 2.1);
        float eddy2 = 0.5 + 0.5 * cos(siltUv.y * 0.092 - siltUv.x * 0.064 + sin(siltUv.x * 0.11) * 1.4);
        float siltSwirl = clamp(eddy1 * 0.58 + eddy2 * 0.42, 0.0, 1.0);

        vec3 deepDay = vec3(0.088, 0.050, 0.018);
        vec3 midDay = vec3(0.152, 0.088, 0.034);
        vec3 shallowDay = vec3(0.210, 0.124, 0.048);
        vec3 pondDay = vec3(0.055, 0.050, 0.025);

        vec3 deepNight = vec3(0.008, 0.005, 0.0025);
        vec3 midNight = vec3(0.015, 0.010, 0.0045);
        vec3 shallowNight = vec3(0.024, 0.015, 0.007);

        vec3 riverMidDay = mix(deepDay, midDay, siltSwirl * 0.72 + (1.0 - vShore) * 0.28);
        vec3 riverDay = mix(shallowDay, riverMidDay, smoothstep(0.04, 0.58, vShore));
        riverDay = mix(riverDay, pondDay, vPond * 0.65);

        vec3 riverMidNight = mix(deepNight, midNight, siltSwirl * 0.65);
        vec3 riverNight = mix(shallowNight, riverMidNight, smoothstep(0.04, 0.58, vShore));
        vec3 waterCol = mix(riverDay, riverNight, dusk);

        // Soft glossy sky/cloud reflection at grazing angles (darkened deeply at night!)
        vec3 reflDir = reflect(-viewDir, n);
        vec3 skyRefl = mix(uHorizon * 0.62, uSky * 0.68, smoothstep(0.0, 0.55, max(reflDir.y, 0.0)));
        float skyLuma = dot(skyRefl, vec3(0.299, 0.587, 0.114));
        skyRefl = mix(skyRefl, vec3(skyLuma), 0.35) * mix(0.36, 0.09, dusk);
        vec3 col = mix(waterCol, skyRefl, clamp(fresnel * (1.0 - ice * 0.35), 0.03, 0.32));

        // Daytime sun specular glints + evening moonlight silver shimmer
        vec3 sunDir = normalize(vec3(0.38, 0.68, 0.48));
        vec3 moonDir = normalize(vec3(-0.32, 0.56, 0.62));
        float sunSpec = pow(max(dot(reflect(-sunDir, n), viewDir), 0.0), 96.0) * (1.0 - dusk * 0.90);
        float moonSpec = pow(max(dot(reflect(-moonDir, n), viewDir), 0.0), 64.0) * dusk * 0.38;
        col += vec3(0.95, 0.88, 0.74) * sunSpec * (0.48 - ice * 0.30);
        col += vec3(0.55, 0.62, 0.76) * moonSpec * (0.28 - ice * 0.15);

        // Subtle mid-channel current ripples & dark/light sediment contrast
        float streak = 0.5 + 0.5 * sin((xz.x * 0.94 + xz.y * 0.34) * 0.52 + sin(xz.y * 0.08 - uTime * 0.72) * 2.2);
        col = mix(col, col * (0.86 + 0.28 * streak), 0.55 * vShore * (1.0 - vPond) * (1.0 - ice));

        // Sparkling warm amber evening reflections near the 4 Wabash bridges & Downtown Lafayette east bank (no wide zebra bands!)
        float sparkle = pow(clamp(0.5 + 0.5 * sin(grad.x * 34.0 + grad.y * 26.0 + xz.x * 0.35 - uTime * 2.4), 0.0, 1.0), 2.4);
        float shimmer = 0.32 + 0.68 * sparkle;
        float dMyers = segDist(xz, vec2(1238.6, 941.8), vec2(1437.1, 1037.2));
        float dHarrison = segDist(xz, vec2(1292.0, 368.8), vec2(1541.0, 373.0));
        float dColumbia = segDist(xz, vec2(1223.1, 1081.3), vec2(1406.4, 1149.8));
        float dSouth = segDist(xz, vec2(1195.7, 1080.0), vec2(1435.6, 1225.0));

        float bridgeGlow =
          exp(-dMyers * 0.085) * 0.95 +
          exp(-dHarrison * 0.075) * 0.62 +
          exp(-dColumbia * 0.085) * 0.58 +
          exp(-dSouth * 0.085) * 0.55;

        // Downtown Lafayette shoreline warm city glow (east bank z=800..1180) + Purdue Crew dock glow (1395, 614)
        float lafayetteBank = smoothstep(1400.0, 1510.0, xz.x) *
          smoothstep(740.0, 880.0, xz.y) * smoothstep(1230.0, 1100.0, xz.y) *
          (0.55 + 0.45 * sin(xz.y * 0.14 + 0.8));
        float boathouseGlow = exp(-length(xz - vec2(1395.0, 614.0)) * 0.048) * 0.65;
        float tapawingoGlow = exp(-length(xz - vec2(1305.0, 915.0)) * 0.038) * 0.45;

        float warmBand = (bridgeGlow + lafayetteBank * 0.35 + boathouseGlow + tapawingoGlow) * shimmer;
        vec3 amberRefl = mix(vec3(0.85, 0.48, 0.14), vec3(1.0, 0.68, 0.28), clamp(bridgeGlow * 0.6, 0.0, 1.0));
        col += amberRefl * warmBand * (0.01 + 0.52 * dusk) * (1.0 - ice * 0.45);

        // Muddy tan shoreline silt foam & lapping bank wash (linear RGB)
        float lap = 0.5 + 0.5 * sin(vShore * 22.0 - uTime * 2.1 + xz.y * 0.18 + xz.x * 0.12);
        float foamMask = smoothstep(0.14, 0.0, vShore) * (0.24 + 0.32 * lap) * (1.0 - vPond * 0.45) * (1.0 - ice * 0.65);
        vec3 foamCol = mix(vec3(0.24, 0.18, 0.11), vec3(0.035, 0.028, 0.019), dusk);
        col = mix(col, foamCol, clamp(foamMask, 0.0, 0.42));

        // Winter frozen / slushy muddy-ice sheen (linear RGB)
        vec3 iceCol = mix(vec3(0.42, 0.46, 0.48), vec3(0.06, 0.08, 0.11), dusk);
        iceCol += vec3(0.04, 0.04, 0.035) * (0.5 + 0.5 * iceNoise) * (1.0 - dusk * 0.6);
        col = mix(col, iceCol, clamp(ice, 0.0, 0.84));

        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new T.Mesh(geo, mat);
  mesh.name = 'Wabash River Animated Surface';
  mesh.receiveShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, geo, mat, uniforms };
}

// ============================================================================
// 2. SAFE MID-CHANNEL RIVER CENTERLINE SPLINE (DERIVED FROM ACTUAL POLYGON)
// ============================================================================
function buildClosedSpline(pts) {
  const n = pts.length;
  const cumLen = new Float32Array(n + 1);
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    cumLen[i + 1] = cumLen[i] + Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  const totalLen = cumLen[n] || 1;

  function sample(u) {
    const wrapped = ((u % 1) + 1) % 1;
    const dist = wrapped * totalLen;
    let lo = 0, hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cumLen[mid] <= dist) lo = mid;
      else hi = mid - 1;
    }
    const segLen = cumLen[lo + 1] - cumLen[lo];
    const t = segLen > 1e-5 ? (dist - cumLen[lo]) / segLen : 0;
    const p0 = pts[(lo - 1 + n) % n];
    const p1 = pts[lo];
    const p2 = pts[(lo + 1) % n];
    const p3 = pts[(lo + 2) % n];
    // Catmull-Rom interpolation for smooth steering & turns
    const t2 = t * t, t3 = t2 * t;
    const x = 0.5 * (
      (2 * p1[0]) +
      (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
    );
    const z = 0.5 * (
      (2 * p1[1]) +
      (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
    );
    const dx = 0.5 * (
      (-p0[0] + p2[0]) +
      2 * (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t +
      3 * (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t2
    );
    const dz = 0.5 * (
      (-p0[1] + p2[1]) +
      2 * (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t +
      3 * (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t2
    );
    return { x, z, heading: Math.atan2(dx, dz) };
  }

  return { sample, totalLen };
}

function buildRiverPaths(mainRiverRing, baseGround) {
  // Sample safe mid-channel centerline waypoints from the real river polygon (clear of Harrison & Myers bridge decks)
  const shellMid = [];
  for (let z = 510; z <= 935; z += 35) {
    const span = riverXSpanAtZ(mainRiverRing, z);
    if (!span) continue;
    const midX = (span[0] + span[1]) * 0.5;
    const halfW = (span[1] - span[0]) * 0.5;
    if (halfW < 42) continue;
    // Ensure point sits in open river channel, never on a LiDAR bridge deck ridge
    if (baseGround(midX, z) > -26.5) continue;
    shellMid.push([midX, z, Math.min(18, halfW * 0.28)]);
  }

  // Build closed elongated oval loop: downbound west lane (near Boathouse & Tapawingo), upbound east lane
  const shellLoop = [];
  if (shellMid.length >= 3) {
    for (let i = 0; i < shellMid.length; i++) {
      const [mx, mz, off] = shellMid[i];
      shellLoop.push([mx - off, mz]);
    }
    const [lastX, lastZ] = shellMid[shellMid.length - 1];
    shellLoop.push([lastX, lastZ + 12]);
    for (let i = shellMid.length - 1; i >= 0; i--) {
      const [mx, mz, off] = shellMid[i];
      shellLoop.push([mx + off, mz]);
    }
    const [firstX, firstZ] = shellMid[0];
    shellLoop.push([firstX, firstZ - 12]);
  } else {
    shellLoop.push([1430, 540], [1448, 720], [1402, 910], [1435, 920], [1478, 720], [1458, 540]);
  }

  // Calm recreational kayak loop in wider channel south of boathouse (z = 720..920), offset from shell lanes
  const kayakMid = [];
  for (let z = 720; z <= 920; z += 40) {
    const span = riverXSpanAtZ(mainRiverRing, z);
    if (!span) continue;
    const midX = (span[0] + span[1]) * 0.5;
    const halfW = (span[1] - span[0]) * 0.5;
    if (halfW < 45 || baseGround(midX, z) > -28.0) continue;
    kayakMid.push([midX, z, Math.min(34, halfW * 0.52)]);
  }
  const kayakLoop = [];
  if (kayakMid.length >= 3) {
    for (let i = 0; i < kayakMid.length; i++) {
      const [mx, mz, off] = kayakMid[i];
      kayakLoop.push([mx - off, mz]);
    }
    const [lx, lz] = kayakMid[kayakMid.length - 1];
    kayakLoop.push([lx - 6, lz + 10]);
    for (let i = kayakMid.length - 1; i >= 0; i--) {
      const [mx, mz, off] = kayakMid[i];
      kayakLoop.push([mx + off * 0.72, mz]);
    }
    const [fx, fz] = kayakMid[0];
    kayakLoop.push([fx - 4, fz - 10]);
  } else {
    kayakLoop.push([1440, 740], [1405, 840], [1380, 910], [1425, 910], [1465, 820], [1480, 740]);
  }

  return {
    shellSpline: buildClosedSpline(shellLoop),
    kayakSpline: buildClosedSpline(kayakLoop),
  };
}

// ============================================================================
// 3. LIVING WABASH RIVER CRAFT (1 draw call for all hulls/rowers/oars + 1 for V-wakes)
// ============================================================================
function buildDynamicCraft(material, paths, baseGround) {
  // Collect local-space template parts for each rigid body and each animated oar/paddle
  const parts = []; // { basePos, baseNrm, offset, count, craftIdx, oarType, side, pivotX, pivotY, pivotZ }
  const allColors = [];
  const allFinishes = [];
  let totalVerts = 0;

  function pushGeo(geo, color, finish, meta) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.deleteAttribute('uv');
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const count = g.attributes.position.count;
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) {
      allColors.push(rgb.r, rgb.g, rgb.b);
      allFinishes.push(finish);
    }
    parts.push({
      basePos: new Float32Array(p),
      baseNrm: new Float32Array(n),
      offset: totalVerts,
      count,
      ...meta,
    });
    totalVerts += count;
    g.dispose();
  }

  function addBox(w, h, d, lx, ly, lz, color, finish, meta, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(lx, ly, lz);
    pushGeo(g, color, finish, meta);
  }

  function addCone(r, h, segs, lx, ly, lz, color, finish, meta, rx = 0) {
    const g = new T.ConeGeometry(r, h, segs);
    if (rx) g.rotateX(rx);
    g.translate(lx, ly, lz);
    pushGeo(g, color, finish, meta);
  }

  const crafts = [];

  // 2 Purdue Crew 8-oared racing shells (heading along +Z in local space)
  for (let s = 0; s < 2; s++) {
    const craftIdx = crafts.length;
    crafts.push({
      kind: 'shell',
      spline: paths.shellSpline,
      phase: s * 0.5,
      speed: 4.9 + s * 0.35, // ~4.9 m/s crisp rowing pace
      strokeFreq: 3.1 + s * 0.15,
      strokePhase: s * 1.4,
      bobAmp: 0.04,
      x: 0, y: 0, z: 0, heading: 0,
    });

    const rigid = { craftIdx, oarType: 0 };
    // Sleek 17.5m matte-black & Old Gold carbon racing hull
    addBox(0.64, 0.28, 11.4, 0, 0.10, 0, P.black, 0, rigid);
    addBox(0.68, 0.07, 11.5, 0, 0.25, 0, P.goldBright, 3, rigid);
    addCone(0.34, 3.6, 5, 0, 0.10, 7.5, P.black, 0, rigid, Math.PI * 0.5);
    addCone(0.34, 3.6, 5, 0, 0.10, -7.5, P.black, 0, rigid, -Math.PI * 0.5);
    // Bow gold stripe
    addBox(0.28, 0.05, 2.2, 0, 0.24, 6.4, P.goldBright, 3, rigid);

    // Coxswain in stern (facing forward +Z)
    addBox(0.34, 0.42, 0.26, 0, 0.46, -4.95, P.goldBright, 3, rigid);
    addBox(0.22, 0.22, 0.22, 0, 0.80, -4.95, P.skin, 0, rigid);

    // 8 Purdue Crew rowers in black/gold singlets + 8 sweep oars oscillating around riggers
    for (let k = 0; k < 8; k++) {
      const rz = -3.75 + k * 1.18;
      const side = k % 2 === 0 ? 1 : -1;
      const singlet = k % 2 === 0 ? P.black : P.gold;
      const trim = k % 2 === 0 ? P.goldBright : P.black;
      // Rower torso + gold/black chest band + head
      addBox(0.34, 0.48, 0.24, 0, 0.52, rz, singlet, 0, rigid);
      addBox(0.36, 0.12, 0.26, 0, 0.58, rz, trim, 3, rigid);
      addBox(0.22, 0.22, 0.22, 0, 0.88, rz, k % 3 === 0 ? P.skinWarm : P.skin, 0, rigid);
      // Aluminum wing rigger out to oarlock
      addBox(0.72, 0.05, 0.06, side * 0.58, 0.29, rz, P.white, 0, rigid);

      // Animated sweep oar defined in local coordinates relative to oarlock pivot
      const oarMeta = {
        craftIdx,
        oarType: 1, // sweep oar
        side,
        pivotX: side * 0.90,
        pivotY: 0.30,
        pivotZ: rz,
      };
      // Inboard handle + outboard carbon shaft + Purdue Old Gold oar blade
      addBox(3.15, 0.045, 0.055, side * 0.95, 0, 0, P.black, 0, oarMeta);
      addBox(0.58, 0.15, 0.04, side * 2.58, -0.02, 0, P.goldBright, 3, oarMeta);
    }
  }

  // 3 colorful recreational kayaks cruising in calm loop south of the boathouse
  const kayakColors = [P.kayakRed, P.kayakGold, P.kayakTeal];
  for (let k = 0; k < 3; k++) {
    const craftIdx = crafts.length;
    crafts.push({
      kind: 'kayak',
      spline: paths.kayakSpline,
      phase: k * 0.333 + 0.08,
      speed: 1.85 + k * 0.22,
      strokeFreq: 2.3 + k * 0.18,
      strokePhase: k * 2.1,
      bobAmp: 0.055,
      x: 0, y: 0, z: 0, heading: 0,
    });

    const rigid = { craftIdx, oarType: 0 };
    const col = kayakColors[k];
    // Tapered recreational kayak hull (~4.1m long)
    addBox(0.78, 0.28, 2.3, 0, 0.12, 0, col, 0, rigid);
    addCone(0.40, 1.05, 5, 0, 0.12, 1.65, col, 0, rigid, Math.PI * 0.5);
    addCone(0.40, 1.05, 5, 0, 0.12, -1.65, col, 0, rigid, -Math.PI * 0.5);
    addBox(0.52, 0.08, 0.85, 0, 0.28, -0.05, P.black, 0, rigid);
    // Paddler with bright PFD vest & head
    addBox(0.38, 0.48, 0.28, 0, 0.52, -0.05, P.lifeVest, 0, rigid);
    addBox(0.24, 0.24, 0.24, 0, 0.88, -0.05, k === 1 ? P.skinWarm : P.skin, 0, rigid);

    // Animated double-bladed kayak paddle pivoting in front of paddler
    const paddleMeta = {
      craftIdx,
      oarType: 2, // double-bladed kayak paddle
      side: 1,
      pivotX: 0,
      pivotY: 0.62,
      pivotZ: 0.26,
    };
    addBox(2.25, 0.045, 0.045, 0, 0, 0, P.black, 0, paddleMeta);
    addBox(0.44, 0.16, 0.035, 1.24, 0, 0, P.goldBright, 3, paddleMeta);
    addBox(0.44, 0.16, 0.035, -1.24, 0, 0, P.goldBright, 3, paddleMeta);
  }

  const dynPos = new Float32Array(totalVerts * 3);
  const dynNrm = new Float32Array(totalVerts * 3);
  const craftGeo = new T.BufferGeometry();
  const posAttr = new T.BufferAttribute(dynPos, 3).setUsage(T.DynamicDrawUsage);
  const nrmAttr = new T.BufferAttribute(dynNrm, 3).setUsage(T.DynamicDrawUsage);
  craftGeo.setAttribute('position', posAttr);
  craftGeo.setAttribute('normal', nrmAttr);
  craftGeo.setAttribute('color', new T.Float32BufferAttribute(allColors, 3));
  craftGeo.setAttribute('finish', new T.BufferAttribute(new Uint8Array(allFinishes), 1));
  craftGeo.boundingSphere = new T.Sphere(new T.Vector3(1430, -32, 740), 340);

  const craftMesh = new T.Mesh(craftGeo, material);
  craftMesh.name = 'Wabash River Crew Shells and Kayaks';
  craftMesh.frustumCulled = false;
  craftMesh.castShadow = false;
  craftMesh.receiveShadow = true;

  // Draw Call 2 for craft: Translucent V-Wake Ribbons trailing behind all 5 craft
  // Each craft gets 2 ribbon arms (port & starboard), each 2 triangles = 6 verts -> 12 verts/craft -> 60 verts total
  const wakeVerts = crafts.length * 12;
  const wakePos = new Float32Array(wakeVerts * 3);
  const wakeCol = new Float32Array(wakeVerts * 3);
  for (let i = 0; i < crafts.length; i++) {
    const isShell = crafts[i].kind === 'shell';
    const bright = isShell ? 0.94 : 0.86;
    const base = i * 36;
    for (let v = 0; v < 12; v++) {
      // Fade tip vertices softer toward water tint
      const tip = (v === 2 || v === 4 || v === 5 || v === 8 || v === 10 || v === 11);
      const b = tip ? bright * 0.55 : bright;
      wakeCol[base + v * 3] = b;
      wakeCol[base + v * 3 + 1] = b + 0.03;
      wakeCol[base + v * 3 + 2] = b + 0.05;
    }
  }
  const wakeGeo = new T.BufferGeometry();
  const wakePosAttr = new T.BufferAttribute(wakePos, 3).setUsage(T.DynamicDrawUsage);
  wakeGeo.setAttribute('position', wakePosAttr);
  wakeGeo.setAttribute('color', new T.BufferAttribute(wakeCol, 3));
  wakeGeo.boundingSphere = new T.Sphere(new T.Vector3(1430, -32, 740), 340);

  const wakeMat = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: T.DoubleSide,
    fog: true,
  });
  const wakeMesh = new T.Mesh(wakeGeo, wakeMat);
  wakeMesh.name = 'Wabash River Craft V-Wakes';
  wakeMesh.frustumCulled = false;

  function updateCraft(seconds, evening) {
    // Advance each craft along its smooth Catmull-Rom channel loop
    for (let i = 0; i < crafts.length; i++) {
      const c = crafts[i];
      const u = (c.phase + (seconds * c.speed) / c.spline.totalLen) % 1;
      const st = c.spline.sample(u);
      c.x = st.x;
      c.z = st.z;
      c.heading = st.heading;
      const waterY = wabashWaterY(st.z);
      c.y = waterY + 0.06 + Math.sin(seconds * 2.1 + i * 1.7) * c.bobAmp;
    }

    // Transform all rigid & animated oar/paddle vertices in one tight zero-allocation pass
    for (let pIdx = 0; pIdx < parts.length; pIdx++) {
      const part = parts[pIdx];
      const c = crafts[part.craftIdx];
      const cosH = Math.cos(c.heading);
      const sinH = Math.sin(c.heading);
      const srcP = part.basePos;
      const srcN = part.baseNrm;
      let dst = part.offset * 3;
      const count = part.count;

      if (part.oarType === 0) {
        // Rigid hull / rower / paddler
        for (let i = 0; i < count; i++) {
          const j = i * 3;
          const lx = srcP[j], ly = srcP[j + 1], lz = srcP[j + 2];
          dynPos[dst] = c.x + lx * cosH + lz * sinH;
          dynPos[dst + 1] = c.y + ly;
          dynPos[dst + 2] = c.z - lx * sinH + lz * cosH;

          const nx = srcN[j], ny = srcN[j + 1], nz = srcN[j + 2];
          dynNrm[dst] = nx * cosH + nz * sinH;
          dynNrm[dst + 1] = ny;
          dynNrm[dst + 2] = -nx * sinH + nz * cosH;
          dst += 3;
        }
      } else if (part.oarType === 1) {
        // Synchronized Purdue Crew sweep oar: sweep forward/back around Y + dip into water during drive around Z
        const ang = seconds * c.strokeFreq + c.strokePhase;
        const sweep = Math.sin(ang) * 0.44 * part.side;
        const dip = (-0.09 + Math.cos(ang) * 0.14) * part.side;
        const cS = Math.cos(sweep), sS = Math.sin(sweep);
        const cD = Math.cos(dip), sD = Math.sin(dip);
        const px = part.pivotX, py = part.pivotY, pz = part.pivotZ;

        for (let i = 0; i < count; i++) {
          const j = i * 3;
          const x0 = srcP[j], y0 = srcP[j + 1], z0 = srcP[j + 2];
          // Roll around Z (dip)
          const x1 = x0 * cD - y0 * sD;
          const y1 = x0 * sD + y0 * cD;
          // Sweep around Y
          const lx = px + x1 * cS + z0 * sS;
          const ly = py + y1;
          const lz = pz - x1 * sS + z0 * cS;

          dynPos[dst] = c.x + lx * cosH + lz * sinH;
          dynPos[dst + 1] = c.y + ly;
          dynPos[dst + 2] = c.z - lx * sinH + lz * cosH;

          const nx0 = srcN[j], ny0 = srcN[j + 1], nz0 = srcN[j + 2];
          const nx1 = nx0 * cD - ny0 * sD;
          const ny1 = nx0 * sD + ny0 * cD;
          const lnx = nx1 * cS + nz0 * sS;
          const lnz = -nx1 * sS + nz0 * cS;
          dynNrm[dst] = lnx * cosH + lnz * sinH;
          dynNrm[dst + 1] = ny1;
          dynNrm[dst + 2] = -lnx * sinH + lnz * cosH;
          dst += 3;
        }
      } else {
        // Double-bladed kayak paddle alternating left/right dip & yaw stroke
        const ang = seconds * c.strokeFreq + c.strokePhase;
        const roll = Math.sin(ang) * 0.48;
        const yaw = Math.cos(ang) * 0.28;
        const cR = Math.cos(roll), sR = Math.sin(roll);
        const cY = Math.cos(yaw), sY = Math.sin(yaw);
        const px = part.pivotX, py = part.pivotY, pz = part.pivotZ;

        for (let i = 0; i < count; i++) {
          const j = i * 3;
          const x0 = srcP[j], y0 = srcP[j + 1], z0 = srcP[j + 2];
          const x1 = x0 * cR - y0 * sR;
          const y1 = x0 * sR + y0 * cR;
          const lx = px + x1 * cY + z0 * sY;
          const ly = py + y1;
          const lz = pz - x1 * sY + z0 * cY;

          dynPos[dst] = c.x + lx * cosH + lz * sinH;
          dynPos[dst + 1] = c.y + ly;
          dynPos[dst + 2] = c.z - lx * sinH + lz * cosH;

          const nx0 = srcN[j], ny0 = srcN[j + 1], nz0 = srcN[j + 2];
          const nx1 = nx0 * cR - ny0 * sR;
          const ny1 = nx0 * sR + ny0 * cR;
          const lnx = nx1 * cY + nz0 * sY;
          const lnz = -nx1 * sY + nz0 * cY;
          dynNrm[dst] = lnx * cosH + lnz * sinH;
          dynNrm[dst + 1] = ny1;
          dynNrm[dst + 2] = -lnx * sinH + lnz * cosH;
          dst += 3;
        }
      }
    }
    posAttr.needsUpdate = true;
    nrmAttr.needsUpdate = true;

    // Update translucent V-wake chevrons trailing behind each craft
    for (let i = 0; i < crafts.length; i++) {
      const c = crafts[i];
      const isShell = c.kind === 'shell';
      const pulse = 1.0 + Math.sin(seconds * c.strokeFreq + c.strokePhase) * 0.14;
      const bowZ = isShell ? 6.8 : 1.7;
      const tailZ = (isShell ? -15.5 : -5.8) * pulse;
      const spreadX = (isShell ? 3.8 : 1.75) * pulse;
      const thick = isShell ? 0.65 : 0.34;
      const cosH = Math.cos(c.heading);
      const sinH = Math.sin(c.heading);

      const writePt = (idx, lx, lz) => {
        const wx = c.x + lx * cosH + lz * sinH;
        const wz = c.z - lx * sinH + lz * cosH;
        const wy = baseGround(wx, wz) + 0.35;
        wakePos[idx] = wx;
        wakePos[idx + 1] = wy;
        wakePos[idx + 2] = wz;
      };

      const base = i * 36;
      // Right wake arm (2 tris)
      writePt(base + 0, 0.22, bowZ);
      writePt(base + 3, 0.22 + thick * 0.4, bowZ - 0.8);
      writePt(base + 6, spreadX, tailZ);
      writePt(base + 9, 0.22 + thick * 0.4, bowZ - 0.8);
      writePt(base + 12, spreadX + thick, tailZ + 0.6);
      writePt(base + 15, spreadX, tailZ);
      // Left wake arm (2 tris)
      writePt(base + 18, -0.22, bowZ);
      writePt(base + 21, -spreadX, tailZ);
      writePt(base + 24, -0.22 - thick * 0.4, bowZ - 0.8);
      writePt(base + 27, -0.22 - thick * 0.4, bowZ - 0.8);
      writePt(base + 30, -spreadX, tailZ);
      writePt(base + 33, -spreadX - thick, tailZ + 0.6);
    }
    wakePosAttr.needsUpdate = true;
    wakeMat.opacity = 0.44 - T.MathUtils.smoothstep(evening, 0.2, 0.8) * 0.20;
  }

  return { craftMesh, wakeMesh, craftGeo, wakeGeo, wakeMat, updateCraft };
}

// ============================================================================
// 4. RIPARIAN STONE RIPRAP, FLOODWALL COPING & WABASH HERITAGE TRAIL POSTS (1 draw call)
// ============================================================================
function buildRiparianDetails(mainRiverRing, world, material) {
  const m = makeBatch();
  const ground = world.ground;
  const rockCols = [P.riprapA, P.riprapB, P.riprapC, P.stoneDark];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const baseG = world.baseGround || world.ground;
  const nearAnyBridge = (x, z, pad = 8.5) => {
    for (let i = 0; i < ALL_EAST_BRIDGE_SPANS.length; i++) {
      if (projectOntoSpan(ALL_EAST_BRIDGE_SPANS[i], x, z, pad, pad)) return true;
    }
    return false;
  };

  // West bank muddy clay/silt/gravel shoreline + weathered limestone riprap boulders & Tapawingo floodwall coping (z = 780 .. 960)
  let prevWX = null, prevWZ = null;
  for (let z = 780; z <= 960; z += 5.5) {
    const span = riverXSpanAtZ(mainRiverRing, z);
    if (!span) continue;
    const xBank = span[0];
    // Skip right under Myers Bridge west abutment (~z=930..960)
    const nearMyers = Math.abs(z - 942) < 16 || nearAnyBridge(xBank - 1.5, z, 9.0);
    if (!nearMyers) {
      // Sloped muddy clay-silt & wet river-gravel shoreline shelf right at the waterline
      const mudX = xBank - 1.2;
      const mudY = wabashWaterY(z) + 0.12;
      m.box(3.8, 0.55, 6.2, mudX, mudY - 0.12, z, z % 11 < 5.5 ? P.mudBank : P.siltBank, 4, -0.40, 0, -0.14);
      if (rand() > 0.35) {
        const gx = xBank - 2.6 + (rand() - 0.5) * 1.4;
        if (!nearAnyBridge(gx, z, 8.5)) {
          m.box(2.4, 0.28, 4.4, gx, Math.min(baseG(gx, z), wabashWaterY(z) + 0.85) + 0.04, z + 0.8, P.gravelBank, 4, -0.42);
        }
      }

      // 2 staggered rows of angular limestone riprap boulders along the waterline slope
      for (let row = 0; row < 2; row++) {
        const bx = xBank - 1.4 - row * 2.2 + (rand() - 0.5) * 1.1;
        const bz = z + (rand() - 0.5) * 2.4;
        if (nearAnyBridge(bx, bz, 8.5)) continue;
        const by = Math.min(baseG(bx, bz), wabashWaterY(bz) + 1.4 + row * 0.9);
        const r = 0.65 + rand() * 0.55;
        m.rock(
          r,
          1.15 + rand() * 0.45,
          0.58 + rand() * 0.28,
          1.05 + rand() * 0.45,
          bx,
          by + r * 0.18,
          bz,
          rockCols[Math.floor(rand() * rockCols.length)],
          rand() * Math.PI,
          (rand() - 0.5) * 0.4
        );
      }
    }

    // Stepped limestone floodwall coping cap along Tapawingo shoreline (z = 830..926)
    if (!nearMyers && z >= 830 && z <= 926) {
      const cx = xBank - 6.8;
      if (prevWX !== null) {
        const dx = cx - prevWX, dz = z - prevWZ;
        const segL = Math.hypot(dx, dz) + 0.12;
        const segYaw = Math.atan2(-dz, dx);
        const mx = (cx + prevWX) * 0.5, mz = (z + prevWZ) * 0.5;
        const my = baseG(mx, mz);
        m.box(segL, 0.85, 0.95, mx, my + 0.22, mz, P.concrete, 4, segYaw);
        m.box(segL + 0.06, 0.22, 1.16, mx, my + 0.72, mz, P.limestone, 3, segYaw);
      }
      prevWX = cx;
      prevWZ = z;
    } else {
      prevWX = null;
    }
  }

  // East bank muddy clay/gravel shoreline + weathered limestone riprap boulders & Riehle Plaza retaining ledge (z = 970 .. 1080)
  // Strictly clears ALL bridge decks (Myers, Columbia, South) and grounds waterline mud/riprap at river water level!
  let prevEX = null, prevEZ = null;
  for (let z = 970; z <= 1080; z += 5.5) {
    const span = riverXSpanAtZ(mainRiverRing, z);
    if (!span) continue;
    const xBank = span[1];
    const nearMyersEast = Math.abs(z - 1037) < 16 || nearAnyBridge(xBank + 1.5, z, 9.0);
    if (!nearMyersEast) {
      const mudX = xBank + 1.2;
      const mudY = wabashWaterY(z) + 0.12;
      m.box(3.8, 0.55, 6.2, mudX, mudY - 0.12, z, z % 11 < 5.5 ? P.mudBank : P.siltBank, 4, -0.40, 0, 0.14);

      for (let row = 0; row < 2; row++) {
        const bx = xBank + 1.5 + row * 2.3 + (rand() - 0.5) * 1.1;
        const bz = z + (rand() - 0.5) * 2.4;
        if (nearAnyBridge(bx, bz, 8.5)) continue;
        const by = Math.min(baseG(bx, bz), wabashWaterY(bz) + 1.4 + row * 0.9);
        const r = 0.68 + rand() * 0.58;
        m.rock(
          r,
          1.15 + rand() * 0.45,
          0.56 + rand() * 0.30,
          1.05 + rand() * 0.45,
          bx,
          by + r * 0.18,
          bz,
          rockCols[Math.floor(rand() * rockCols.length)],
          rand() * Math.PI,
          (rand() - 0.5) * 0.4
        );
      }
    }

    // East-bank Riehle Plaza limestone retaining coping below Lafayette side (z = 995..1068, clear of Myers bridge)
    if (!nearMyersEast && z >= 995 && z <= 1068) {
      const cx = xBank + 7.2;
      if (!nearAnyBridge(cx, z, 9.0) && prevEX !== null) {
        const dx = cx - prevEX, dz = z - prevEZ;
        const segL = Math.hypot(dx, dz) + 0.12;
        const segYaw = Math.atan2(-dz, dx);
        const mx = (cx + prevEX) * 0.5, mz = (z + prevEZ) * 0.5;
        const my = baseG(mx, mz);
        m.box(segL, 0.95, 0.92, mx, my + 0.25, mz, P.stoneDark, 3, segYaw);
        m.box(segL + 0.06, 0.24, 1.14, mx, my + 0.80, mz, P.stoneLight, 3, segYaw);
      }
      prevEX = cx;
      prevEZ = z;
    } else {
      prevEX = null;
    }
  }

  // Snagged weathered driftwood logs resting half-submerged along the muddy Wabash riverbanks
  const driftwoodSpots = [
    { z: 815, side: 0, len: 5.8, r: 0.26, yaw: 0.52 },
    { z: 892, side: 0, len: 6.4, r: 0.30, yaw: -0.36 },
    { z: 985, side: 1, len: 5.2, r: 0.24, yaw: 0.64 },
    { z: 1052, side: 1, len: 6.1, r: 0.28, yaw: -0.48 },
  ];
  for (const log of driftwoodSpots) {
    const span = riverXSpanAtZ(mainRiverRing, log.z);
    if (!span) continue;
    const lx = log.side === 0 ? span[0] + 0.4 : span[1] - 0.4;
    if (nearAnyBridge(lx, log.z, 9.0)) continue;
    const ly = wabashWaterY(log.z) + log.r * 0.55;
    // Main sun-bleached driftwood trunk
    m.cyl(log.r * 0.68, log.r * 1.15, log.len, 6, lx, ly, log.z, P.driftwood, 0, log.yaw, Math.PI * 0.48);
    // Two jagged broken branch stubs sticking out at angles
    m.cyl(0.06, log.r * 0.55, log.len * 0.34, 5, lx + Math.cos(log.yaw) * 0.8, ly + 0.38, log.z + Math.sin(log.yaw) * 0.8, P.driftwoodDark, 0, log.yaw + 0.7, Math.PI * 0.32);
    m.cyl(0.05, log.r * 0.42, log.len * 0.26, 5, lx - Math.cos(log.yaw) * 1.1, ly + 0.28, log.z - Math.sin(log.yaw) * 1.1, P.driftwood, 0, log.yaw - 0.6, Math.PI * 0.36);
  }

  // Wabash Heritage Trail distance-marker posts along west bank trail (z = 540 .. 960, ~52m spacing)
  for (let z = 540; z <= 960; z += 52) {
    // Keep clear of Purdue Crew concrete launch apron (z~596..631)
    if (z > 590 && z < 640) continue;
    const span = riverXSpanAtZ(mainRiverRing, z);
    if (!span) continue;
    const px = span[0] - 11.5;
    const py = ground(px, z);
    // Stone base collar
    m.cyl(0.24, 0.30, 0.28, 6, px, py + 0.12, z, P.limestone, 3);
    // Cedar 4x4 Heritage Trail milepost
    m.box(0.18, 1.38, 0.18, px, py + 0.72, z, P.cedar, 0, 0.32);
    // Chamfered cap
    m.box(0.22, 0.08, 0.22, px, py + 1.44, z, P.cedarDark, 0, 0.32);
    // Reflective Wabash Heritage Trail green & Purdue Gold distance bands
    m.box(0.20, 0.16, 0.20, px, py + 1.16, z, P.trailGreen, 0, 0.32);
    m.box(0.20, 0.08, 0.20, px, py + 0.98, z, P.goldBright, 3, 0.32);
  }

  return m.build(material, 'Wabash Riparian Riprap and Heritage Trail Posts');
}

// ============================================================================
// ENTRY POINT: buildWabashRiver(scene, world, material)
// ============================================================================
export function buildWabashRiver(scene, world, material) {
  const group = new T.Group();
  group.name = 'Wabash River Living Water';

  const eastWaterRings = [];
  let mainRiverRing = null;
  let mainRiverCount = 0;

  for (const entry of world.areas || []) {
    const type = Array.isArray(entry) ? entry[0] : entry?.type;
    const ring = Array.isArray(entry) ? entry[1] : entry?.ring;
    if (type !== 'water' || !ring || ring.length < 3) continue;
    const b = ringBounds(ring);
    if (b.maxX < 900) continue;
    const isMain = (b.maxZ - b.minZ) > 600;
    eastWaterRings.push({ ring, bounds: b, isPond: !isMain });
    if (isMain || ring.length > mainRiverCount) {
      if (isMain || !mainRiverRing) {
        mainRiverRing = ring;
        mainRiverCount = ring.length;
      }
    }
  }

  const surface = buildWaterSurface(eastWaterRings, world);
  if (surface) group.add(surface.mesh);

  const baseGround = world.baseGround || world.ground;
  let craftSystem = null;
  let riparianMesh = null;

  if (mainRiverRing) {
    const paths = buildRiverPaths(mainRiverRing, baseGround);
    craftSystem = buildDynamicCraft(material, paths, baseGround);
    group.add(craftSystem.craftMesh);
    group.add(craftSystem.wakeMesh);

    riparianMesh = buildRiparianDetails(mainRiverRing, world, material);
    if (riparianMesh) group.add(riparianMesh);
  }

  scene.add(group);

  let seconds = 0;
  let initialized = false;
  let lastWallMs = typeof performance !== 'undefined' ? performance.now() : 0;

  // Defensive signature: supports (dt, camera, tier), (dt, time, camera, tier), or (camera, tier)
  function update(arg0, arg1, arg2, arg3) {
    let dt = 0;
    let camera = null;
    let tier = 1;

    if (typeof arg0 === 'number') {
      dt = arg0;
      if (typeof arg1 === 'number') {
        camera = arg2 || null;
        tier = arg3 ?? 1;
      } else {
        camera = arg1 || null;
        tier = arg2 ?? 1;
      }
    } else {
      camera = arg0 || null;
      tier = arg1 ?? 1;
      const now = typeof performance !== 'undefined' ? performance.now() : lastWallMs + 16.67;
      dt = Math.min(0.05, Math.max(0, (now - lastWallMs) * 0.001));
      lastWallMs = now;
    }

    // Strict distance culling: 0 draw calls across all of core campus, Spawn, PMU, 210 W Wood St, KLAF
    if (camera && camera.position) {
      const cx = camera.position.x;
      const maxRange = tier === 0 ? 780 : 920;
      const visible = cx >= 650 && Math.abs(cx - 1370) <= maxRange;
      group.visible = visible;
      if (!visible) return;
    }

    const step = Math.min(0.1, Math.max(0, dt || 0));
    seconds += step;
    if (surface) surface.uniforms.uTime.value = seconds;
    if (craftSystem && (!initialized || step > 0)) {
      initialized = true;
      craftSystem.updateCraft(seconds, world.evening?.value ?? 0.2);
    }
  }

  // Prime initial boat transforms once so bounding volumes & first visible frame are exact
  if (craftSystem) {
    craftSystem.updateCraft(0, world.evening?.value ?? 0.2);
    initialized = true;
  }

  update.dispose = () => {
    if (surface) {
      surface.geo.dispose();
      surface.mat.dispose();
    }
    if (craftSystem) {
      craftSystem.craftGeo.dispose();
      craftSystem.wakeGeo.dispose();
      craftSystem.wakeMat.dispose();
    }
    if (riparianMesh) riparianMesh.geometry.dispose();
    scene.remove(group);
  };

  return update;
}
