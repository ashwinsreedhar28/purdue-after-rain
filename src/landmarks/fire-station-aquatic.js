import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ============================================================================
// COREC / 3RD ST WEST CORRIDOR LANDMARKS:
//  1. Clayton W. DeMent Fire Station — Purdue Fire Department (OSM 158620152)
//     1250 Third St: 2-story red-brick & Indiana-limestone firehouse (8.6 m)
//     with 4 red-and-glass roll-up apparatus bay doors, brushed-concrete fire
//     apron, red fire-lane curbs, yellow safety bollards, red bay beacons,
//     flagpole, hydrant, illuminated Purdue Fire Dept header sign, and parked
//     PUFD Rescue utility truck.
//  2. Morgan J. Burke Boilermaker Aquatic Center (OSM 128488697)
//     13.8 m natatorium adjoining CoRec: Purdue red-brown brick, Indiana-limestone
//     water-table & rhythmic vertical pilasters, expansive turquoise-tinted
//     natatorium clerestory glass glowing aqua at dusk, stepped dark-metal
//     clear-span pool roof monitor, and south 3rd St entrance vestibule.
//  3. Aquatic / Fire Services Annex (OSM 936976277)
//     1-story (5.2 m) Purdue red-brick & limestone utility/annex pavilion
//     with louvered vents, steel service doors, and dark-metal coping.
//  4. John C. Smalley Center (OSM 158619961)
//     1-story (5.8 m) Purdue red-brick & limestone Housing & Food Services
//     administration building with recessed ribbon windows & glass vestibules.
//
// Budget: 4 draw calls total, <= 18k tris, lazy-loaded & distance-culled.
// ============================================================================

export const FIRE_STATION_ID = 158620152;
export const AQUATIC_CENTER_ID = 128488697;
export const AQUATIC_ANNEX_ID = 936976277;
export const SMALLEY_CENTER_ID = 158619961;

export const fireStationAquaticIds = [
  FIRE_STATION_ID,
  AQUATIC_CENTER_ID,
  AQUATIC_ANNEX_ID,
  SMALLEY_CENTER_ID,
];

export const fireStationAquaticHeights = {
  [FIRE_STATION_ID]: 8.6,
  [AQUATIC_CENTER_ID]: 13.8,
  [AQUATIC_ANNEX_ID]: 5.2,
  [SMALLEY_CENTER_ID]: 5.8,
};

export const fireStationAquaticLandmarks = [
  [
    'DeMent Fire Station',
    'Purdue Fire Department',
    -863.9,
    97.0,
    [-854.5, 139.0, 0.08],
    '1250 W. Third St.',
    [-854.5, 135.5],
    [-854.5, 114.0],
  ],
  [
    'Boilermaker Aquatic Center',
    'Morgan J. Burke Boilermaker Aquatic Center',
    -802.4,
    53.2,
    [-836.0, 108.0, 0.08],
    '355 N. Martin Jischke Dr.',
    [-828.0, 104.0],
    [-804.0, 74.0],
  ],
];

const P = {
  brick: '#8a4a3c',
  brickDeep: '#723a2f',
  brickWarm: '#965445',
  limestone: '#d4cab5',
  limestoneLight: '#e0d8c6',
  limestoneShade: '#b8ae99',
  concrete: '#b7b3aa',
  concreteApron: '#c5c1b8',
  roofLight: '#bebcb5',
  roofDark: '#3f454d',
  metalDark: '#262b32',
  metalSilver: '#c6cdd4',
  fireRed: '#b82522',
  fireRedDark: '#8b1917',
  fireGold: '#d8b45c',
  safetyYellow: '#e0b228',
  glassDark: '#283c48',
  glassWarm: '#d7c59d',
  glassAqua: '#4b7e8d',
  glassAquaGlow: '#7ad4e2',
  shrub: '#325634',
  shrubAlt: '#3e663b',
  mulch: '#443528',
  glowWarm: '#ffd996',
  glowRed: '#ff3428',
  glowAqua: '#8de2ee',
};

function makeBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(source, hex, finish = 0) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const count = g.attributes.position.count;
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(count * 2), 2));
    }
    const count = g.attributes.position.count;
    tmpColor.set(hex);
    const colors = new Float32Array(count * 3);
    const finishes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
      finishes[i] = finish;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    g.setAttribute('finish', new T.BufferAttribute(finishes, 1));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, hex, finish = 0, yaw = 0) {
    if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function quad(w, h, x, y, z, hex, finish = 0, yaw = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function cyl(rt, rb, h, x, y, z, hex, finish = 0, segs = 10, rx = 0, ry = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    add(g, hex, finish);
  }

  function shrub(rx, ry, rz, x, y, z, hex = P.shrub) {
    const g = new T.IcosahedronGeometry(1, 0);
    g.scale(rx, ry, rz);
    g.translate(x, y, z);
    add(g, hex, 0);
  }

  function extrudeRing(ring, y0, height, hex, finish = 0) {
    if (!ring || ring.length < 3 || height <= 0.01) return;
    const shape = new T.Shape(ring.map(([px, pz]) => new T.Vector2(px, -pz)));
    const g = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    g.rotateX(-Math.PI * 0.5);
    g.translate(0, y0, 0);
    add(g, hex, finish);
  }

  function build(material, name) {
    if (!parts.length) return null;
    const geo = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  }

  return { add, box, quad, cyl, shrub, extrudeRing, build };
}

function makeGlowBatch() {
  const parts = [];
  const tmpColor = new T.Color();

  function add(source, hex) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    tmpColor.set(hex);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(g);
  }

  function box(w, h, d, x, y, z, hex, yaw = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, hex);
  }

  function quad(w, h, x, y, z, hex, yaw = 0) {
    const g = new T.PlaneGeometry(w, h);
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    add(g, hex);
  }

  function globe(r, x, y, z, hex) {
    const g = new T.IcosahedronGeometry(r, 1);
    g.translate(x, y, z);
    add(g, hex);
  }

  function build(name) {
    if (!parts.length) return null;
    const geo = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    parts.length = 0;
    const mat = new T.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      emissive: '#ffffff',
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.05,
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return { mesh, geo, mat };
  }

  return { box, quad, globe, build };
}

function createSignMesh(name, w, h, x, y, z, yaw, drawFn) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, 512, 128);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(w, h);
  const mat = new T.MeshStandardMaterial({
    map,
    emissive: '#ffffff',
    emissiveMap: map,
    emissiveIntensity: 0.22,
    roughness: 0.45,
    metalness: 0.1,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, geo, mat, map };
}

function ringWinding(ring) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % ring.length];
    area += x0 * z1 - x1 * z0;
  }
  return area >= 0 ? 1 : -1;
}

function makeWallFrame(m, glow, a, b, winding) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const span = Math.hypot(dx, dz);
  const mx = (a[0] + b[0]) * 0.5;
  const mz = (a[1] + b[1]) * 0.5;
  let nx = dz / (span || 1);
  let nz = -dx / (span || 1);
  if (winding < 0) {
    nx = -nx;
    nz = -nz;
  }
  const ux = dx / (span || 1);
  const uz = dz / (span || 1);
  const yaw = Math.atan2(nx, nz);

  return {
    span,
    mx,
    mz,
    nx,
    nz,
    yaw,
    worldPt(u, out) {
      return [mx + u * ux + out * nx, mz + u * uz + out * nz];
    },
    box(w, h, d, u, y, out, hex, finish = 0) {
      const [wx, wz] = [mx + u * ux + out * nx, mz + u * uz + out * nz];
      m.box(w, h, d, wx, y, wz, hex, finish, yaw);
    },
    quad(w, h, u, y, out, hex, finish = 0) {
      const [wx, wz] = [mx + u * ux + out * nx, mz + u * uz + out * nz];
      m.quad(w, h, wx, y, wz, hex, finish, yaw);
    },
    glowBox(w, h, d, u, y, out, hex) {
      const [wx, wz] = [mx + u * ux + out * nx, mz + u * uz + out * nz];
      glow.box(w, h, d, wx, y, wz, hex, yaw);
    },
    glowQuad(w, h, u, y, out, hex) {
      const [wx, wz] = [mx + u * ux + out * nx, mz + u * uz + out * nz];
      glow.quad(w, h, wx, y, wz, hex, yaw);
    },
  };
}

function addBayDoor(w, u, gy, bayW = 3.85, bayH = 4.25) {
  // Heavy dark-steel jamb frame + crimson roll-up firehouse bay door with upper glass lites
  w.box(bayW + 0.34, bayH + 0.26, 0.22, u, gy + (bayH + 0.26) * 0.5, 0.10, P.limestone, 3);
  w.box(bayW + 0.14, bayH + 0.10, 0.20, u, gy + (bayH + 0.10) * 0.5, 0.12, P.metalDark, 2);
  // Red sectional roll-up panels proud of the dark frame
  w.box(bayW - 0.12, bayH - 0.12, 0.08, u, gy + bayH * 0.5, 0.22, P.fireRed, 2);
  // Horizontal panel seams
  for (let s = 1; s <= 5; s++) {
    w.box(bayW - 0.10, 0.045, 0.04, u, gy + s * (bayH / 6), 0.265, P.fireRedDark, 2);
  }
  // Row of 4 glazed observation lites at eye/mid height across the red bay door
  const liteY = gy + bayH * 0.62;
  const liteStep = (bayW - 0.42) / 4;
  for (let k = 0; k < 4; k++) {
    const lu = u - (bayW - 0.42) * 0.5 + (k + 0.5) * liteStep;
    w.quad(liteStep - 0.16, 0.62, lu, liteY, 0.275, P.glassWarm, 5);
  }
  // Twin yellow steel safety bollards flanking the bay opening
  for (const side of [-1, 1]) {
    const bu = u + side * (bayW * 0.5 + 0.24);
    const [bx, bz] = w.worldPt(bu, 0.55);
    w.box(0.22, 1.05, 0.22, bu, gy + 0.52, 0.55, P.safetyYellow, 2);
    void bx;
    void bz;
  }
  // Red emergency bay warning strobe beacon centered above lintel
  w.box(0.28, 0.22, 0.20, u, gy + bayH + 0.48, 0.22, P.metalDark, 2);
  w.glowBox(0.18, 0.16, 0.14, u, gy + bayH + 0.48, 0.28, P.glowRed);
}

