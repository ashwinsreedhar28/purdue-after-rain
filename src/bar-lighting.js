import * as T from 'three';
import { BAR_DISTRICT_CENTER, isBarNightHour } from './bar-crowds.js';

// Nighttime bar-atmosphere lighting for Chauncey Village (306–329 W State St):
// - Brothers Bar & Grill (306 W State St) & Where Else? Bar (308 W State St):
//   Dusky, low-key late-night club vibes — deep velvet violet, sultry crimson-magenta,
//   smoky plum, midnight indigo, and dim lounge-amber behind dark-tinted windows, with
//   soft bass-breathing pulses, intimate hazy doorway light spills, muted wet-sidewalk
//   reflections, and restrained blade-sign halos (zero harsh white strobe washout).
// - Harry's Chocolate Shop (329 W State St, est. 1919):
//   Timeless classic dive-bar lighting — steady warm honey-amber incandescent tavern
//   windows (State St & Pierce St 1st/2nd floors), cozy corner-vestibule & awning
//   downlight spill over the Harry's line, and subtle vintage amber/blue neon beer-sign
//   hum (zero strobes, zero club colors).
//
// Performance & stability:
// - Strictly night-gated (19:30..03:30) and <125m distance-culled around (433, 513):
//   +0 tris / +0 draw calls during daytime and at Engineering Fountain / Bell Tower / WALC.
// - 2 draw calls total when active at night (~160 tris combined), 0 textures, 0 per-frame
//   JS allocations, clean dispose(), and automatic WebGL context-loss recovery.

function barNightIntensity(hour) {
  if (!isBarNightHour(hour)) return 0;
  // Smooth ramp-in 19:30 -> 20:10, full intensity 20:10 -> 03:00, smooth fade-out 03:00 -> 03:30
  if (hour >= 19.5 && hour < 20.17) return T.MathUtils.smoothstep(hour, 19.5, 20.17);
  if (hour >= 3.0 && hour < 3.5) return 1 - T.MathUtils.smoothstep(hour, 3.0, 3.5);
  return 1;
}

