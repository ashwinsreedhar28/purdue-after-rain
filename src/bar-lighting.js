import * as T from 'three';
import { BAR_DISTRICT_CENTER, isBarNightHour } from './bar-crowds.js';

// Nighttime bar-atmosphere lighting for Chauncey Village (306–329 W State St):
// - Brothers Bar & Grill (306 W State St) & Where Else? Bar (308 W State St):
//   Full college-club nightlife atmosphere — sweeping volumetric DJ spotlight/laser
//   beams, cycling neon magenta/cyan/violet/gold window washes, rhythmic beat-synced
//   strobe flashes (automatically softened under prefers-reduced-motion), dancing
//   sidewalk light pools, and pulsing neon blade halos.
// - Harry's Chocolate Shop (329 W State St, est. 1919):
//   Timeless classic dive-bar lighting — steady warm honey-amber incandescent tavern
//   windows (State St & Pierce St 1st/2nd floors), cozy corner-vestibule & awning
//   downlight spill over the Harry's line, and subtle vintage amber/blue neon beer-sign
//   hum (zero strobes, zero club colors).
//
// Performance & stability:
// - Strictly night-gated (19:30..03:30) and <125m distance-culled around (433, 513):
//   +0 tris / +0 draw calls during daytime and at Engineering Fountain / Bell Tower / WALC.
// - 2 draw calls total when active at night (~200 tris combined), 0 textures, 0 per-frame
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

  // Volumetric DJ beam / downward light cone projected outward from (origin, yaw)
  // Top edge is narrow at the fixture/window, bottom edge flares out onto the sidewalk!
  function beamCone(origin, yaw, u, vTop, dTop, wTop, wBot, dropY, reachOut, kind, barOrTint, phase, sweepAmp = 0.42) {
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
    // Crossed perpendicular vane so the volumetric beam reads lush from side street angles too
    pushQuad(
      toW(0, vBot, dBot - wBot * 0.34),
      toW(0, vBot, dBot + wBot * 0.34),
      toW(0, vTop, dTop + wTop * 0.25),
      toW(0, vTop, dTop - wTop * 0.25),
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

        // Kind 1: Sweeping volumetric DJ beams oscillate smoothly around their fixture pivot
        if (aMeta.x > 0.5 && aMeta.x < 1.5) {
          float speed = aMeta.y < 0.5 ? 2.15 : 2.55;
          float amp = aMeta.w * mix(1.0, 0.22, uReduced);
          float swing = sin(uTime * speed + aMeta.z * 6.28318) * amp
                      + sin(uTime * (speed * 0.53) - aMeta.z * 3.7) * (amp * 0.45);
          // Only swing the flared bottom end (v = 0); top anchor (v = 1) stays pinned to window/fixture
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
        // Saturated college-club neon cycle: electric magenta -> hyper cyan -> UV violet -> neon gold -> hot pink
        vec3 c0 = vec3(1.00, 0.12, 0.62); // Electric Magenta
        vec3 c1 = vec3(0.05, 0.88, 1.00); // Hyper Cyan
        vec3 c2 = vec3(0.58, 0.16, 1.00); // Ultraviolet Purple
        vec3 c3 = vec3(1.00, 0.68, 0.12); // Club Gold / Amber
        vec3 c4 = vec3(0.24, 1.00, 0.52); // Laser Lime-Mint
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

        // Distinct BPM per club so Brothers & Where Else pulse independently
        float bpm = barId < 0.5 ? 126.0 : 122.0;
        float beat = uTime * (bpm / 60.0) + barId * 1.37;
        float beatFrac = fract(beat);
        float bassPump = pow(max(0.0, 1.0 - beatFrac * 2.1), 2.4);

        // Rhythmic club strobe bursts: crisp white/ice-cyan double-flash on 16-beat drops
        // (automatically disabled into gentle color pulse under prefers-reduced-motion)
        float barPos = mod(beat, 16.0);
        float inStrobeWindow = step(12.0, barPos) * step(barPos, 15.2);
        float rapidTick = fract(uTime * (barId < 0.5 ? 9.5 : 8.5) + phase * 0.35);
        float strobeHit = inStrobeWindow * step(0.76, rapidTick);
        float kickFlash = pow(max(0.0, 1.0 - fract(beat * 0.5) * 4.5), 3.0);
        float strobe = (strobeHit * 0.95 + kickFlash * 0.45) * (1.0 - uReduced);

        float colorRate = mix(0.16, 0.04, uReduced);
        vec3 colA = clubPalette(uTime * colorRate + phase * 0.47 + barId * 0.31);
        vec3 colB = clubPalette(uTime * colorRate + phase * 0.47 + barId * 0.31 + 0.38);
        vec3 strobeWhite = vec3(0.92, 0.96, 1.00);

        vec3 rgb = colA;
        float alpha = 0.0;

        if (kind < 0.5) {
          // Kind 0: Club interior window & glass-door color wash + interior sweeping laser stripes + strobe
          vec2 e = smoothstep(0.0, 0.08, vUv) * smoothstep(0.0, 0.08, 1.0 - vUv);
          float frame = e.x * e.y;
          // Two counter-sweeping interior club spotlight bands behind the glass
          float sweep1 = sin((vUv.x - 0.5) * 3.8 + sin(uTime * 2.3 + phase * 5.0) * 1.7 + vUv.y * 1.9);
          float sweep2 = sin((vUv.x - 0.5) * 4.4 - cos(uTime * 1.9 + phase * 3.1) * 1.9 - vUv.y * 2.2);
          float beamBand = smoothstep(0.55, 0.98, sweep1) * 0.72 + smoothstep(0.62, 0.99, sweep2) * 0.58;
          // Subtle upward club bounce gradient (brighter inside lower/mid dance floor)
          float grad = 0.62 + 0.38 * (1.0 - vUv.y * 0.55);
          rgb = mix(colA, colB, clamp(beamBand * 0.75, 0.0, 1.0));
          rgb = mix(rgb, strobeWhite, clamp(strobe * 0.78, 0.0, 0.88));
          alpha = frame * grad * (0.42 + bassPump * 0.24 + beamBand * 0.32 + strobe * 0.48);
        } else if (kind < 1.5) {
          // Kind 1: Sweeping volumetric DJ spotlight/laser beam projecting out onto the street
          float radial = 1.0 - abs(vUv.x * 2.0 - 1.0);
          float core = pow(max(0.0, radial), 1.85);
          float laserCore = pow(max(0.0, radial), 6.5);
          float along = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
          float topFade = smoothstep(1.0, 0.84, vUv.y);
          rgb = mix(colA, strobeWhite, clamp(laserCore * 0.55 + strobe * 0.65, 0.0, 0.92));
          alpha = (core * 0.24 + laserCore * 0.22) * along * (0.55 + 0.45 * topFade)
                * (0.72 + bassPump * 0.38 + strobe * 0.65);
        } else if (kind < 2.5) {
          // Kind 2: Dancing neon club light pool washing across the State St sidewalk
          vec2 d = vUv * 2.0 - 1.0;
          float r2 = dot(d, d);
          float pool = exp(-r2 * 2.55) * smoothstep(1.0, 0.25, sqrt(r2));
          float swirl = 0.5 + 0.5 * sin(d.x * 2.8 + uTime * 2.2 + phase * 4.0);
          rgb = mix(colA, colB, swirl);
          rgb = mix(rgb, strobeWhite, clamp(strobe * 0.62, 0.0, 0.72));
          alpha = pool * (0.34 + bassPump * 0.22 + strobe * 0.40);
        } else {
          // Kind 3: Pulsing neon aura around projecting club blade signs
          vec2 d = vUv * 2.0 - 1.0;
          float halo = exp(-dot(d, d) * 3.1) * smoothstep(1.0, 0.15, length(d));
          rgb = mix(colA, strobeWhite, clamp(strobe * 0.5, 0.0, 0.6));
          alpha = halo * (0.32 + bassPump * 0.18 + strobe * 0.32);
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
  group.name = "Chauncey bar lighting (Brothers & Where Else club + Harry's dive)";
  group.visible = false;
  scene.add(group);

  // =========================================================================
  // 1. CLUB ATMOSPHERE: BROTHERS BAR & GRILL (306 W State St) + WHERE ELSE? (308 W State St)
  // =========================================================================
  const club = makeLightBuffer();

  // --- Shared 116427249 wall frame (306–308 W State St): West half = Where Else?, East half = Brothers ---
  const barOrigin = [452.75, wy, 502.10];
  const barYaw = -0.0221;
  const bU = 4.48;
  const wU = -4.48;

  // --- Brothers Bar & Grill (306 W State St, 116427249 east half u = +0.24..+8.72, 2 stories) ---
  // 1st-floor club glass doors & 4-pane bar window color washes + strobes
  club.wallQuad(barOrigin, barYaw, bU - 2.30, 1.44, 0.27, 1.98, 2.18, 0, 0, 0.12);
  club.wallQuad(barOrigin, barYaw, bU - 2.30, 2.66, 0.27, 1.98, 0.36, 0, 0, 0.37);
  club.wallQuad(barOrigin, barYaw, bU + 1.48, 1.92, 0.27, 4.30, 1.94, 0, 0, 0.61);
  // 2nd-floor Brothers 3 tall tavern windows (u = bU - 2.58, bU, bU + 2.58 at v = 5.52)
  club.wallQuad(barOrigin, barYaw, bU - 2.58, 5.52, 0.27, 1.58, 1.66, 0, 0, 0.84);
  club.wallQuad(barOrigin, barYaw, bU,        5.52, 0.27, 1.58, 1.66, 0, 0, 0.29);
  club.wallQuad(barOrigin, barYaw, bU + 2.58, 5.52, 0.27, 1.58, 1.66, 0, 0, 0.63);

  // Sweeping volumetric DJ spotlight/laser beams firing out of Brothers doors & bar window onto W State St
  club.beamCone(barOrigin, barYaw, bU - 2.30, 2.62, 0.35, 0.54, 2.45, 2.55, 4.10, 1, 0, 0.08, 0.46);
  club.beamCone(barOrigin, barYaw, bU + 0.55, 2.68, 0.35, 0.50, 2.35, 2.60, 4.45, 1, 0, 0.44, 0.52);
  club.beamCone(barOrigin, barYaw, bU + 2.45, 2.68, 0.35, 0.48, 2.25, 2.60, 4.20, 1, 0, 0.77, 0.48);
  // High sweeping club beams from Brothers' 2nd-floor windows across State St
  club.beamCone(barOrigin, barYaw, bU - 2.58, 6.05, 0.34, 0.42, 2.65, 5.55, 5.60, 1, 0, 0.23, 0.56);
  club.beamCone(barOrigin, barYaw, bU + 2.58, 6.05, 0.34, 0.42, 2.65, 5.55, 5.40, 1, 0, 0.68, 0.54);

  // Pulsing neon club aura around Brothers' east 2nd-floor projecting blade sign
  club.wallQuad(barOrigin, barYaw, 8.15, 5.45, 1.18, 2.10, 3.30, 3, 0, 0.52);

  // Dancing multi-color club sidewalk light pools outside Brothers (x: 453.5..461.2, z: 503.8..507.8)
  club.groundPool(world, 455.3, 505.2, barYaw, 3.2, 2.4, 2, 0, 0.15);
  club.groundPool(world, 459.2, 505.3, barYaw, 3.4, 2.5, 2, 0, 0.64);

  // --- Where Else? Bar (308 W State St, 116427249 west half u = -8.72..-0.24, 2 stories) ---
  // 1st-floor Where Else club double doors & flanking bar windows
  club.wallQuad(barOrigin, barYaw, wU - 2.70, 1.84, 0.27, 2.30, 1.86, 0, 1, 0.19);
  club.wallQuad(barOrigin, barYaw, wU,        1.48, 0.27, 2.00, 2.24, 0, 1, 0.43);
  club.wallQuad(barOrigin, barYaw, wU + 2.70, 1.84, 0.27, 2.30, 1.86, 0, 1, 0.72);
  // 2nd-floor Where Else 3 tall upstairs club lounge windows (u = wU - 2.72, wU, wU + 2.72 at v = 5.42)
  club.wallQuad(barOrigin, barYaw, wU - 2.72, 5.42, 0.27, 1.74, 1.76, 0, 1, 0.55);
  club.wallQuad(barOrigin, barYaw, wU,        5.42, 0.27, 1.74, 1.76, 0, 1, 0.91);
  club.wallQuad(barOrigin, barYaw, wU + 2.72, 5.42, 0.27, 1.74, 1.76, 0, 1, 0.27);

  // Sweeping volumetric DJ beams firing out of Where Else 1st-floor doorway & windows
  club.beamCone(barOrigin, barYaw, wU - 2.70, 2.62, 0.35, 0.48, 2.30, 2.55, 4.25, 1, 1, 0.16, 0.50);
  club.beamCone(barOrigin, barYaw, wU,        2.62, 0.35, 0.52, 2.45, 2.55, 4.65, 1, 1, 0.53, 0.54);
  club.beamCone(barOrigin, barYaw, wU + 2.70, 2.62, 0.35, 0.48, 2.25, 2.55, 4.10, 1, 1, 0.86, 0.48);
  // 2nd-floor sweeping laser cones from Where Else upstairs club
  club.beamCone(barOrigin, barYaw, wU - 2.72, 5.92, 0.34, 0.40, 2.55, 5.45, 5.45, 1, 1, 0.34, 0.58);
  club.beamCone(barOrigin, barYaw, wU + 2.72, 5.92, 0.34, 0.40, 2.55, 5.45, 5.35, 1, 1, 0.72, 0.55);

  // Pulsing neon club aura around Where Else's west/alleyway 2nd-floor projecting blade sign
  club.wallQuad(barOrigin, barYaw, -8.25, 5.20, 1.18, 2.10, 3.25, 3, 1, 0.41);

  // Dancing neon sidewalk pools outside Where Else (x: 444.5..451.0, z: 503.6..507.5)
  club.groundPool(world, 446.2, 505.0, barYaw, 3.1, 2.4, 2, 1, 0.28);
  club.groundPool(world, 449.6, 505.0, barYaw, 3.1, 2.4, 2, 1, 0.76);

  const clubGeo = club.finish();
  const clubMat = createClubMaterial(uTime, uIntensity, uReduced);
  const clubMesh = new T.Mesh(clubGeo, clubMat);
  clubMesh.name = 'Brothers and Where Else club lighting';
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
