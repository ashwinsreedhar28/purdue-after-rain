import * as T from 'three';

// Shared dynamic character illumination for ALL people across Purdue & West Lafayette:
// 1. Campus-wide streetlights, pedestrian lampposts & building window washes (all 2,638 lights
//    already baked into world.groundFX.uniforms.groundShade.b) with 2D gradient-derived 3D
//    lamp direction so lamp-facing sides, tops of heads/shoulders, and silhouette rims catch
//    warm golden highlights instead of staying flat dark silhouettes at night.
// 2. Harry's Chocolate Shop (329 W State St & Pierce St, 19:30–03:30): warm honey-amber
//    vestibule lantern, State St awning/window capsule wash, Pierce St display window +
//    classic blue dive-bar beer neon accent, and periodic Pierce St sconces/lamps lighting
//    the entire 130-person Pierce St queue toward Red Wok.
// 3. Brothers Bar & Grill (306 W State St) & Where Else? Bar (308 W State St, 19:30–03:30):
//    live BPM-synced cycling club colors, sweeping spotlight direction, and reduced-motion-safe
//    strobe highlights synchronized 1:1 with src/bar-lighting.js.
// 4. Neon Cactus (360 Brown St / The Levee, 19:30–03:30): pulsing neon marquee wash +
//    westward Levee canopy downlights illuminating the 105-person queue.
// 5. Chauncey outdoor patio festoon string lights (Vienna Coffee & Noodles & Co., dusk–dawn).
//
// Performance & stability:
// - +0 draw calls, +0 triangles, +0 extra textures, 0 per-frame JS allocations.
// - Shares live uniform objects with world.evening & world.groundFX.uniforms (zero extra update()).
// - Works identically for InstancedMesh (students, bar crowds, bar lines, park dancers) and
//   regular Mesh (player avatar, multiplayer peers, patio diners, neighborhood NPCs, Pete).
// - Preserves existing onBeforeCompile chains (e.g. Pete's procedural surface grain) and
//   recovers automatically on WebGL context restore.

const reduced = typeof matchMedia === 'function'
  && matchMedia('(prefers-reduced-motion: reduce)').matches;

const fallbackShade = new T.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1);
fallbackShade.needsUpdate = true;

const sharedUniforms = {
  uCharEvening: { value: 0 },
  uCharClock: { value: new T.Vector3(12.5, 0, 0) },
  uCharReduced: { value: reduced ? 1 : 0 },
  uCharReady: { value: 0 },
  uCharBounds: { value: new T.Vector4(0, 0, 1, 1) },
  uCharShade: { value: fallbackShade },
};

const compiledShaders = new Set();

export function bindCharacterLighting(world) {
  if (!world) return;
  if (world.evening) {
    sharedUniforms.uCharEvening = world.evening;
    if (world.evening.clock) sharedUniforms.uCharClock = world.evening.clock;
  }
  const gu = world.groundFX?.uniforms;
  if (gu) {
    if (gu.groundReady) sharedUniforms.uCharReady = gu.groundReady;
    if (gu.groundBounds) sharedUniforms.uCharBounds = gu.groundBounds;
    if (gu.groundShade) sharedUniforms.uCharShade = gu.groundShade;
  }
  for (const shader of compiledShaders) {
    shader.uniforms.uCharEvening = sharedUniforms.uCharEvening;
    shader.uniforms.uCharClock = sharedUniforms.uCharClock;
    shader.uniforms.uCharReduced = sharedUniforms.uCharReduced;
    shader.uniforms.uCharReady = sharedUniforms.uCharReady;
    shader.uniforms.uCharBounds = sharedUniforms.uCharBounds;
    shader.uniforms.uCharShade = sharedUniforms.uCharShade;
  }
}

const VERT_PARS = /* glsl */`
varying vec3 vCharWorldPos;
varying vec3 vCharWorldNormal;
`;

