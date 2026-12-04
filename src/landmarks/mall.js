import { landmarkBuilder, landmarkFinish } from '../landmark-builder.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const limestone = '#a9a397';
const band = '#c4bbae';
const brick = '#79564d';
const slate = '#393840';
const dark = '#292c31';
const windowLight = '#d89f52';
const clockFace = '#f3e5be';
const belfryWarm = '#e6a64d';

export const BELL_TOWER_ID = 301837711;
const BELL_TOWER_YAW = .72;
const BELL_TOWER_COS = Math.cos(BELL_TOWER_YAW);
const BELL_TOWER_SIN = Math.sin(BELL_TOWER_YAW);

function bellTowerLocal(b, x, z) {
  const dx = x - b.x, dz = z - b.z;
  return [
    dx * BELL_TOWER_COS - dz * BELL_TOWER_SIN,
    dx * BELL_TOWER_SIN + dz * BELL_TOWER_COS,
  ];
}

// Open ground-level cruciform archway between the 4 limestone corner piers (keeps upper shaft & piers solid)
export function belowBellTowerArch(b, x, y, z) {
  if (!b || b.id !== BELL_TOWER_ID || y >= b.y + 7.4) return false;
  const [lx, lz] = bellTowerLocal(b, x, z);
  return !(Math.abs(lx) > 1.23 && Math.abs(lz) > 1.23);
}

// Central under-arch trigger zone directly beneath the Bell Tower soffit
export function isUnderBellTower(b, x, y, z) {
  if (!b || b.id !== BELL_TOWER_ID || y < b.y - .5 || y >= b.y + 5.5) return false;
  const [lx, lz] = bellTowerLocal(b, x, z);
  return Math.abs(lx) < 1.35 && Math.abs(lz) < 1.35;
}

// Each model is assembled in local coordinates, then batched into one opaque mesh.
function masonry(scene, material, name, x, y, z, yaw = 0) {
  const builder=landmarkBuilder(scene,{x,y,z},material);
  const {model}=builder;
  model.rotation.y=yaw;
  function add(source, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, finish = null) {
    const tag = finish !== null ? finish
      : color === brick ? 1 : color === limestone || color === band ? 3 : color === slate ? 2 : landmarkFinish(color);
    builder.add(source.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z), color, tag);
  }

  function box(w, h, d, x, y, z, color, finish = null) {
    add(new T.BoxGeometry(w, h, d), color, x, y, z, 0, 0, 0, finish);
  }

  function shape(poly, depth, x, y, z, color, yaw = 0, holes = [], finish = null) {
    const path = points => points.map(([px, py]) => new T.Vector2(px, py));
    const profile = new T.Shape(path(poly));
    profile.holes = holes.map(points => new T.Path(path(points)));
    add(new T.ExtrudeGeometry(profile, { depth, bevelEnabled: false }), color, x, y, z, 0, yaw, 0, finish);
  }

  const finish=()=>builder.finish(name);
  return { add, box, shape, finish, model };
}

function softGlowTexture(inner = 'rgba(255,222,150,0.95)', mid = 'rgba(245,178,86,0.40)', outer = 'rgba(245,165,68,0)') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, inner);
  grad.addColorStop(.42, mid);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function archTop(width, spring, segments = 12) {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const a = Math.PI * i / segments;
    return [width * .5 * Math.cos(a), spring + width * .5 * Math.sin(a)];
  });
}

function archedFront(m, width, spring, top, depth, x, y, z, color, yaw = 0) {
  const edge = width * .66;
  const outer = [[-edge, 0], [-width / 2, 0], ...archTop(width, spring).reverse(),
    [width / 2, 0], [edge, 0], [edge, top], [-edge, top]];
  m.shape(outer, depth, x, y, z, color, yaw);
}