// ============================================================================
// 1. CLAYTON W. DEMENT FIRE STATION — PURDUE FIRE DEPARTMENT (158620152)
// ============================================================================
function buildFireStation(m, glow, b, world, refY, signSpecs) {
  const gAt = (x, z) => world.ground(x, z) - refY + 0.28;
  const baseY = b.y - refY - 1.5;
  const y0 = b.y - refY;
  const h = fireStationAquaticHeights[FIRE_STATION_ID]; // 8.6 m

  // Grounded red-brick & Indiana-limestone firehouse massing
  m.extrudeRing(b.ring, baseY, 1.5 + 1.35, P.limestone, 3);
  m.extrudeRing(b.ring, y0 + 1.35, h - 1.70, P.brick, 1);
  m.extrudeRing(b.ring, y0 + h - 0.35, 0.35, P.limestoneLight, 3);
  // Clean flat roof membrane + rooftop mechanical screen & radio mast
  m.extrudeRing(b.ring, y0 + h - 0.04, 0.06, P.roofLight, 4);
  m.box(6.8, 1.35, 5.2, b.x - 4.0, y0 + h + 0.65, b.z - 2.0, P.roofDark, 2);
  m.cyl(0.06, 0.11, 5.2, b.x - 8.5, y0 + h + 2.6, b.z - 5.5, P.metalSilver, 2, 8);
  glow.globe(0.11, b.x - 8.5, y0 + h + 5.25, b.z - 5.5, P.glowRed);

  const winding = ringWinding(b.ring);
  let placedSouthBays = false;
  let placedSouthAdmin = false;

  for (let i = 0; i < b.ring.length; i++) {
    const a = b.ring[i];
    const next = b.ring[(i + 1) % b.ring.length];
    const w = makeWallFrame(m, glow, a, next, winding);
    if (w.span < 2.2) continue;

    // Continuous limestone water-table, mid-belt, and cornice trim
    w.box(w.span + 0.16, 0.24, 0.26, 0, y0 + 1.38, 0.11, P.limestoneLight, 3);
    w.box(w.span + 0.18, 0.32, 0.30, 0, y0 + h - 0.18, 0.14, P.limestoneLight, 3);
    w.box(w.span + 0.14, 0.18, 0.22, 0, y0 + 5.35, 0.09, P.limestone, 3);

    // South-east 3rd St apparatus bay wall (x = -861..-848, z = 113.1): 3 red roll-up bays & direct 3rd St apron
    if (!placedSouthBays && w.nz > 0.7 && w.mx > -861.0 && w.span >= 11.0) {
      placedSouthBays = true;
      const gy = gAt(w.mx + w.nx * 1.2, w.mz + w.nz * 1.2);
      const gyCurb = gAt(w.mx + w.nx * 15.4, w.mz + w.nz * 15.4);
      const apronY = Math.max(gy, gyCurb) + 0.025;
      const apronW = w.span + 1.0;
      const apronD = 15.85;
      // Wide brushed-concrete fire apron extending straight south from the bays to 3rd Street's north curb
      w.box(apronW, 0.48, apronD, 0, apronY - 0.23, apronD * 0.5, P.concreteApron, 4);
      // Flush red fire-lane edge stripes flanking the west and east apron curbs + street threshold stripe
      w.box(0.24, 0.03, apronD - 0.3, -(apronW * 0.5 - 0.14), apronY + 0.015, apronD * 0.5, P.fireRed, 4);
      w.box(0.24, 0.03, apronD - 0.3, apronW * 0.5 - 0.14, apronY + 0.015, apronD * 0.5, P.fireRed, 4);
      w.box(apronW - 0.2, 0.03, 0.22, 0, apronY + 0.015, apronD - 0.14, P.fireRed, 4);
      // 3 wide red roll-up apparatus bay doors facing directly south onto 3rd Street
      const bayCount = 3;
      const pitch = 3.96;
      const bayW = 3.10;
      for (let bi = 0; bi < bayCount; bi++) {
        const bu = -((bayCount - 1) * 0.5) * pitch + bi * pitch;
        addBayDoor(w, bu, gy, bayW, 4.25);
      }
      // Red/gold header fascia stripe above the apparatus bays
      w.box(w.span - 0.6, 0.42, 0.22, 0, y0 + 5.75, 0.14, P.fireRedDark, 2);
      w.box(w.span - 0.6, 0.08, 0.24, 0, y0 + 5.52, 0.15, P.fireGold, 2);
      // Upper 2nd-story dorm/bunkhouse windows aligned over the 3 apparatus bays
      for (let bi = 0; bi < bayCount; bi++) {
        const wu = -((bayCount - 1) * 0.5) * pitch + bi * pitch;
        w.box(1.95, 1.55, 0.12, wu, y0 + 6.95, 0.07, P.metalDark, 0);
        w.quad(1.75, 1.38, wu, y0 + 6.95, 0.14, bi % 2 === 0 ? P.glassWarm : P.glassDark, bi % 2 === 0 ? 5 : 6);
        w.box(2.12, 0.14, 0.20, wu, y0 + 6.14, 0.12, P.limestoneLight, 3);
      }
      // Illuminated Purdue Fire Department main fascia sign facing south onto 3rd Street (proud of fascia trim)
      const [sx, sz] = w.worldPt(0, 0.36);
      signSpecs.push({
        name: 'DeMent Fire Station South Sign',
        w: 9.4,
        h: 1.04,
        x: sx,
        y: y0 + 5.64,
        z: sz,
        yaw: w.yaw,
        kind: 'fire',
      });
    } else if (!placedSouthAdmin && w.nz > 0.7 && w.mx <= -861.0 && w.span >= 11.0) {
      // South-west 3rd St facing administrative entrance & flagpole
      placedSouthAdmin = true;
      const gy = gAt(w.mx + w.nx * 1.2, w.mz + w.nz * 1.2);
      // Clean concrete entrance landing + red-and-black cantilevered canopy + glass double doors
      w.box(6.2, 0.42, 3.2, 0, gy - 0.18, 1.65, P.concrete, 4);
      w.box(4.8, 0.36, 1.95, 0, gy + 3.45, 1.02, P.fireRedDark, 2);
      w.box(4.9, 0.09, 2.02, 0, gy + 3.25, 1.02, P.fireGold, 2);
      w.box(3.2, 2.85, 0.16, 0, gy + 1.48, 0.12, P.metalDark, 0);
      w.quad(2.85, 2.55, 0, gy + 1.48, 0.22, P.glassWarm, 5);
      w.glowBox(0.32, 0.05, 0.22, -1.2, gy + 3.22, 1.02, P.glowWarm);
      w.glowBox(0.32, 0.05, 0.22, 1.2, gy + 3.22, 1.02, P.glowWarm);
      // Flanking red-framed firehouse office windows on floors 1 & 2
      const winOffsets = w.span >= 14 ? [-4.6, 4.6] : [-3.8, 3.8];
      for (const wu of winOffsets) {
        if (Math.abs(wu) + 1.2 > w.span * 0.5) continue;
        for (const fy of [y0 + 2.75, y0 + 6.65]) {
          w.box(1.9, 1.65, 0.12, wu, fy, 0.07, P.metalDark, 0);
          w.quad(1.72, 1.46, wu, fy, 0.14, fy > y0 + 5 ? P.glassWarm : P.glassDark, fy > y0 + 5 ? 5 : 6);
          w.box(2.05, 0.14, 0.20, wu, fy - 0.86, 0.12, P.limestoneLight, 3);
        }
      }
      // Second-floor windows above canopy
      for (const wu of [-1.4, 1.4]) {
        w.box(1.85, 1.55, 0.12, wu, y0 + 6.65, 0.07, P.metalDark, 0);
        w.quad(1.68, 1.38, wu, y0 + 6.65, 0.14, P.glassWarm, 5);
        w.box(2.02, 0.14, 0.20, wu, y0 + 5.84, 0.12, P.limestoneLight, 3);
      }
      // Flagpole on the west-of-apron lawn, clear of the south apparatus apron
      const [fx, fz] = w.worldPt(w.span * 0.36, 3.6);
      const fy = gAt(fx, fz);
      m.cyl(0.06, 0.10, 9.2, fx, fy + 4.6, fz, P.metalSilver, 2, 8);
      m.box(1.55, 0.92, 0.06, fx + 0.80, fy + 8.55, fz, '#b5282c', 0);
      m.box(0.68, 0.48, 0.07, fx + 0.36, fy + 8.78, fz, '#1f3b70', 0);
      m.box(1.25, 0.72, 0.06, fx + 0.64, fy + 7.42, fz, '#1a1c20', 0);
      m.box(0.42, 0.42, 0.07, fx + 0.64, fy + 7.42, fz, P.fireGold, 0);
      // Classic red fire hydrant near the SW corner of the 3rd St fire apron
      const [hx, hz] = w.worldPt(w.span * 0.41, 14.2);
      const hy = gAt(hx, hz);
      m.cyl(0.16, 0.18, 0.78, hx, hy + 0.39, hz, P.fireRed, 2, 8);
      m.cyl(0.19, 0.19, 0.14, hx, hy + 0.80, hz, P.metalSilver, 2, 8);
    } else if (w.span >= 6.0) {
      // Standard firehouse side/rear punched windows (including clean brick east side wall)
      const cols = Math.max(1, Math.floor((w.span - 2.4) / 4.0));
      const pitch = (w.span - 2.2) / cols;
      const isLongEastWall = w.nx > 0.7 && w.span >= 16.0;
      const gyEast = isLongEastWall ? gAt(w.mx + w.nx * 1.2, w.mz + w.nz * 1.2) : 0;
      for (let c = 0; c < cols; c++) {
        const wu = -((cols - 1) * 0.5) * pitch + c * pitch;
        if (isLongEastWall && c === 0) {
          // Clean steel personnel side door + concrete stoop on east service side
          w.box(2.2, 0.36, 1.5, wu, gyEast - 0.16, 0.80, P.concrete, 4);
          w.box(1.45, 2.35, 0.14, wu, gyEast + 1.18, 0.10, P.metalDark, 2);
          w.quad(1.18, 2.12, wu, gyEast + 1.18, 0.18, P.fireRedDark, 2);
          w.box(1.85, 1.55, 0.12, wu, y0 + 6.65, 0.07, P.metalDark, 0);
          w.quad(1.66, 1.38, wu, y0 + 6.65, 0.14, P.glassWarm, 5);
          w.box(2.00, 0.14, 0.18, wu, y0 + 5.83, 0.11, P.limestoneLight, 3);
          continue;
        }
        for (const fy of [y0 + 2.85, y0 + 6.65]) {
          w.box(1.85, 1.55, 0.12, wu, fy, 0.07, P.metalDark, 0);
          w.quad(1.66, 1.38, wu, fy, 0.14, (c + i) % 3 === 0 ? P.glassWarm : P.glassDark, (c + i) % 3 === 0 ? 5 : 6);
          w.box(2.00, 0.14, 0.18, wu, fy - 0.82, 0.11, P.limestoneLight, 3);
        }
      }
    }
  }
}