function makeLightBuffer() {
  const pos = [];
  const uv = [];
  const meta = []; // vec4(kind, barOrTint, phase, extra)
  const pivot = []; // vec3 pivot point for GPU beam sweeping

  function pushQuad(p0, p1, p2, p3, kind, barOrTint, phase, extra, piv) {
    const px = piv ? piv[0] : (p0[0] + p2[0]) * 0.5;
    const py = piv ? piv[1] : (p0[1] + p2[1]) * 0.5;
    const pz = piv ? piv[2] : (p0[2] + p2[2]) * 0.5;
    const verts = [
      [p0, 0, 0], [p1, 1, 0], [p2, 1, 1],
      [p0, 0, 0], [p2, 1, 1], [p3, 0, 1],
    ];
    for (let i = 0; i < 6; i++) {
      const [p, u, v] = verts[i];
      pos.push(p[0], p[1], p[2]);
      uv.push(u, v);
      meta.push(kind, barOrTint, phase, extra);
      pivot.push(px, py, pz);
    }
  }

  // Oriented vertical/tilted quad in a wall frame (same convention as state.js wall())
  function wallQuad(origin, yaw, u, v, d, w, h, kind, barOrTint, phase, extra = 0, pitch = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const toW = (lu, lv, ld) => {
      // Pitch tilts local +Y toward local +Z (outward from wall)
      const rv = lv * cp - ld * sp;
      const rd = lv * sp + ld * cp;
      const du = u + lu;
      const dd = d + rd;
      return [
        origin[0] + cy * du + sy * dd,
        origin[1] + v + rv,
        origin[2] - sy * du + cy * dd,
      ];
    };
    const hw = w * 0.5, hh = h * 0.5;
    const p0 = toW(-hw, -hh, 0);
    const p1 = toW(hw, -hh, 0);
    const p2 = toW(hw, hh, 0);
    const p3 = toW(-hw, hh, 0);
    pushQuad(p0, p1, p2, p3, kind, barOrTint, phase, extra, toW(0, hh, 0));
  }

  // Intimate hazy doorway/bar-window light shaft projected gently onto the sidewalk
  function beamCone(origin, yaw, u, vTop, dTop, wTop, wBot, dropY, reachOut, kind, barOrTint, phase, sweepAmp = 0.24) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const toW = (lu, lv, ld) => [
      origin[0] + cy * (u + lu) + sy * ld,
      origin[1] + lv,
      origin[2] - sy * (u + lu) + cy * ld,
    ];
    const piv = toW(0, vTop, dTop);
    const vBot = vTop - dropY;
    const dBot = dTop + reachOut;
    // Front-facing flared trapezoid quad
    pushQuad(
      toW(-wBot * 0.5, vBot, dBot),
      toW(wBot * 0.5, vBot, dBot),
      toW(wTop * 0.5, vTop, dTop),
      toW(-wTop * 0.5, vTop, dTop),
      kind, barOrTint, phase, sweepAmp, piv
    );
    // Crossed perpendicular vane so the hazy spill reads softly from side angles too
    pushQuad(
      toW(0, vBot, dBot - wBot * 0.30),
      toW(0, vBot, dBot + wBot * 0.30),
      toW(0, vTop, dTop + wTop * 0.22),
      toW(0, vTop, dTop - wTop * 0.22),
      kind, barOrTint, phase, sweepAmp, piv
    );
  }

  // Ground-hugging horizontal light pool laid cleanly above concrete sidewalks (world.ground + 0.322)
  function groundPool(world, cx, cz, yaw, rx, rz, kind, barOrTint, phase, extra = 0) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const pt = (lu, ld) => {
      const x = cx + cy * lu + sy * ld;
      const z = cz - sy * lu + cy * ld;
      return [x, world.ground(x, z) + 0.322, z];
    };
    pushQuad(
      pt(-rx, -rz),
      pt(rx, -rz),
      pt(rx, rz),
      pt(-rx, rz),
      kind, barOrTint, phase, extra,
      [cx, world.ground(cx, cz) + 0.322, cz]
    );
  }

  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute('aMeta', new T.Float32BufferAttribute(meta, 4));
    geo.setAttribute('aPivot', new T.Float32BufferAttribute(pivot, 3));
    geo.computeBoundingSphere();
    return geo;
  }

  return { wallQuad, beamCone, groundPool, finish };
}

