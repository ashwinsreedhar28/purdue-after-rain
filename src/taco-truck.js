import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Pierce St west curb in front of Jerry S. Rawls Hall (moving south toward Campus Edge):
// - Pierce St centerline (residential, w = 10.2m): (389.5, 519.7) -> (389.6, 548.2) -> (389.9, 605.2)
//   West curb lies at x ≈ 384.50..384.55; southbound traffic runs centered near x ≈ 388.1.
// - Rawls Hall east entrance is at (378.3, 530.9), NE east wall ends at z = 537.7.
// - West sidewalk centerline is at x ≈ 382.2..382.4 (width 3.1m -> x ≈ 380.7..383.9).
// Both trucks park curbside facing south (+Z) with their lit serving windows & cooks facing WEST (-X)
// toward the Rawls Hall sidewalk: Famous Frank's north, Taco Truck immediately south toward Campus Edge.
const PIERCE_YAW = Math.atan2(389.9 - 389.6, 605.2 - 548.2);

export const famousFranksPlace = {
  name: 'Famous Frank’s outside Rawls Hall',
  x: 385.72,
  z: 544.8,
  arrival: [382.75, 544.6, -Math.PI / 2],
  approach: [382.75, 544.6],
  lookAt: [385.72, 544.6],
};

export const tacoPlace = {
  name: 'Taco Truck outside Rawls Hall',
  x: 385.76,
  z: 554.6,
  arrival: [382.75, 553.8, -Math.PI / 2],
  approach: [382.75, 553.8],
  lookAt: [385.76, 553.8],
};

export const tacoMenu = ['Carne asada tacos', 'Al pastor tacos', 'Roasted mushroom tacos'];
export function tacoTruckOpen(hour) { return hour >= 22 || hour < 2; }

function createFoodTruckAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#111317';
  ctx.fillRect(0, 0, 1024, 1024);

  function drawHotDogBadge(cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    // Gold circular badge with orange outer ring
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#1a140e';
    ctx.fill();
    ctx.lineWidth = Math.max(3, r * 0.10);
    ctx.strokeStyle = '#f5921d';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.5, r * 0.04);
    ctx.strokeStyle = '#ffd15c';
    ctx.stroke();

    // Stylized hot dog tilted slightly for dynamic emblem look
    ctx.rotate(-0.22);
    // Back bun
    ctx.fillStyle = '#e7a956';
    ctx.beginPath();
    ctx.roundRect(-r * 0.62, -r * 0.25, r * 1.24, r * 0.50, r * 0.24);
    ctx.fill();
    // Frankfurter sausage
    ctx.fillStyle = '#b93822';
    ctx.beginPath();
    ctx.roundRect(-r * 0.72, -r * 0.14, r * 1.44, r * 0.27, r * 0.13);
    ctx.fill();
    // Glossy highlight on sausage
    ctx.fillStyle = '#de6345';
    ctx.beginPath();
    ctx.roundRect(-r * 0.58, -r * 0.10, r * 1.16, r * 0.07, r * 0.04);
    ctx.fill();
    // Front bun lip
    ctx.fillStyle = '#f0ba6d';
    ctx.beginPath();
    ctx.roundRect(-r * 0.58, r * 0.06, r * 1.16, r * 0.20, r * 0.10);
    ctx.fill();
    // Mustard squiggle
    ctx.strokeStyle = '#ffda38';
    ctx.lineWidth = Math.max(2.5, r * 0.09);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const sx = -r * 0.54 + t * r * 1.08;
      const sy = Math.sin(t * Math.PI * 6) * r * 0.065;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Band 1 (y: 8..176, x: 16..1008): Famous Frank's Hero Header / Side Banner
  {
    const x0 = 16, y0 = 8, w = 992, h = 168;
    const grad = ctx.createLinearGradient(x0, y0, x0, y0 + h);
    grad.addColorStop(0, '#16191f');
    grad.addColorStop(0.5, '#0c0e12');
    grad.addColorStop(1, '#15181e');
    ctx.fillStyle = grad;
    ctx.fillRect(x0, y0, w, h);
    // Orange/gold top & bottom roofline trim bands
    ctx.fillStyle = '#f58a1f';
    ctx.fillRect(x0, y0, w, 10);
    ctx.fillRect(x0, y0 + h - 10, w, 10);
    ctx.fillStyle = '#ffd15c';
    ctx.fillRect(x0, y0 + 10, w, 3);
    ctx.fillRect(x0, y0 + h - 13, w, 3);

    drawHotDogBadge(x0 + 82, y0 + h * 0.5, 58);

    // Center title: FAMOUS FRANK'S / OF WEST LAFAYETTE
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff5da';
    ctx.font = '900 66px system-ui, -apple-system, sans-serif';
    ctx.fillText("FAMOUS FRANK'S", x0 + 472, y0 + 68, 595);

    ctx.fillStyle = '#f79421';
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('—  OF WEST LAFAYETTE  —', x0 + 472, y0 + 124, 520);

    // Right slogan pill: GO FAT OR GO HOME!
    ctx.fillStyle = '#f58a1f';
    ctx.beginPath();
    ctx.roundRect(x0 + 786, y0 + 30, 188, 108, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffe082';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#111216';
    ctx.font = '900 31px system-ui, -apple-system, sans-serif';
    ctx.fillText('GO FAT', x0 + 880, y0 + 62, 168);
    ctx.fillText('OR GO HOME!', x0 + 880, y0 + 102, 170);
  }

  // Band 2 (y: 196..340, x: 16..1008): Famous Frank's Slogan Skirt Banner
  {
    const x0 = 16, y0 = 196, w = 992, h = 144;
    ctx.fillStyle = '#0d0f13';
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = '#f58a1f';
    ctx.lineWidth = 6;
    ctx.strokeRect(x0 + 4, y0 + 4, w - 8, h - 8);
    // Bold racing accents
    ctx.fillStyle = '#f58a1f';
    ctx.fillRect(x0 + 16, y0 + 18, 20, h - 36);
    ctx.fillRect(x0 + w - 36, y0 + 18, 20, h - 36);
    drawHotDogBadge(x0 + 104, y0 + h * 0.5, 44);
    drawHotDogBadge(x0 + w - 104, y0 + h * 0.5, 44);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffb82e';
    ctx.font = '900 62px system-ui, -apple-system, sans-serif';
    ctx.fillText('GO FAT OR GO HOME!', x0 + w * 0.5, y0 + h * 0.52, 680);
  }

  // Band 3 (y: 360..680, x: 16..500): Famous Frank's Dark Printed Menu Board
  {
    const x0 = 16, y0 = 360, w = 484, h = 320;
    ctx.fillStyle = '#12151a';
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = '#f58a1f';
    ctx.lineWidth = 6;
    ctx.strokeRect(x0 + 5, y0 + 5, w - 10, h - 10);
    // Header bar
    ctx.fillStyle = '#f58a1f';
    ctx.fillRect(x0 + 8, y0 + 8, w - 16, 48);
    ctx.fillStyle = '#111216';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.fillText("FAMOUS FRANK'S MENU", x0 + w * 0.5, y0 + 33, w - 32);

    ctx.fillStyle = '#ffd15c';
    ctx.font = '800 21px system-ui, -apple-system, sans-serif';
    ctx.fillText('HOT DOGS · MAC & CHEESE · BRATS', x0 + w * 0.5, y0 + 78, w - 28);

    ctx.fillStyle = '#2d333d';
    ctx.fillRect(x0 + 24, y0 + 96, w - 48, 2);

    const rows = [
      ['CHICAGO DOG', '$6'],
      ['CHILI CHEESE DOG', '$7'],
      ['BEER BRATWURST', '$7'],
      ['CREAMY MAC & CHEESE', '$8'],
      ['BBQ PULLED PORK MAC', '$9'],
    ];
    ctx.font = '700 23px system-ui, -apple-system, sans-serif';
    rows.forEach(([item, price], idx) => {
      const ry = y0 + 124 + idx * 34;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f5efe2';
      ctx.fillText(item, x0 + 30, ry, 340);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffb82e';
      ctx.fillText(price, x0 + w - 30, ry);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f58a1f';
    ctx.font = '800 17px system-ui, -apple-system, sans-serif';
    ctx.fillText('GO FAT OR GO HOME! · LATE NIGHT ON PIERCE', x0 + w * 0.5, y0 + 296, w - 24);
  }

  // Band 4 (y: 360..680, x: 524..1008): Famous Frank's Rear Emblem Panel
  {
    const x0 = 524, y0 = 360, w = 484, h = 320;
    ctx.fillStyle = '#0e1014';
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = '#f58a1f';
    ctx.lineWidth = 6;
    ctx.strokeRect(x0 + 6, y0 + 6, w - 12, h - 12);
    ctx.strokeStyle = '#ffd15c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x0 + 16, y0 + 16, w - 32, h - 32);

    drawHotDogBadge(x0 + w * 0.5, y0 + 92, 56);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff5da';
    ctx.font = '900 44px system-ui, -apple-system, sans-serif';
    ctx.fillText("FAMOUS FRANK'S", x0 + w * 0.5, y0 + 188, w - 44);
    ctx.fillStyle = '#f79421';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('OF WEST LAFAYETTE', x0 + w * 0.5, y0 + 228, w - 44);
    ctx.fillStyle = '#ffd15c';
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('GO FAT OR GO HOME!', x0 + w * 0.5, y0 + 272, w - 44);
  }

  // Band 5 (y: 700..856, x: 16..1008): Taco Truck Hero Sign ("TACO TRUCK")
  {
    const x0 = 16, y0 = 700, w = 992, h = 156;
    ctx.fillStyle = '#247762';
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = '#f5e5c2';
    ctx.lineWidth = 7;
    ctx.strokeRect(x0 + 6, y0 + 6, w - 12, h - 12);
    ctx.strokeStyle = '#e7aa3e';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x0 + 18, y0 + 18, w - 36, h - 36);

    // Decorative side diamond accents
    for (const sx of [x0 + 82, x0 + w - 82]) {
      ctx.save();
      ctx.translate(sx, y0 + h * 0.5);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#e7aa3e';
      ctx.fillRect(-16, -16, 32, 32);
      ctx.fillStyle = '#f5e5c2';
      ctx.fillRect(-9, -9, 18, 18);
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(10, 26, 22, 0.45)';
    ctx.font = '900 92px system-ui, -apple-system, sans-serif';
    ctx.fillText('TACO TRUCK', x0 + w * 0.5 + 3, y0 + h * 0.53 + 3, 740);
    ctx.fillStyle = '#fff5dc';
    ctx.fillText('TACO TRUCK', x0 + w * 0.5, y0 + h * 0.53, 740);
  }

  // Band 6 (y: 876..1012, x: 16..500): Taco Truck Skirt Menu Strip
  {
    const x0 = 16, y0 = 876, w = 484, h = 136;
    ctx.fillStyle = '#1b5a4a';
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = '#f5e5c2';
    ctx.lineWidth = 4;
    ctx.strokeRect(x0 + 4, y0 + 4, w - 8, h - 8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f6c85f';
    ctx.font = '900 28px system-ui, -apple-system, sans-serif';
    ctx.fillText('FRESH LATE-NIGHT TACOS', x0 + w * 0.5, y0 + 38, w - 28);
    ctx.fillStyle = '#fff5dc';
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('CARNE ASADA · AL PASTOR', x0 + w * 0.5, y0 + 78, w - 28);
    ctx.fillText('ROASTED MUSHROOM', x0 + w * 0.5, y0 + 110, w - 28);
  }

  // Band 7 (y: 876..1012, x: 524..1008): Taco Truck Rear Badge
  {
    const x0 = 524, y0 = 876, w = 484, h = 136;
    ctx.fillStyle = '#247762';
    ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = '#f5e5c2';
    ctx.lineWidth = 5;
    ctx.strokeRect(x0 + 5, y0 + 5, w - 10, h - 10);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff5dc';
    ctx.font = '900 52px system-ui, -apple-system, sans-serif';
    ctx.fillText('TACO TRUCK', x0 + w * 0.5, y0 + 56, w - 36);
    ctx.fillStyle = '#f6c85f';
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('PIERCE ST · 10PM – 2AM', x0 + w * 0.5, y0 + 104, w - 36);
  }

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createTacoTruck(scene, world, onOrder) {
  const ASPHALT_OFFSET = 0.302;

  function truckTransform(cx, cz, yaw, halfLen, halfWid, rootX, rootY, rootZ) {
    const gCenter = world.ground(cx, cz) + ASPHALT_OFFSET;
    const gFront = world.ground(cx + Math.sin(yaw) * halfLen, cz + Math.cos(yaw) * halfLen) + ASPHALT_OFFSET;
    const gRear = world.ground(cx - Math.sin(yaw) * halfLen, cz - Math.cos(yaw) * halfLen) + ASPHALT_OFFSET;
    const gEast = world.ground(cx + Math.cos(yaw) * halfWid, cz - Math.sin(yaw) * halfWid) + ASPHALT_OFFSET;
    const gWest = world.ground(cx - Math.cos(yaw) * halfWid, cz + Math.sin(yaw) * halfWid) + ASPHALT_OFFSET;
    const y = (gCenter * 2 + gFront + gRear) * 0.25;
    const pitch = T.MathUtils.clamp(-Math.atan2(gFront - gRear, halfLen * 2), -0.14, 0.14);
    const roll = T.MathUtils.clamp(Math.atan2(gEast - gWest, halfWid * 2), -0.10, 0.10);
    const mat = new T.Matrix4().compose(
      new T.Vector3(cx - rootX, y - rootY, cz - rootZ),
      new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ')),
      new T.Vector3(1, 1, 1)
    );
    return { mat, ground: y };
  }

  const rootX = (famousFranksPlace.x + tacoPlace.x) * 0.5;
  const rootZ = (famousFranksPlace.z + tacoPlace.z) * 0.5;
  const rootY = world.ground(rootX, rootZ) + ASPHALT_OFFSET;

  const ffX = famousFranksPlace.x, ffZ = famousFranksPlace.z;
  const ttX = tacoPlace.x, ttZ = tacoPlace.z;

  const ff = truckTransform(ffX, ffZ, PIERCE_YAW, 2.2, 1.0, rootX, rootY, rootZ);
  const tt = truckTransform(ttX, ttZ, PIERCE_YAW, 2.4, 1.0, rootX, rootY, rootZ);

  const matteParts = [];
  const glossParts = [];
  const litParts = [];
  const signParts = [];

  function pushColored(bucket, source, color, truckMat) {
    const g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    g.applyMatrix4(truckMat);
    const count = g.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const rgb = new T.Color(color);
    for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    bucket.push(g);
  }

  function makeHelpers(truckMat) {
    return {
      box(bucket, w, h, d, lx, ly, lz, color, rx = 0, ry = 0, rz = 0) {
        const g = new T.BoxGeometry(w, h, d);
        if (rx) g.rotateX(rx);
        if (ry) g.rotateY(ry);
        if (rz) g.rotateZ(rz);
        g.translate(lx, ly, lz);
        pushColored(bucket, g, color, truckMat);
      },
      cyl(bucket, rt, rb, h, segs, lx, ly, lz, color, rx = 0, ry = 0, rz = 0) {
        const g = new T.CylinderGeometry(rt, rb, h, segs);
        if (rx) g.rotateX(rx);
        if (ry) g.rotateY(ry);
        if (rz) g.rotateZ(rz);
        g.translate(lx, ly, lz);
        pushColored(bucket, g, color, truckMat);
      },
      sphere(bucket, r, lx, ly, lz, color, sx = 1, sy = 1, sz = 1) {
        const g = new T.IcosahedronGeometry(r, 1);
        if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz);
        g.translate(lx, ly, lz);
        pushColored(bucket, g, color, truckMat);
      },
      sign(w, h, lx, ly, lz, rotY, px0, py0, px1, py1) {
        const g = new T.PlaneGeometry(w, h);
        const uv = g.attributes.uv;
        const u0 = px0 / 1024, u1 = px1 / 1024;
        const v1 = 1 - py0 / 1024, v0 = 1 - py1 / 1024;
        // PlaneGeometry default UV corners: (0,1), (1,1), (0,0), (1,0)
        uv.setXY(0, u0, v1);
        uv.setXY(1, u1, v1);
        uv.setXY(2, u0, v0);
        uv.setXY(3, u1, v0);
        const nonIdx = g.toNonIndexed();
        g.dispose();
        if (rotY) nonIdx.rotateY(rotY);
        nonIdx.translate(lx, ly, lz);
        nonIdx.applyMatrix4(truckMat);
        signParts.push(nonIdx);
      },
    };
  }

  // Helper to build a warmly kitchen-lit friendly cook inside a serving window facing WEST (-X)
  function addCookFacingWest(h, cx, cy, cz, {
    shirt, shirtShadow, apron, skin, skinLit, hair, cap = null, bun = false,
  }) {
    // Torso & shoulders (standing behind counter, facing -X, lit warmly by the window light bar)
    h.cyl(litParts, 0.165, 0.19, 0.56, 8, cx, cy + 0.98, cz, shirtShadow);
    h.box(litParts, 0.25, 0.17, 0.44, cx, cy + 1.24, cz, shirt);
    // Apron front facing -X (west) + bib strap
    h.box(litParts, 0.04, 0.50, 0.31, cx - 0.17, cy + 0.96, cz, apron);
    h.box(litParts, 0.03, 0.18, 0.22, cx - 0.15, cy + 1.26, cz, apron);
    // Neck & head
    h.cyl(litParts, 0.055, 0.065, 0.11, 8, cx, cy + 1.38, cz, skin);
    h.sphere(litParts, 0.145, cx - 0.02, cy + 1.53, cz, skinLit, 1.0, 1.08, 0.96);
    // Facial features facing WEST (-X): eyes, brows & friendly smile
    h.sphere(litParts, 0.020, cx - 0.156, cy + 1.555, cz - 0.048, '#231915');
    h.sphere(litParts, 0.020, cx - 0.156, cy + 1.555, cz + 0.048, '#231915');
    h.box(litParts, 0.018, 0.016, 0.068, cx - 0.156, cy + 1.465, cz, '#8d3f35');
    // Hair & optional bun or baseball cap
    h.sphere(litParts, 0.152, cx + 0.018, cy + 1.56, cz, hair, 0.98, 1.0, 1.02);
    if (bun) {
      h.sphere(litParts, 0.082, cx + 0.15, cy + 1.60, cz, hair);
    }
    if (cap) {
      // Baseball cap crown + visor pointing WEST (-X) + orange front patch
      h.sphere(litParts, 0.158, cx - 0.01, cy + 1.605, cz, cap, 1.04, 0.65, 1.04);
      h.box(litParts, 0.14, 0.024, 0.20, cx - 0.16, cy + 1.605, cz, cap);
      h.box(litParts, 0.02, 0.048, 0.095, cx - 0.155, cy + 1.655, cz, '#f58a1f');
    }
    // Upper arms & forearms reaching slightly forward (-X) toward the serving counter
    for (const side of [-1, 1]) {
      h.cyl(litParts, 0.052, 0.048, 0.30, 7, cx - 0.03, cy + 1.13, cz + side * 0.24, shirt, 0, 0, 0.24);
      h.cyl(litParts, 0.045, 0.042, 0.24, 7, cx - 0.16, cy + 1.02, cz + side * 0.21, skinLit, 0, 0, 1.12);
      h.sphere(litParts, 0.048, cx - 0.27, cy + 0.98, cz + side * 0.18, skinLit);
    }
  }

  // =========================================================================
  // 1. FAMOUS FRANK'S (North truck: glossy black tandem-axle food trailer/truck
  //    with orange/gold roofline stripe, serving WEST toward Rawls sidewalk)
  // =========================================================================
  {
    const h = makeHelpers(ff.mat);
    const black = '#121419';
    const trim = '#232830';
    const steel = '#9fa7b0';
    const orange = '#f58a1f';
    const gold = '#ffc53d';
    const intWall = '#2b2d32';
    const counterCol = '#bfc6cc';

    // Underbody chassis frame & rear stabilizer jacks
    h.box(matteParts, 2.08, 0.18, 6.08, 0, 0.50, 0, '#1c1f24');
    // Glossy black lower rock guard & stainless skirt trim
    h.box(glossParts, 2.24, 0.36, 6.04, 0, 0.72, 0, steel);
    // Glossy black East (+X) solid street-facing wall
    h.box(glossParts, 0.10, 2.18, 6.02, 1.07, 1.94, 0, black);
    // Glossy black North (-Z) rear wall & South (+Z) front nose wall
    h.box(glossParts, 2.22, 2.18, 0.10, 0, 1.94, -2.97, black);
    h.box(glossParts, 2.22, 2.18, 0.10, 0, 1.94, 2.97, black);
    // Glossy black roof deck + bright orange/gold roofline accent fascia all around!
    h.box(glossParts, 2.26, 0.14, 6.08, 0, 3.04, 0, black);
    h.box(glossParts, 2.30, 0.17, 6.12, 0, 2.92, 0, orange);
    h.box(glossParts, 2.32, 0.045, 6.14, 0, 3.01, 0, gold);
    // Crisp self-lit orange/gold roofline accent band wrapping all 4 sides so it pops at night
    h.box(litParts, 0.03, 0.11, 6.02, -1.165, 2.93, 0, '#e8821d');
    h.box(litParts, 0.03, 0.11, 6.02, 1.165, 2.93, 0, '#e8821d');
    h.box(litParts, 2.30, 0.11, 0.03, 0, 2.93, -3.075, '#e8821d');
    h.box(litParts, 2.30, 0.11, 0.03, 0, 2.93, 3.075, '#e8821d');
    h.box(litParts, 0.035, 0.035, 6.06, -1.175, 2.995, 0, '#ffcb4d');
    h.box(litParts, 0.035, 0.035, 6.06, 1.175, 2.995, 0, '#ffcb4d');
    // Roof exhaust hood & low-profile AC box
    h.box(matteParts, 0.92, 0.34, 1.25, 0.15, 3.26, -0.45, '#252930');
    h.box(matteParts, 0.80, 0.24, 0.95, 0.0, 3.21, 1.45, '#2b3038');

    // West (-X) serving wall framing around wide serving window (z_local = -2.10 .. +0.75, y = 1.42 .. 2.48)
    // Lower skirt below window
    h.box(glossParts, 0.10, 0.56, 6.02, -1.07, 1.14, 0, black);
    // Upper header above window
    h.box(glossParts, 0.10, 0.38, 6.02, -1.07, 2.67, 0, black);
    // Left (north) wall pier beside window (z = -2.97 .. -2.10)
    h.box(glossParts, 0.10, 1.06, 0.87, -1.07, 1.95, -2.535, black);
    // Right (south) wall section holding the dark menu board (z = +0.75 .. +2.97)
    h.box(glossParts, 0.10, 1.06, 2.22, -1.07, 1.95, 1.86, black);
    // Window sill, dark frame jambs & fold-out stainless serving counter facing WEST (-X)
    h.box(matteParts, 0.14, 0.06, 2.92, -1.10, 1.44, -0.675, trim);
    h.box(glossParts, 0.42, 0.08, 2.94, -1.30, 1.38, -0.675, counterCol);
    // Under-counter steel brackets
    for (const bz of [-1.90, -0.68, 0.55]) {
      h.box(matteParts, 0.32, 0.05, 0.05, -1.24, 1.24, bz, '#434a54', 0, 0, 0.52);
    }
    // Condiment squeeze bottles (mustard & ketchup) on Famous Frank's serving counter
    h.cyl(litParts, 0.032, 0.034, 0.18, 8, -1.34, 1.51, 0.42, '#e8be2c');
    h.cyl(litParts, 0.032, 0.034, 0.18, 8, -1.34, 1.51, 0.54, '#c73228');

    // Raised black & orange flip-up concession awning overhanging west curb
    h.box(glossParts, 0.82, 0.07, 3.04, -1.48, 2.58, -0.675, black, 0, 0, -0.14);
    h.box(litParts, 0.06, 0.09, 3.06, -1.87, 2.52, -0.675, '#e8821d');
    for (const sz of [-2.08, 0.72]) {
      h.cyl(matteParts, 0.018, 0.018, 0.78, 6, -1.42, 2.24, sz, steel, 0, 0, 0.72);
    }

    // Lit warm interior behind Famous Frank's serving window
    h.box(matteParts, 1.82, 0.08, 5.76, 0, 0.68, 0, '#3a3d42'); // floor
    h.box(matteParts, 0.08, 1.55, 3.15, 0.84, 1.92, -0.68, intWall); // interior back wall
    h.box(litParts, 0.58, 0.78, 2.95, 0.48, 1.12, -0.68, '#8d9296'); // stainless grill counter
    h.box(litParts, 0.42, 0.12, 0.90, 0.44, 1.57, -1.25, '#c2c8ce'); // hot dog roller grill
    h.box(litParts, 0.42, 0.14, 0.72, 0.44, 1.58, -0.15, '#dca83e'); // mac & cheese chafing pan
    // Warm self-lit interior ceiling light bar & warm lit interior backsplash glow
    h.box(litParts, 0.18, 0.06, 2.75, -0.82, 2.47, -0.675, '#ffe8b8');
    h.box(litParts, 0.04, 0.95, 2.86, 0.79, 2.02, -0.675, '#cca972');
    // Menu board warm uplight strip
    h.box(litParts, 0.09, 0.045, 1.46, -1.16, 2.50, 1.88, '#ffe2a6');

    // Friendly Famous Frank's cook/vendor standing behind the window facing WEST (-X)
    addCookFacingWest(h, -0.34, 0.58, -0.72, {
      shirt: '#323844',
      shirtShadow: '#232830',
      apron: '#e89b2d',
      skin: '#b88360',
      skinLit: '#d8a47f',
      hair: '#3a281d',
      cap: '#1d2129',
    });

    // Tandem axles (2 axles, 4 wheels) + black tandem wheel-well fenders
    for (const side of [-1, 1]) {
      h.box(glossParts, 0.18, 0.12, 2.08, side * 1.12, 0.90, -0.15, black);
      for (const wz of [-0.72, 0.42]) {
        h.cyl(matteParts, 0.39, 0.39, 0.24, 14, side * 1.00, 0.39, wz, '#1b1f22', 0, 0, Math.PI / 2);
        h.cyl(matteParts, 0.21, 0.21, 0.26, 12, side * 1.00, 0.39, wz, '#afb6bc', 0, 0, Math.PI / 2);
      }
    }

    // Front (+Z south) A-frame tow hitch tongue, tongue jack & twin propane cylinders
    h.box(matteParts, 0.10, 0.12, 0.95, -0.34, 0.50, 3.40, '#22262c', 0, 0.34, 0);
    h.box(matteParts, 0.10, 0.12, 0.95, 0.34, 0.50, 3.40, '#22262c', 0, -0.34, 0);
    h.cyl(matteParts, 0.045, 0.045, 0.62, 8, 0, 0.32, 3.74, '#6e7680');
    h.box(matteParts, 0.18, 0.04, 0.18, 0, 0.02, 3.74, '#434a54');
    for (const px of [-0.26, 0.26]) {
      h.cyl(matteParts, 0.16, 0.16, 0.58, 10, px, 0.88, 3.24, '#dadfe4');
      h.cyl(matteParts, 0.11, 0.11, 0.10, 10, px, 1.20, 3.24, '#9fa7b0');
    }

    // Rear (-Z) taillights & front (+Z) amber marker lights
    for (const sx of [-0.88, 0.88]) {
      h.box(litParts, 0.26, 0.10, 0.04, sx, 0.92, -3.03, '#ff3526');
      h.box(litParts, 0.14, 0.08, 0.04, sx, 2.88, -3.03, '#ff3526');
      h.box(litParts, 0.14, 0.08, 0.04, sx, 2.88, 3.03, '#ffad28');
    }

    // Signage on Famous Frank's (UV-mapped from shared atlas)
    // 1. West (-X) roof/header marquee above serving window (lifted cleanly above orange roof cap, zero z-fighting!)
    h.box(glossParts, 0.12, 0.90, 5.54, -1.06, 3.53, 0, black);
    h.sign(5.46, 0.86, -1.13, 3.53, 0, -Math.PI / 2, 16, 8, 1008, 176);
    // 2. West (-X) dark printed menu board flanking the serving window
    h.sign(1.52, 1.02, -1.13, 1.96, 1.88, -Math.PI / 2, 16, 360, 500, 680);
    // 3. West (-X) lower skirt slogan banner ("GO FAT OR GO HOME!")
    h.sign(3.60, 0.52, -1.13, 1.02, -0.70, -Math.PI / 2, 16, 196, 1008, 340);
    // 4. East (+X) street-facing hero banner + lower slogan (facing Pierce St & Harry's!)
    h.sign(5.46, 0.94, 1.13, 2.18, 0, Math.PI / 2, 16, 8, 1008, 176);
    h.sign(4.60, 0.64, 1.13, 1.24, 0, Math.PI / 2, 16, 196, 1008, 340);
    // 5. Rear (-Z) emblem panel (visible approaching south down Pierce St from State St)
    h.sign(1.76, 1.16, 0, 1.98, -3.03, Math.PI, 524, 360, 1008, 680);
  }

  // =========================================================================
  // 2. TACO TRUCK (South truck, immediately south of Famous Frank's toward
  //    Campus Edge: emerald & ivory truck, "TACO TRUCK" sign, female cook
  //    facing WEST toward Rawls Hall sidewalk)
  // =========================================================================
  {
    const h = makeHelpers(tt.mat);
    const ivory = '#f5e5c2';
    const green = '#247762';
    const dark = '#2f3a3d';
    const chrome = '#b7c0bc';

    // Full-length emerald chassis skirt & bumper belt
    h.box(matteParts, 2.24, 0.42, 6.90, 0, 0.62, 0, green);
    h.box(matteParts, 2.20, 0.09, 7.00, 0, 0.83, 0, '#565252');

    // Kitchen box (rear -Z .. mid +Z: z_local = -3.45 .. +1.15)
    // East (+X) solid street-facing wall
    h.box(matteParts, 0.11, 2.13, 4.58, 1.065, 1.79, -1.14, ivory);
    // Rear (-Z) solid wall
    h.box(matteParts, 2.22, 2.13, 0.12, 0, 1.79, -3.43, ivory);
    // Front bulkhead separating kitchen from cab
    h.box(matteParts, 2.20, 2.13, 0.10, 0, 1.79, 1.12, ivory);
    // Kitchen roof & roof vent
    h.box(matteParts, 2.28, 0.16, 4.68, 0, 2.94, -1.14, ivory);
    h.box(matteParts, 0.88, 0.24, 0.96, 0.05, 3.12, -1.50, '#d8d2c2');

    // West (-X) serving wall (facing Rawls Hall sidewalk!)
    // Lower emerald skirt below window
    h.box(matteParts, 0.11, 0.72, 4.64, -1.065, 1.13, -1.14, green);
    // Upper ivory header above window
    h.box(matteParts, 0.11, 0.33, 4.64, -1.065, 2.74, -1.14, ivory);
    // Flanking ivory window piers (north & south of serving opening)
    for (const side of [-1, 1]) {
      h.box(matteParts, 0.11, 1.26, 0.84, -1.065, 2.02, -1.14 + side * 1.89, ivory);
    }
    // Stainless steel serving counter shelf facing WEST (-X)
    h.box(matteParts, 0.48, 0.10, 2.96, -1.24, 1.53, -1.14, chrome);
    // Salsa & lime bowls on the serving counter
    h.cyl(litParts, 0.06, 0.05, 0.09, 8, -1.32, 1.62, -2.18, '#c84232');
    h.cyl(litParts, 0.06, 0.05, 0.09, 8, -1.32, 1.62, -2.02, '#559c44');
    // Emerald raised serving awning overhanging west curb + twin steel struts
    h.box(matteParts, 0.86, 0.085, 3.25, -1.44, 2.61, -1.14, green, 0, 0, -0.08);
    for (const edge of [-1, 1]) {
      h.box(matteParts, 0.028, 1.13, 0.028, -1.60, 2.06, -1.14 + edge * 1.53, '#9fa7a4');
    }

    // Lit warm interior behind Taco Truck serving window
    h.box(matteParts, 1.88, 0.08, 4.40, 0, 0.82, -1.14, '#5a554c');
    h.box(litParts, 0.54, 0.72, 3.10, 0.54, 1.20, -1.14, '#a2aba8'); // rear prep counter
    h.box(litParts, 0.05, 0.085, 2.80, -1.15, 2.57, -1.14, '#ffe6a8'); // window light bar
    h.box(litParts, 0.04, 1.12, 3.00, 0.94, 2.06, -1.14, '#d4b580'); // warm interior backsplash glow

    // Friendly female taco cook standing behind the counter facing WEST (-X)
    addCookFacingWest(h, -0.36, 0.62, -1.18, {
      shirt: '#c7614f',
      shirtShadow: '#9e4738',
      apron: '#ede0c8',
      skin: '#b07450',
      skinLit: '#cf926c',
      hair: '#2b1c15',
      bun: true,
    });

    // Forward cab at SOUTH (+Z: z_local = +1.15 .. +3.48)
    h.box(matteParts, 2.16, 1.02, 2.34, 0, 1.35, 2.27, green);
    h.box(matteParts, 2.10, 0.65, 2.12, 0, 2.19, 2.24, dark); // windshield & cab windows
    h.box(matteParts, 2.22, 0.12, 2.19, 0, 2.57, 2.24, ivory); // cab roof
    h.box(matteParts, 1.55, 0.30, 0.07, 0, 1.10, 3.48, chrome); // front grille
    // Front headlights, amber cab markers & rear taillights
    for (const sx of [-0.82, 0.82]) {
      h.box(litParts, 0.24, 0.14, 0.05, sx, 1.12, 3.46, '#fff4cf');
      h.box(litParts, 0.14, 0.07, 0.04, sx, 2.57, 3.35, '#ffad28');
      h.box(litParts, 0.24, 0.11, 0.04, sx, 0.96, -3.50, '#ff3526');
    }

    // 4 wheels resting cleanly on Pierce St asphalt (r = 0.48m, center y = 0.48)
    for (const wz of [-2.38, 2.40]) {
      for (const side of [-1, 1]) {
        h.cyl(matteParts, 0.48, 0.48, 0.26, 14, side * 1.04, 0.48, wz, '#202526', 0, 0, Math.PI / 2);
        h.cyl(matteParts, 0.245, 0.245, 0.29, 12, side * 1.04, 0.48, wz, '#a0a6a5', 0, 0, Math.PI / 2);
      }
    }

    // Signage on Taco Truck ("TACO TRUCK" — west & east sides + menu strip + rear badge)
    // 1. West (-X) roof header sign facing Rawls sidewalk
    h.box(matteParts, 0.10, 0.72, 4.30, -1.03, 3.24, -1.14, green);
    h.sign(4.24, 0.68, -1.09, 3.24, -1.14, -Math.PI / 2, 16, 700, 1008, 856);
    // 2. West (-X) lower skirt menu strip under the serving counter
    h.sign(2.38, 0.62, -1.13, 1.12, -1.14, -Math.PI / 2, 16, 876, 500, 1012);
    // 3. East (+X) street-facing "TACO TRUCK" sign facing Pierce St / Harry's
    h.sign(4.24, 0.68, 1.13, 2.26, -1.14, Math.PI / 2, 16, 700, 1008, 856);
    // 4. Rear (-Z) badge
    h.sign(1.86, 0.56, 0, 2.22, -3.50, Math.PI, 524, 876, 1008, 1012);
  }

  // Merge all geometry into exactly 4 draw calls total for BOTH trucks + cooks!
  const model = new T.Group();
  model.name = 'Pierce St Late-Night Food Trucks (Famous Frank’s & Taco Truck)';
  model.position.set(rootX, rootY, rootZ);

  function addMerged(parts, material, name, castShadow = true) {
    const geo = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = castShadow;
    model.add(mesh);
  }

  addMerged(matteParts, new T.MeshLambertMaterial({ vertexColors: true }), 'Food trucks body & cooks');
  addMerged(
    glossParts,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.25 }),
    'Famous Frank’s glossy body'
  );
  addMerged(litParts, new T.MeshBasicMaterial({ vertexColors: true }), 'Food trucks service lights', false);

  const atlasTexture = createFoodTruckAtlas();
  addMerged(signParts, new T.MeshBasicMaterial({ map: atlasTexture }), 'Food trucks signage', false);

  model.visible = false;
  scene.add(model);

  const tools = document.getElementById('world-tools');
  const orderBtn = document.createElement('button');
  orderBtn.id = 'taco-order';
  orderBtn.type = 'button';
  orderBtn.textContent = 'Order tacos';
  orderBtn.hidden = true;
  tools.append(orderBtn);

  const menu = document.createElement('section');
  menu.id = 'taco-menu';
  menu.setAttribute('aria-label', 'Taco Truck menu');
  menu.hidden = true;
  tools.append(menu);

  const greeting = document.createElement('p');
  greeting.textContent = 'Taco Truck: Buenas noches! What can I get you?';
  menu.append(greeting);

  function addChoice(label, handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = handler;
    menu.append(button);
  }
  for (const meal of tacoMenu) {
    addChoice(meal, () => {
      if (orderBtn.hidden) return;
      menu.hidden = true;
      orderBtn.setAttribute('aria-expanded', 'false');
      onOrder(meal);
    });
  }

  orderBtn.setAttribute('aria-controls', 'taco-menu');
  orderBtn.setAttribute('aria-expanded', 'false');
  orderBtn.onclick = () => {
    menu.hidden = !menu.hidden;
    orderBtn.setAttribute('aria-expanded', String(!menu.hidden));
  };

  return {
    update(hour, position, canOrder) {
      model.visible = tacoTruckOpen(hour);
      // Trigger from the Rawls Hall west sidewalk in front of the Taco Truck serving window
      const inTacoZone = Math.abs(position.y - tt.ground) < 2.1
        && Math.hypot(position.x - (ttX - 1.95), position.z - (ttZ - 1.14)) < 4.4
        && position.x <= ttX + 0.35;
      orderBtn.hidden = !(model.visible && canOrder && inTacoZone);
      if (orderBtn.hidden && !menu.hidden) {
        menu.hidden = true;
        orderBtn.setAttribute('aria-expanded', 'false');
      }
    },
    blocks(px, pz, y) {
      if (!model.visible) return false;
      // Famous Frank's solid collision box (body + front hitch tongue)
      if (y < ff.ground + 3.1 && y > ff.ground - 0.7
        && Math.abs(px - ffX) < 1.24 && pz > ffZ - 3.10 && pz < ffZ + 3.85) {
        return true;
      }
      // Taco Truck solid collision box
      if (y < tt.ground + 3.1 && y > tt.ground - 0.7
        && Math.abs(px - ttX) < 1.26 && Math.abs(pz - ttZ) < 3.58) {
        return true;
      }
      return false;
    },
    get visible() { return model.visible; },
  };
}