const VERT_BODY = /* glsl */`
{
  vec4 charWp = vec4( transformed, 1.0 );
  vec3 charWn = objectNormal;
  #ifdef USE_INSTANCING
    charWp = instanceMatrix * charWp;
    mat3 charIm = mat3( instanceMatrix );
    charWn /= max( vec3( dot( charIm[0], charIm[0] ), dot( charIm[1], charIm[1] ), dot( charIm[2], charIm[2] ) ), vec3( 1e-6 ) );
    charWn = charIm * charWn;
  #endif
  charWp = modelMatrix * charWp;
  vCharWorldPos = charWp.xyz;
  vCharWorldNormal = normalize( mat3( modelMatrix ) * charWn );
}
`;

const FRAG_PARS = /* glsl */`
varying vec3 vCharWorldPos;
varying vec3 vCharWorldNormal;
uniform float uCharEvening;
uniform vec3 uCharClock;
uniform float uCharReduced;
uniform float uCharReady;
uniform vec4 uCharBounds;
uniform sampler2D uCharShade;

float charBarNight( float h ) {
  float hr = mod( h, 24.0 );
  if ( hr >= 19.5 && hr < 20.17 ) return smoothstep( 19.5, 20.17, hr );
  if ( hr >= 20.17 || hr < 3.0 ) return 1.0;
  if ( hr >= 3.0 && hr < 3.5 ) return 1.0 - smoothstep( 3.0, 3.5, hr );
  return 0.0;
}

vec3 charClubPalette( float t ) {
  vec3 c0 = vec3( 1.00, 0.12, 0.62 ); // Electric Magenta
  vec3 c1 = vec3( 0.05, 0.88, 1.00 ); // Hyper Cyan
  vec3 c2 = vec3( 0.58, 0.16, 1.00 ); // Ultraviolet Purple
  vec3 c3 = vec3( 1.00, 0.68, 0.12 ); // Club Gold / Amber
  vec3 c4 = vec3( 0.24, 1.00, 0.52 ); // Laser Lime-Mint
  float f = fract( t ) * 5.0;
  if ( f < 1.0 ) return mix( c0, c1, smoothstep( 0.0, 1.0, f ) );
  if ( f < 2.0 ) return mix( c1, c2, smoothstep( 0.0, 1.0, f - 1.0 ) );
  if ( f < 3.0 ) return mix( c2, c3, smoothstep( 0.0, 1.0, f - 2.0 ) );
  if ( f < 4.0 ) return mix( c3, c4, smoothstep( 0.0, 1.0, f - 3.0 ) );
  return mix( c4, c0, smoothstep( 0.0, 1.0, f - 4.0 ) );
}

void charAddLight(
  vec3 p, vec3 N, vec3 V,
  vec3 lpos, float rad, vec3 col, float str,
  inout vec3 diffAcc, inout vec3 rimAcc
) {
  vec3 d = lpos - p;
  float d2 = dot( d, d );
  float maxR = rad * 2.15;
  if ( d2 >= maxR * maxR ) return;
  float dist = sqrt( max( d2, 0.0004 ) );
  vec3 L = d / dist;
  float fall = exp( -d2 / ( rad * rad ) ) * smoothstep( maxR, rad * 0.25, dist );
  float rawDot = dot( N, L );
  float ndl = clamp( rawDot * 0.58 + 0.42, 0.0, 1.0 );
  float crown = smoothstep( -0.15, 0.85, N.y ) * max( L.y, 0.0 ) * 0.52;
  float bounce = 0.22;
  float rim = pow( clamp( 1.0 - max( dot( N, V ), 0.0 ), 0.0, 1.0 ), 2.1 ) * ( 0.55 + 0.45 * abs( rawDot ) );
  float w = fall * str;
  diffAcc += col * w * ( ndl + crown + bounce );
  rimAcc += col * w * rim * 0.52;
}
`;

