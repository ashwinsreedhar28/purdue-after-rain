import * as T from 'three';
import { facadeAttributes } from './facades.js';
import { PROCEDURAL_DORM_PORTALS } from './landmarks/residence-halls.js';

const box = new T.BoxGeometry(1, 1, 1).toNonIndexed();
const noBottomBox = (() => {
  const pos = box.attributes.position, norm = box.attributes.normal, uv = box.attributes.uv;
  const p = [], n = [], u = [];
  for (let i = 0; i < pos.count; i += 3) {
    if (norm.getY(i) < -.5 && norm.getY(i + 1) < -.5 && norm.getY(i + 2) < -.5) continue;
    for (let k = 0; k < 3; k++) {
      p.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
      n.push(norm.getX(i + k), norm.getY(i + k), norm.getZ(i + k));
      u.push(uv.getX(i + k), uv.getY(i + k));
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  return g;
})();
const frontQuad = new T.PlaneGeometry(1, 1).toNonIndexed();
const downQuad = new T.PlaneGeometry(1, 1).toNonIndexed().rotateX(Math.PI / 2);

const HOUSE_DOOR_COLORS = ['#6d2d26', '#27374a', '#294032', '#4c3527', '#2f3339', '#5a3a2e'];

function distToSeg(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2));
  const x = a[0] + dx * t, z = a[1] + dz * t;
  return { d: Math.hypot(px - x, pz - z), t, x, z, len: Math.sqrt(l2) };
}

function addToMap(map, key, val) {
  let list = map.get(key);
  if (!list) { list = []; map.set(key, list); }
  list.push(val);
}