function createClubMaterial(uTime, uIntensity, uReduced) {
  return new T.ShaderMaterial({
    uniforms: {
      uTime,
      uIntensity,
      uReduced,
    },
    vertexShader: /* glsl */`
      attribute vec4 aMeta;
      attribute vec3 aPivot;
      varying vec2 vUv;
      varying vec4 vMeta;
      uniform float uTime;
      uniform float uReduced;

      void main() {
        vUv = uv;
        vMeta = aMeta;
        vec3 p = position;

        // Kind 1: Slow, hypnotic hazy club light drift around the doorway/window pivot
        if (aMeta.x > 0.5 && aMeta.x < 1.5) {
          float speed = aMeta.y < 0.5 ? 0.92 : 1.12;
          float amp = aMeta.w * mix(1.0, 0.20, uReduced);
          float swing = sin(uTime * speed + aMeta.z * 6.28318) * amp
                      + sin(uTime * (speed * 0.53) - aMeta.z * 3.7) * (amp * 0.42);
          float flex = 1.0 - uv.y;
          vec3 rel = p - aPivot;
          float cs = cos(swing * flex);
          float sn = sin(swing * flex);
          p.x = aPivot.x + rel.x * cs - rel.z * sn;
          p.z = aPivot.z + rel.x * sn + rel.z * cs;
        }

        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      varying vec4 vMeta;
      uniform float uTime;
      uniform float uIntensity;
      uniform float uReduced;

      vec3 clubPalette(float t) {
        // Dusky late-night lounge/club palette: rich velvet violet, sultry crimson-magenta,
        // midnight indigo, smoky plum-orchid, and dim lounge amber (no harsh cyan/lime/white).
        vec3 c0 = vec3(0.52, 0.12, 0.88); // Deep Velvet Violet
        vec3 c1 = vec3(0.86, 0.10, 0.42); // Sultry Crimson-Magenta
        vec3 c2 = vec3(0.14, 0.34, 0.84); // Midnight Indigo-Blue
        vec3 c3 = vec3(0.72, 0.16, 0.78); // Smoky Plum-Orchid
        vec3 c4 = vec3(0.78, 0.30, 0.10); // Dim Lounge Amber
        float f = fract(t) * 5.0;
        if (f < 1.0) return mix(c0, c1, smoothstep(0.0, 1.0, f));
        if (f < 2.0) return mix(c1, c2, smoothstep(0.0, 1.0, f - 1.0));
        if (f < 3.0) return mix(c2, c3, smoothstep(0.0, 1.0, f - 2.0));
        if (f < 4.0) return mix(c3, c4, smoothstep(0.0, 1.0, f - 3.0));
        return mix(c4, c0, smoothstep(0.0, 1.0, f - 4.0));
      }

      void main() {
        float kind = vMeta.x;
        float barId = vMeta.y; // 0.0 = Brothers, 1.0 = Where Else
        float phase = vMeta.z;
        float dimScale = vMeta.w > 0.01 ? vMeta.w : 1.0;

        // Distinct low-key BPM per venue so Brothers & Where Else breathe independently
        float bpm = barId < 0.5 ? 116.0 : 120.0;
        float beat = uTime * (bpm / 60.0) + barId * 1.37;
        float beatFrac = fract(beat);
        float bassPump = pow(max(0.0, 1.0 - beatFrac * 2.2), 2.6);

        // Subtle smoky beat shimmer instead of harsh white strobes (never blows to white)
        float barPos = mod(beat, 16.0);
        float inAccent = smoothstep(12.0, 13.0, barPos) * (1.0 - smoothstep(14.8, 15.6, barPos));
        float pulseTick = 0.5 + 0.5 * sin(uTime * (barId < 0.5 ? 7.2 : 6.4) + phase * 5.0);
        float kickSoft = pow(max(0.0, 1.0 - fract(beat * 0.5) * 3.8), 2.8);
        float shimmer = (inAccent * pow(pulseTick, 3.0) * 0.55 + kickSoft * 0.35) * (1.0 - uReduced);

        float colorRate = mix(0.065, 0.02, uReduced);
        vec3 colA = clubPalette(uTime * colorRate + phase * 0.47 + barId * 0.33);
        vec3 colB = clubPalette(uTime * colorRate + phase * 0.47 + barId * 0.33 + 0.36);
        vec3 duskyAccent = barId < 0.5 ? vec3(0.72, 0.34, 0.48) : vec3(0.56, 0.36, 0.78);

        vec3 rgb = colA;
        float alpha = 0.0;

        if (kind < 0.5) {
          // Kind 0: Smoked club window & glass-door interior glow + slow hazy sweep behind glass
          vec2 e = smoothstep(0.0, 0.09, vUv) * smoothstep(0.0, 0.09, 1.0 - vUv);
          float frame = e.x * e.y;
          float sweep1 = sin((vUv.x - 0.5) * 3.4 + sin(uTime * 1.15 + phase * 5.0) * 1.5 + vUv.y * 1.7);
          float sweep2 = sin((vUv.x - 0.5) * 4.0 - cos(uTime * 0.95 + phase * 3.1) * 1.6 - vUv.y * 2.0);
          float beamBand = smoothstep(0.48, 0.98, sweep1) * 0.62 + smoothstep(0.54, 0.99, sweep2) * 0.48;
          // Darker upper ceiling inside club, richer moody wash near lower/mid lounge
          float grad = 0.54 + 0.46 * (1.0 - vUv.y * 0.58);
          rgb = mix(colA, colB, clamp(beamBand * 0.72, 0.0, 1.0));
          rgb = mix(rgb, duskyAccent, clamp(shimmer * 0.26, 0.0, 0.30));
          alpha = frame * grad * dimScale * (0.34 + bassPump * 0.14 + beamBand * 0.22 + shimmer * 0.12);
        } else if (kind < 1.5) {
          // Kind 1: Intimate smoky doorway/window light shaft spilling softly onto sidewalk
          float radial = 1.0 - abs(vUv.x * 2.0 - 1.0);
          float core = pow(max(0.0, radial), 2.0);
          float innerCore = pow(max(0.0, radial), 5.2);
          float along = smoothstep(0.0, 0.20, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
          float topFade = smoothstep(1.0, 0.80, vUv.y);
          rgb = mix(colA, duskyAccent, clamp(innerCore * 0.30 + shimmer * 0.22, 0.0, 0.40));
          alpha = (core * 0.17 + innerCore * 0.09) * along * (0.52 + 0.48 * topFade)
                * (0.76 + bassPump * 0.22 + shimmer * 0.18);
        } else if (kind < 2.5) {
          // Kind 2: Muted dusky club reflection pool on wet State St sidewalk
          vec2 d = vUv * 2.0 - 1.0;
          float r2 = dot(d, d);
          float pool = exp(-r2 * 2.75) * smoothstep(1.0, 0.24, sqrt(r2));
          float swirl = 0.5 + 0.5 * sin(d.x * 2.4 + uTime * 1.05 + phase * 4.0);
          rgb = mix(colA, colB, swirl);
          rgb = mix(rgb, duskyAccent, clamp(shimmer * 0.22, 0.0, 0.26));
          alpha = pool * (0.24 + bassPump * 0.09 + shimmer * 0.08);
        } else {
          // Kind 3: Restrained dusky neon aura around projecting club blade signs
          vec2 d = vUv * 2.0 - 1.0;
          float halo = exp(-dot(d, d) * 3.3) * smoothstep(1.0, 0.16, length(d));
          rgb = mix(colA, duskyAccent, clamp(shimmer * 0.18, 0.0, 0.22));
          alpha = halo * (0.22 + bassPump * 0.07 + shimmer * 0.06);
        }

        alpha *= uIntensity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(rgb * alpha, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  });
}

function createDiveBarMaterial(uTime, uIntensity) {
  return new T.ShaderMaterial({
    uniforms: {
      uTime,
      uIntensity,
    },
    vertexShader: /* glsl */`
      attribute vec4 aMeta;
      varying vec2 vUv;
      varying vec4 vMeta;
      void main() {
        vUv = uv;
        vMeta = aMeta;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      varying vec4 vMeta;
      uniform float uTime;
      uniform float uIntensity;

      void main() {
        float kind = vMeta.x;
        float tintId = vMeta.y; // 0 = honey tungsten, 1 = deep tavern amber, 2 = classic dive blue neon
        float phase = vMeta.z;

        // Ultra-gentle, steady classic dive-bar filament warmth (ZERO strobes!)
        float hum = 0.96 + 0.04 * sin(uTime * 1.45 + phase * 6.28318);
        vec3 warmTungsten = vec3(1.00, 0.69, 0.28);
        vec3 deepAmber    = vec3(0.96, 0.56, 0.18);
        vec3 diveBlueNeon = vec3(0.24, 0.74, 1.00);
        vec3 rgb = tintId > 1.5 ? diveBlueNeon : (tintId > 0.5 ? deepAmber : warmTungsten);

        float alpha = 0.0;
        if (kind < 0.5) {
          // Kind 0: Cozy warm amber incandescent tavern window glow
          vec2 e = smoothstep(0.0, 0.10, vUv) * smoothstep(0.0, 0.10, 1.0 - vUv);
          float vignette = 0.72 + 0.28 * (1.0 - length(vUv - vec2(0.5, 0.44)) * 0.85);
          alpha = e.x * e.y * vignette * 0.34 * hum;
        } else if (kind < 1.5) {
          // Kind 1: Soft warm corner-vestibule / awning / sidewalk incandescent spill pool
          vec2 d = vUv * 2.0 - 1.0;
          float r2 = dot(d, d);
          float pool = exp(-r2 * 2.65) * smoothstep(1.0, 0.20, sqrt(r2));
          alpha = pool * 0.28 * hum;
        } else {
          // Kind 2: Classic dive-bar neon beer-sign halo (steady vintage glow)
          vec2 d = vUv * 2.0 - 1.0;
          float halo = exp(-dot(d, d) * 3.4) * smoothstep(1.0, 0.15, length(d));
          float neonHum = 0.93 + 0.07 * sin(uTime * 3.1 + phase * 11.0);
          alpha = halo * 0.46 * neonHum;
        }

        alpha *= uIntensity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(rgb * alpha, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  });
}

export function createBarLighting(scene, world) {
  const harrys = world.buildings.find(b => b.id === 116427236);
  const whereB = world.buildings.find(b => b.id === 116427249);
  const hy = harrys ? harrys.y : world.ground(401, 520);
  const wy = whereB ? whereB.y : world.ground(452.75, 502.1);

  const reduced = typeof matchMedia === 'function'
    && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const uTime = { value: 0 };
  const uIntensity = { value: 0 };
  const uReduced = { value: reduced ? 1 : 0 };

  const group = new T.Group();
  group.name = "Chauncey bar lighting (Brothers & Where Else dusky club + Harry's dive)";
  group.visible = false;
  scene.add(group);

  // =========================================================================
  // 1. DUSKY CLUB ATMOSPHERE: BROTHERS BAR & GRILL (306) + WHERE ELSE? (308)
  // =========================================================================
  const club = makeLightBuffer();

  // --- Shared 116427249 wall frame (306–308 W State St): West half = Where Else?, East half = Brothers ---
  const barOrigin = [452.75, wy, 502.10];
  const barYaw = -0.0221;
  const bU = 4.48;
  const wU = -4.48;

  // --- Brothers Bar & Grill (306 W State St, 116427249 east half u = +0.24..+8.72, 2 stories) ---
  // 1st-floor smoked glass doors & 4-pane bar window dusky club washes
  club.wallQuad(barOrigin, barYaw, bU - 2.30, 1.44, 0.27, 1.98, 2.18, 0, 0, 0.12, 1.00);
  club.wallQuad(barOrigin, barYaw, bU - 2.30, 2.66, 0.27, 1.98, 0.36, 0, 0, 0.37, 0.90);
  club.wallQuad(barOrigin, barYaw, bU + 1.48, 1.92, 0.27, 4.30, 1.94, 0, 0, 0.61, 0.96);
  // 2nd-floor Brothers 3 tall windows (dimmer upstairs lounge haze, no giant searchlights)
  club.wallQuad(barOrigin, barYaw, bU - 2.58, 5.52, 0.27, 1.58, 1.66, 0, 0, 0.84, 0.80);
  club.wallQuad(barOrigin, barYaw, bU,        5.52, 0.27, 1.58, 1.66, 0, 0, 0.29, 0.80);
  club.wallQuad(barOrigin, barYaw, bU + 2.58, 5.52, 0.27, 1.58, 1.66, 0, 0, 0.63, 0.80);

  // Intimate hazy doorway & bar-window light spills onto immediate sidewalk (no street-wide floodlights)
  club.beamCone(barOrigin, barYaw, bU - 2.30, 2.50, 0.35, 0.44, 1.80, 2.45, 2.70, 1, 0, 0.08, 0.24);
  club.beamCone(barOrigin, barYaw, bU + 1.45, 2.48, 0.35, 0.48, 1.90, 2.42, 2.55, 1, 0, 0.56, 0.26);

  // Restrained dusky halo around Brothers' east 2nd-floor projecting blade sign
  club.wallQuad(barOrigin, barYaw, 8.15, 5.45, 1.18, 1.65, 2.70, 3, 0, 0.52);

  // Subtle dusky sidewalk sheen pools directly outside Brothers (x: 454..460, z: 504..507)
  club.groundPool(world, 455.3, 505.0, barYaw, 2.75, 2.00, 2, 0, 0.15);
  club.groundPool(world, 459.0, 505.1, barYaw, 2.85, 2.05, 2, 0, 0.64);

  // --- Where Else? Bar (308 W State St, 116427249 west half u = -8.72..-0.24, 2 stories) ---
  // 1st-floor Where Else smoked club double doors & flanking windows
  club.wallQuad(barOrigin, barYaw, wU - 2.70, 1.84, 0.27, 2.30, 1.86, 0, 1, 0.19, 0.96);
  club.wallQuad(barOrigin, barYaw, wU,        1.48, 0.27, 2.00, 2.24, 0, 1, 0.43, 1.00);
  club.wallQuad(barOrigin, barYaw, wU + 2.70, 1.84, 0.27, 2.30, 1.86, 0, 1, 0.72, 0.96);
  // 2nd-floor Where Else 3 tall upstairs club lounge windows (dim smoky upstairs glow)
  club.wallQuad(barOrigin, barYaw, wU - 2.72, 5.42, 0.27, 1.74, 1.76, 0, 1, 0.55, 0.82);
  club.wallQuad(barOrigin, barYaw, wU,        5.42, 0.27, 1.74, 1.76, 0, 1, 0.91, 0.82);
  club.wallQuad(barOrigin, barYaw, wU + 2.72, 5.42, 0.27, 1.74, 1.76, 0, 1, 0.27, 0.82);

  // Intimate smoky doorway & window spills outside Where Else (slower, lower, duskier)
  club.beamCone(barOrigin, barYaw, wU - 2.50, 2.48, 0.35, 0.42, 1.70, 2.42, 2.55, 1, 1, 0.16, 0.24);
  club.beamCone(barOrigin, barYaw, wU,        2.50, 0.35, 0.46, 1.90, 2.45, 2.85, 1, 1, 0.53, 0.28);
  club.beamCone(barOrigin, barYaw, wU + 2.50, 2.48, 0.35, 0.42, 1.70, 2.42, 2.50, 1, 1, 0.86, 0.22);

  // Restrained dusky halo around Where Else's west/alleyway 2nd-floor projecting blade sign
  club.wallQuad(barOrigin, barYaw, -8.25, 5.20, 1.18, 1.65, 2.65, 3, 1, 0.41);

  // Subtle wet-pavement dusky reflections outside Where Else
  club.groundPool(world, 446.2, 504.9, barYaw, 2.70, 2.00, 2, 1, 0.28);
  club.groundPool(world, 449.6, 504.9, barYaw, 2.70, 2.00, 2, 1, 0.76);

  const clubGeo = club.finish();
  const clubMat = createClubMaterial(uTime, uIntensity, uReduced);
  const clubMesh = new T.Mesh(clubGeo, clubMat);
  clubMesh.name = 'Brothers and Where Else dusky club lighting';
  clubMesh.frustumCulled = false;
  clubMesh.renderOrder = 3;
  group.add(clubMesh);

  // =========================================================================
  // 2. CLASSIC DIVE BAR LIGHTING: HARRY'S CHOCOLATE SHOP (329 W State St)
  // =========================================================================
  const dive = makeLightBuffer();

  const harrysFrontOrigin = [420.0, hy, 521.15];
  const harrysFrontYaw = Math.PI - 0.0345;
  const harrysSideOrigin = [398.25, hy, 530.4];
  const harrysSideYaw = -Math.PI / 2;

  // State St 1st-floor warm honey-amber tavern windows (u = 6..18) + 2nd-floor windows
  for (let i = 0; i < 5; i++) {
    const u = 6 + i * 3;
    dive.wallQuad(harrysFrontOrigin, harrysFrontYaw, u, 1.72, 0.26, 2.52, 2.20, 0, i % 2, 0.14 * i);
    dive.wallQuad(harrysFrontOrigin, harrysFrontYaw, u, 5.75, 0.25, 1.16, 2.34, 0, 1, 0.21 * i + 0.3);
  }
  // State St warm amber neon beer sign halo
  dive.wallQuad(harrysFrontOrigin, harrysFrontYaw, 17.6, 1.92, 0.28, 1.45, 0.78, 2, 0, 0.17);

  // Recessed NW corner vestibule & angled wood corner door — cozy golden dive-bar lantern glow
  dive.wallQuad([399.78, hy, 521.92], -Math.PI * 0.75, 0, 1.72, 0.26, 1.10, 1.75, 0, 0, 0.09);
  dive.groundPool(world, 399.1, 520.9, 0, 2.8, 2.8, 1, 0, 0.05);

  // Warm incandescent awning & sidewalk spill gently illuminating the Harry's Line along W State St
  dive.groundPool(world, 403.0, 519.5, harrysFrontYaw, 4.2, 2.2, 1, 0, 0.26);
  dive.groundPool(world, 409.5, 519.7, harrysFrontYaw, 4.2, 2.2, 1, 1, 0.58);

  // Pierce St west facade (facing Rawls Hall): warm 3-pane display window + classic blue neon beer sign
  dive.wallQuad(harrysSideOrigin, harrysSideYaw, -5.5, 1.64, 0.26, 2.74, 1.72, 0, 0, 0.33);
  dive.wallQuad(harrysSideOrigin, harrysSideYaw, -5.05, 1.78, 0.29, 1.42, 0.84, 2, 2, 0.62); // classic dive blue neon
  // Two small 1st-floor segmental-arch tavern windows
  dive.wallQuad(harrysSideOrigin, harrysSideYaw, -2.45, 1.85, 0.26, 0.96, 1.02, 0, 1, 0.44);
  dive.wallQuad(harrysSideOrigin, harrysSideYaw, -0.95, 1.85, 0.26, 0.96, 1.02, 0, 1, 0.71);
  // All 7 warm incandescent 2nd-floor bar windows facing Rawls Hall
  const secondFloorU = [-8.1, -5.8, -3.1, -1.2, 0.7, 2.6, 8.1];
  for (let i = 0; i < secondFloorU.length; i++) {
    dive.wallQuad(harrysSideOrigin, harrysSideYaw, secondFloorU[i], 5.65, 0.26, 1.24, 2.38, 0, i % 2, 0.13 * i + 0.1);
  }
  // Subtle warm glow around Pierce St upper wall sconces & Pierce St corner sidewalk spill
  dive.wallQuad(harrysSideOrigin, harrysSideYaw, 4.1, 6.72, 0.24, 0.95, 0.95, 2, 0, 0.49);
  dive.wallQuad(harrysSideOrigin, harrysSideYaw, 5.3, 6.72, 0.24, 0.95, 0.95, 2, 0, 0.81);
  dive.groundPool(world, 396.8, 524.5, harrysSideYaw, 3.8, 2.2, 1, 0, 0.41);

  const diveGeo = dive.finish();
  const diveMat = createDiveBarMaterial(uTime, uIntensity);
  const diveMesh = new T.Mesh(diveGeo, diveMat);
  diveMesh.name = "Harry's Chocolate Shop classic dive bar lighting";
  diveMesh.frustumCulled = false;
  diveMesh.renderOrder = 3;
  group.add(diveMesh);

  function update(hour, t, camera) {
    const nearBars = Math.hypot(camera.x - BAR_DISTRICT_CENTER.x, camera.z - BAR_DISTRICT_CENTER.z) < 125;
    const intensity = nearBars ? barNightIntensity(hour) : 0;
    const active = intensity > 0.005;
    group.visible = active;
    if (active) {
      uTime.value = t;
      uIntensity.value = intensity;
    }
    return active;
  }

  function dispose() {
    clubGeo.dispose();
    clubMat.dispose();
    diveGeo.dispose();
    diveMat.dispose();
    scene.remove(group);
  }

  return { group, clubMesh, diveMesh, update, dispose };
}