const FRAG_BODY = /* glsl */`
if ( vCharWorldPos.y > -20.0 ) {
  float cEvening = max( uCharEvening, uCharClock.z );
  float cLightFade = smoothstep( 0.08, 0.72, cEvening );
  float cHour = uCharClock.x;
  float cTime = uCharClock.y;
  float cBarNight = charBarNight( cHour );

  if ( cLightFade > 0.005 || cBarNight > 0.005 ) {
    float nLen = length( vCharWorldNormal );
    vec3 cN = nLen > 1e-4 ? ( vCharWorldNormal / nLen ) : vec3( 0.0, 1.0, 0.0 );
    vec3 cToCam = cameraPosition - vCharWorldPos;
    vec3 cV = cToCam / max( length( cToCam ), 0.001 );
    vec3 cP = vCharWorldPos;
    vec3 cDiffAcc = vec3( 0.0 );
    vec3 cRimAcc = vec3( 0.0 );

    // 1. Campus-wide streetlights, pedestrian lampposts & exterior building window washes (groundShade.b)
    if ( cLightFade > 0.005 && uCharReady > 0.5 ) {
      vec2 st = ( cP.xz - uCharBounds.xy ) * uCharBounds.zw;
      if ( all( greaterThanEqual( st, vec2( 0.0 ) ) ) && all( lessThanEqual( st, vec2( 1.0 ) ) ) ) {
        float L0 = texture2D( uCharShade, st ).b;
        if ( L0 > 0.01 ) {
          vec2 stepUV = 2.2 * uCharBounds.zw;
          float gX = texture2D( uCharShade, clamp( st + vec2( stepUV.x, 0.0 ), 0.0, 1.0 ) ).b
                   - texture2D( uCharShade, clamp( st - vec2( stepUV.x, 0.0 ), 0.0, 1.0 ) ).b;
          float gZ = texture2D( uCharShade, clamp( st + vec2( 0.0, stepUV.y ), 0.0, 1.0 ) ).b
                   - texture2D( uCharShade, clamp( st - vec2( 0.0, stepUV.y ), 0.0, 1.0 ) ).b;
          vec3 lampDir = normalize( vec3( gX * 3.8, 0.78, gZ * 3.8 ) );
          float ndl = clamp( dot( cN, lampDir ) * 0.62 + 0.38, 0.0, 1.0 );
          float crown = smoothstep( -0.20, 0.85, cN.y ) * 0.58;
          float groundBounce = 0.20 + 0.14 * clamp( -cN.y, 0.0, 1.0 );
          float rim = pow( clamp( 1.0 - max( dot( cN, cV ), 0.0 ), 0.0, 1.0 ), 2.2 ) * ( 0.50 + 0.50 * ndl );
          vec3 lampTint = mix( vec3( 1.00, 0.66, 0.30 ), vec3( 1.00, 0.84, 0.56 ), smoothstep( 0.28, 0.90, L0 ) );
          float str = pow( L0, 0.76 ) * cLightFade;
          cDiffAcc += lampTint * str * ( ndl * 1.48 + crown * 0.65 + groundBounce );
          cRimAcc += lampTint * str * rim * 0.48;
        }
      }
    }

    // 2. Harry's Chocolate Shop (329 W State St & Pierce St queue down toward Red Wok)
    if ( cBarNight > 0.005 && cP.x > 384.0 && cP.x < 428.0 && cP.z > 508.0 && cP.z < 608.0 ) {
      float hum = 0.96 + 0.04 * sin( cTime * 1.45 );
      vec3 warmTavern = vec3( 1.00, 0.68, 0.27 );
      vec3 deepAmber = vec3( 0.98, 0.58, 0.20 );
      vec3 diveBlue = vec3( 0.24, 0.74, 1.00 );

      // NW corner recessed vestibule & door lantern (lights bouncer, corner door & start of both lines)
      charAddLight( cP, cN, cV, vec3( 399.3, cP.y + 1.65, 521.3 ), 5.4, warmTavern, 1.68 * cBarNight * hum, cDiffAcc, cRimAcc );
      // State St awning downlights & 1st-floor tavern windows (continuous capsule along Harry's Line)
      float hx = clamp( cP.x, 400.0, 416.5 );
      charAddLight( cP, cN, cV, vec3( hx, cP.y + 1.60, 521.0 ), 5.2, warmTavern, 1.52 * cBarNight * hum, cDiffAcc, cRimAcc );
      // Pierce St 3-pane display window + classic dive-bar electric blue neon beer sign
      charAddLight( cP, cN, cV, vec3( 398.2, cP.y + 1.45, 524.8 ), 5.0, deepAmber, 1.45 * cBarNight * hum, cDiffAcc, cRimAcc );
      charAddLight( cP, cN, cV, vec3( 398.2, cP.y + 1.50, 525.4 ), 3.6, diveBlue, 0.78 * cBarNight, cDiffAcc, cRimAcc );
      // Periodic Pierce St sconces & streetlights along the 130-person Harry's Pierce St queue (z = 528..598)
      if ( cP.z > 524.0 ) {
        float pz = clamp( floor( ( cP.z - 528.0 ) / 9.0 + 0.5 ) * 9.0 + 528.0, 528.0, 597.0 );
        charAddLight( cP, cN, cV, vec3( 397.8, cP.y + 2.05, pz ), 6.8, warmTavern, 1.42 * cBarNight * hum, cDiffAcc, cRimAcc );
      }
    }

    // 3. Brothers Bar & Grill (306 W State St) & Where Else? Bar (308 W State St) — live club lighting
    if ( cBarNight > 0.005 && cP.x > 436.0 && cP.x < 470.0 && cP.z > 496.0 && cP.z < 518.0 ) {
      float colorRate = mix( 0.16, 0.04, uCharReduced );
      vec3 strobeWhite = vec3( 0.92, 0.96, 1.00 );

      // Where Else? (west half x ~ 444..452.5, 122 BPM)
      {
        float beatW = cTime * ( 122.0 / 60.0 ) + 1.37;
        float bassW = pow( max( 0.0, 1.0 - fract( beatW ) * 2.1 ), 2.4 );
        float barPosW = mod( beatW, 16.0 );
        float strobeW = ( step( 12.0, barPosW ) * step( barPosW, 15.2 ) * step( 0.76, fract( cTime * 8.5 ) ) * 0.95
                        + pow( max( 0.0, 1.0 - fract( beatW * 0.5 ) * 4.5 ), 3.0 ) * 0.45 ) * ( 1.0 - uCharReduced );
        vec3 colW1 = mix( charClubPalette( cTime * colorRate + 0.44 ), strobeWhite, clamp( strobeW * 0.58, 0.0, 0.72 ) );
        vec3 colW2 = mix( charClubPalette( cTime * colorRate + 0.82 ), strobeWhite, clamp( strobeW * 0.58, 0.0, 0.72 ) );
        float swW = mix( 1.55, 0.35, uCharReduced );
        float strW = ( 1.32 + bassW * 0.48 + strobeW * 0.85 ) * cBarNight;
        charAddLight( cP, cN, cV, vec3( 446.2 + sin( cTime * 2.55 + 0.9 ) * swW, cP.y + 1.95, 502.5 ), 5.6, colW1, strW, cDiffAcc, cRimAcc );
        charAddLight( cP, cN, cV, vec3( 449.8 + sin( cTime * 2.55 + 3.4 ) * swW, cP.y + 1.95, 502.5 ), 5.6, colW2, strW, cDiffAcc, cRimAcc );
      }

      // Brothers Bar & Grill (east half x ~ 453..461.5, 126 BPM)
      {
        float beatB = cTime * ( 126.0 / 60.0 );
        float bassB = pow( max( 0.0, 1.0 - fract( beatB ) * 2.1 ), 2.4 );
        float barPosB = mod( beatB, 16.0 );
        float strobeB = ( step( 12.0, barPosB ) * step( barPosB, 15.2 ) * step( 0.76, fract( cTime * 9.5 ) ) * 0.95
                        + pow( max( 0.0, 1.0 - fract( beatB * 0.5 ) * 4.5 ), 3.0 ) * 0.45 ) * ( 1.0 - uCharReduced );
        vec3 colB1 = mix( charClubPalette( cTime * colorRate + 0.12 ), strobeWhite, clamp( strobeB * 0.58, 0.0, 0.72 ) );
        vec3 colB2 = mix( charClubPalette( cTime * colorRate + 0.50 ), strobeWhite, clamp( strobeB * 0.58, 0.0, 0.72 ) );
        float swB = mix( 1.65, 0.35, uCharReduced );
        float strB = ( 1.38 + bassB * 0.50 + strobeB * 0.90 ) * cBarNight;
        charAddLight( cP, cN, cV, vec3( 455.3 + sin( cTime * 2.15 + 0.5 ) * swB, cP.y + 1.95, 502.6 ), 5.8, colB1, strB, cDiffAcc, cRimAcc );
        charAddLight( cP, cN, cV, vec3( 459.4 + sin( cTime * 2.15 + 3.9 ) * swB, cP.y + 1.95, 502.6 ), 5.8, colB2, strB, cDiffAcc, cRimAcc );
      }
    }

    // 4. Neon Cactus (360 Brown St / The Levee) — glowing marquee + continuous Levee canopy & front street fill
    if ( cBarNight > 0.005 && cP.x > 1066.0 && cP.x < 1144.0 && cP.z > 586.0 && cP.z < 610.0 ) {
      float pulse = 0.92 + 0.08 * sin( cTime * 3.2 );
      float cycle = 0.5 + 0.5 * sin( cTime * 0.55 );
      vec3 cactusGreen = vec3( 0.36, 0.98, 0.56 );
      vec3 cactusPink = vec3( 1.00, 0.24, 0.70 );
      vec3 cactusCyan = vec3( 0.16, 0.86, 1.00 );
      vec3 marqueeCol = mix( mix( cactusGreen, cactusPink, cycle ), cactusCyan, 0.5 + 0.5 * cos( cTime * 0.41 ) ) * 0.55 + cactusGreen * 0.45;
      float mx = clamp( cP.x, 1120.5, 1134.5 );
      charAddLight( cP, cN, cV, vec3( mx, cP.y + 2.25, 595.4 ), 7.6, marqueeCol, 1.78 * cBarNight * pulse, cDiffAcc, cRimAcc );

      // Continuous westward Levee canopy soffit wash along the 105-person queue (x = 1074..1122)
      if ( cP.x < 1126.0 ) {
        float lx = clamp( cP.x, 1074.0, 1122.0 );
        float scallop = 0.86 + 0.14 * cos( ( cP.x - 1074.0 ) * 0.85 );
        float neonBleed = smoothstep( 1086.0, 1122.0, cP.x );
        vec3 leveeCol = mix( vec3( 1.00, 0.74, 0.42 ), mix( cactusPink, cactusGreen, 0.45 ), neonBleed * 0.65 );
        charAddLight( cP, cN, cV, vec3( lx, cP.y + 2.25, 595.6 ), 6.8, leveeCol, 1.48 * scallop * cBarNight, cDiffAcc, cRimAcc );
      }

      // Modest warm-sodium + neon-bounce front fill from Brown St / Levee parking-lot poles (z = 599.2)
      float fx = clamp( cP.x, 1074.0, 1136.0 );
      float frontNeon = smoothstep( 1092.0, 1126.0, cP.x ) * 0.42;
      vec3 frontFillCol = mix( vec3( 1.00, 0.78, 0.48 ), mix( cactusPink, cactusGreen, 0.45 ), frontNeon );
      charAddLight( cP, cN, cV, vec3( fx, cP.y + 2.60, 599.2 ), 8.5, frontFillCol, 0.88 * cBarNight, cDiffAcc, cRimAcc );
    }

    // 5. Chauncey outdoor patio festoon string lights (Vienna Coffee & Noodles & Co., dusk–dawn)
    if ( cLightFade > 0.05 && cP.x > 520.0 && cP.x < 610.0 && cP.z > 502.0 && cP.z < 516.0 ) {
      vec3 festoon = vec3( 1.00, 0.78, 0.44 );
      if ( cP.x < 552.0 ) {
        float vx = clamp( cP.x, 524.0, 545.0 );
        charAddLight( cP, cN, cV, vec3( vx, cP.y + 1.85, 507.2 ), 5.2, festoon, 1.45 * cLightFade, cDiffAcc, cRimAcc );
      }
      if ( cP.x > 590.0 ) {
        float nx = clamp( cP.x, 596.0, 606.0 );
        charAddLight( cP, cN, cV, vec3( nx, cP.y + 1.85, 509.5 ), 5.2, festoon, 1.45 * cLightFade, cDiffAcc, cRimAcc );
      }
    }

    // 6. Ross-Ade Stadium (Rohrman Field & Seating Bowl — 5700K dual-sideline LED floodlights)
    if ( cLightFade > 0.05 && cP.x > -478.0 && cP.x < -304.0 && cP.z > -764.0 && cP.z < -550.0 ) {
      vec2 rd = cP.xz - vec2( -391.05, -643.52 );
      float re = rd.x * 0.9655 - rd.y * 0.2603;
      float rs = rd.x * 0.2603 + rd.y * 0.9655;
      float bowlDist = rs < -48.5 ? length( vec2( re + 0.7, rs + 48.5 ) ) : abs( re + 0.7 );
      float inStadium = smoothstep( 76.0, 62.0, bowlDist ) * smoothstep( 82.0, 62.0, rs );
      if ( inStadium > 0.005 ) {
        float onTurf = smoothstep( 44.0, 26.0, bowlDist ) * smoothstep( 64.0, 52.0, rs );
        vec3 stadCol = vec3( 0.94, 0.97, 1.00 );
        vec3 dirW = normalize( vec3( -0.62 * 0.9655, 0.78, -0.62 * -0.2603 ) );
        vec3 dirE = normalize( vec3(  0.62 * 0.9655, 0.78,  0.62 * -0.2603 ) );
        float ndl = max( dot( cN, dirW ) * 0.55 + 0.45, dot( cN, dirE ) * 0.55 + 0.45 );
        float crown = smoothstep( -0.15, 0.85, cN.y ) * 0.52;
        float turfBounce = ( 0.16 + 0.14 * clamp( -cN.y, 0.0, 1.0 ) ) * onTurf;
        float rim = pow( clamp( 1.0 - max( dot( cN, cV ), 0.0 ), 0.0, 1.0 ), 2.2 );
        float str = inStadium * cLightFade * mix( 0.55, 1.15, onTurf );
        cDiffAcc += stadCol * str * ( ndl * 0.85 + crown * 0.55 ) + vec3( 0.42, 0.72, 0.40 ) * turfBounce * cLightFade;
        cRimAcc += stadCol * str * rim * 0.48;
      }
    }

    vec3 litDiffuse = ( diffuseColor.rgb * 0.92 + vec3( 0.032 ) ) * cDiffAcc;
    vec3 litRim = mix( vec3( 0.18 ), diffuseColor.rgb + vec3( 0.22 ), 0.5 ) * cRimAcc;
    totalEmissiveRadiance += litDiffuse + litRim;
  }
}
`;