function bellTowerMaterial(material) {
  const towerMat = material.clone();
  const baseCompile = material.onBeforeCompile;
  towerMat.userData.evening = material.userData.evening;
  towerMat.customProgramCacheKey = () => 'purdue-bell-tower-uplight-v2';
  towerMat.onBeforeCompile = (shader, renderer) => {
    baseCompile(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 btLocalPos, btLocalNorm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nbtLocalPos = position; btLocalNorm = normalize(normal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 btLocalPos, btLocalNorm;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float btNight = smoothstep(.18, .72, landmarkEvening);
        if (btNight > .005 && isClockDial < .5 && isFixtureGlow < .5) {
          vec3 bp = btLocalPos;
          vec3 bn = normalize(btLocalNorm);
          float bh = max(0., bp.y);
          float bRad = length(bp.xz);

          // Ground-mounted bottom floodlights (8 paired face fixtures + 4 corner uplight wells)
          // sculpt the entire 160-ft tower upward from base piers through red brick & ledges to spire.
          float underCatch = smoothstep(.10, -.72, bn.y);
          float wallCatch = 1. - smoothstep(.35, .86, abs(bn.y));
          float spireCatch = smoothstep(.15, .74, bn.y) * smoothstep(42.0, 42.9, bh);

          // Distinct dual floodlight cones fanning upward along each face + corner pilaster edge grazing
          float faceU = abs(bn.x) > abs(bn.z) ? bp.z : bp.x;
          float beamSpread = .88 + bh * .115;
          float bLeft = exp(-pow((faceU + 1.35) / beamSpread, 2.) * 1.35);
          float bRight = exp(-pow((faceU - 1.35) / beamSpread, 2.) * 1.35);
          float cornerWell = smoothstep(2.15, 3.05, bRad) * (.50 + .50 * exp(-bh * .065));
          float faceBeam = clamp((bLeft + bRight) * .80 + cornerWell * .30 + .12, 0., 1.24);

          // Physically-inspired bottom-to-top falloff: warm bright base piers, sculpted gradient up the
          // 160-ft red-brick shaft (never flat), crisp underside catch on limestone stringcourses,
          // restrained clock-tier wash so the 4 backlit ivory clocks pop dramatically, and subtle spire rim.
          float baseGlow = exp(-bh * .135) * .46;
          float shaftWash = (1. / (1. + bh * .062)) * (1. - smoothstep(31.2, 33.2, bh)) * .86;
          float clockTierWash = smoothstep(31.0, 32.0, bh) * (1. - smoothstep(36.7, 38.2, bh)) * (.22 + exp(-max(0., bh - 31.8) * .28) * .30);
          float spireGlow = exp(-max(0., bh - 42.2) * .28) * .36;

          // Recessed limestone stringcourse & cornice underside bounce (grazing uplight hits overhanging ledges)
          float ledgeBounce = underCatch * (1.15 + faceBeam * .38) * (1. / (1. + bh * .038));

          // Ground archway vaulted interior & inner pier uplight (y = 0 .. 9.1m)
          float archInterior = (1. - smoothstep(1.90, 2.52, bRad)) * (1. - smoothstep(8.7, 9.25, bh)) * (.44 + underCatch * .72);

          // Warm spill ring on the stepped brick/limestone plaza apron around the 8 ground floodlights
          float apronRing = (1. - smoothstep(.18, .34, bh)) * smoothstep(2.55, 3.35, bRad) * (1. - smoothstep(4.20, 5.15, bRad)) * .42;

          // Gently compress bright limestone albedo so base piers & trim stay sculpted creamy stone (never clipped white)
          float stoneDamp = mix(1.0, .64, smoothstep(.22, .48, dot(diffuseColor.rgb, vec3(.299, .587, .114))));

          float upIrr = ((baseGlow + shaftWash + clockTierWash) * wallCatch * faceBeam + ledgeBounce * .62 + archInterior * .60 + spireGlow * spireCatch + apronRing) * stoneDamp;

          vec3 warmFlood = mix(vec3(1.00, .74, .42), vec3(1.00, .83, .56), smoothstep(6.0, 30.0, bh));
          totalEmissiveRadiance += diffuseColor.rgb * warmFlood * upIrr * btNight * 1.12;

          // Open carillon belfry interior uplighting (y = 37.4 .. 42.5m, matching real Purdue night photos):
          // crisp warm-white interior uplight illuminating inner limestone arches, crossbars, soffit & hanging bronze bells,
          // while keeping outer cornice edges sculpted and contrasted against the night sky.
          float inBelfry = smoothstep(37.3, 38.2, bh) * (1. - smoothstep(42.20, 42.75, bh));
          if (inBelfry > .005) {
            vec2 radDir = bRad > .05 ? bp.xz / bRad : vec2(0., 0.);
            float inward = clamp(-dot(bn.xz, radDir), 0., 1.);
            float belfryCatch = .16 + inward * .92 + underCatch * 1.05;
            float bellCatch = (1. - smoothstep(.90, 1.50, bRad)) * (.62 + underCatch * .95);
            vec3 belfryCol = vec3(1.00, .96, .84);
            totalEmissiveRadiance += diffuseColor.rgb * belfryCol * inBelfry * max(belfryCatch, bellCatch) * stoneDamp * btNight * 1.38;
          }
        }
      `);
  };
  return towerMat;
}

function buildTower(scene, material, b) {
  const towerMat = bellTowerMaterial(material);
  const m = masonry(scene, towerMat, 'Purdue Bell Tower', b.x, b.y, b.z, .72);
  const { add, box } = m;
  // Authentic octagonal-stepped brick plaza apron & Indiana limestone curb ring at base
  add(new T.CylinderGeometry(5.12, 5.20, .12, 16), limestone, 0, .03, 0, 0, 0, 0, 3);
  add(new T.CylinderGeometry(4.82, 4.86, .14, 16), '#855c4e', 0, .04, 0, 0, 0, 0, 1);
  add(new T.CylinderGeometry(4.12, 4.18, .15, 16), band, 0, .05, 0, 0, 0, 0, 3);
  box(5.76, .34, 5.76, 0, .14, 0, limestone);
  box(5.05, 22.95, 5.05, 0, 20.25, 0, brick);
  for (const x of [-2.04, 2.04]) for (const z of [-2.04, 2.04]) {
    box(1.14, 8.1, 1.14, x, 4.25, z, limestone);
    box(1.42, .44, 1.42, x, .62, z, band);
    box(1.32, .26, 1.32, x, 4.65, z, band);
    box(1.30, .20, 1.30, x, 6.48, z, band);
    box(.62, 22.3, .62, x * 1.11, 20.2, z * 1.11, '#6a4a43', 1);
  }
  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const sx = Math.sin(angle), cz = Math.cos(angle);
    archedFront(m, 3.86, 2.1, 4.8, .42, sx * 2.26, 4.4, cz * 2.26, limestone, angle);
    // Stepped limestone arch keystones & moldings on base walkway and upper belfry arches
    add(new T.BoxGeometry(.42, .58, .54).translate(0, 8.50, 2.46).rotateY(angle), band, 0, 0, 0, 0, 0, 0, 3);
    add(new T.BoxGeometry(.52, .14, .58).translate(0, 8.82, 2.48).rotateY(angle), limestone, 0, 0, 0, 0, 0, 0, 3);
    archedFront(m, 3.58, .54, 2.34, .32, sx * 2.02, 39.80, cz * 2.02, band, angle);
    add(new T.BoxGeometry(.34, .44, .44).translate(0, 41.82, 2.18).rotateY(angle), band, 0, 0, 0, 0, 0, 0, 3);
    // Sharper Roman-style clock bezel, gilded inner ring, backlit ivory dial (finish 7), dark bronze ticks & gilded hands
    add(new T.CircleGeometry(1.19, 28), dark, sx * 2.582, 34.0, cz * 2.582, 0, angle, 0, 0);
    add(new T.CircleGeometry(1.10, 28), '#cfa85c', sx * 2.596, 34.0, cz * 2.596, 0, angle, 0, 0);
    add(new T.CircleGeometry(1.04, 28), '#3b3732', sx * 2.604, 34.0, cz * 2.604, 0, angle, 0, 0);
    add(new T.CircleGeometry(1.00, 28), clockFace, sx * 2.612, 34.0, cz * 2.612, 0, angle, 0, 7);
    function mark(a, radius, w, h, zOff = 2.636, col = dark) {
      const px = Math.sin(a) * radius;
      const py = Math.cos(a) * radius;
      const tick = new T.BoxGeometry(w, h, .024).rotateZ(-a).translate(px, py, zOff).rotateY(angle);
      add(tick, col, 0, 34.0, 0, 0, 0, 0, 0);
    }
    for (let i = 0; i < 12; i++) {
      const major = i % 3 === 0;
      mark(i * Math.PI / 6, major ? .80 : .83, major ? .072 : .042, major ? .25 : .17);
      if (major) mark(i * Math.PI / 6, .95, .048, .048, 2.638, '#cfa85c');
    }
    // Dark bronze hands with subtle gilded center spine & brass boss
    mark(-Math.PI / 3, .26, .088, .58, 2.642, dark);
    mark(-Math.PI / 3, .27, .028, .48, 2.646, '#d4b262');
    mark(Math.PI * .69, .39, .058, .84, 2.650, dark);
    mark(Math.PI * .69, .40, .022, .72, 2.654, '#d4b262');
    add(new T.CircleGeometry(.088, 12), '#d4b262', sx * 2.660, 34.0, cz * 2.660, 0, angle, 0, 0);
    // Authentic sloped limestone light-hood ledge centered directly beneath each clock face
    add(new T.BoxGeometry(1.48, .22, .42).translate(0, 31.86, 2.70).rotateY(angle), band, 0, 0, 0, 0, 0, 0, 3);
    add(new T.BoxGeometry(1.36, .08, .36).translate(0, 31.72, 2.68).rotateY(angle), limestone, 0, 0, 0, 0, 0, 0, 3);
    // Ground-mounted paired architectural LED uplight floodlights flanking each face (clear of archway walkways)
    for (const side of [-1.35, 1.35]) {
      add(new T.BoxGeometry(.22, .12, .22).translate(side, .12, 3.82).rotateY(angle), dark, 0, 0, 0, 0, 0, 0, 0);
      add(new T.BoxGeometry(.34, .18, .24).rotateX(-.42).translate(side, .25, 3.78).rotateY(angle), '#24272c', 0, 0, 0, 0, 0, 0, 0);
      add(new T.BoxGeometry(.28, .04, .19).rotateX(-.42).translate(side, .325, 3.74).rotateY(angle), '#fff0cb', 0, 0, 0, 0, 0, 0, 5);
    }
    add(new T.BoxGeometry(4.66, .20, .24).translate(0, 38.8, 2.31).rotateY(angle), band, 0, 0, 0, 0, 0, 0, 3);
  }
  // 4 recessed corner ground-uplight wells + 4 belfry-floor uplight pods aimed up the corner pilasters & belfry arches
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(new T.CylinderGeometry(.22, .25, .08, 10), '#25282e', sx * 3.16, .11, sz * 3.16, 0, 0, 0, 0);
    add(new T.CylinderGeometry(.15, .15, .04, 10), '#ffeec4', sx * 3.16, .145, sz * 3.16, 0, 0, 0, 5);
    box(.24, .14, .24, sx * 1.36, 38.84, sz * 1.36, dark, 0);
    box(.17, .05, .17, sx * 1.36, 38.92, sz * 1.36, '#fff6df', 5);
  }
  for (const h of [9.3, 21.2, 31.4]) {
    box(5.48, .20, 5.48, 0, h, 0, band);
    box(5.26, .34, 5.26, 0, h - .20, 0, limestone);
  }
  // Subtle recessed soffit inside ground archway (dark stone + compact dusk-only uplight)
  box(3.30, .08, 3.30, 0, 8.92, 0, '#46413b', 3);
  box(1.50, .06, 1.50, 0, 8.86, 0, belfryWarm, 5);
  box(5.06, 5.52, 5.06, 0, 34.2, 0, limestone);
  box(5.28, .26, 5.28, 0, 37.1, 0, band);
  for (const x of [-1.95, 1.95]) for (const z of [-1.95, 1.95]) {
    box(.69, 5.11, .69, x, 39.72, z, band);
    box(.82, .16, .82, x, 40.30, z, limestone);
  }
  // Authentic open carillon belfry: dark shaded stone soffit + compact dusk lantern fixture + visible bronze bell & yoke
  box(3.52, .10, 3.52, 0, 41.76, 0, '#3e3934', 3);
  box(1.48, .06, 1.48, 0, 41.68, 0, belfryWarm, 5);
  add(new T.CylinderGeometry(1.56, 1.56, .06, 16), limestone, 0, 38.74, 0, 0, 0, 0, 3);
  add(new T.CylinderGeometry(.88, .88, .05, 14), belfryWarm, 0, 38.77, 0, 0, 0, 0, 5);
  box(3.25, .18, .24, 0, 40.78, 0, '#3a322d', 0);
  add(new T.CylinderGeometry(.42, .90, 1.06, 14), '#3b322d', 0, 39.92, 0, 0, 0, 0, 0);
  add(new T.CylinderGeometry(.90, .99, .22, 14), '#4c4038', 0, 39.38, 0, 0, 0, 0, 0);
  add(new T.CylinderGeometry(.16, .22, .44, 8), '#3b322d', 0, 40.58, 0, 0, 0, 0, 0);
  box(5.05, .53, 5.05, 0, 42.01, 0, limestone);
  box(5.38, .24, 5.38, 0, 42.41, 0, band);
  // Weathered copper-brown standing-seam spire roof
  add(new T.ConeGeometry(3.60, 5.54, 4).rotateY(Math.PI / 4), '#5e433d', 0, 45.35, 0, 0, 0, 0, 1);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 2 * i;
    for (const x of [-1.27, 0, 1.27]) {
      const from = new T.Vector3(x, 42.52, 2.57).applyAxisAngle(T.Object3D.DEFAULT_UP, a);
      const to = new T.Vector3(0, 48.08, 0);
      const rib = new T.CylinderGeometry(.026, .040, from.distanceTo(to), 4);
      rib.applyQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP, to.clone().sub(from).normalize()));
      rib.translate(...from.add(to).multiplyScalar(.5).toArray());
      add(rib, '#7f6255', 0, 0, 0, 0, 0, 0, 0);
    }
  }
  // Finial base orb + gilded bronze spire tip
  add(new T.SphereGeometry(.18, 10, 8), '#cfa85c', 0, 48.20, 0, 0, 0, 0, 0);
  add(new T.CylinderGeometry(.022, .085, 1.05, 6), '#cfa85c', 0, 48.68, 0, 0, 0, 0, 0);
  m.finish();

  // Merged atmospheric night uplight beams (8 subtle upward ground floodlight cones + ground lens halos + crisp belfry glow) — 1 draw call total
  const glowMat = new T.MeshBasicMaterial({
    map: softGlowTexture('rgba(255,244,214,0.95)', 'rgba(255,212,138,0.42)', 'rgba(245,175,86,0)'),
    vertexColors: true,
    transparent: true,
    opacity: .0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const fxParts = [];
  function addFxGeo(geo, hex) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    const count = g.attributes.position.count;
    const col = new T.Color(hex);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) col.toArray(arr, i * 3);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    fxParts.push(g);
  }
  // Open carillon belfry crisp warm-white interior halo
  addFxGeo(new T.PlaneGeometry(3.4, 3.0).translate(0, 40.25, 0), '#fff4d8');
  addFxGeo(new T.PlaneGeometry(3.4, 3.0).rotateY(Math.PI / 2).translate(0, 40.25, 0), '#fff4d8');
  // Ground archway subtle warm interior halo
  addFxGeo(new T.PlaneGeometry(3.2, 3.2).translate(0, 6.4, 0), '#9b7444');
  addFxGeo(new T.PlaneGeometry(3.2, 3.2).rotateY(Math.PI / 2).translate(0, 6.4, 0), '#9b7444');
  // 8 subtle upward floodlight air-beams (hugging tightly inside the shaft silhouette) + fixture ground glow pools
  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    for (const side of [-1.35, 1.35]) {
      // Soft upward atmospheric light cone hugging the lower shaft without overhanging the tower silhouette
      const beam = new T.PlaneGeometry(1.45, 9.5);
      beam.rotateX(.095).translate(side, 4.9, 3.16).rotateY(angle);
      addFxGeo(beam, '#2a1f11');
      // Soft ground-level lens glow right around each floodlight fixture
      addFxGeo(new T.PlaneGeometry(1.75, 1.75).rotateX(-Math.PI / 2).translate(side, .22, 3.74).rotateY(angle), '#d49e56');
    }
  }
  const fxGeo = mergeGeometries(fxParts);
  for (const p of fxParts) p.dispose();
  const uplightFx = new T.Mesh(fxGeo, glowMat);
  m.model.add(uplightFx);
  return evening => {
    const d = Math.max(0, Math.min(1, (evening - .18) / .64));
    glowMat.opacity = d * d * .44;
    uplightFx.visible = d > .02;
  };
}

function fountainMaterial(material) {
  const ftMat = material.clone();
  const baseCompile = material.onBeforeCompile;
  ftMat.userData.evening = material.userData.evening;
  ftMat.customProgramCacheKey = () => 'purdue-eng-fountain-night-v1';
  ftMat.onBeforeCompile = (shader, renderer) => {
    baseCompile(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 ftLocalPos, ftLocalNorm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nftLocalPos = position; ftLocalNorm = normalize(normal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 ftLocalPos, ftLocalNorm;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float ftNight = smoothstep(.18, .70, landmarkEvening);
        if (ftNight > .005 && isFixtureGlow < .5) {
          vec3 fp = ftLocalPos;
          vec3 fn = normalize(ftLocalNorm);
          float fh = max(0., fp.y);
          float fRad = length(fp.xz);
          vec2 radDir = fRad > .05 ? fp.xz / fRad : vec2(0., 0.);
          float inward = clamp(-dot(fn.xz, radDir), 0., 1.);
          float sideFace = 1. - smoothstep(.35, .88, abs(fn.y));
          float topFace = smoothstep(.20, .82, fn.y);

          // Real Purdue Engineering Fountain night lighting (Robert Youngman / Jones & Phillips):
          // vertical inner-spine light tracks illuminate the 38-ft water plume & inner pylon faces
          // with cool electric cyan-aqua core transitioning into radiant golden-amber toward the top,
          // plus warm architectural plaza uplight grazing the outer parabolic concrete wings & basin rim.
          float goldBand = smoothstep(5.8, 9.4, fh);
          float lowerWarm = (1. - smoothstep(.5, 2.5, fh)) * .55;
          vec3 coreCol = mix(vec3(.34, .92, 1.00), vec3(1.00, .74, .26), goldBand);
          coreCol = mix(coreCol, vec3(1.00, .78, .54), lowerWarm * .55);

          // Strong luminous wash on inner & angled pylon faces near the glowing central water column
          float innerProx = exp(-max(0., fRad - .95) * .62) * smoothstep(.35, .85, fh) * (1. - smoothstep(11.4, 11.9, fh));
          float innerWash = innerProx * (.38 + inward * 1.15 + sideFace * .32);

          // Mirrored stainless-steel center cylinder (r < 0.60, y < 2.95) reflecting bright aqua/white/gold streaks
          float steelCyl = (1. - smoothstep(.48, .66, fRad)) * smoothstep(.42, .62, fh) * (1. - smoothstep(2.75, 3.05, fh));
          vec3 cylCol = mix(vec3(.62, .96, 1.00), vec3(1.00, .86, .64), .25 + .25 * sin(atan(fp.z, fp.x) * 4.0));

          // Soft warm plaza/basin uplight grazing the sweeping outer concrete pylons & limestone basin coping
          float outerWash = smoothstep(.35, 1.1, fh) * (1. - smoothstep(4.5, 11.4, fh)) * exp(-max(0., fRad - 1.2) * .20) * (.22 + sideFace * .26);
          float rimGlow = (1. - smoothstep(.42, .66, fh)) * smoothstep(7.8, 9.45, fRad) * (.24 + topFace * .22);
          vec3 warmPlaza = vec3(1.00, .79, .46);

          totalEmissiveRadiance += diffuseColor.rgb * (
            coreCol * innerWash * 1.05
            + cylCol * steelCyl * .85
            + warmPlaza * (outerWash + rimGlow) * .68
          ) * ftNight;
        }
      `);
  };
  return ftMat;
}

function buildFountain(scene, material, world) {
  const x = .75, z = -4.7, y = world.ground(x, z) + .28;
  const ftMat = fountainMaterial(material);
  const m = masonry(scene, ftMat, 'Engineering Fountain', x, y, z);
  const { add, shape } = m;
  // True hollow circular limestone basin wall + overhanging coping rim framing the recessed shimmering water pool
  function addHollowRing(rOut, rIn, h, yBottom, hex, finish = 3, segs = 36) {
    const outer = new T.Shape();
    outer.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const hole = new T.Path();
    hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
    outer.holes.push(hole);
    const g = new T.ExtrudeGeometry(outer, { depth: h, bevelEnabled: false, curveSegments: segs });
    g.rotateX(-Math.PI / 2);
    g.translate(0, yBottom, 0);
    add(g, hex, 0, 0, 0, 0, 0, 0, finish);
  }
  addHollowRing(9.38, 8.90, .44, 0, limestone, 3, 36);
  addHollowRing(9.42, 8.86, .11, .41, band, 3, 36);
  addHollowRing(8.98, 8.86, .08, .38, '#6d6b64', 3, 36);
  // Submerged dark wet-stone basin floor (top at 0.405 so animated water at 0.498 forms a true ~9cm wading pool)
  add(new T.CylinderGeometry(8.92, 8.92, .05, 36), '#1d333d', 0, .38, 0, 0, 0, 0, 0);
  // Authentic ~2.4m mirrored stainless-steel center jet cylinder (Class of 1939 Water Sculpture)
  add(new T.CylinderGeometry(.42, .45, 2.42, 16), '#b8c3c7', 0, 1.61, 0, 0, 0, 0, 4);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * i / 2 + Math.PI / 4;
    const nx = Math.cos(a), nz = -Math.sin(a);
    const offset = new T.Vector3(0, 0, -.25).applyAxisAngle(T.Object3D.DEFAULT_UP, a);
    const wing = [[1.48, .40], [8.18, .40], [8.18, .68], [7.4, .73], [6.45, .90],
      [5.58, 1.18], [4.8, 1.72], [4.05, 2.43], [3.36, 3.42], [2.82, 4.68],
      [2.38, 6.15], [2.10, 7.7], [1.92, 9.24], [1.85, 11.56], [1.45, 11.56]];
    shape(wing, .56, offset.x, 0, offset.z, i % 2 ? '#a7a49c' : '#b5aea0', a, [], 3);
    // Subtle wet-stone splash zone darkening hugging the lower basin section of each curved pylon
    const wetBase = [[1.47, .40], [8.16, .40], [8.16, .66], [7.38, .71], [6.42, .88],
      [5.56, 1.16], [4.86, 1.62], [1.47, 1.62]];
    const wetOff = new T.Vector3(0, 0, -.27).applyAxisAngle(T.Object3D.DEFAULT_UP, a);
    shape(wetBase, .60, wetOff.x, 0, wetOff.z, '#78736a', a, [], 3);
    for (let j = 0; j < 6; j++) {
      const lo = 1.66 + j * .14;
      shape([[lo, .46], [lo + .045, .46], [lo + 1.28, 2.05], [lo + 1.22, 2.09]],
        .026, -.034 * nz, 0, .031 * nx, j % 2 ? '#82796f' : '#968d7e', a, [], 3);
    }
    // Authentic recessed vertical light-fixture track & glowing dusk-only point lenses along each pylon's inner spine
    add(new T.BoxGeometry(.09, 10.65, .20).translate(1.45, 6.02, .03), dark, 0, 0, 0, 0, a, 0, 0);
    for (let k = 0; k < 10; k++) {
      const ly = 1.10 + k * 1.06;
      const lensCol = k >= 7 ? '#ffc44f' : k <= 1 ? '#ffd8ad' : '#9af4ff';
      add(new T.BoxGeometry(.10, .30, .14).translate(1.41, ly, .03), lensCol, 0, 0, 0, 0, a, 0, 5);
    }
  }
  m.finish();

  // Register Engineering Fountain's nighttime plaza illumination pools in world.lampLights before groundFX.bake runs
  if (Array.isArray(world.lampLights)) {
    world.lampLights.push([x, z, 15.8, .96]);
    for (let i = 0; i < 4; i++) {
      const pa = Math.PI * i / 2 + Math.PI / 4;
      world.lampLights.push([x + Math.cos(pa) * 10.6, z + Math.sin(pa) * 10.6, 8.2, .72]);
    }
  }

  // Animated shimmering fountain basin water with ripples, sky Fresnel, sun glints & dusk underwater uplights
  const waterTime = { value: 0 };
  const runnerUniform = (world.fountainRunner ??= { value: new T.Vector4(0, 0, 0, 0) });
  const waterMat = new T.ShaderMaterial({
    uniforms: {
      uTime: waterTime,
      uEvening: world.evening,
      uSky: world.groundFX?.wetHorizon || { value: new T.Color('#7a8c9c') },
      uRunner: runnerUniform,
    },
    vertexShader: `
      varying vec3 vLocal;
      varying vec3 vWorld;
      void main() {
        vLocal = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uEvening;
      uniform vec3 uSky;
      uniform vec4 uRunner;
      varying vec3 vLocal;
      varying vec3 vWorld;
      void main() {
        vec2 p = vLocal.xz;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float duskLight = smoothstep(.18, .72, uEvening);
        float ring1 = sin(r * 4.8 - uTime * 3.5);
        float ring2 = sin(r * 8.6 - uTime * 5.4 + sin(ang * 4.0) * .9);
        float crossWave = sin(p.x * 3.1 + uTime * 1.45) * cos(p.y * 3.3 - uTime * 1.2);
        float ripple = ring1 * .50 + ring2 * .30 + crossWave * .20;
        vec3 n = normalize(vec3(
          (p.x / max(r, .05)) * (ring1 * .075 + ring2 * .050) + cos(p.x * 3.1 + uTime * 1.45) * .034,
          1.0,
          (p.y / max(r, .05)) * (ring1 * .075 + ring2 * .050) - sin(p.y * 3.3 - uTime * 1.2) * .034
        ));
        vec3 viewDir = normalize(cameraPosition - vWorld);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
        vec3 deepWater = mix(vec3(.13, .29, .37), vec3(.06, .13, .19), duskLight);
        vec3 skyRefl = mix(vec3(.48, .61, .70), uSky * 1.24, .70);
        vec3 col = mix(deepWater, skyRefl, clamp(.26 + fresnel * .70, 0.0, .92));
        // Sparkling daytime sun/sky specular shimmer across ripples
        vec3 sunHalf = normalize(normalize(vec3(.42, .68, .48)) + viewDir);
        float sunSpark = pow(max(dot(n, sunHalf), 0.0), 42.0) * (1.0 - duskLight * .65);
        float glint = smoothstep(.58, .95, ripple) * (.20 + fresnel * .28);
        col += mix(vec3(.86, .93, .97), vec3(.96, .84, .62), duskLight * .55) * (glint + sunSpark * .48);
        // Central jet splash foam ring + crisp basin rim contact highlight + live runner wake ripples
        float splashFoam = (1.0 - smoothstep(.35, 1.62 + sin(ang * 5.0 + uTime * 2.6) * .22, r));
        float rimFoam = smoothstep(8.48, 8.91, r) * .32;
        float wakeFoam = 0.0;
        if (uRunner.w > .005) {
          float rd = length(vWorld.xz - uRunner.xy);
          float wRing = sin(rd * 10.5 - uTime * 9.8) * exp(-rd * 1.15);
          wakeFoam = (smoothstep(.92, .16, rd) * .68 + smoothstep(.28, .92, wRing) * smoothstep(2.8, .3, rd) * .45) * uRunner.w;
        }
        col = mix(col, mix(vec3(.88, .94, .97), vec3(.96, .84, .64), duskLight * .45), clamp(splashFoam * .62 + rimFoam + wakeFoam, 0.0, .86));
        // Warm underwater plaza uplights emerging cleanly at dusk around central jet & 4 pylon bases
        float centerLight = exp(-r * r * .24);
        float pylonGlow = 0.0;
        for (int i = 0; i < 4; i++) {
          float pa = 0.78539816 + float(i) * 1.5707963;
          vec2 lp = vec2(cos(pa), sin(pa)) * 3.4;
          vec2 d = p - lp;
          pylonGlow += exp(-dot(d, d) * .28);
        }
        vec3 uplight = vec3(.96, .66, .30) * centerLight * duskLight * 1.05
          + vec3(.52, .74, .76) * pylonGlow * duskLight * .48;
        col += uplight * (.84 + .16 * ring1);
        gl_FragColor = vec4(col, .95);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
  const waterSurface = new T.Mesh(new T.CircleGeometry(8.91, 40).rotateX(-Math.PI / 2), waterMat);
  waterSurface.position.set(0, .498, 0);
  m.model.add(waterSurface);

  // Fuller, livelier 3-layer fountain spray (440 particles, zero per-frame allocations)
  const count = 440;
  const vertices = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const spread = new Float32Array(count);
  const angle = new Float32Array(count);
  const rise = new Float32Array(count);
  const speed = new Float32Array(count);
  const kind = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    phase[i] = (i * .61803399) % 1;
    angle[i] = 2 * Math.PI * ((i * .381966) % 1);
    const r1 = (i * .754877) % 1;
    const r2 = (i * .414214) % 1;
    if (i < 245) {
      // Surging central water column
      kind[i] = 0;
      spread[i] = .07 + r1 * .32;
      rise[i] = 8.4 + r2 * 2.8;
      speed[i] = .76 + r1 * .14;
      colors[i * 3] = .86; colors[i * 3 + 1] = .95; colors[i * 3 + 2] = .98;
    } else if (i < 375) {
      // Sparkling outward falling plume droplets
      kind[i] = 1;
      spread[i] = .42 + r1 * 1.32;
      rise[i] = 5.8 + r2 * 3.8;
      speed[i] = .58 + r2 * .14;
      colors[i * 3] = .74; colors[i * 3 + 1] = .88; colors[i * 3 + 2] = .94;
    } else {
      // Low foaming base splash mist ring
      kind[i] = 2;
      spread[i] = .48 + r1 * 1.48;
      rise[i] = .45 + r2 * 1.15;
      speed[i] = 1.08 + r1 * .28;
      colors[i * 3] = .88; colors[i * 3 + 1] = .94; colors[i * 3 + 2] = .96;
    }
  }
  const drops = new T.BufferGeometry();
  drops.setAttribute('position', new T.BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage));
  drops.setAttribute('color', new T.BufferAttribute(colors, 3));
  const dropTex = softGlowTexture('rgba(255,255,255,0.96)', 'rgba(220,242,248,0.58)', 'rgba(200,230,240,0)');
  const sprayMat = new T.PointsMaterial({
    map: dropTex,
    color: '#d4ebf2',
    vertexColors: true,
    size: .27,
    opacity: .84,
    transparent: true,
    depthWrite: false,
  });
  const spray = new T.Points(drops, sprayMat);
  spray.boundingSphere = new T.Sphere(new T.Vector3(0, 5.6, 0), 6.5);
  m.model.add(spray);

  // Merged additive luminous night water-plume & vertical inner-spine bloom (1 draw call, zero midday bleed)
  const plumeMat = new T.MeshBasicMaterial({
    map: softGlowTexture('rgba(255,255,255,0.96)', 'rgba(220,248,255,0.44)', 'rgba(180,230,255,0)'),
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const pParts = [];
  function addPlumeQuad(w, h, px, py, pz, ry, hex) {
    const g = new T.PlaneGeometry(w, h).toNonIndexed();
    if (ry) g.rotateY(ry);
    g.translate(px, py, pz);
    const cnt = g.attributes.position.count;
    const col = new T.Color(hex);
    const arr = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) col.toArray(arr, i * 3);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    pParts.push(g);
  }
  for (const ry of [0, Math.PI / 2]) {
    // Luminous lower-to-mid electric aqua/cyan water column
    addPlumeQuad(2.45, 7.2, 0, 4.25, 0, ry, '#5fe8ff');
    // Radiant golden-amber upper water plume crown (matching Purdue night photography)
    addPlumeQuad(2.15, 4.8, 0, 8.85, 0, ry, '#ffbe48');
    // Soft aqua-white splash shimmer around the mirrored stainless-steel base cylinder
    addPlumeQuad(2.90, 2.8, 0, 1.85, 0, ry, '#a2f6ff');
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * i / 2 + Math.PI / 4;
    const lx = Math.cos(a) * 1.36, lz = -Math.sin(a) * 1.36;
    addPlumeQuad(.62, 5.4, lx, 4.1, lz, a + Math.PI / 2, '#62ecff');
    addPlumeQuad(.58, 3.6, lx, 9.1, lz, a + Math.PI / 2, '#ffc24c');
  }
  const plumeGeo = mergeGeometries(pParts);
  for (const g of pParts) g.dispose();
  const plumeFx = new T.Mesh(plumeGeo, plumeMat);
  plumeFx.visible = false;
  m.model.add(plumeFx);

  let seconds = 0;
  return dt => {
    seconds += dt;
    waterTime.value = seconds;
    const evening = world.evening.value;
    const dusk = Math.max(0, Math.min(1, (evening - .18) / .54));
    sprayMat.color.setRGB(.90 + dusk * .18, .96 + dusk * .08, .99 + dusk * .04);
    sprayMat.opacity = .84 + dusk * .12;
    plumeFx.visible = dusk > .02;
    if (plumeFx.visible) {
      const shimmer = .93 + .07 * Math.sin(seconds * 3.1);
      plumeMat.opacity = dusk * dusk * .70 * shimmer;
    }
    for (let i = 0; i < count; i++) {
      const age = (phase[i] + seconds * speed[i]) % 1;
      const k = kind[i];
      const rad = k === 0
        ? (.05 + age * age * .92) * spread[i]
        : k === 1
          ? (.08 + age * (.35 + age * .75)) * spread[i]
          : (.22 + age * .95) * spread[i];
      const a = angle[i] + (k === 2 ? seconds * .35 : 0);
      vertices[i * 3] = Math.cos(a) * rad;
      vertices[i * 3 + 1] = .50 + 4 * rise[i] * age * (1 - age);
      vertices[i * 3 + 2] = Math.sin(a) * rad;
    }
    drops.attributes.position.needsUpdate = true;
  };
}

function buildUnion(scene, material, b) {
  const m = masonry(scene, material, 'Purdue Memorial Union', 228.45, b.y, 448.7);
  const { add, box, shape } = m;
  box(24.1, 26.1, 11, 0, 13.05, -5.48, '#825f50', 1);
  for (const x of [-11.25, 11.25]) {
    box(1.85, 27.1, 11.15, x, 13.55, -5.42, brick, 1);
    for (let j = 0; j < 6; j++) box(1.92, .20, 11.30, x, 18.2 + 1.72 * j, -5.41, limestone, 3);
    // Crisp Indiana limestone corner quoins along lower tower piers
    for (let q = 0; q < 7; q++) {
      const qy = 1.8 + q * 2.25;
      const qw = q % 2 === 0 ? .58 : .42;
      box(qw, .56, .24, x + Math.sign(x) * (.94 - qw * .48), qy, .20, band, 3);
    }
  }
  for (const y of [20.2, 23.8, 25.4]) box(24.2, .22, 11.25, 0, y, -5.44, limestone, 3);
  // Crisp Gothic roofline battlements & limestone coping corbels
  box(24.4, .32, 11.4, 0, 26.26, -5.42, band, 3);
  for (const x of [-9.3, -5.6, 0, 5.6, 9.3]) {
    box(.40, 3.65, .28, x, 25.35, .19, band, 3);
    box(2.25, .42, .56, x, 26.74, .27, brick, 1);
    box(2.38, .14, .64, x, 27.00, .27, band, 3);
  }
  // Central monumental entrance portico & limestone pilasters
  box(13.8, 9.1, .66, 0, 4.57, .50, limestone, 3);
  box(9.8, 6.65, .34, 0, 10.52, .91, band, 3);
  for (const x of [-5.75, 5.75]) {
    box(1.36, 13.6, .92, x, 6.85, .82, limestone, 3);
    box(1.52, .30, 1.06, x, 13.75, .82, band, 3);
  }
  function windows(x, y, w, h, z, columns) {
    const trim = [[-w / 2, 0], [w / 2, 0], ...archTop(w, h)];
    shape(trim, .12, x, y, z, limestone, 0, [], 3);
    const inset = w - .46;
    shape([[-inset / 2, 0], [inset / 2, 0], ...archTop(inset, h - .21)],
      .06, x, y + .18, z + .13, windowLight, 0, [], 5);
    for (let j = 1; j < columns; j++) {
      const dx = -inset / 2 + j * inset / columns;
      const height = h - .27 + Math.sqrt((inset / 2) ** 2 - dx ** 2);
      box(.105, height, .09, x + dx, y + height / 2 + .18, z + .225, band, 3);
    }
    box(inset, .12, .095, x, y + h * .58, z + .22, band, 3);
    box(w + .26, .16, .24, x, y - .06, z + .11, band, 3);
  }
  // Iconic Great Hall stained-glass windows (Grand 3-flight South Entrance stairs & Gothic portal live in pmu-entrance.js)
  box(8.30, 5.18, .12, 0, 11.20, 1.12, windowLight, 5);
  for (let i = -3; i <= 3; i++) box(.10, 5.22, .10, i * 1.12, 11.20, 1.22, band, 3);
  for (const y of [10.45, 12.65]) box(8.30, .13, .10, 0, y, 1.22, band, 3);
  windows(0, 15.3, 8.8, 3.8, .20, 7);
  const roof = (left, right, z, width) => {
    // Long wing roofs are triangular prisms with the ridge aligned to State Street.
    const g = new T.ExtrudeGeometry(new T.Shape([
      new T.Vector2(-width / 2, 0), new T.Vector2(width / 2, 0), new T.Vector2(0, 4.25),
    ]), { depth: right - left, bevelEnabled: false });
    add(g, slate, left, 18.9, z, 0, Math.PI / 2, 0, 2);
  };
  roof(179 - 228.45, -12.4, -17.4, 28.3);
  roof(12.4, 273.9 - 228.45, -20.0, 25.8);

  // Clean continuous limestone ashlar wing cladding behind arched bays so OSM rectangular
  // facade windows never clip or fight with PMU's Gothic arched bays.
  // Left wing (-49.2 .. -12.1) — extended down to y = -2.0m for sunken West Terrace
  box(37.2, 20.9, .30, -30.65, 8.45, -3.50, limestone, 3);
  for (const sy of [1.25, 4.85, 12.55, 18.65]) box(37.4, .24, .42, -30.65, sy, -3.38, band, 3);
  for (const px of [-48.2, -40, -32, -24, -15.8]) box(.56, 18.6, .34, px, 9.35, -3.34, band, 3);
  for (const x of [-44, -36, -28, -20]) {
    windows(x, 1.48, 2.75, 1.68, -3.32, 3);
    windows(x, 5.35, 3.25, 4.18, -3.32, 3);
    windows(x, 13.0, 2.48, 2.12, -3.33, 2);
  }
  // Inner right wing (12.1 .. 25.1) — extended down to y = -2.0m for sunken East Terrace
  box(13.0, 20.9, .30, 18.6, 8.45, -8.52, limestone, 3);
  for (const sy of [1.25, 4.85, 12.55, 18.65]) box(13.2, .24, .42, 18.6, sy, -8.40, band, 3);
  for (const px of [12.9, 18.7, 24.5]) box(.52, 18.6, .34, px, 9.35, -8.36, band, 3);
  // Outer right wing (34.9 .. 44.8)
  box(10.0, 18.9, .30, 39.85, 9.45, -7.48, limestone, 3);
  for (const sy of [.75, 4.85, 12.55, 18.65]) box(10.2, .24, .42, 39.85, sy, -7.36, band, 3);
  for (const px of [35.1, 39.75, 44.6]) box(.50, 18.6, .34, px, 9.35, -7.32, band, 3);
  for (const x of [15.9, 21.5, 37.5, 42]) {
    const z = x < 25 ? -8.34 : -7.30;
    windows(x, x < 25 ? 1.48 : 1.15, 2.75, x < 25 ? 1.68 : 1.85, z, 3);
    windows(x, 5.35, 3.25, 4.18, z, 3);
    windows(x, 13.0, 2.48, 2.12, z, 2);
  }
  m.finish();
}

export function buildMall(scene, material, world) {
  if (material?.userData?.evening) material.userData.evening.value = world.evening.value;
  const tower = world.buildings.find(b => b.id === 301837711);
  const updateTower = tower ? buildTower(scene, material, tower) : null;
  const union = world.buildings.find(b => b.id === 117146490);
  if (union) buildUnion(scene, material, union);
  const updateFountain = buildFountain(scene, material, world);
  const update = dt => {
    if (material?.userData?.evening) material.userData.evening.value = world.evening.value;
    if (updateTower) updateTower(world.evening.value);
    updateFountain(dt);
  };
  update(0);
  return update;
}