// ============================================================================
// 2. MORGAN J. BURKE BOILERMAKER AQUATIC CENTER (128488697)
// ============================================================================
function buildAquaticCenter(m, glow, b, world, refY, signSpecs) {
  const gAt = (x, z) => world.ground(x, z) - refY + 0.28;
  const baseY = b.y - refY - 1.5;
  const y0 = b.y - refY;
  const h = fireStationAquaticHeights[AQUATIC_CENTER_ID]; // 13.8 m

  // Purdue red-brown brick natatorium volume over Indiana limestone water-table plinth
  m.extrudeRing(b.ring, baseY, 1.5 + 1.65, P.limestone, 3);
  m.extrudeRing(b.ring, y0 + 1.65, h - 2.15, P.brick, 1);
  m.extrudeRing(b.ring, y0 + h - 0.50, 0.50, P.limestoneLight, 3);
  m.extrudeRing(b.ring, y0 + h - 0.04, 0.06, P.roofLight, 4);

  // Clear-span stepped dark-metal natatorium roof monitor over competition pool & dive well
  const spanX = b.box[2] - b.box[0];
  const spanZ = b.box[3] - b.box[1];
  const monW = Math.min(34, spanX * 0.62);
  const monD = Math.min(72, spanZ * 0.72);
  m.box(monW, 2.35, monD, b.x, y0 + h + 1.15, b.z - 2.0, P.roofDark, 2);
  m.box(monW + 0.6, 0.22, monD + 0.6, b.x, y0 + h + 2.40, b.z - 2.0, P.metalSilver, 2);
  // Clerestory aqua pool daylight strips running along E & W sides of the natatorium roof monitor
  for (const side of [-1, 1]) {
    m.quad(monD - 6.0, 1.15, b.x + side * (monW * 0.5 + 0.06), y0 + h + 1.25, b.z - 2.0, P.glassAqua, 5, side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
    glow.quad(monD - 8.0, 0.32, b.x + side * (monW * 0.5 + 0.09), y0 + h + 1.25, b.z - 2.0, P.glowAqua, side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
  }

  const winding = ringWinding(b.ring);
  let placedSouthEntry = false;

  for (let i = 0; i < b.ring.length; i++) {
    const a = b.ring[i];
    const next = b.ring[(i + 1) % b.ring.length];
    const w = makeWallFrame(m, glow, a, next, winding);
    if (w.span < 3.0) continue;

    // Continuous limestone water-table, mid-stringcourse, and roof cornice
    w.box(w.span + 0.18, 0.26, 0.30, 0, y0 + 1.68, 0.13, P.limestoneLight, 3);
    w.box(w.span + 0.18, 0.26, 0.28, 0, y0 + 5.85, 0.12, P.limestone, 3);
    w.box(w.span + 0.22, 0.42, 0.36, 0, y0 + h - 0.24, 0.16, P.limestoneLight, 3);

    // South 3rd St facing natatorium facade & grand entrance vestibule (nz > 0.7, span >= 20m)
    if (!placedSouthEntry && w.nz > 0.7 && w.span >= 20.0) {
      placedSouthEntry = true;
      const gy = gAt(w.mx + w.nx * 1.4, w.mz + w.nz * 1.4);
      // Brushed-concrete entrance plaza + wide dark-bronze & limestone entry vestibule
      w.box(14.5, 0.44, 4.4, 0, gy - 0.19, 2.25, P.concrete, 4);
      w.box(9.6, 0.38, 2.65, 0, gy + 4.35, 1.38, P.metalDark, 2);
      w.box(9.8, 0.12, 2.74, 0, gy + 4.58, 1.38, P.limestoneLight, 3);
      for (const side of [-1, 1]) {
        w.box(0.75, 4.35, 0.75, side * 4.25, gy + 2.18, 2.25, P.limestone, 3);
      }
      // Tall glazed lobby double doors & sidelights
      w.box(7.4, 4.0, 0.18, 0, gy + 2.02, 0.12, P.metalDark, 0);
      w.quad(7.0, 3.7, 0, gy + 2.02, 0.22, P.glassAqua, 5);
      for (const mu of [-2.3, -1.1, 0, 1.1, 2.3]) {
        w.box(0.08, 3.85, 0.12, mu, gy + 2.0, 0.24, P.metalSilver, 2);
      }
      for (const lu of [-2.8, 0, 2.8]) {
        w.glowBox(0.55, 0.05, 0.24, lu, gy + 4.12, 1.38, P.glowWarm);
      }
      // Huge glowing turquoise natatorium glass wall above the south entrance (floors 2-3)
      const upperW = Math.min(w.span - 4.0, 22.0);
      w.box(upperW + 0.3, 6.4, 0.18, 0, y0 + 9.4, 0.08, P.metalDark, 0);
      w.quad(upperW, 6.1, 0, y0 + 9.4, 0.18, P.glassAqua, 5);
      w.glowQuad(upperW - 1.2, 0.45, 0, y0 + 9.4, 0.20, P.glowAqua);
      for (let k = -3; k <= 3; k++) {
        w.box(0.14, 6.2, 0.16, k * (upperW / 7), y0 + 9.4, 0.21, P.metalSilver, 2);
      }
      // Illuminated Boilermaker Aquatic Center fascia sign
      const [sx, sz] = w.worldPt(0, 2.75);
      signSpecs.push({
        name: 'Boilermaker Aquatic Center Sign',
        w: 8.4,
        h: 1.15,
        x: sx,
        y: gy + 4.46,
        z: sz,
        yaw: w.yaw,
        kind: 'aquatic',
      });
    } else if (w.span >= 14.0) {
      // Rhythmic vertical Indiana-limestone pilasters framing tall natatorium glass bays along long W/E/N walls
      const bays = Math.max(2, Math.floor((w.span - 4.0) / 8.5));
      const pitch = (w.span - 3.0) / bays;
      for (let p = 0; p <= bays; p++) {
        const pu = -((bays) * 0.5) * pitch + p * pitch;
        w.box(1.05, h - 1.9, 0.34, pu, y0 + 1.7 + (h - 1.9) * 0.5, 0.15, P.limestone, 3);
      }
      for (let bi = 0; bi < bays; bi++) {
        const bu = -((bays - 1) * 0.5) * pitch + bi * pitch;
        const gw = pitch - 1.65;
        // High translucent aqua natatorium glass clerestory bay (floors 2-3)
        w.box(gw + 0.18, 6.2, 0.14, bu, y0 + 9.35, 0.08, P.metalDark, 0);
        w.quad(gw, 5.95, bu, y0 + 9.35, 0.18, P.glassAqua, 5);
        w.box(gw + 0.08, 0.12, 0.16, bu, y0 + 9.35, 0.20, P.metalSilver, 2);
        w.box(0.10, 6.0, 0.16, bu, y0 + 9.35, 0.20, P.metalSilver, 2);
        if (bi % 2 === 0) {
          w.glowQuad(gw - 0.6, 0.36, bu, y0 + 9.35, 0.22, P.glowAqua);
        }
        // Ground-floor recessed brick & dark-glass window band
        w.box(gw * 0.72, 2.45, 0.12, bu, y0 + 3.65, 0.08, P.metalDark, 0);
        w.quad(gw * 0.68, 2.25, bu, y0 + 3.65, 0.17, P.glassDark, 6);
      }
    }
  }
}

// ============================================================================
// 3. AQUATIC / FIRE SERVICES ANNEX (936976277) — 1-STORY PAVILION (5.2 m)
// ============================================================================
function buildAquaticAnnex(m, glow, b, refY) {
  const baseY = b.y - refY - 1.5;
  const y0 = b.y - refY;
  const h = fireStationAquaticHeights[AQUATIC_ANNEX_ID]; // 5.2 m

  m.extrudeRing(b.ring, baseY, 1.5 + 1.05, P.limestone, 3);
  m.extrudeRing(b.ring, y0 + 1.05, h - 1.35, P.brickDeep, 1);
  m.extrudeRing(b.ring, y0 + h - 0.30, 0.30, P.limestoneLight, 3);
  m.extrudeRing(b.ring, y0 + h - 0.04, 0.06, P.roofDark, 2);
  // Compact rooftop louver/HVAC box
  m.box(3.4, 0.85, 2.4, b.x, y0 + h + 0.42, b.z, P.metalSilver, 2);

  const winding = ringWinding(b.ring);
  for (let i = 0; i < b.ring.length; i++) {
    const a = b.ring[i];
    const next = b.ring[(i + 1) % b.ring.length];
    const w = makeWallFrame(m, glow, a, next, winding);
    if (w.span < 3.5) continue;
    w.box(w.span + 0.14, 0.22, 0.24, 0, y0 + 1.08, 0.10, P.limestoneLight, 3);
    w.box(w.span + 0.18, 0.26, 0.28, 0, y0 + h - 0.16, 0.13, P.metalDark, 2);
    if (w.span >= 7.0) {
      // Recessed metallic utility louvers + steel service door
      w.box(2.8, 1.65, 0.14, -1.8, y0 + 2.85, 0.08, P.roofDark, 2);
      for (let s = -2; s <= 2; s++) {
        w.box(2.68, 0.05, 0.06, -1.8, y0 + 2.85 + s * 0.26, 0.15, P.metalSilver, 2);
      }
      w.box(1.18, 2.35, 0.14, 2.2, y0 + 1.25, 0.08, P.metalDark, 2);
      w.glowBox(0.18, 0.20, 0.14, 1.2, y0 + 2.55, 0.16, P.glowWarm);
    }
  }
}

// ============================================================================
// 4. JOHN C. SMALLEY CENTER (158619961) — 1-STORY BRICK ADMIN HALL (5.8 m)
// ============================================================================
function buildSmalleyCenter(m, glow, b, world, refY) {
  const gAt = (x, z) => world.ground(x, z) - refY + 0.28;
  const baseY = b.y - refY - 1.5;
  const y0 = b.y - refY;
  const h = fireStationAquaticHeights[SMALLEY_CENTER_ID]; // 5.8 m

  m.extrudeRing(b.ring, baseY, 1.5 + 1.10, P.limestone, 3);
  m.extrudeRing(b.ring, y0 + 1.10, h - 1.55, P.brickWarm, 1);
  m.extrudeRing(b.ring, y0 + h - 0.45, 0.45, P.limestoneLight, 3);
  m.extrudeRing(b.ring, y0 + h - 0.04, 0.06, P.roofLight, 4);
  m.box(8.5, 1.05, 6.2, b.x, y0 + h + 0.50, b.z, P.roofDark, 2);

  const winding = ringWinding(b.ring);
  for (let i = 0; i < b.ring.length; i++) {
    const a = b.ring[i];
    const next = b.ring[(i + 1) % b.ring.length];
    const w = makeWallFrame(m, glow, a, next, winding);
    if (w.span < 4.5) continue;
    w.box(w.span + 0.14, 0.20, 0.24, 0, y0 + 1.12, 0.10, P.limestoneLight, 3);
    w.box(w.span + 0.18, 0.36, 0.30, 0, y0 + h - 0.22, 0.14, P.limestoneLight, 3);

    // Continuous dark-bronze ribbon windows across major walls
    const bays = Math.max(1, Math.floor((w.span - 3.0) / 5.2));
    const pitch = (w.span - 2.6) / bays;
    for (let bi = 0; bi < bays; bi++) {
      const bu = -((bays - 1) * 0.5) * pitch + bi * pitch;
      const bw = pitch - 1.25;
      if (w.nx < -0.7 && bi === Math.floor(bays * 0.5)) {
        // West glass entry vestibule facing the parking court / 3rd St
        const gy = gAt(w.mx + w.nx * 1.2, w.mz + w.nz * 1.2);
        w.box(4.6, 0.32, 1.65, bu, gy + 3.45, 0.86, P.metalDark, 2);
        w.box(3.4, 2.95, 0.16, bu, gy + 1.52, 0.12, P.metalDark, 0);
        w.quad(3.05, 2.68, bu, gy + 1.52, 0.22, P.glassWarm, 5);
        w.glowBox(0.35, 0.05, 0.20, bu, gy + 3.25, 0.86, P.glowWarm);
      } else {
        w.box(bw + 0.14, 2.25, 0.12, bu, y0 + 3.05, 0.07, P.metalDark, 0);
        w.quad(bw, 2.06, bu, y0 + 3.05, 0.14, (bi + i) % 3 === 0 ? P.glassWarm : P.glassDark, (bi + i) % 3 === 0 ? 5 : 6);
        w.box(bw + 0.24, 0.14, 0.18, bu, y0 + 1.88, 0.11, P.limestoneLight, 3);
      }
    }
    // Neat clipped evergreen foundation hedge pods along north/west edges
    if (w.span >= 12.0 && (w.nz < -0.7 || w.nx < -0.7)) {
      for (let su = -w.span * 0.36; su <= w.span * 0.36; su += 4.2) {
        if (Math.abs(su) < 3.4 && w.nx < -0.7) continue;
        const [sx, sz] = w.worldPt(su, 1.05);
        m.shrub(0.75, 0.52, 0.62, sx, gAt(sx, sz) + 0.34, sz, Math.round(su) % 2 === 0 ? P.shrub : P.shrubAlt);
      }
    }
  }
}

export function buildFireStationAndAquatic(scene, world, material) {
  if (!scene || !world?.buildings?.length) {
    return { update() {}, dispose() {} };
  }

  const lookup = new Map(world.buildings.map((item) => [item.id, item]));
  const fireStation = lookup.get(FIRE_STATION_ID);
  const aquatic = lookup.get(AQUATIC_CENTER_ID);
  const annex = lookup.get(AQUATIC_ANNEX_ID);
  const smalley = lookup.get(SMALLEY_CENTER_ID);

  if (!fireStation && !aquatic && !annex && !smalley) {
    return { update() {}, dispose() {} };
  }

  const refY = fireStation?.y ?? aquatic?.y ?? smalley?.y ?? 0;
  const group = new T.Group();
  group.name = 'DeMent Fire Station & Boilermaker Aquatic Complex';
  group.position.set(0, refY, 0);

  const m = makeBatch();
  const glow = makeGlowBatch();
  const signSpecs = [];

  if (fireStation) buildFireStation(m, glow, fireStation, world, refY, signSpecs);
  if (aquatic) buildAquaticCenter(m, glow, aquatic, world, refY, signSpecs);
  if (annex) buildAquaticAnnex(m, glow, annex, refY);
  if (smalley) buildSmalleyCenter(m, glow, smalley, world, refY);

  const disposables = [];
  const glowMaterials = [];

  const mainMesh = m.build(material, 'Fire Station & Aquatic Complex Architecture');
  if (mainMesh) {
    group.add(mainMesh);
    disposables.push(mainMesh.geometry);
  }

  const glowBuilt = glow.build('Fire Station & Aquatic Glow');
  if (glowBuilt) {
    group.add(glowBuilt.mesh);
    disposables.push(glowBuilt.geo, glowBuilt.mat);
    glowMaterials.push({ mat: glowBuilt.mat, day: 0.25, night: 1.75 });
  }

  for (const s of signSpecs) {
    const built = createSignMesh(s.name, s.w, s.h, s.x, s.y, s.z, s.yaw, (ctx, w, h) => {
      if (s.kind === 'fire') {
        ctx.fillStyle = '#7c1816';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#d8b45c';
        ctx.lineWidth = 6;
        ctx.strokeRect(6, 6, w - 12, h - 12);
        // Gold Maltese-style badge on left
        ctx.fillStyle = '#d8b45c';
        ctx.beginPath();
        ctx.arc(54, h * 0.5, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7c1816';
        ctx.font = '900 34px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('P', 54, h * 0.52);
        // Header text
        ctx.fillStyle = '#fff8ea';
        ctx.font = '800 30px system-ui, -apple-system, sans-serif';
        ctx.fillText('PURDUE UNIVERSITY FIRE DEPT.', w * 0.56, 46, w - 110);
        ctx.fillStyle = '#e7c876';
        ctx.font = '700 20px system-ui, -apple-system, sans-serif';
        ctx.fillText('CLAYTON W. DEMENT FIRE STATION  ·  1250 3RD ST', w * 0.56, 88, w - 110);
      } else {
        ctx.fillStyle = '#1b222c';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#cfb16a';
        ctx.lineWidth = 5;
        ctx.strokeRect(6, 6, w - 12, h - 12);
        ctx.fillStyle = '#f8f2e4';
        ctx.font = '800 32px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BOILERMAKER AQUATIC CENTER', w * 0.5, 48, w - 36);
        ctx.fillStyle = '#8de2ee';
        ctx.font = '700 19px system-ui, -apple-system, sans-serif';
        ctx.fillText('MORGAN J. BURKE  ·  PURDUE RECREATION & WELLNESS', w * 0.5, 88, w - 36);
      }
    });
    if (built) {
      group.add(built.mesh);
      disposables.push(built.geo, built.mat, built.map);
      glowMaterials.push({ mat: built.mat, day: 0.22, night: 0.92 });
    }
  }

  group.matrixAutoUpdate = false;
  group.updateMatrix();
  scene.add(group);

  let lastEvening = -1;
  function update(cameraOrEvening, tier = 1, evening) {
    if (cameraOrEvening && typeof cameraOrEvening === 'object' && cameraOrEvening.position) {
      const maxDist = tier === 0 ? 250 : tier === 1 ? 320 : 480;
      const dx = cameraOrEvening.position.x + 825;
      const dz = cameraOrEvening.position.z - 105;
      group.visible = dx * dx + dz * dz < maxDist * maxDist;
    }
    const ev =
      typeof evening === 'number'
        ? evening
        : typeof cameraOrEvening === 'number'
          ? cameraOrEvening
          : (world.evening?.value ?? 0);
    if (Math.abs(ev - lastEvening) < 0.015) return;
    lastEvening = ev;
    const dusk = T.MathUtils.smoothstep(ev, 0.18, 0.72);
    for (const item of glowMaterials) {
      item.mat.emissiveIntensity = item.day + (item.night - item.day) * dusk;
    }
  }

  function dispose() {
    scene.remove(group);
    for (const d of disposables) d.dispose();
    disposables.length = 0;
    glowMaterials.length = 0;
  }

  return { update, dispose };
}
