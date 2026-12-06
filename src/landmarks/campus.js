import { landmarkMaterial } from '../facades.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const glass = '#536069';
const warmGlass = '#d59d52';
const warmGlassSoft = '#c89249';
const stone = '#9e9a8d';
const brick = '#835e53';

function model(masonry) {
  const parts = [];
  function add(geometry, color, colors) {
    const positions = geometry.attributes.position;
    if (!colors) {
      colors = new Float32Array(positions.count * 3);
      const tint = new T.Color(color);
      for (let i = 0; i < positions.count; i++) tint.toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(geometry);
  }
  function box(x,y,z,w,h,d,color,angle=0) {
    add(new T.BoxGeometry(w,h,d).toNonIndexed().rotateY(angle).translate(x,y,z), color);
  }
  function panel(x,y,z,w,h,color,angle) {
    add(new T.PlaneGeometry(w,h).toNonIndexed().rotateY(angle).translate(x,y,z), color);
  }
  function extrusion(ring, y, height, color) {
    const shape = new T.Shape(ring.map(([x,z]) => new T.Vector2(x,-z)));
    add(new T.ExtrudeGeometry(shape, {depth:height,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0), color);
  }
  function cylinder(radiusTop,radiusBase,height,x,y,z,color,segments=12) {
    add(new T.CylinderGeometry(radiusTop,radiusBase,height,segments).toNonIndexed().translate(x,y,z),color);
  }
  function finish(scene, name) {
    const mesh = new T.Mesh(mergeGeometries(parts), masonry);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
    for (const geometry of parts) geometry.dispose();
  }
  return {add,box,panel,extrusion,cylinder,finish};
}
function sign(scene,text,x,y,z,width,height,angle=0,options={}) {
  const canvas = document.createElement('canvas');
  canvas.width = options.canvasWidth ?? 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (options.background) {
    ctx.fillStyle = options.background;
    ctx.fillRect(0,0,canvas.width,128);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = options.foreground || '#e0d4b9';
  ctx.font = options.font ?? 'bold 52px system-ui';
  ctx.fillText(text, canvas.width/2, 65, canvas.width*.947);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(width,height), new T.MeshBasicMaterial({map:texture,transparent:!options.background,depthWrite:!!options.background}));
  mesh.rotation.y = angle;
  mesh.position.set(x,y,z);
  scene.add(mesh);
}

function clipX(ring, boundary, keepEast) {
  const clipped = [];
  for (let i=0; i<ring.length; i++) {
    const a=ring[i], b=ring[(i+1)%ring.length];
    const aInside=keepEast ? a[0]>=boundary : a[0]<=boundary;
    const bInside=keepEast ? b[0]>=boundary : b[0]<=boundary;
    if (aInside) clipped.push(a);
    if (aInside !== bInside) {
      clipped.push([boundary,a[1]+(b[1]-a[1])*(boundary-a[0])/(b[0]-a[0])]);
    }
  }
  return clipped;
}

const SHREVE_DECK_Y = 0.10;

export function shreveEntranceLift(x, z, baseY) {
  if (x < -992.6 || x > -899.4 || z < 166.5 || z > 230.4) return 0;
  // North Lobby elevated terrace deck (x: -976.6..-915.4, z: 169.8..175.2)
  if (x >= -976.6 && x <= -915.4 && z >= 169.8 && z <= 175.2) {
    return Math.max(0, SHREVE_DECK_Y - baseY);
  }
  // West Main Staircase (x: -974.1..-967.7, z: 167.0..169.8)
  if (x >= -974.1 && x <= -967.7 && z >= 167.0 && z < 169.8) {
    const t = (z - 167.0) / 2.8;
    return Math.max(0, (SHREVE_DECK_Y - baseY) * t);
  }
  // East Main Staircase (x: -924.2..-917.8, z: 167.0..169.8)
  if (x >= -924.2 && x <= -917.8 && z >= 167.0 && z < 169.8) {
    const t = (z - 167.0) / 2.8;
    return Math.max(0, (SHREVE_DECK_Y - baseY) * t);
  }
  // Center-East Terrace Steps (x: -938.8..-935.2, z: 166.8..169.8)
  if (x >= -938.8 && x <= -935.2 && z >= 166.8 && z < 169.8) {
    const t = (z - 166.8) / 3.0;
    return Math.max(0, (SHREVE_DECK_Y - baseY) * t);
  }
  // West Tower NW Side Entrance & Steps (-989.1, 173.6, facing -X)
  if (x >= -992.4 && x <= -988.8 && z >= 171.6 && z <= 175.6) {
    if (x >= -990.5) return 0.62;
    return ((x - (-992.4)) / 1.9) * 0.62;
  }
  // West Tower SW Side Entrance & Steps (-989.0, 228.1, facing -X)
  if (x >= -992.2 && x <= -988.7 && z >= 226.1 && z <= 230.1) {
    if (x >= -990.3) return 0.62;
    return ((x - (-992.2)) / 1.9) * 0.62;
  }
  // East Tower NE Side Entrance & Steps (-903.1, 172.8, facing +X)
  if (x >= -903.4 && x <= -899.8 && z >= 170.8 && z <= 174.8) {
    if (x <= -901.7) return 0.62;
    return (((-899.8) - x) / 1.9) * 0.62;
  }
  // East Tower SE Side Entrance & Steps (-902.9, 227.6, facing +X)
  if (x >= -903.2 && x <= -899.6 && z >= 225.6 && z <= 229.6) {
    if (x <= -901.5) return 0.62;
    return (((-899.6) - x) / 1.9) * 0.62;
  }
  return 0;
}

function buildShreve(scene,world,b,masonry) {
  const m = model(masonry);
  const low=-976.7, high=-915.4, y=b.y;
  const bronze='#2b2e33', gold='#cfa85c', stoneHi='#cbc3b2', nosing='#2e3136', railCol='#35383e';
  m.extrusion(b.ring,y-1.1,3.4,'#8c8b82');
  m.extrusion(clipX(b.ring,low,false),y+2.3,20.5,brick);
  m.extrusion(clipX(b.ring,high,true),y+2.3,20.5,'#7c5c54');
  m.extrusion(clipX(clipX(b.ring,low,true),high,false),y+2.3,5.6,'#775e56');
  for (const x of [-982.6,-909.3]) {
    m.box(x,y+22.9,200.4,12.75,.45,74.35,'#a19e90');
    m.box(x,y+24.2,197,8.5,2.5,22,'#74787a');
    for (const side of [-1,1]) {
      const isOuter = (x < -940 && side === -1) || (x > -940 && side === 1);
      for (let i=0;i<18;i++) {
        const z=166+i*4;
        const face=x+side*6.36, angle=side*Math.PI/2;
        const nearSideEntry = isOuter && (Math.abs(z - 173.2) < 2.45 || Math.abs(z - 227.8) < 2.45);
        if (nearSideEntry) {
          // Start vertical stone rib cleanly above the side-entrance canopy (level 1+)
          m.panel(face,y+13.5,z,1.08,16.6,stone,angle);
        } else {
          m.panel(face,y+12.1,z,1.08,19.42,stone,angle);
        }
        for(let level=0;level<7;level++) {
          if (nearSideEntry && level === 0) continue;
          const yy=y+3.7+level*2.8;
          const lit = (i + level * 5) % 5 === 0;
          m.panel(face+side*.02,yy+.09,z,.79,1.9,lit ? ((i+level)%2 ? warmGlass : warmGlassSoft) : glass,angle);
          m.panel(face+side*.04,yy+.12,z,.8,.065,stone,angle);
        }
      }
    }
  }

  // =========================================================================
  // NORTH LOBBY FACADE — REAL SHREVE HALL ELEVATED TERRACE + DUAL SYMMETRIC
  // MAIN ENTRANCES WITH GRAND STEPS ON EITHER SIDE + CENTER LOUNGE CURTAIN WALL
  // =========================================================================
  const deckY = SHREVE_DECK_Y;
  const skirtBot = -1.65;
  const deckH = deckY - skirtBot;
  // Continuous full-width elevated Indiana-limestone terrace deck across North Lobby (x: -976.6..-915.4, z: 169.8..175.0)
  m.box(-946.0, skirtBot + deckH * 0.5, 172.4, 61.2, deckH, 5.2, stone);
  m.box(-946.0, deckY - 0.05, 172.4, 61.3, 0.12, 5.28, stoneHi); // crisp limestone coping edge

  // Helper: architectural North staircase with stepped cheek walls, anti-slip nosings & triple dark-bronze handrails
  function addNorthStairs(cx, width, zBot, zTop, gBot) {
    const rise = Math.max(0.35, deckY - gBot);
    const nSteps = Math.max(3, Math.min(7, Math.round(rise / 0.175)));
    const run = zTop - zBot;
    const tread = run / nSteps;
    for (let s = 0; s < nSteps; s++) {
      const sy = gBot + ((s + 1) / (nSteps + 1)) * rise;
      const sh = Math.max(0.35, sy - (gBot - 0.65));
      const sz = zBot + (s + 0.5) * tread;
      m.box(cx, sy - sh * 0.5, sz, width, sh, tread + 0.04, stoneHi);
      m.box(cx, sy + 0.015, sz - tread * 0.44, width, 0.03, 0.06, nosing);
    }
    // Flanking stepped limestone cheek walls
    const cheekW = 0.42;
    for (const side of [-1, 1]) {
      const kx = cx + side * (width * 0.5 + cheekW * 0.5);
      // Upper cheek block at terrace height
      const uh = (deckY + 0.48) - (gBot - 0.65);
      m.box(kx, (gBot - 0.65) + uh * 0.5, zTop - 0.25, cheekW, uh, 0.72, stone);
      m.box(kx, deckY + 0.50, zTop - 0.25, cheekW + 0.06, 0.08, 0.78, stoneHi);
      // Mid stepped cheek block
      const midY = (deckY + gBot) * 0.5 + 0.42;
      const mh = midY - (gBot - 0.65);
      m.box(kx, (gBot - 0.65) + mh * 0.5, (zBot + zTop) * 0.5, cheekW, mh, run * 0.52, stone);
      m.box(kx, midY + 0.03, (zBot + zTop) * 0.5, cheekW + 0.05, 0.07, run * 0.54, stoneHi);
      // Lower cheek pier at foot of stairs
      const lh = (gBot + 0.56) - (gBot - 0.65);
      m.box(kx, (gBot - 0.65) + lh * 0.5, zBot + 0.30, cheekW, lh, 0.65, stone);
      m.box(kx, gBot + 0.58, zBot + 0.30, cheekW + 0.06, 0.08, 0.70, stoneHi);
    }
    // Continuous tilted dark-bronze tubular handrails (outer left, center divider for wide flights, outer right)
    const railOffsets = width >= 5.0 ? [-width * 0.47, 0, width * 0.47] : [-width * 0.45, width * 0.45];
    const slopeAngle = Math.atan2(rise, run);
    const railLen = Math.hypot(run + 0.16, rise);
    for (const ro of railOffsets) {
      const rx = cx + ro;
      m.box(rx, deckY + 0.46, zTop + 0.05, 0.055, 0.92, 0.055, railCol);
      m.box(rx, gBot + 0.46, zBot - 0.05, 0.055, 0.92, 0.055, railCol);
      m.add(new T.BoxGeometry(0.055, 0.055, railLen).toNonIndexed().rotateX(-slopeAngle).translate(rx, (deckY + gBot) * 0.5 + 0.90, (zBot + zTop) * 0.5), railCol);
      m.add(new T.BoxGeometry(0.038, 0.038, railLen).toNonIndexed().rotateX(-slopeAngle).translate(rx, (deckY + gBot) * 0.5 + 0.50, (zBot + zTop) * 0.5), railCol);
    }
  }

  // Grand West Steps (-970.9, z: 167.0..169.8, matching OSM road#501)
  addNorthStairs(-970.9, 6.2, 167.0, 169.8, world.ground(-970.9, 166.2));
  // Grand East Steps (-921.0, z: 167.0..169.8, matching OSM road#508)
  addNorthStairs(-921.0, 6.2, 167.0, 169.8, world.ground(-921.0, 166.2));
  // Center-East Terrace Steps (-937.0, z: 166.8..169.8, matching OSM road#499)
  addNorthStairs(-937.0, 3.2, 166.8, 169.8, world.ground(-937.0, 166.0));

  // Terrace front dark-bronze guardrails along the drop edge (z = 169.92) between staircases
  for (const [rx0, rx1] of [[-967.2, -939.1], [-934.9, -924.7]]) {
    const rw = rx1 - rx0, rcx = (rx0 + rx1) * 0.5;
    m.box(rcx, deckY + 0.92, 169.92, rw, 0.055, 0.055, railCol);
    m.box(rcx, deckY + 0.50, 169.92, rw, 0.04, 0.04, railCol);
    const posts = Math.max(2, Math.round(rw / 2.6));
    for (let p = 0; p <= posts; p++) {
      const px = rx0 + (p / posts) * rw;
      m.box(px, deckY + 0.46, 169.92, 0.055, 0.92, 0.055, railCol);
    }
  }

  // Helper: Grand North Main Entrance Vestibule + Projecting Bronze/Gold Canopy + Upper Glazing
  function addNorthMainEntrance(entryX, wallZ) {
    const openW = 4.6, openH = 2.95;
    // Recessed bronze portal surround & lintel flush on wallZ
    m.box(entryX - openW * 0.5 - 0.18, deckY + openH * 0.5, wallZ - 0.18, 0.36, openH + 0.28, 0.38, bronze);
    m.box(entryX + openW * 0.5 + 0.18, deckY + openH * 0.5, wallZ - 0.18, 0.36, openH + 0.28, 0.38, bronze);
    m.box(entryX, deckY + openH + 0.16, wallZ - 0.20, openW + 0.80, 0.32, 0.44, stoneHi);
    // Warm glowing double glass doors + flanking sidelights + dark walk-off mat
    m.box(entryX, deckY + 0.02, wallZ - 0.72, 4.4, 0.04, 1.05, '#25282c');
    m.panel(entryX, deckY + openH * 0.5, wallZ - 0.18, openW, openH, warmGlass, Math.PI);
    m.panel(entryX, deckY + openH * 0.5, wallZ - 0.21, 0.09, openH, bronze, Math.PI);
    m.panel(entryX, deckY + 2.22, wallZ - 0.21, openW, 0.095, bronze, Math.PI);
    m.panel(entryX, deckY + 0.14, wallZ - 0.21, openW, 0.28, bronze, Math.PI);
    for (const side of [-1, 1]) {
      m.panel(entryX + side * 1.25, deckY + openH * 0.5, wallZ - 0.21, 0.085, openH, bronze, Math.PI);
      m.panel(entryX + side * 0.62, deckY + 1.06, wallZ - 0.23, 0.96, 0.055, stoneHi, Math.PI);
      m.panel(entryX + side * 0.17, deckY + 1.10, wallZ - 0.235, 0.055, 0.52, stoneHi, Math.PI);
      // Flanking warm architectural sconces
      m.box(entryX + side * (openW * 0.5 + 0.20), deckY + 2.10, wallZ - 0.38, 0.14, 0.34, 0.14, bronze);
      m.panel(entryX + side * (openW * 0.5 + 0.20), deckY + 2.10, wallZ - 0.46, 0.10, 0.22, '#ffe2a6', Math.PI);
    }
    // Projecting dark-bronze & Old Gold canopy + glowing soffit + twin limestone columns on terrace
    const canopyY = deckY + 3.68;
    m.box(entryX, canopyY, wallZ - 1.65, 7.8, 0.42, 3.3, bronze);
    m.box(entryX, canopyY + 0.25, wallZ - 1.68, 8.0, 0.09, 3.4, gold);
    m.box(entryX, canopyY - 0.22, wallZ - 1.60, 6.4, 0.06, 2.2, warmGlass);
    for (const side of [-1, 1]) {
      const px = entryX + side * 3.35, pz = wallZ - 2.95;
      const pH = (canopyY - 0.21) - deckY;
      m.box(px, deckY + pH * 0.5, pz, 0.36, pH, 0.36, stoneHi);
      m.box(px, deckY + 0.14, pz, 0.50, 0.28, 0.50, stone);
    }
    // Second-floor glazed lobby band cleanly above the canopy inside each recessed bay
    for (const ox of [-2.4, 0, 2.4]) {
      m.box(entryX + ox, y + 5.65, wallZ - 0.14, 2.15, 2.10, 0.16, ox === 0 ? warmGlass : warmGlassSoft);
    }
    for (const ox of [-3.6, -1.2, 1.2, 3.6]) {
      m.box(entryX + ox, y + 5.65, wallZ - 0.22, 0.34, 2.55, 0.36, stone);
    }
    return canopyY;
  }

  const westCanopyY = addNorthMainEntrance(-970.9, 174.9);
  const eastCanopyY = addNorthMainEntrance(-921.0, 174.7);

  // Center 2-Story Lounge Curtain Wall flush on z = 173.8 (x: -965.6..-934.6)
  // Full-height rhythmic vertical Indiana-limestone fins + warm mullioned 2-story lounge glazing!
  const loungeZ = 173.8;
  m.box(-950.1, deckY + 0.32, loungeZ - 0.14, 30.8, 0.64, 0.30, stone); // clean limestone base plinth
  for (let i = 0; i <= 7; i++) {
    const px = -964.6 + i * 4.14;
    m.box(px, y + 4.35, loungeZ - 0.38, 0.48, 7.10, 0.86, stone);
    if (i < 7) {
      const bx = px + 2.07;
      // Ground-floor warm lounge window with bronze center mullion
      m.box(bx, deckY + 2.05, loungeZ - 0.10, 3.55, 2.80, 0.16, i % 2 === 0 ? warmGlassSoft : warmGlass);
      m.box(bx, deckY + 2.05, loungeZ - 0.20, 0.08, 2.80, 0.10, bronze);
      m.box(bx, deckY + 2.95, loungeZ - 0.20, 3.55, 0.08, 0.10, bronze);
      // Horizontal limestone spandrel band aligned with entry canopies
      m.box(bx, deckY + 3.68, loungeZ - 0.24, 3.66, 0.42, 0.36, stoneHi);
      // Second-floor lounge window with bronze center mullion
      m.box(bx, y + 5.65, loungeZ - 0.10, 3.55, 2.25, 0.16, i % 3 === 1 ? glass : warmGlassSoft);
      m.box(bx, y + 5.65, loungeZ - 0.20, 0.08, 2.25, 0.10, bronze);
    }
  }

  // Center-East Accessible Vestibule at OSM entrance (-932.1, 173.7) beside stairwell bump-out (-930.3..-926.8, z = 172.1)
  {
    const ax = -932.1, az = 173.7;
    m.box(ax - 1.52, deckY + 1.40, az - 0.16, 0.28, 2.80, 0.32, bronze);
    m.box(ax + 1.52, deckY + 1.40, az - 0.16, 0.28, 2.80, 0.32, bronze);
    m.box(ax, deckY + 2.92, az - 0.18, 3.38, 0.26, 0.36, stoneHi);
    m.box(ax, deckY + 3.30, az - 0.85, 3.8, 0.28, 1.7, bronze);
    m.box(ax, deckY + 3.47, az - 0.87, 3.9, 0.06, 1.75, gold);
    m.box(ax, deckY + 3.14, az - 0.82, 3.1, 0.05, 1.2, warmGlass);
    m.panel(ax, deckY + 1.40, az - 0.17, 2.8, 2.75, warmGlass, Math.PI);
    m.panel(ax, deckY + 1.40, az - 0.20, 0.08, 2.75, bronze, Math.PI);
    m.panel(ax, deckY + 2.12, az - 0.20, 2.8, 0.085, bronze, Math.PI);
    for (const side of [-1, 1]) {
      m.panel(ax + side * 0.16, deckY + 1.06, az - 0.22, 0.05, 0.48, stoneHi, Math.PI);
    }
    // Limestone corner accent pilasters on the projecting stairwell bump-out (-930.3..-926.8, z = 172.1)
    m.box(-930.2, y + 4.35, 172.02, 0.40, 7.10, 0.34, stoneHi);
    m.box(-926.9, y + 4.35, 172.02, 0.40, 7.10, 0.34, stoneHi);
    m.box(-928.55, y + 5.65, 172.04, 2.2, 2.2, 0.16, warmGlassSoft);
  }

  // Continuous deep cantilevered limestone roof cornice across North Lobby
  m.box(-946.2, y + 7.98, 173.25, 61.8, 0.52, 3.2, '#969188');
  m.box(-946.2, y + 8.27, 171.66, 61.9, 0.10, 0.18, stoneHi);

  // =========================================================================
  // ALL 4 TOWER SIDE ENTRANCES (WEST NW/SW ON MACARTHUR DR + EAST NE/SE)
  // Each with real steps, stepped cheek walls, handrails, canopy & glass doors!
  // =========================================================================
  function addTowerSideEntrance(wallX, entryZ, dirX) {
    const angle = dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
    const gOut = world.ground(wallX + dirX * 3.6, entryZ);
    const landY = gOut + 0.62;
    const padD = 1.50, padW = 4.5, stairRun = 1.90, stairW = 3.5;
    const skirtH = Math.max(0.70, landY - (gOut - 0.85));
    // Grounded elevated limestone landing pad flush against tower wall
    m.box(wallX + dirX * (padD * 0.5), landY - skirtH * 0.5, entryZ, padD, skirtH, padW, stone);
    m.box(wallX + dirX * (padD * 0.5), landY - 0.04, entryZ, padD + 0.06, 0.09, padW + 0.06, stoneHi);
    m.box(wallX + dirX * 0.62, landY + 0.02, entryZ, 0.90, 0.04, 3.0, '#25282c');
    // 4 crisp limestone steps descending outward along dirX
    const nSteps = 4;
    const tread = stairRun / nSteps;
    for (let s = 0; s < nSteps; s++) {
      const sy = landY - ((s + 1) / (nSteps + 1)) * 0.62;
      const sh = Math.max(0.35, sy - (gOut - 0.65));
      const sx = wallX + dirX * (padD + (s + 0.5) * tread);
      m.box(sx, sy - sh * 0.5, entryZ, tread + 0.04, sh, stairW, stoneHi);
      m.box(sx + dirX * (tread * 0.44), sy + 0.015, entryZ, 0.06, 0.03, stairW, nosing);
    }
    // Flanking stepped cheek walls + dark-bronze tubular handrails
    const cheekW = 0.36;
    for (const side of [-1, 1]) {
      const kz = entryZ + side * (stairW * 0.5 + cheekW * 0.5);
      const uh = (landY + 0.44) - (gOut - 0.65);
      m.box(wallX + dirX * (padD - 0.10), (gOut - 0.65) + uh * 0.5, kz, 0.62, uh, cheekW, stone);
      const lh = (gOut + 0.52) - (gOut - 0.65);
      m.box(wallX + dirX * (padD + stairRun - 0.25), (gOut - 0.65) + lh * 0.5, kz, 0.62, lh, cheekW, stone);
      const mh = ((landY + gOut) * 0.5 + 0.38) - (gOut - 0.65);
      m.box(wallX + dirX * (padD + stairRun * 0.5), (gOut - 0.65) + mh * 0.5, kz, stairRun, mh, cheekW, stone);
      // Continuous tilted dark-bronze handrails
      const rz = entryZ + side * (stairW * 0.45);
      const sideSlope = Math.atan2(0.62, stairRun);
      const sideLen = Math.hypot(stairRun + 0.14, 0.62);
      m.box(wallX + dirX * (padD - 0.05), landY + 0.46, rz, 0.05, 0.92, 0.05, railCol);
      m.box(wallX + dirX * (padD + stairRun + 0.05), gOut + 0.46, rz, 0.05, 0.92, 0.05, railCol);
      m.add(new T.BoxGeometry(sideLen, 0.05, 0.05).toNonIndexed().rotateZ(-dirX * sideSlope).translate(wallX + dirX * (padD + stairRun * 0.5), (landY + gOut) * 0.5 + 0.90, rz), railCol);
      m.add(new T.BoxGeometry(sideLen, 0.036, 0.036).toNonIndexed().rotateZ(-dirX * sideSlope).translate(wallX + dirX * (padD + stairRun * 0.5), (landY + gOut) * 0.5 + 0.50, rz), railCol);
    }
    // Recessed bronze double-door frame + glowing vestibule glass + push bars + sconces
    const openW = 2.9, openH = 2.72;
    m.box(wallX + dirX * 0.16, landY + openH * 0.5, entryZ - openW * 0.5 - 0.16, 0.34, openH + 0.24, 0.32, bronze);
    m.box(wallX + dirX * 0.16, landY + openH * 0.5, entryZ + openW * 0.5 + 0.16, 0.34, openH + 0.24, 0.32, bronze);
    m.box(wallX + dirX * 0.18, landY + openH + 0.14, entryZ, 0.40, 0.28, openW + 0.72, stoneHi);
    m.panel(wallX + dirX * 0.18, landY + openH * 0.5, entryZ, openW, openH, warmGlass, angle);
    m.panel(wallX + dirX * 0.21, landY + openH * 0.5, entryZ, 0.085, openH, bronze, angle);
    m.panel(wallX + dirX * 0.21, landY + 2.12, entryZ, openW, 0.09, bronze, angle);
    m.panel(wallX + dirX * 0.21, landY + 0.14, entryZ, openW, 0.28, bronze, angle);
    for (const side of [-1, 1]) {
      m.panel(wallX + dirX * 0.23, landY + 1.04, entryZ + side * 0.72, 1.08, 0.055, stoneHi, angle);
      m.panel(wallX + dirX * 0.235, landY + 1.08, entryZ + side * 0.17, 0.05, 0.48, stoneHi, angle);
      m.box(wallX + dirX * 0.34, landY + 2.02, entryZ + side * (openW * 0.5 + 0.18), 0.14, 0.32, 0.14, bronze);
      m.panel(wallX + dirX * 0.42, landY + 2.02, entryZ + side * (openW * 0.5 + 0.18), 0.10, 0.20, '#ffe2a6', angle);
    }
    // Projecting bronze & Old Gold rain canopy + warm glowing soffit + slender support posts
    const canY = landY + 3.12;
    m.box(wallX + dirX * 1.02, canY, entryZ, 2.05, 0.32, 4.9, bronze);
    m.box(wallX + dirX * 1.04, canY + 0.20, entryZ, 2.12, 0.07, 5.0, gold);
    m.box(wallX + dirX * 0.98, canY - 0.17, entryZ, 1.50, 0.05, 3.8, warmGlass);
    for (const side of [-1, 1]) {
      const pz = entryZ + side * 2.02;
      const colH = (canY - 0.16) - landY;
      m.box(wallX + dirX * 1.38, landY + colH * 0.5, pz, 0.24, colH, 0.24, stoneHi);
    }
  }

  addTowerSideEntrance(-989.1, 173.6, -1); // West Tower NW (MacArthur Dr)
  addTowerSideEntrance(-989.0, 228.1, -1); // West Tower SW (MacArthur Dr)
  addTowerSideEntrance(-903.1, 172.8,  1); // East Tower NE (Meredith/3rd St)
  addTowerSideEntrance(-902.9, 227.6,  1); // East Tower SE (Meredith/Earhart)

  // Grounded South Courtyard Entrance flush on e[7] (x = -945.9, z = 230.05) facing Earhart Hall!
  const sX=-945.9, sZ=230.05;
  const sgWall=world.ground(sX,sZ+.3), sgOut=world.ground(sX,sZ+2.1);
  const sgMin=Math.min(sgWall,sgOut), sDoorY=Math.max(sgWall,sgOut)+.06;
  const sSkirt=Math.max(.60,sDoorY-(sgMin-.70));
  m.box(sX,sDoorY-sSkirt*.5,sZ+1.0,5.6,sSkirt,2.0,stone);
  m.box(sX,sDoorY+3.55,sZ+.95,6.2,.34,1.9,bronze);
  m.box(sX,sDoorY+3.75,sZ+.97,6.3,.07,1.96,gold);
  m.box(sX-1.76,sDoorY+1.45,sZ+.16,.28,3.0,.32,bronze);
  m.box(sX+1.76,sDoorY+1.45,sZ+.16,.28,3.0,.32,bronze);
  m.box(sX,sDoorY+3.02,sZ+.18,3.9,.28,.38,stoneHi);
  m.panel(sX,sDoorY+1.45,sZ+.18,3.2,2.85,warmGlass,0);
  m.panel(sX,sDoorY+1.45,sZ+.21,.085,2.85,bronze,0);
  m.panel(sX,sDoorY+2.16,sZ+.21,3.2,.09,bronze,0);
  for (const side of [-1,1]) {
    m.panel(sX+side*.17,sDoorY+1.08,sZ+.23,.05,.50,stoneHi,0);
  }

  m.finish(scene,'Shreve Hall');
  sign(scene,'SHREVE HALL',-983.2,y+11,163.59,7,1.4,Math.PI);
  sign(scene,'SHREVE HALL',-950.1,y+7.98,171.62,8.6,.46,Math.PI,{
    background:'#23262b',foreground:'#f2e8d4',font:'700 48px Georgia, serif',canvasWidth:1024,
  });
  for (const [sx, sz, cy] of [[-970.9, 174.9, westCanopyY], [-921.0, 174.7, eastCanopyY]]) {
    sign(scene,'SHREVE HALL',sx,cy+.01,sz-3.33,7.2,.42,Math.PI,{
      background:'#23262b',foreground:'#f2e8d4',font:'700 46px Georgia, serif',canvasWidth:1024,
    });
  }
}

function pitchedRoof(m,x,y,z,width,depth,rise,roofColor,gableColor,angle=0) {
  const shape=new T.Shape();
  shape.moveTo(-width/2,0);
  shape.lineTo(width/2,0);
  shape.lineTo(0,rise);
  shape.closePath();
  const roof=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  const position=roof.attributes.position;
  const normal=roof.attributes.normal;
  const sloped=new T.Color(roofColor), end=new T.Color(gableColor);
  const colors=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++){
    (Math.abs(normal.getZ(i))>.8?end:sloped).toArray(colors,i*3);
  }
  roof.translate(0,0,-depth/2).rotateY(angle).translate(x,y,z);
  m.add(roof,roofColor,colors);
}

function buildPhi(scene,world,b,masonry) {
  const m=model(masonry), y=b.y, x=108.8, front=523.92;
  const wallBrick='#855747', cream='#e4dbcc', trim='#c7baaa', slate='#575350';
  const shutters='#3d4342', sash='#beb8ae', glazing='#55676e', plinth='#78645a';
  const main=clipX(b.ring,98.7,true);
  m.extrusion(b.ring,y-1.05,2.35,plinth);
  m.extrusion(b.ring,y+1.3,7.95,wallBrick);
  m.extrusion(main,y+9.25,2.21,cream);
  m.extrusion(b.ring,y+8.64,.20,trim);
  m.extrusion(b.ring,y+9.25,.28,cream);

  // The original house has a slate ridge running parallel to the street.
  // Its shallow north pediment projects in front of it above the portico.
  pitchedRoof(m,108.7,y+11.46,533.97,16.0,20.6,2.2,slate,cream,Math.PI/2);
  pitchedRoof(m,x,y+11.16,526.81,9.3,6.92,2.45,slate,wallBrick);
  m.box(87.1,y+9.54,536.2,23.3,.39,10.6,slate);
  pitchedRoof(m,87.2,y+9.59,536.25,10.4,23.1,1.67,slate,wallBrick,Math.PI/2);
  for(const dx of [-9.05,9.10]){
    m.box(x+dx,y+12.19,535.3,.85,2.3,.97,wallBrick);
    m.box(x+dx,y+13.37,535.3,.99,.20,1.11,cream);
  }
  for(const direction of [-1,1]){
    m.add(new T.BoxGeometry(5.29,.18,.21).toNonIndexed().rotateZ(-direction*Math.atan2(2.45,4.65))
      .translate(x+direction*2.33,y+12.4,front-.65),cream);
  }
  for(const [radius,depth,z,color] of [[.52,.13,front-.65,cream],[.42,.06,front-.74,warmGlassSoft]]){
    m.add(new T.CylinderGeometry(radius,radius,depth,18).toNonIndexed().rotateX(Math.PI/2)
      .translate(x,y+12.36,z),color);
  }
  m.box(x,y+12.36,front-.79,.78,.055,.045,sash);
  m.box(x,y+12.36,front-.79,.055,.78,.045,sash);

  function window(px,py,pz,width,height,angle=0,withShutters=false,paneColor=glazing) {
    const shifted=(horizontal,outward)=>[px+Math.cos(angle)*horizontal+Math.sin(angle)*outward,
      pz-Math.sin(angle)*horizontal+Math.cos(angle)*outward];
    function part(offset,dy,outward,w,h,d,color) {
      const [tx,tz]=shifted(offset,outward);
      m.box(tx,py+dy,tz,w,h,d,color,angle);
    }
    part(0,0,.015,width+.13,height+.13,.08,sash);
    part(0,0,.057,width,height,.025,paneColor);
    part(0,-height/2-.11,.073,width+.30,.12,.17,cream);
    part(0,.015,.085,width,.065,.025,sash);
    for(const upright of [-1,1])part(upright*width/6,0,.086,.046,height,.026,sash);
    if(withShutters)for(const side of [-1,1]){
      part(side*(width/2+.26),0,.045,.38,height+.08,.054,shutters);
    }
  }

  // Window panels along the mapped sides of the original house and 1958 wing.
  const winding=b.ring.reduce((sum,[ax,az],i)=>{
    const [bx,bz]=b.ring[(i+1)%b.ring.length];
    return sum+ax*bz-bx*az;
  },0);
  for(let i=0;i<b.ring.length;i++){
    const [ax,az]=b.ring[i],[bx,bz]=b.ring[(i+1)%b.ring.length];
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    if(length<3)continue;
    const outward=winding>0?1:-1;
    const nx=dz/length*outward,nz=-dx/length*outward;
    const count=Math.max(1,Math.round(length/2.8));
    const angle=Math.atan2(nx,nz);
    for(let j=0;j<count;j++){
      const t=(j+.5)/count;
      const wx=ax+dx*t,wz=az+dz*t;
      if(nz<-.9&&wx>99.1&&wz<527)continue;
      const floors=wx>99.1?[2.88,5.89,10.35]:[2.72,5.35,7.58];
      for(let f=0;f<floors.length;f++){
        const height=floors[f];
        const lit=((i+j*3+f*5)%5)===0;
        window(wx+.045*nx,y+height,wz+.045*nz,1.07,1.39,angle,height>9.5,lit?warmGlassSoft:glazing);
      }
    }
  }
  for(const dx of [-8.13,-5.33,5.33,8.13]){
    const wall=front+(Math.abs(dx)>5.4?2.67:0);
    const width=Math.abs(dx)>5.4?1.64:1.03;
    for(const height of [2.82,5.93,10.32]){
      const lit=height<4||(height<7&&Math.abs(dx)<6);
      window(x+dx,y+height,wall-.014,width,1.65,Math.PI,height>9.5,lit?warmGlass:glazing);
    }
  }
  window(x,y+5.67,front-.02,1.80,1.58,Math.PI,false,warmGlass);
  for(const [mid,width,wall] of [[0,11.2,front],[-7.2,4.5,front+2.67],[7.2,4.5,front+2.67]]){
    m.box(x+mid,y+8.93,wall-.02,width,.34,.21,cream);
    m.box(x+mid,y+11.19,wall-.02,width,.26,.30,cream);
  }
  for(const yOffset of [9.62,9.92,10.22,10.52,10.82]){
    for(const [a,c] of [[-9.4,-5.9],[5.9,9.4]]){
      m.box(x+(a+c)/2,y+yOffset,front+2.59,c-a,.035,.06,trim);
    }
  }

  const porchZ=front-2.38;
  for(const dx of [-4.82,-2.79,2.79,4.82]){
    const shaft=new T.CylinderGeometry(.245,.30,5.92,24,1,true).toNonIndexed();
    const position=shaft.attributes.position;
    for(let vertex=0;vertex<position.count;vertex++){
      const px=position.getX(vertex), pz=position.getZ(vertex);
      const channel=Math.round(Math.atan2(px,pz)/Math.PI*12);
      if(channel%2)continue;
      position.setX(vertex,px*.93);
      position.setZ(vertex,pz*.93);
    }
    shaft.computeVertexNormals();
    m.add(shaft.translate(x+dx,y+4.04,porchZ),cream);
    m.box(x+dx,y+1.01,porchZ,.83,.23,.82,stone);
    m.box(x+dx,y+1.20,porchZ,.63,.16,.62,cream);
    m.box(x+dx,y+7.02,porchZ,.59,.20,.62,cream);
    for(const side of [-1,1]){
      m.add(new T.CylinderGeometry(.14,.14,.11,10).toNonIndexed().rotateX(Math.PI/2)
        .translate(x+dx+side*.23,y+6.93,porchZ-.29),cream);
    }
  }
  m.box(x,y+7.47,front-1.27,11.95,.84,3.07,cream);
  m.box(x,y+7.95,front-1.28,12.21,.18,3.28,trim);
  m.box(x,y+8.12,front-1.29,12.36,.16,3.38,cream);

  function balustrade(px,base,pz,width,count) {
    m.box(px,base+.055,pz,width+.1,.11,.16,trim);
    m.box(px,base+.71,pz,width+.15,.13,.22,cream);
    for(let i=0;i<count;i++){
      const baluster=px-width/2+i*width/(count-1);
      m.cylinder(.055,.085,.32,baluster,base+.28,pz,cream,6);
      m.cylinder(.079,.055,.25,baluster,base+.54,pz,cream,6);
    }
  }
  balustrade(x,y+8.23,front-2.92,11.42,24);
  m.box(x,y+4.94,front-.63,3.12,.20,1.28,cream);
  balustrade(x,y+5.04,front-1.27,2.87,8);

  // Fanlight and sidelights frame the raised central entrance with warm hospitality glow.
  m.box(x,y+2.42,front-.08,2.92,2.75,.20,cream);
  m.box(x,y+2.43,front-.19,1.43,2.54,.10,'#5c4438');
  for(const dx of [-1.04,1.04])m.box(x+dx,y+2.43,front-.21,.43,2.39,.08,warmGlass);
  for(const dy of [1.61,2.23,2.92])m.box(x,y+dy,front-.25,1.11,.42,.06,'#765a48');
  const fan=new T.Shape();
  fan.absellipse(0,0,1.44,.61,0,Math.PI);
  fan.closePath();
  m.add(new T.ShapeGeometry(fan).toNonIndexed().rotateY(Math.PI).translate(x,y+3.80,front-.21),cream);
  const inset=new T.Shape();
  inset.absellipse(0,0,1.30,.48,0,Math.PI);
  inset.closePath();
  m.add(new T.ShapeGeometry(inset).toNonIndexed().rotateY(Math.PI).translate(x,y+3.84,front-.24),warmGlass);
  for(const dx of [-.76,0,.76]){
    const rise=.47*Math.sqrt(1-(dx/1.3)**2);
    m.add(new T.BoxGeometry(.04,Math.hypot(dx,rise),.035).toNonIndexed()
      .rotateZ(-Math.atan2(dx,rise)).translate(x+dx/2,y+3.84+rise/2,front-.28),cream);
  }

  m.box(x,y+.97,front-1.52,12.02,.28,3.05,stone);
  const approach=world.ground(x,front-5.8);
  const rise=Math.max(.42,y+1.11-approach);
  for(let i=0;i<6;i++){
    const height=rise*(i+1)/6;
    m.box(x,approach+height/2,front-5.55+i*.46,6.14-i*.08,height,.54,stone);
  }
  for(const dx of [-3.62,3.62]){
    m.box(x+dx,y+.31,front-3.97,.65,1.55,2.27,wallBrick);
    m.box(x+dx,y+1.11,front-3.97,.78,.13,2.42,trim);
  }
  const markerX=x+8.2, markerZ=front-8.4, markerY=world.ground(markerX,markerZ);
  m.box(markerX,markerY+.34,markerZ,3.24,.68,.68,wallBrick);
  m.box(markerX,markerY+.98,markerZ,3.0,.66,.22,cream);
  m.finish(scene,'Phi Delta Theta');
  sign(scene,'PHI DELTA THETA',x,y+7.48,front-2.829,11,.92,Math.PI,{foreground:'#272520',font:'bold 106px Georgia',canvasWidth:1360});
  sign(scene,'503  STATE  ·  Φ Δ Θ',markerX,markerY+.98,markerZ-.116,2.8,.48,Math.PI,{foreground:'#382e29'});
}

function buildMackey(scene,b,annex,masonry) {
  const m=model(masonry), y=b.y, segments=54;
  const x=b.x-0.5,z=b.z;
  m.extrusion(b.ring,y-1,3.2,'#a29886');
  m.extrusion(b.ring,y+2.2,11.8,'#8a6357');
  m.extrusion(annex.ring,annex.y-1.45,7.05,'#8a6357');
  m.extrusion(annex.ring,annex.y+5.6,.40,stone);
  m.extrusion(annex.ring,annex.y+.09,.23,'#b1a997');
  m.cylinder(48.8,48.7,.48,x,y+6.1,z,stone,segments);
  m.cylinder(49.05,49.05,.38,x,y+13.42,z,'#cfb991',segments);
  m.cylinder(48.85,48.9,.51,x,y+13.85,z,'#b6a18c',segments);
  const profile=[[0,19.35],[12,19.15],[22,18.65],[32,17.8],[41,16.58],[48.8,14.7],[48.8,13.95]];
  m.add(new T.LatheGeometry(profile.toReversed().map(([rr,yy])=>new T.Vector2(rr,yy)),segments).toNonIndexed().translate(x,y,z),'#948b81');
  // Iconic Mackey Arena radial aluminum dome ribs & central acoustic crown lantern
  m.cylinder(9.6,10.2,.55,x,y+19.38,z,'#6d747a',24);
  m.cylinder(8.2,8.4,.28,x,y+19.72,z,'#cfb991',24);
  for(let r=0;r<18;r++){
    const a=r*2*Math.PI/18;
    const g=new T.BoxGeometry(.36,.34,39.5).toNonIndexed().rotateX(.115).rotateY(a);
    g.translate(x+Math.sin(a)*28.5,y+17.0,z+Math.cos(a)*28.5);
    m.add(g,'#c6bfb2');
  }
  for(let i=0;i<54;i++){
    const a=i*2*Math.PI/54;
    const dx=Math.sin(a),dz=Math.cos(a);
    const xw=x+48.75*dx,zw=z+48.75*dz;
    m.box(xw,y+9.7,zw,.44,6.9,.47,stone,a);
    for (const offset of [.95,1.57,2.19]) {
      m.box(xw+offset*dz+dx*.06,y+10.27,zw-offset*dx+dz*.06,.24,4.75,.32,i%3===0?warmGlass:glass,a);
    }
  }
  for(const side of [{angle:Math.PI*.5,radius:60.5,width:26},{angle:-Math.PI*.27,radius:52,width:19}]){
    const a=side.angle, sx=Math.sin(a),sz=Math.cos(a),ex=x+sx*side.radius,ez=z+sz*side.radius;
    const across=(u,v)=>[ex+u*sz+v*sx,ez-u*sx+v*sz];
    const [xx,zz]=across(0,1.7);
    m.box(xx,y+3,zz,side.width,4.5,4.2,'#744e42',a);
    m.box(xx,y+5.58,zz,side.width+.8,.52,4.7,stone,a);
    // Projecting dark-metal & Purdue Gold game-day entrance canopy over plaza doors
    const [cxp,czp]=across(0,4.5);
    m.box(cxp,y+4.68,czp,side.width*.86,.26,2.8,'#31373e',a);
    m.box(cxp,y+4.86,czp,side.width*.88,.14,2.9,'#cfb991',a);
    for(let i=-4;i<=4;i++){
      const [gx,gz]=across(i*1.62,3.85);
      m.box(gx,y+2.8,gz,1.42,2.45,.15,Math.abs(i)<=2?warmGlassSoft:'#3f4c54',a);
      m.box(gx,y+2.81,gz,.11,2.45,.21,stone,a);
      m.box(gx,y+4.19,gz,1.42,.55,.15,warmGlass,a);
    }
  }
  const eastWall=x+64.75;
  m.box(eastWall-1.5,y+8.34,z,5.8,5.3,31,'#886052',Math.PI);
  m.box(eastWall-1.4,y+11.15,z,6.2,.42,31.6,'#cfb991',Math.PI);
  for(const side of [-1,1]) {
    const cz=z+side*18.2;
    m.box(eastWall-1.6,y+8,cz,5.7,6.5,5.8,'#8a6357');
    m.box(eastWall+1.28,y+9,cz,.12,4,4.65,warmGlassSoft);
    m.box(eastWall+1.45,y+9,cz,.16,4.25,.09,stone);
  }
  for(let i=-5;i<=5;i++){
    m.box(eastWall+1.4,y+2.7,z+i*1.94,.1,2.3,1.7,i%2===0?warmGlass:glass);
    m.box(eastWall+1.46,y+2.72,z+i*1.94,.12,2.3,.09,stone);
  }
  m.finish(scene,'Mackey Arena');
  const signAngle=-Math.PI*.27;
  sign(scene,'MACKEY ARENA',x+Math.sin(signAngle)*56.08,y+5.52,z+Math.cos(signAngle)*56.08,13,1.1,signAngle,{foreground:'#f0e6d2',background:'#24272c'});
  sign(scene,'MACKEY ARENA',eastWall+1.47,y+8.4,z,24,4.2,Math.PI/2,{background:'#24272c',foreground:'#cfb991'});
}

export function buildCampus(scene,world) {
  const masonry = landmarkMaterial(world.evening);
  const lookup = new Map(world.buildings.map(building=>[building.id,building]));
  buildShreve(scene,world,lookup.get(128488704),masonry);
  buildPhi(scene,world,lookup.get(117396592),masonry);
  buildMackey(scene,lookup.get(74144839),lookup.get(195521218),masonry);
}
