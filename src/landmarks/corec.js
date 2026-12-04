import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkMaterial } from '../facades.js';

export const COREC_ID = 128488703;
export const COREC_HEIGHT = 26;

const brick = '#7e5045';
const coping = '#aba397';
const stone = '#cabfb0';
const sill = '#8e887f';
const metal = '#5f6a70';
const mullion = '#4c5760';
const shadow = '#444f53';
const soffit = '#b8ac99';
const paving = '#a19b90';
const windowTints = ['#8fa8bc', '#95adc0', '#819cb3', '#869fb1'];

export function buildCorec(scene, world) {
  const building = world.buildings.find(({ id }) => id === COREC_ID);
  if (!building) return;

  const model = new T.Group();
  model.name = 'CoRec';
  model.position.set(building.x, building.y, building.z);
  const solid = [];
  const glass = [];

  function add(source, color, list = solid, light = 0) {
    const geometry = source.index ? source.toNonIndexed() : source;
    if (geometry !== source) source.dispose();
    geometry.deleteAttribute('uv');
    const rgb = new T.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    if (list === solid) {
      geometry.setAttribute('corecLight', new T.BufferAttribute(new Float32Array(colors.length / 3).fill(light), 1));
    }
    list.push(geometry);
  }

  function face(a, b, c, d, color, list) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    geometry.computeVertexNormals();
    add(geometry, color, list);
  }

  function flat(ring, y, color) {
    const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x - building.x, building.z - z)));
    add(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0), color);
  }

  function edge(a, b, side = 1) {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const length = Math.hypot(dx, dz);
    const nx = side * dz / length;
    const nz = side * -dx / length;
    const yaw = Math.atan2(nx, nz);
    const pos = (u, y, depth = 0) => [
      a[0] - building.x + dx * u / length + nx * depth,
      y,
      a[1] - building.z + dz * u / length + nz * depth,
    ];
    function box(from, to, floor, ceiling, depth, thickness, color, light) {
      add(new T.BoxGeometry(to - from, ceiling - floor, thickness).rotateY(yaw)
        .translate(...pos((from + to) / 2, (ceiling + floor) / 2, depth)), color, solid, light);
    }
    function panel(from, to, floor, ceiling, depth, color, list) {
      const quad = [pos(from, floor, depth), pos(from, ceiling, depth), pos(to, ceiling, depth), pos(to, floor, depth)];
      if (side < 0) quad.reverse();
      face(...quad, color, list);
    }
    return { length, yaw, pos, box, panel };
  }

  // Keep the gym and support wings on the mapped polygon. Only the atrium and the
  // south fitness pavilion rise above this roof line.
  const ring = building.ring;
  const clockwise = ring.reduce((area, [x, z], i) => {
    const [nextX, nextZ] = ring[(i + 1) % ring.length];
    return area + x * nextZ - nextX * z;
  }, 0) > 0;
  flat(ring, 15.7, '#585458');
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const n = edge(a, b, clockwise ? 1 : -1);
    if (n.length < .12) continue;
    const east = a[0] > -698 && b[0] > -698;
    const atriumEdge = east && Math.min(a[1], b[1]) >= -18.1 && Math.max(a[1], b[1]) <= 18.6 && !(Math.abs(a[1] + 18) < .2 && Math.abs(b[1] + 18) < .2);
    const fitnessEdge = east && Math.min(a[1], b[1]) > 15 && Math.max(a[1], b[1]) < 60;
    const southPavilion = Math.min(a[1], b[1]) > 114.8;
    const westEntryEdge = a[0] < -775 && b[0] < -775 && Math.min(a[1], b[1]) < 4 && Math.max(a[1], b[1]) > 1;
    if (atriumEdge || fitnessEdge || southPavilion || westEntryEdge) continue;
    n.panel(0, n.length, -2.2, 15.66, 0, brick);
    n.box(-.01, n.length + .01, 15.60, 15.84, .02, .17, coping);
    n.box(0, n.length, -1.6, .58, .003, .08, '#8e8478');
    if (n.length > 11) {
      const strip = n.length * .64;
      const start = (n.length - strip) / 2;
      const high = east ? 10.45 : 12.8;
      n.box(start, start + strip, high - .42, high + .60, .06, .065, stone);
      n.box(start + .15, start + strip - .15, high - .31, high + .49, .105, .018, '#394b56');
      for (let j = 1; j < 11; j++) {
        const x = start + strip * j / 11;
        n.box(x - .031, x + .031, high - .32, high + .52, .13, .09, mullion);
      }
    }
  }

  function curtain(wall, from, to, lower, upper, bays, tiers, depth = 0) {
    for (let i = 0; i < bays; i++) {
      const left = T.MathUtils.lerp(from, to, i / bays);
      const right = T.MathUtils.lerp(from, to, (i + 1) / bays);
      for (let j = 0; j < tiers.length - 1; j++) {
        const bottom = lower + (upper - lower) * tiers[j];
        const top = lower + (upper - lower) * tiers[j + 1];
        wall.panel(left + .04, right - .04, bottom + .034, top - .034, depth,
          windowTints[(i * 5 + j * 3) % windowTints.length], glass);
      }
      wall.box(left - .045, left + .045, lower, upper, depth, .15, mullion);
    }
    wall.box(to - .04, to + .04, lower, upper, depth, .15, mullion);
    for (const fraction of tiers) {
      const y = lower + (upper - lower) * fraction;
      wall.box(from, to, y - .05, y + .05, depth + .008, .19, metal);
    }
  }

  function atriumInterior(wall, floor, top) {
    const end = wall.length;
    wall.box(.04, end - .08, floor - .22, top, -9.2, .4, '#a39585', .32);
    for (const y of [floor, 7.8, 14.45, 21.2]) {
      wall.box(.03, end, y - .25, y, -4.55, 9.2, '#a39379', .23);
      wall.box(.03, end, y - .08, y + .05, -2.8, .15, '#c9b895', .40);
      for (let i = 1; i <= 8; i++) {
        const u = end * i / 9;
        wall.box(u - .035, u + .035, y - .30, y - .25, -4.6, 6.6, '#edd6a1', 1.45);
      }
    }
    for (let i = 1; i < 7; i++) {
      const u = end * i / 7;
      wall.box(u - .21, u + .21, floor, top - .35, -4.1, .54, '#b7a998', .24);
    }
    // Angular pieces inside the glass suggest the atrium's climbing wall.
    for (let i = 0; i < 13; i++) {
      const u = end * .21 + i * .63;
      const depth = -5.9 + Math.sin(i * 1.1) * .35;
      wall.box(u, u + .70, floor, 12.4 + Math.sin(i * .37) * 1.9, depth, .79,
        ['#9a8a71', '#b49e7b', '#8b7a66'][i % 3], .45);
    }
  }

  function canopy(wall, from, to, near, far, high, thickness) {
    const a = wall.pos(from, high, near);
    const b = wall.pos(to, high, near);
    const c = wall.pos(to + 1.85, high, far);
    const d = wall.pos(from, high, far);
    face(a, b, c, d, '#78716c');
    const low = [a, b, c, d].map(([x, y, z]) => [x, y - thickness, z]);
    face(...low.slice().reverse(), soffit);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face([a,b,c,d][j], [a,b,c,d][i], low[i], low[j], stone);
    }
  }

  const east = edge([-689.08, -18.0], [-678.83, 17.42]);
  const atriumReturn = edge([-678.83, 17.42], [-691.58, 17.43]);
  const atriumNorth = edge([-698.90, -15.05], [-689.08, -18.0]);
  const span = east.length;
  atriumInterior(east, .33, 24.55);
  east.box(-.95, .13, .27, 25.55, -.08, 1.10, stone);
  east.box(span - .08, span + .32, .35, 6.6, -.85, .72, coping);
  east.box(.08, span, 6.55, 7.82, -.08, .45, '#466474');
  curtain(east, .16, span - .06, 7.82, 24.45, 17, [0, .23, .52, .80, 1]);
  curtain(east, .18, span - .08, .35, 6.56, 16, [0, .56, 1], -.56);
  curtain(atriumReturn, .03, atriumReturn.length, 7.82, 24.45, 6, [0, .23, .52, .80, 1]);
  atriumNorth.box(0, atriumNorth.length, 6.52, 25.31, -.13, .42, '#999186', .12);
  atriumReturn.box(0, atriumReturn.length, 6.55, 7.82, -.12, .40, '#466474');
  atriumReturn.box(0, atriumReturn.length, .34, 6.56, -.15, .40, shadow);
  east.box(-1, span + .06, 24.45, 25.37, -5.27, 10.5, soffit, .2);
  east.box(.005, span + .06, 24.41, 24.44, -5.27, .19, '#edd6a1', .95);
  east.box(-.05, span + .06, 15.68, 24.46, -10.46, .25, coping);
  canopy(east, -.98, span + .45, -.03, 3.7, COREC_HEIGHT, .95);
  atriumReturn.box(-.08, atriumReturn.length + .05, 25.05, 25.99, -.20, .78, stone);
  east.box(.18, 6.85, .42, 5.82, -.45, .12, '#555755');
  for (let i = 0; i < 23; i++) {
    const y = .49 + i * .23;
    east.box(.26, 6.74, y, y + .035, -.36, .075, '#808178');
  }

  const entranceStart = span * .46;
  const entranceEnd = span + 1.3;
  east.box(entranceStart, entranceEnd, 4.32, 4.92, 1.38, 3.32, stone);
  east.box(entranceStart, span - 1.65, .34, .56, .72, 1.99, sill);
  curtain(east, entranceStart + .96, span - .29, .52, 4.33, 8, [0, .65, 1], 1.62);
  for (let i = 2; i <= 5; i++) {
    const u = entranceStart + i * (span - entranceStart) / 8;
    east.box(u - .31, u + .31, 1.51, 1.57, 1.73, .095, metal);
  }

  const fitness = edge([-689.96, 17.55], [-691.54, 56.63]);
  const width = fitness.length;
  fitness.box(0, width, -.85, .48, -.04, .08, sill);
  fitness.box(0, width, .48, 17.10, -5.3, .24, '#9e8f79', .29);
  for (const y of [5.65, 11.08, 16.58]) {
    fitness.box(0, width, y - .15, y + .20, -2.64, 5.5, '#ac9e86', .32);
    fitness.box(0, width, y - .16, y + .04, -.21, .37, '#576577');
    for (let i = 1; i < 12; i++) {
      const u = i * width / 12;
      fitness.box(u - .043, u + .043, y - .22, y - .14, -2.85, 3.5, '#edd6a1', 1.76);
    }
  }
  curtain(fitness, 0, width, .55, 17.05, 27, [0, .17, .38, .58, .77, 1]);
  for (let i = 0; i <= 6; i++) {
    const u = i * width / 6;
    fitness.box(u - .31, u + .31, .35, 17.56, .03, .62, stone);
  }
  fitness.box(-.12, width + .16, 17.05, 17.75, -2.4, 6.25, stone);
  fitness.box(-.05, width + .08, 17.75, 17.94, -2.4, 6.38, '#7d7872');
  const southJoint = edge([-691.59, 56.64], [-696.76, 56.69]);
  southJoint.box(.01, southJoint.length, -2, 17.7, -.02, .25, brick);

  // The glazed south fitness pavilion sits above a low band of basement windows.
  const south = edge([-747, 117.7], [-704.1, 115.5], -1);
  const southEnd = south.length;
  south.box(0, southEnd, -1.5, .53, -.17, .50, brick);
  south.box(-.13, southEnd + .13, .53, 15.40, -4.62, .33, '#aaa086', .33);
  south.box(0, southEnd, 3.17, 4.37, -.06, .81, '#a09586');
  south.box(-.12, southEnd + .19, 15.36, 15.89, .32, 1.46, stone);
  south.box(.04, .92, 3.17, 15.55, .19, 1.04, stone);
  south.box(southEnd - .49, southEnd + .11, -1.5, 15.53, -.08, .48, coping);
  curtain(south, .35, southEnd - .52, .55, 3.10, 20, [0, .55, 1], -.58);
  curtain(south, .91, southEnd - .50, 4.37, 15.35, 28, [0, .46, .65, 1]);
  south.box(1, southEnd - .53, 8.68, 8.84, .16, .35, '#434d57');
  for (let i = 1; i < 14; i++) {
    const u = southEnd * i / 14;
    south.box(u, u + .045, 14.96, 15.03, -2.55, 3.4, '#edd6a1', 1.46);
  }

  const west = edge([-777.55, -9.2], [-774.90, 4.68], -1);
  west.box(-.85, west.length + .85, 12.6, 15.83, .45, 2.13, stone);
  west.box(-.58, west.length + .67, 12.53, 12.79, -.67, 1.5, coping);
  west.box(-.6, -.05, -.6, 12.82, -.12, 1.43, stone);
  west.box(west.length, west.length + .66, -.6, 12.82, -.12, 1.43, stone);
  west.box(0, west.length, -.61, 12.53, -3.8, .22, '#9f8e74', .33);
  for (const y of [3.3, 8.4, 12.3]) {
    west.box(0, west.length, y - .07, y + .10, -2.1, 3.3, '#afa18b', .35);
  }
  const westNorth = edge([-779.1, -12], [-777.55, -9.2], -1);
  westNorth.box(-.05, westNorth.length, -2.05, 15.67, .002, .28, brick);
  const westSouthSeal = edge([-774.90, 4.68], [-776.10, 4.70], -1);
  westSouthSeal.box(-.05, westSouthSeal.length + .05, -2.0, 15.66, -.10, .42, brick);
  curtain(west, 0, west.length, .20, 12.53, 9, [0, .23, .48, .77, 1]);
  west.box(-.08, west.length + .2, 3.45, 3.86, .56, 1.89, coping);

  function pavement(ring, color, height = .34) {
    const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x - building.x, building.z - z)));
    const geo = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
    const attr = geo.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      attr.setY(i, world.ground(attr.getX(i) + building.x, attr.getZ(i) + building.z) - building.y + height);
    }
    geo.computeVertexNormals();
    add(geo, color);
  }
  pavement([[-691.3,-18.1],[-677,-16.8],[-676.8,18.55],[-677.5,38.7],[-679,56.5],[-691.7,56.75],
    [-689.9,17.85],[-678.45,17.52]], paving);
  for (let i = 0; i < 7; i++) {
    const x = -669.1 + i * .76;
    pavement([[x, 12.3], [x + .40, 12.3], [x + .22, 16.75], [x - .18, 16.75]], '#b8b2a2', .41);
  }
  for (const [x, z, length, yaw] of [[-680, 23.4, 5.25, .07], [-682.7, -1.7, 6.2, -.1], [-682.3, 44.6, 7, 0]]) {
    const y = world.ground(x, z) - building.y;
    add(new T.BoxGeometry(1.69, .47, length).rotateY(yaw)
      .translate(x - building.x, y + .45, z - building.z), '#9e8f7e');
    add(new T.BoxGeometry(1.49, .10, length - .25).rotateY(yaw)
      .translate(x - building.x, y + .73, z - building.z), '#42513c');
    for (let i = 0; i < 5; i++) {
      add(new T.IcosahedronGeometry(.58, 0).scale(1, .45, 1.32)
        .translate(x - building.x + .18 * (i % 2), y + .87 + (i % 3) * .04,
          z - building.z + (i - 2) * (length / 5)), i % 2 ? '#4d5e42' : '#3a4d3a');
    }
  }

  function batch(parts, material) {
    const geometry = mergeGeometries(parts);
    parts.forEach(part => part.dispose());
    model.add(new T.Mesh(geometry, material));
  }
  const masonry = landmarkMaterial(world.evening);
  const masonryShader = masonry.onBeforeCompile;
  masonry.customProgramCacheKey = () => 'CoRec masonry and interior light';
  masonry.onBeforeCompile = (shader, renderer) => {
    masonryShader(shader, renderer);
    shader.uniforms.corecEvening = world.evening;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float corecLight; varying float corecGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ncorecGlow = corecLight;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float corecEvening; varying float corecGlow;')
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nfloat corecDusk = smoothstep(.18, .72, corecEvening);\ntotalEmissiveRadiance += mix(diffuseColor.rgb, vec3(1.0, .82, .50), .28) * corecGlow * (.10 + corecDusk * 2.05);');
  };
  batch(solid, masonry);
  // Gleaming sky-reflective architectural curtain-wall glass (single draw call, zero extra textures)
  const glassMat = new T.MeshLambertMaterial({
    vertexColors: true, transparent: true, opacity: .38, depthWrite: false,
  });
  glassMat.customProgramCacheKey = () => 'CoRec sky-reflective curtain glass';
  glassMat.onBeforeCompile = shader => {
    shader.uniforms.corecGlassEvening = world.evening;
    shader.uniforms.corecGlassSky = world.groundFX?.wetHorizon || { value: new T.Color('#7a90a4') };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 corecGlassWorld, corecGlassNormal;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        corecGlassWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        corecGlassNormal = normalize(mat3(modelMatrix) * normal);
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float corecGlassEvening; uniform vec3 corecGlassSky;\nvarying vec3 corecGlassWorld, corecGlassNormal;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 gN = normalize(corecGlassNormal);
        vec3 gV = normalize(cameraPosition - corecGlassWorld);
        float gDusk = smoothstep(.18, .72, corecGlassEvening);
        float gFr = pow(1.0 - abs(dot(gV, gN)), 2.8);
        vec3 gRefl = reflect(-gV, gN);
        float gSkyGrad = smoothstep(-.20, .68, gRefl.y);
        float gDiag = smoothstep(.34, .92, sin((corecGlassWorld.x - corecGlassWorld.z) * .54 + corecGlassWorld.y * .88) * .5 + .5) * .18;
        vec3 gSkyCol = mix(vec3(.26, .36, .44), max(corecGlassSky * 1.22, vec3(.52, .66, .78)), gSkyGrad) * mix(1.0, .38, gDusk);
        vec3 gBase = diffuseColor.rgb * mix(.52, .28, gDusk);
        diffuseColor.rgb = mix(gBase, gSkyCol, clamp(.22 + gFr * .68 + gDiag, 0.0, .92));
        diffuseColor.a = clamp((.20 + gFr * .52 + gDiag * .42) * mix(1.0, .68, gDusk), .16, .74);
      `)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += gSkyCol * (.10 + gFr * .34 + gDiag * .24) * (1.0 - gDusk * .68);
      `);
  };
  batch(glass, glassMat);

  const sign = document.createElement('canvas');
  sign.width = 1536;
  sign.height = 64;
  const context = sign.getContext('2d');
  context.clearRect(0, 0, sign.width, sign.height);
  context.font = '600 46px Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.shadowColor = 'rgba(255,248,236,0.40)';
  context.shadowOffsetY = 1.5;
  context.fillStyle = '#363835';
  context.fillText('FRANCE A. CÓRDOVA RECREATIONAL SPORTS CENTER', sign.width / 2, sign.height / 2, sign.width - 22);
  const texture = new T.CanvasTexture(sign);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const label = new T.Mesh(new T.PlaneGeometry(entranceEnd - entranceStart - .42, .60),
    new T.MeshLambertMaterial({ map: texture, transparent: true, depthWrite: false }));
  label.position.set(...east.pos((entranceStart + entranceEnd) / 2, 4.63, 3.07));
  label.rotation.y = east.yaw;
  model.add(label);
  scene.add(model);
}