export function enhanceCharacterMaterial(material) {
  if (!material || material.userData?.__charLit) return material;
  material.userData = material.userData || {};
  material.userData.__charLit = true;

  const prevCompile = material.onBeforeCompile;
  const hasOwnKey = Object.prototype.hasOwnProperty.call(material, 'customProgramCacheKey');
  const prevKey = hasOwnKey ? material.customProgramCacheKey : null;
  const prevSig = typeof prevCompile === 'function' && prevCompile !== T.Material.prototype.onBeforeCompile
    ? prevCompile.toString()
    : '';

  material.customProgramCacheKey = () => {
    const base = typeof prevKey === 'function' ? prevKey.call(material) : prevSig;
    return base ? `${base}|charLit1` : 'charLit1';
  };

  material.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') prevCompile.call(material, shader, renderer);

    shader.uniforms.uCharEvening = sharedUniforms.uCharEvening;
    shader.uniforms.uCharClock = sharedUniforms.uCharClock;
    shader.uniforms.uCharReduced = sharedUniforms.uCharReduced;
    shader.uniforms.uCharReady = sharedUniforms.uCharReady;
    shader.uniforms.uCharBounds = sharedUniforms.uCharBounds;
    shader.uniforms.uCharShade = sharedUniforms.uCharShade;
    compiledShaders.add(shader);

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${VERT_BODY}`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAG_BODY}`);
  };

  material.needsUpdate = true;
  return material;
}