// Builds grounded, collision-checked 3D entrances for all procedural buildings,
// batched directly into the existing 250m facade chunks (+0 draw calls).
export function addBuildingEntrances({
  proceduralMeta,
  entrances,
  roads,
  ground,
  inRing,
  buildingAt,
  shopPlacePts,
  bespokeCanopySkipIds,
  appendChunk,
}) {
  if (!proceduralMeta?.length) return;

  // 1) Index true dead-end campus walkways/steps (endpoint degree === 1)
  const walkTypes = new Set(['footway', 'pedestrian', 'steps', 'path']);
  const nonStreetTypes = new Set(['footway', 'pedestrian', 'steps', 'path', 'cycleway', 'track', 'service']);
  const endDeg = new Map();
  const walkRawEnds = [];
  const streetGrid = new Map();
  const cellKey = (x, z, s) => Math.floor(x / s) + ',' + Math.floor(z / s);

  for (const [type, , , pts] of roads) {
    if (!pts || pts.length < 2) continue;
    if (walkTypes.has(type)) {
      const a = pts[0], b = pts[pts.length - 1];
      const ka = Math.round(a[0] * 2) + ',' + Math.round(a[1] * 2);
      const kb = Math.round(b[0] * 2) + ',' + Math.round(b[1] * 2);
      endDeg.set(ka, (endDeg.get(ka) || 0) + 1);
      endDeg.set(kb, (endDeg.get(kb) || 0) + 1);
      walkRawEnds.push([a, ka], [b, kb]);
    } else if (!nonStreetTypes.has(type)) {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const minX = Math.floor(Math.min(a[0], b[0]) / 80);
        const maxX = Math.floor(Math.max(a[0], b[0]) / 80);
        const minZ = Math.floor(Math.min(a[1], b[1]) / 80);
        const maxZ = Math.floor(Math.max(a[1], b[1]) / 80);
        const seg = [a, b];
        for (let gx = minX; gx <= maxX; gx++) {
          for (let gz = minZ; gz <= maxZ; gz++) addToMap(streetGrid, gx + ',' + gz, seg);
        }
      }
    }
  }

  // Spatial index of dead-end walkway terminals (degree === 1)
  const walkGrid = new Map();
  for (const [pt, key] of walkRawEnds) {
    if (endDeg.get(key) === 1) addToMap(walkGrid, cellKey(pt[0], pt[1], 40), pt);
  }

  // Spatial index of real OSM entrance nodes
  const entGrid = new Map();
  for (const e of entrances || []) {
    addToMap(entGrid, cellKey(e.x, e.z, 40), e);
  }

  // Spatial index of storefront POIs so procedural doors never collide with storefront bays
  const shopGrid = new Map();
  for (const pt of shopPlacePts || []) {
    addToMap(shopGrid, cellKey(pt[0], pt[1], 32), pt);
  }
  const nearShop = (x, z, r = 5.2) => {
    const gx0 = Math.floor((x - r) / 32), gx1 = Math.floor((x + r) / 32);
    const gz0 = Math.floor((z - r) / 32), gz1 = Math.floor((z + r) / 32);
    const r2 = r * r;
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const list = shopGrid.get(gx + ',' + gz);
        if (!list) continue;
        for (const [sx, sz] of list) {
          const dx = sx - x, dz = sz - z;
          if (dx * dx + dz * dz < r2) return true;
        }
      }
    }
    return false;
  };

  function nearestStreetDistance(mx, mz, nx, nz, maxRange = 90) {
    const rad = Math.ceil(maxRange / 80);
    const gx0 = Math.floor(mx / 80), gz0 = Math.floor(mz / 80);
    let best = Infinity;
    for (let gx = gx0 - rad; gx <= gx0 + rad; gx++) {
      for (let gz = gz0 - rad; gz <= gz0 + rad; gz++) {
        const segs = streetGrid.get(gx + ',' + gz);
        if (!segs) continue;
        for (const [a, b] of segs) {
          const s = distToSeg(mx, mz, a, b);
          if (s.d >= best || s.d > maxRange) continue;
          const inv = 1 / (s.d || 1);
          const facing = ((s.x - mx) * nx + (s.z - mz) * nz) * inv;
          if (facing > 0.28) best = s.d;
        }
      }
    }
    return best;
  }

  function isClearOutside(x, z, nx, nz, b, depth = 2.4) {
    const r1x = x + nx * 0.9, r1z = z + nz * 0.9;
    const r2x = x + nx * depth, r2z = z + nz * depth;
    if (inRing(r1x, r1z, b.ring) || inRing(r2x, r2z, b.ring)) return false;
    const h1 = buildingAt(r1x, r1z);
    if (h1 && h1.id !== b.id) return false;
    const h2 = buildingAt(r2x, r2z);
    if (h2 && h2.id !== b.id) return false;
    // Also check left/right flanks of doorway so canopy doesn't clip a neighboring wall
    const tx = nz, tz = -nx;
    for (const s of [-1.8, 1.8]) {
      const fx = x + tx * s + nx * 1.25, fz = z + tz * s + nz * 1.25;
      const hf = buildingAt(fx, fz);
      if (hf && hf.id !== b.id) return false;
    }
    return true;
  }

  for (const meta of proceduralMeta) {
    const { b, style, wallTop, chunkKey, type } = meta;
    const { id, ring, box: bBox } = b;
    const span = Math.max(bBox[2] - bBox[0], bBox[3] - bBox[1]);
    const height = wallTop - b.y;
    if (height < 3.0 || span < 5.5 || ring.length < 3) continue;
    // Cary East/West/NE/NW get bespoke Tudor limestone portals & stairs in campus-life-icons.js
    if (bespokeCanopySkipIds.has(id) || id === 75498145 || id === 75498147 || id === 75498142 || id === 75498148) continue;
    // Greek chapters (type 8) get bespoke porticos in greek-coop.js; retail/commercial handled by storefronts.js
    if (style.type === 8 || type === 'retail' || type === 'commercial') continue;

    const isHouse = style.type === 3;
    const isService = style.type === 4;
    const isParking = style.type === 13;
    if (isService && span < 18) continue;

    // Precompute wall edges with guaranteed outward normals
    const edges = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], c = ring[(i + 1) % ring.length];
      const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
      if (len < 2.2) continue;
      const mx = (a[0] + c[0]) * .5, mz = (a[1] + c[1]) * .5;
      let nx = -dz / len, nz = dx / len;
      if (inRing(mx + nx * .31, mz + nz * .31, ring)) { nx = -nx; nz = -nz; }
      // Skip Gumball Alley mural walls (308 & 314 W State St)
      if ((id === 116427226 && nx > .7) || (id === 116427249 && nx < -.7)) continue;
      edges.push({ a, c, dx, dz, len, mx, mz, nx, nz, yaw: Math.atan2(nx, nz) });
    }
    if (!edges.length) continue;

    const chosen = [];
    const tryPlaceOnPoint = (px, pz, priority, isMain) => {
      let best = null, bestD = 2.2;
      for (const e of edges) {
        const s = distToSeg(px, pz, e.a, e.c);
        if (s.d < bestD) {
          const margin = Math.min(e.len * .38, isHouse ? 1.2 : 2.1);
          const along = Math.max(margin, Math.min(e.len - margin, s.t * e.len));
          const x = e.a[0] + (e.dx / e.len) * along;
          const z = e.a[1] + (e.dz / e.len) * along;
          bestD = s.d;
          best = { x, z, nx: e.nx, nz: e.nz, yaw: e.yaw, edgeLen: e.len, priority, isMain };
        }
      }
      if (!best) return false;
      if (chosen.some(d => Math.hypot(d.x - best.x, d.z - best.z) < 4.6)) return false;
      if (PROCEDURAL_DORM_PORTALS.some(p => p.id === id && Math.hypot(p.x - best.x, p.z - best.z) < 6.0)) return false;
      if (nearShop(best.x, best.z, 5.4)) return false;
      if (!isClearOutside(best.x, best.z, best.nx, best.nz, b, isHouse ? 1.6 : 2.4)) return false;
      chosen.push(best);
      return true;
    };

    // Priority 1: Real OSM entrance nodes on this building
    const egx0 = Math.floor((bBox[0] - 2.4) / 40), egx1 = Math.floor((bBox[2] + 2.4) / 40);
    const egz0 = Math.floor((bBox[1] - 2.4) / 40), egz1 = Math.floor((bBox[3] + 2.4) / 40);
    const localEnts = [];
    for (let gx = egx0; gx <= egx1; gx++) {
      for (let gz = egz0; gz <= egz1; gz++) {
        const list = entGrid.get(gx + ',' + gz);
        if (!list) continue;
        for (const e of list) {
          if (e.x >= bBox[0] - 2.4 && e.x <= bBox[2] + 2.4 && e.z >= bBox[1] - 2.4 && e.z <= bBox[3] + 2.4) {
            localEnts.push(e);
          }
        }
      }
    }
    localEnts.sort((p, q) => (q.main ? 1 : 0) - (p.main ? 1 : 0));
    for (const e of localEnts) tryPlaceOnPoint(e.x, e.z, 1, !!e.main);

    // Priority 2: Terminating campus footways & steps (degree === 1)
    for (let gx = egx0; gx <= egx1; gx++) {
      for (let gz = egz0; gz <= egz1; gz++) {
        const list = walkGrid.get(gx + ',' + gz);
        if (!list) continue;
        for (const pt of list) {
          if (pt[0] >= bBox[0] - 2.2 && pt[0] <= bBox[2] + 2.2 && pt[1] >= bBox[1] - 2.2 && pt[1] <= bBox[3] + 2.2) {
            tryPlaceOnPoint(pt[0], pt[1], 2, false);
          }
        }
      }
    }

    // Priority 3: Street-facing fallback for non-house major buildings without OSM/walkway entrances
    const hasBespokeDormPortal = PROCEDURAL_DORM_PORTALS.some(p => p.id === id);
    if (!chosen.length && !hasBespokeDormPortal && !isHouse && !isParking && !isService && height >= 7.0 && span >= 18) {
      let bestEdge = null, bestScore = Infinity;
      for (const e of edges) {
        if (e.len < 6.0) continue;
        if (nearShop(e.mx, e.mz, 5.4)) continue;
        if (!isClearOutside(e.mx, e.mz, e.nx, e.nz, b, 2.5)) continue;
        const dStreet = nearestStreetDistance(e.mx, e.mz, e.nx, e.nz, 90);
        if (dStreet > 88) continue;
        const score = dStreet - Math.min(e.len, 36) * .16;
        if (score < bestScore) { bestScore = score; bestEdge = e; }
      }
      if (bestEdge) {
        chosen.push({
          x: bestEdge.mx, z: bestEdge.mz, nx: bestEdge.nx, nz: bestEdge.nz,
          yaw: bestEdge.yaw, edgeLen: bestEdge.len, priority: 3, isMain: true,
        });
      }
    }

    // Priority 4: Street-facing front door & stoop for West Lafayette residential houses
    if (!chosen.length && isHouse && span >= 6.5 && span < 26 && height >= 3.2 && height < 11) {
      let bestEdge = null, bestScore = Infinity;
      for (const e of edges) {
        if (e.len < 4.2) continue;
        if (nearShop(e.mx, e.mz, 5.4)) continue;
        if (!isClearOutside(e.mx, e.mz, e.nx, e.nz, b, 1.8)) continue;
        const dStreet = nearestStreetDistance(e.mx, e.mz, e.nx, e.nz, 48);
        if (dStreet > 46) continue;
        const score = dStreet - Math.min(e.len, 14) * .12;
        if (score < bestScore) { bestScore = score; bestEdge = e; }
      }
      if (bestEdge) {
        chosen.push({
          x: bestEdge.mx, z: bestEdge.mz, nx: bestEdge.nx, nz: bestEdge.nz,
          yaw: bestEdge.yaw, edgeLen: bestEdge.len, priority: 4, isMain: true,
        });
      }
    }

    if (!chosen.length) continue;

    // Emit grounded 3D architectural geometry directly into this building's facade chunk
    const brick = style.type === 0 || style.type === 1 || style.type === 5 || style.type === 7 || style.type === 10 || style.type === 11;
    const stonePortico = style.type === 1 || style.type === 7 || style.type === 10;
    const modern = style.type === 2 || style.type === 6 || style.type === 12 || style.type === 14;
    const hash = Math.abs(id);

    const frameCol = stonePortico ? '#bfb4a2' : brick ? '#b2a695' : modern ? '#32373d' : '#4a4e53';
    const hoodCol = stonePortico ? '#b5a996' : brick ? '#43464b' : '#2f343a';
    const fasciaCol = stonePortico ? '#cfc5b4' : '#585d63';
    const metalCol = stonePortico ? '#34312d' : '#262a2f';
    const handleCol = '#c8c2b4';
    const stepCol = '#9b968d';

    const pushGeo = (geo, color, typeId, refY) => {
      appendChunk(chunkKey, facadeAttributes(geo, { ...style, type: typeId, walls: [color], roof: color }, id, ring[0], refY, wallTop));
    };

    const emitBox = (d, u, y, out, w, h, depth, color, grounded = false, typeId = 9) => {
      const wx = d.x + d.nz * u + d.nx * out;
      const wz = d.z - d.nx * u + d.nz * out;
      const g = (grounded ? noBottomBox : box).clone().scale(w, h, depth).rotateY(d.yaw).translate(wx, y, wz);
      pushGeo(g, color, typeId, d.doorY);
    };
    const emitQuad = (d, u, y, out, w, h, color, typeId = 9) => {
      const wx = d.x + d.nz * u + d.nx * out;
      const wz = d.z - d.nx * u + d.nz * out;
      const g = frontQuad.clone().scale(w, h, 1).rotateY(d.yaw).translate(wx, y, wz);
      pushGeo(g, color, typeId, d.doorY);
    };
    const emitDown = (d, u, y, out, w, depth, color, typeId = 15) => {
      const wx = d.x + d.nz * u + d.nx * out;
      const wz = d.z - d.nx * u + d.nz * out;
      const g = downQuad.clone().scale(w, 1, depth).rotateY(d.yaw).translate(wx, y, wz);
      pushGeo(g, color, typeId, d.doorY);
    };

    let fullCanopyCount = 0;
    for (const d of chosen) {
      const gWall = ground(d.x + d.nx * .18, d.z + d.nz * .18);
      const gOut = ground(d.x + d.nx * (isHouse ? 1.05 : 1.55), d.z + d.nz * (isHouse ? 1.05 : 1.55));
      const gMin = Math.min(gWall, gOut);
      // Anchor doorway cleanly to actual terrain at this exact wall location
      const maxBase = wallTop - (isHouse ? 2.65 : 3.55);
      const doorY = Math.min(maxBase, Math.max(gWall, gOut) + .06);
      if (doorY < gMin - .85 || wallTop - doorY < (isHouse ? 2.45 : 3.15)) continue;
      d.doorY = doorY;

      if (isHouse) {
        // Ultra-lean grounded residential front door + stoop (16 tris)
        const doorColor = HOUSE_DOOR_COLORS[hash % HOUSE_DOOR_COLORS.length];
        const stoopH = Math.max(.42, doorY - (gMin - .45));
        emitBox(d, 0, doorY - stoopH * .5, .36, 1.50, stoopH, .90, stepCol, true);
        // Crisp white/cream trim casing + painted wood front door + warm upper window lite
        emitQuad(d, 0, doorY + 1.15, .04, 1.24, 2.30, '#dcd5c8', 9);
        emitQuad(d, 0, doorY + 1.08, .065, .96, 2.12, doorColor, 9);
        emitQuad(d, 0, doorY + 1.62, .085, .66, .64, '#d9a45c', 15);
        continue;
      }

      // Institutional / Academic / Campus / Dorm / Apartment / Parking pedestrian portal
      const wide = d.edgeLen >= 7.0 && !isParking;
      const openW = wide ? 2.28 : 1.78;
      const openH = 2.86;
      const jambW = wide ? .28 : .22;
      const verifiedOrNamed = d.priority <= 2 || Boolean(b.name);
      const wantFullCanopy = !isParking && !isService && wide && verifiedOrNamed && wallTop - doorY >= 4.2 && (d.isMain || fullCanopyCount < 2);
      if (wantFullCanopy) fullCanopyCount++;

      // 1) Grounded limestone/concrete threshold landing + deep foundation skirt (zero floating on hills!)
      const padDepth = wantFullCanopy ? 1.76 : 1.12;
      const padW = wantFullCanopy ? openW + 2.05 : openW + 1.05;
      const padSkirt = Math.max(.55, doorY - (gMin - .70));
      emitBox(d, 0, doorY - padSkirt * .5, padDepth * .5 - .05, padW, padSkirt, padDepth, stepCol, true);
      // Adaptive entry step only when terrain drops significantly downhill in front of landing
      const stepDrop = doorY - gOut;
      if (stepDrop > .28 && stepDrop < 1.35) {
        const sH = Math.max(.36, stepDrop * .55 + .45);
        emitBox(d, 0, gOut + stepDrop * .5 - sH * .5, padDepth + .24, padW - .20, sH, .46, '#8d887f', true);
      }

      // 2) Single-box architectural doorway surround (jambs + header in 10 tris instead of 32!)
      emitBox(d, 0, doorY + (openH + .30) * .5, .13, openW + jambW * 2, openH + .30, .28, frameCol, true);

      // 3) Warm dusk-glowing reflective vestibule glass + aluminum/bronze door hardware (all crisp quads!)
      emitQuad(d, 0, doorY + openH * .5, .282, openW, openH, '#485a64', 15);
      // Dark anodized frame rails, center vertical mullion, transom bar & bottom kickplate
      emitQuad(d, 0, doorY + openH * .5, .296, .085, openH, metalCol, 9);
      emitQuad(d, 0, doorY + 2.22, .296, openW, .09, metalCol, 9);
      emitQuad(d, 0, doorY + .16, .296, openW, .32, metalCol, 9);
      // Twin brushed-metal vertical pull handles
      emitQuad(d, -.15, doorY + 1.08, .312, .048, .54, handleCol, 9);
      emitQuad(d, +.15, doorY + 1.08, .312, .048, .54, handleCol, 9);

      // 4) Architectural entrance canopy (full post-supported portico/canopy OR sleek cantilevered brow hood)
      const canopyY = doorY + openH + .42;
      if (wantFullCanopy) {
        const cW = Math.min(d.edgeLen - 1.2, openW + 2.35);
        const cD = 1.65;
        emitBox(d, 0, canopyY, cD * .5 - .04, cW, .28, cD, hoodCol, false);
        // Recessed warm canopy soffit downlight glowing softly at night
        emitDown(d, 0, canopyY - .146, cD * .52, cW * .56, .34, '#e9c882', 15);
        // Individually terrain-grounded support posts (each extends to its own ground(x,z) - 0.65m!)
        const postU = cW * .5 - .22;
        const postOut = cD - .22;
        const postTop = canopyY - .14;
        for (const side of [-1, 1]) {
          const px = d.x + d.nz * (side * postU) + d.nx * postOut;
          const pz = d.z - d.nx * (side * postU) + d.nz * postOut;
          const postBot = Math.min(doorY, ground(px, pz)) - .65;
          const postH = Math.max(.8, postTop - postBot);
          emitBox(d, side * postU, postBot + postH * .5, postOut, .18, postH, .18, stonePortico ? '#a99e8d' : metalCol, true);
        }
      } else {
        // Sleek cantilevered architectural brow canopy + soffit downlight (no posts on narrow/secondary doors)
        const cW = openW + .96;
        const cD = .86;
        emitBox(d, 0, canopyY - .04, cD * .5 - .04, cW, .18, cD, hoodCol, false);
        emitDown(d, 0, canopyY - .136, cD * .48, cW * .52, .24, '#e9c882', 15);
      }
    }
  }
}
