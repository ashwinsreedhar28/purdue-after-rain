import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FOUNTAIN_X = 0.75;
const FOUNTAIN_Z = -4.7;

const clamp = (n, a, b) => (n < a ? a : n > b ? b : n);

function distToEdge(x, z, ring) {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

function paint(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  const count = g.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const c = new T.Color(hex);
  for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
  g.setAttribute('color', new T.BufferAttribute(colors, 3));
  return g;
}

// Classify Engineering Mall grass panels into Purdue's 3 real architectural tiers
// (calibrated to IndianaMap 0.5m LiDAR DEM, Tippecanoe Spring 2025 4cm aerials, and Wikimedia eye-level photos):
//  1. 'mound' — The two giant raised concrete-walled embankments (#848 north & #847 south) between Engineering Fountain & MSEE
//  2. 'outer' — The 6 outer Fountain-ring terraced lawns (#849, #858-#862) with limestone seat walls & carved pineapple-finial piers
//  3. 'inner' — The 8 inner Fountain pie-wedges (#850-#857) with low flush stone curbs & curved floral/groundcover arc borders
export function createEngineeringMallTerraces(areas, baseGround, inRing) {
  const terraces = [];
  const terraceRings = new Set();
  const terraceByRing = new Map();

  for (const [type, ring] of areas) {
    if (type !== 'grass' || ring.length < 4) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, area2 = 0;
    let rMin = Infinity, rMax = 0;
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
      if (ax < minX) minX = ax;
      if (ax > maxX) maxX = ax;
      if (az < minZ) minZ = az;
      if (az > maxZ) maxZ = az;
      area2 += ax * bz - bx * az;
      const r = Math.hypot(ax - FOUNTAIN_X, az - FOUNTAIN_Z);
      if (r < rMin) rMin = r;
      if (r > rMax) rMax = r;
    }
    const area = Math.abs(area2) * 0.5;
    let spec = null;

    // 1. Two iconic big Fountain-to-MSEE raised grass embankments (#848 & #847)
    if (minX > 0 && maxX < 76 && minZ > -76 && maxZ < 8 && area > 900) {
      spec = {
        kind: 'mound',
        ring, minX, maxX, minZ, maxZ, area,
        edgeH: 0.74,
        crownH: 0.40,
        rampDist: 5.6,
        maxEdge: 6.0,
      };
    } else if (minX > -48 && maxX < 52 && minZ > -62 && maxZ < 52 && area >= 50) {
      if (rMax < 31) {
        spec = {
          kind: 'inner',
          ring, minX, maxX, minZ, maxZ, area,
          edgeH: 0.08,
          crownH: 0.13,
          rampDist: 2.8,
          maxEdge: 4.4,
        };
      } else {
        spec = {
          kind: 'outer',
          ring, minX, maxX, minZ, maxZ, area,
          edgeH: 0.52,
          crownH: 0.24,
          rampDist: 3.5,
          maxEdge: 4.4,
        };
      }
    }

    if (spec) {
      terraces.push(spec);
      terraceRings.add(ring);
      terraceByRing.set(ring, spec);
    }
  }

  function evalTerrace(t, x, z) {
    const d = distToEdge(x, z, t.ring);
    const u = clamp((d - 0.22) / t.rampDist, 0, 1);
    const s = u * u * (3 - 2 * u);
    return t.edgeH + t.crownH * s;
  }

  function terraceLift(x, z) {
    if (x < -48 || x > 76 || z < -76 || z > 52) return 0;
    for (let i = 0; i < terraces.length; i++) {
      const t = terraces[i];
      if (x < t.minX || x > t.maxX || z < t.minZ || z > t.maxZ || !inRing(x, z, t.ring)) continue;
      return evalTerrace(t, x, z);
    }
    return 0;
  }

  // Build ALL Engineering Mall architectural concrete/Indiana-limestone retaining walls, rounded seat coping,
  // carved pineapple-finial piers, inner fountain floral borders, and the two iconic L-shaped MSEE-facing
  // recessed concrete staircases/alcoves in ONE single merged MeshStandardMaterial draw call (~2.9k tris total).
  function buildStructures(scene, evening = { value: 0 }) {
    const parts = [];
    const lanternParts = [];
    const haloParts = [];
    const pierLights = [];
    const unitBox = new T.BoxGeometry(1, 1, 1).toNonIndexed();
    unitBox.deleteAttribute('uv');
    const unitFinial = new T.SphereGeometry(1, 5, 3).toNonIndexed();
    unitFinial.deleteAttribute('uv');

    const cWall = '#aba293';
    const cWallMound = '#b1a898';
    const cCoping = '#cfc7b8';
    const cCurb = '#beb6a6';
    const cPier = '#b8afa0';
    const cFinial = '#cbc3b3';
    const cStep = '#b8b1a4';
    const cTread = '#ccc5b8';
    const cRail = '#32373a';
    const cHedge = '#324d2c';
    const cBloom = '#cd4a72';

    function pushBox(len, h, thick, x, y, z, theta, color, slopeY = 0) {
      if (len <= 0.02 || h <= 0.02 || thick <= 0.02) return;
      const g = unitBox.clone().scale(len, h, thick);
      if (Math.abs(slopeY) > 0.0005) {
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          pos.setY(i, pos.getY(i) + pos.getX(i) * slopeY);
        }
        g.computeVertexNormals();
      }
      g.rotateY(theta).translate(x, y, z);
      parts.push(paint(g, color));
    }

    function pushSlopedSpan(ax, az, bx, bz, gA, gB, nx, nz, theta, padLen, minH, lift, embed, thick, offN, color, capPad, capH, capThick, capOffN, capLift, capColor) {
      const dx = bx - ax, dz = bz - az, spanLen = Math.hypot(dx, dz);
      const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
      const avgG = (gA + gB) * 0.5;
      const gM = spanLen > 8 ? baseGround(mx, mz) : avgG;
      if (spanLen > 12 && Math.abs(gM - avgG) > 0.08) {
        pushSlopedSpan(ax, az, mx, mz, gA, gM, nx, nz, theta, padLen * 0.6, minH, lift, embed, thick, offN, color, capPad * 0.6, capH, capThick, capOffN, capLift, capColor);
        pushSlopedSpan(mx, mz, bx, bz, gM, gB, nx, nz, theta, padLen * 0.6, minH, lift, embed, thick, offN, color, capPad * 0.6, capH, capThick, capOffN, capLift, capColor);
        return;
      }
      const slope = spanLen > 8 ? (gB - gA) / spanLen : 0;
      const topY = avgG + 0.29 + lift;
      const dip = Math.max(0, avgG - gM);
      const wallH = Math.max(minH, (spanLen > 8 ? (0.29 + lift + embed + dip) : (topY - (Math.min(gA, gB) - embed))));
      pushBox(spanLen + padLen, wallH, thick, mx + nx * offN, topY - wallH * 0.5, mz + nz * offN, theta, color, slope);
      if (capColor) {
        pushBox(spanLen + capPad, capH, capThick, mx + nx * capOffN, topY + capLift, mz + nz * capOffN, theta, capColor, slope);
      }
    }

    // Carved Indiana-limestone square pier with overhanging cap, ribbed pineapple finial & authentic
    // Purdue Engineering Mall recessed warm-amber pathway lantern windows (verified against dusk photos)
    function addFinialPier(x, z, wallTopY, theta = 0) {
      const gy = baseGround(x, z);
      const yBot = gy - 0.14;
      const top = Math.max(wallTopY + 0.16, gy + 0.29 + 0.82);
      const shaftH = Math.max(0.55, top - yBot);
      pushBox(0.74, shaftH, 0.74, x, yBot + shaftH * 0.5, z, theta, cPier);
      pushBox(0.86, 0.13, 0.86, x, top + 0.05, z, theta, cCoping);
      const dome = unitFinial.clone().scale(0.27, 0.31, 0.27).translate(x, top + 0.34, z);
      parts.push(paint(dome, cFinial));

      // Recessed dark-bronze louvered lantern collar & warm-amber glass apertures on all 4 pier faces
      const ly = top - 0.24;
      pushBox(0.77, 0.26, 0.44, x, ly, z, theta, cRail);
      pushBox(0.44, 0.26, 0.77, x, ly, z, theta, cRail);
      lanternParts.push(unitBox.clone().scale(0.785, 0.19, 0.35).rotateY(theta).translate(x, ly, z));
      lanternParts.push(unitBox.clone().scale(0.35, 0.19, 0.785).rotateY(theta).translate(x, ly, z));

      // Soft dusk-only crossed radial warm-amber glow around each lantern pier (4 tris/pier)
      const q1 = new T.PlaneGeometry(1.55, 1.35).toNonIndexed();
      q1.rotateY(theta).translate(x, ly, z);
      const q2 = new T.PlaneGeometry(1.55, 1.35).toNonIndexed();
      q2.rotateY(theta + Math.PI * 0.5).translate(x, ly, z);
      haloParts.push(q1, q2);

      // Register warm-amber ground & character light pool for groundShade.b baking
      pierLights.push([x, z, 6.8, 0.78]);
    }

    const pierPositions = [];
    function tryAddPier(x, z, topY, theta) {
      for (let i = 0; i < pierPositions.length; i++) {
        if (Math.hypot(x - pierPositions[i][0], z - pierPositions[i][1]) < 3.0) return;
      }
      pierPositions.push([x, z]);
      addFinialPier(x, z, topY, theta);
    }

    for (const t of terraces) {
      const { kind, ring } = t;
      const n = ring.length;

      for (let i = 0; i < n; i++) {
        const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % n];
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        if (len < 0.35) continue;
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        const theta = Math.atan2(-dz, dx);
        let nx = -dz / len, nz = dx / len;
        if (!inRing(mx + nx * 0.3, mz + nz * 0.3, ring)) { nx = -nx; nz = -nz; }

        const gA = baseGround(ax, az), gB = baseGround(bx, bz);
        const baseY = Math.min(gA, gB);
        const avgG = (gA + gB) * 0.5;

        if (kind === 'inner') {
          // Authentic flush low stone edging curb around inner Fountain pie wedges (wiki_fountain_01.jpg)
          const topY = avgG + 0.29 + 0.11;
          const curbH = Math.max(0.22, topY - (baseY - 0.08));
          pushBox(len + 0.14, curbH, 0.24, mx + nx * 0.08, topY - curbH * 0.5, mz + nz * 0.08, theta, cCurb);

          // Curved outer floral & evergreen groundcover border hugging the outer arc (r ~ 25..29.5m)
          const rA = Math.hypot(ax - FOUNTAIN_X, az - FOUNTAIN_Z);
          const rB = Math.hypot(bx - FOUNTAIN_X, bz - FOUNTAIN_Z);
          if (rA > 24.5 && rB > 24.5 && len > 3.2) {
            const bedY = avgG + 0.29 + 0.16;
            pushBox(len - 0.8, 0.18, 0.54, mx + nx * 0.48, bedY, mz + nz * 0.48, theta, cHedge);
            pushBox(len - 1.1, 0.15, 0.52, mx + nx * 1.04, bedY - 0.01, mz + nz * 1.04, theta, cBloom);
          }
          continue;
        }

        if (kind === 'outer') {
          // Classic Engineering Mall Indiana-limestone retaining & seat wall with overhanging bullnose coping
          pushSlopedSpan(ax, az, bx, bz, gA, gB, nx, nz, theta, 0.22, 0.62, 0.55, 0.12, 0.38, 0.16, cWall, 0.30, 0.11, 0.48, 0.15, 0.03, cCoping);

          // Place carved pineapple-finial piers ONLY at sharp radial walkway corners facing the Fountain ring
          const prev = ring[(i - 1 + n) % n];
          const pdx = ax - prev[0], pdz = az - prev[1];
          const plen = Math.hypot(pdx, pdz) || 1;
          const dot = (pdx * dx + pdz * dz) / (plen * len);
          const rA = Math.hypot(ax - FOUNTAIN_X, az - FOUNTAIN_Z);
          if (rA > 32.0 && rA < 39.5 && dot < 0.65) {
            tryAddPier(ax + nx * 0.14, az + nz * 0.14, gA + 0.29 + 0.55, theta);
          }
          continue;
        }

        // kind === 'mound' (#848 north & #847 south — big raised concrete-bordered embankments between Fountain & MSEE)
        const isDiagonalEdge = len > 28;
        const rA = Math.hypot(ax - FOUNTAIN_X, az - FOUNTAIN_Z);
        const rB = Math.hypot(bx - FOUNTAIN_X, bz - FOUNTAIN_Z);
        const isFountainArc = rA < 42 && rB < 42;
        const wallLift = isDiagonalEdge ? 0.84 : isFountainArc ? 0.78 : 0.74;

        // Cast-in-place architectural concrete/limestone retaining wall + overhanging bullnose seat coping
        // (pitched/sheared along terrain slope when len > 8m so opposite ends never sink or poke)
        pushSlopedSpan(ax, az, bx, bz, gA, gB, nx, nz, theta, 0.24, 0.84, wallLift, 0.16, 0.44, 0.20, cWallMound, 0.34, 0.125, 0.56, 0.19, 0.035, cCoping);

        // Rhythmic vertical concrete pilasters along the long Fountain-to-MSEE diagonal promenade walls
        if (isDiagonalEdge) {
          for (const frac of [0.25, 0.5, 0.75]) {
            const px = ax + dx * frac + nx * 0.14;
            const pz = az + dz * frac + nz * 0.14;
            const pTopY = baseGround(px, pz) + 0.29 + wallLift;
            const pH = Math.max(0.84, 0.29 + wallLift + 0.16);
            pushBox(0.46, pH + 0.08, 0.56, px, pTopY - pH * 0.5 + 0.03, pz, theta, cPier);
          }
          // Iconic square pineapple-finial piers at BOTH ends of the diagonal promenade
          tryAddPier(ax + nx * 0.18, az + nz * 0.18, gA + 0.29 + wallLift, theta);
          tryAddPier(bx + nx * 0.18, bz + nz * 0.18, gB + 0.29 + wallLift, theta);
        } else if (isFountainArc) {
          // Outer corners where Fountain-ring arc meets the north & south cross walkways
          if (rA > 36.5) tryAddPier(ax + nx * 0.18, az + nz * 0.18, gA + 0.29 + wallLift, theta);
          if (rB > 36.5) tryAddPier(bx + nx * 0.18, bz + nz * 0.18, gB + 0.29 + wallLift, theta);
        }
      }
    }

    // Two iconic symmetrical L-shaped architectural concrete retaining cutouts & recessed staircases
    // carved into the NE slopes of #848 & #847 overlooking the wide MSEE pedestrian promenade
    function addMoundAlcove(pA, pB, returnDir, stairDir) {
      const dx = pB[0] - pA[0], dz = pB[1] - pA[1];
      const len = Math.hypot(dx, dz);
      const mx = (pA[0] + pB[0]) * 0.5, mz = (pA[1] + pB[1]) * 0.5;
      const theta = Math.atan2(-dz, dx);
      const gy = baseGround(mx, mz);
      const topY = gy + 0.29 + 1.02;
      const wallH = 1.12;

      pushBox(len, wallH, 0.44, mx, topY - wallH * 0.5, mz, theta, cWallMound);
      pushBox(len + 0.10, 0.12, 0.54, mx, topY + 0.04, mz, theta, cCoping);

      const retLen = 3.2;
      const rTheta = Math.atan2(-returnDir[1], returnDir[0]);
      const rx = pA[0] + returnDir[0] * (retLen * 0.5);
      const rz = pA[1] + returnDir[1] * (retLen * 0.5);
      pushBox(retLen, wallH * 0.92, 0.44, rx, topY - wallH * 0.46, rz, rTheta, cWallMound);
      pushBox(retLen + 0.10, 0.12, 0.54, rx, topY + 0.02, rz, rTheta, cCoping);

      const padX = mx + stairDir[0] * 1.45;
      const padZ = mz + stairDir[1] * 1.45;
      pushBox(len * 0.72, 0.26, 2.2, padX, gy + 0.29 + 0.20, padZ, theta, cStep);
      for (let s = 0; s < 3; s++) {
        const dist = 2.5 + s * 0.52;
        const sx = mx + stairDir[0] * dist;
        const sz = mz + stairDir[1] * dist;
        const sh = 0.22 * (1 - s / 3);
        pushBox(2.4, sh + 0.14, 0.52, sx, gy + 0.29 + sh * 0.5, sz, theta, s % 2 ? cStep : cTread);
      }
      const railX = mx + stairDir[0] * 3.05;
      const railZ = mz + stairDir[1] * 3.05;
      const rSlope = Math.atan2(-0.26, 1.5);
      const rail = unitBox.clone().scale(0.05, 0.05, 1.65).rotateX(rSlope).rotateY(theta).translate(railX, gy + 0.29 + 0.96, railZ);
      parts.push(paint(rail, cRail));
    }

    addMoundAlcove([37.8, -61.8], [44.2, -57.2], [-0.58, 0.81], [0.58, -0.81]);
    addMoundAlcove([64.4, -34.2], [68.2, -26.8], [-0.88, -0.47], [0.88, 0.47]);

    unitBox.dispose();
    unitFinial.dispose();

    const merged = parts.length ? mergeGeometries(parts) : null;
    for (const g of parts) g.dispose();
    if (!merged) return { mesh: null, pierLights, dispose: () => {} };

    const wallMat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.02,
    });
    const mesh = new T.Mesh(merged, wallMat);
    mesh.name = 'Engineering Mall terraces';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);

    // Dusk-reactive recessed warm-amber lantern glass in every carved limestone pineapple pier (1 draw call, 0 textures)
    let lanternMesh = null, lanternMat = null;
    if (lanternParts.length) {
      const lGeo = mergeGeometries(lanternParts);
      for (const g of lanternParts) g.dispose();
      lanternMat = new T.ShaderMaterial({
        uniforms: { uEvening: evening },
        vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform float uEvening;
          void main() {
            float d = smoothstep(.18, .66, uEvening);
            vec3 dayCol = vec3(.19, .21, .22);
            vec3 nightCol = vec3(1.18, .68, .24);
            gl_FragColor = vec4(mix(dayCol, nightCol, d), 1.0);
          }
        `,
      });
      lanternMesh = new T.Mesh(lGeo, lanternMat);
      lanternMesh.name = 'Engineering Mall pier lanterns';
      lanternMesh.matrixAutoUpdate = false;
      lanternMesh.updateMatrix();
      scene.add(lanternMesh);
    }

    // Soft additive dusk-only amber bloom around each carved lantern pier (1 draw call, 0 textures, zero daytime bleed)
    let haloMesh = null, haloMat = null;
    if (haloParts.length) {
      const hGeo = mergeGeometries(haloParts);
      for (const g of haloParts) g.dispose();
      haloMat = new T.ShaderMaterial({
        uniforms: { uEvening: evening },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uEvening;
          varying vec2 vUv;
          void main() {
            float d = smoothstep(.20, .70, uEvening);
            if (d < .01) discard;
            vec2 p = (vUv - .5) * 2.0;
            float r2 = dot(p, p);
            float g = exp(-r2 * 4.2) * smoothstep(1.0, .25, sqrt(r2));
            vec3 col = mix(vec3(1.0, .54, .18), vec3(1.0, .86, .52), exp(-r2 * 7.5));
            gl_FragColor = vec4(col * g * d * .62, g * d * .62);
          }
        `,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      });
      haloMesh = new T.Mesh(hGeo, haloMat);
      haloMesh.name = 'Engineering Mall pier lantern halos';
      haloMesh.matrixAutoUpdate = false;
      haloMesh.updateMatrix();
      scene.add(haloMesh);
    }

    return {
      mesh,
      pierLights,
      dispose() {
        scene.remove(mesh);
        mesh.geometry.dispose();
        wallMat.dispose();
        if (lanternMesh) {
          scene.remove(lanternMesh);
          lanternMesh.geometry.dispose();
          lanternMat.dispose();
        }
        if (haloMesh) {
          scene.remove(haloMesh);
          haloMesh.geometry.dispose();
          haloMat.dispose();
        }
      },
    };
  }

  return {
    terraces,
    terraceRings,
    terraceByRing,
    evalTerrace,
    terraceLift,
    buildStructures,
  };
}
