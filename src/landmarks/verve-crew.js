import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { person } from '../people.js';
import { enhanceCharacterMaterial } from '../character-lighting.js';

// Named Purdue students hanging out right outside the main corner entrance of
// VERVE West Lafayette (150 S. Chauncey Ave., SW Chauncey & W Wood St corner).
export const VERVE_CREW_CENTER = { x: 547.7, z: 714.7 };

const CREW_SPECS = [
  {
    name: 'Bobby',
    x: 547.8,
    z: 716.1,
    jacket: '#cfa866',
    skin: '#e0b998',
    style: 1,
    phase: 0.0,
    major: { name: 'Industrial Engineering' },
    complaint: 'Wait until you see the line at Harry’s tonight — we are holding down the Verve lobby first.',
    reply: 'Say what’s up to Krishna and Nick before we head up Chauncey!',
  },
  {
    name: 'Krishna',
    x: 548.6,
    z: 713.6,
    jacket: '#2c415c',
    skin: '#8a5a3d',
    style: 0,
    phase: 2.15,
    major: { name: 'Computer Engineering' },
    complaint: 'Half the reason I picked Verve is being five minutes from Fiesta, Target, and State Street.',
    reply: 'Just waiting on the rest of the floor to come down from the elevator.',
  },
  {
    name: 'Nick',
    x: 546.7,
    z: 714.4,
    jacket: '#3b5e49',
    skin: '#d9af8e',
    style: 2,
    phase: 4.3,
    major: { name: 'Computer Engineering' },
    complaint: 'Just got back from ECE lab and I am definitely not cooking tonight — Chauncey run it is.',
    reply: 'Bobby and Krishna are still debating between Fiesta and Raising Cane’s.',
  },
];

function mergeGroupMeshes(group, mat, disposables) {
  const meshes = group.children.filter(c => c.isMesh);
  if (meshes.length <= 1) return;
  const parts = [];
  for (const mesh of meshes) {
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    mesh.updateMatrix();
    g.applyMatrix4(mesh.matrix);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (!g.getAttribute('color')) {
      const col = mesh.material?.color || new T.Color(1, 1, 1);
      const count = g.getAttribute('position').count;
      const arr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        arr[i * 3] = col.r;
        arr[i * 3 + 1] = col.g;
        arr[i * 3 + 2] = col.b;
      }
      g.setAttribute('color', new T.BufferAttribute(arr, 3));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k);
    }
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  for (const mesh of meshes) group.remove(mesh);
  const combined = new T.Mesh(merged, mat);
  group.add(combined);
  disposables.push(merged);
}

function compactPerson(avatar, mat, disposables) {
  const torso = avatar.model.children.find(c => c.isGroup && c.children.some(ch => ch.isGroup));
  const hips = avatar.model.children.filter(c => c.isGroup && c !== torso);
  const shoulders = torso ? torso.children.filter(c => c.isGroup) : [];
  if (torso) mergeGroupMeshes(torso, mat, disposables);
  const armSample = shoulders[0]?.children.find(c => c.isMesh);
  const legSample = hips[0]?.children.find(c => c.isMesh);
  for (const sh of shoulders) {
    for (const m of sh.children.filter(c => c.isMesh)) sh.remove(m);
  }
  for (const hp of hips) {
    for (const m of hp.children.filter(c => c.isMesh)) hp.remove(m);
  }
  return { hips, shoulders, armGeo: armSample?.geometry, legGeo: legSample?.geometry };
}

function makeNameBadgeAtlas(names) {
  if (typeof document === 'undefined') return null;
  const rowH = 64;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = rowH * names.length;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < names.length; i++) {
    const y0 = i * rowH;
    ctx.fillStyle = 'rgba(20, 24, 30, 0.84)';
    ctx.strokeStyle = 'rgba(232, 196, 116, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(16, y0 + 10, 224, 44, 20);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#f7efe0';
    ctx.fillText(names[i], 128, y0 + 33);
  }

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function buildVerveCrew(scene, world) {
  const root = new T.Group();
  root.name = 'VERVE Entrance Crew (Bobby, Krishna, Nick)';
  root.visible = false;
  scene.add(root);

  const badgesGroup = new T.Group();
  badgesGroup.name = 'VERVE Entrance Crew Nameplates';
  badgesGroup.visible = false;
  root.add(badgesGroup);

  const disposables = [];
  const bodyMat = enhanceCharacterMaterial(
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.04 }),
  );
  disposables.push(bodyMat);

  const armMat = enhanceCharacterMaterial(
    new T.MeshStandardMaterial({ roughness: 0.78, metalness: 0.04 }),
  );
  const handGeo = new T.IcosahedronGeometry(0.049, 1).translate(0, -0.47, 0.01);
  disposables.push(armMat, handGeo);

  const atlasTex = makeNameBadgeAtlas(CREW_SPECS.map(s => s.name));
  if (atlasTex) disposables.push(atlasTex);

  const cx = VERVE_CREW_CENTER.x;
  const cz = VERVE_CREW_CENTER.z;
  const members = [];
  let sharedArmGeo = null;
  let sharedLegGeo = null;

  for (let i = 0; i < CREW_SPECS.length; i++) {
    const spec = CREW_SPECS[i];
    const avatar = person(spec.jacket, spec.skin, spec.style);
    const { hips, shoulders, armGeo, legGeo } = compactPerson(avatar, bodyMat, disposables);
    if (!sharedArmGeo && armGeo) sharedArmGeo = armGeo;
    if (!sharedLegGeo && legGeo) sharedLegGeo = legGeo;

    const gy = world.ground(spec.x, spec.z);
    // Face naturally toward the center of the 3-person conversation circle
    const baseHeading = Math.atan2(cx - spec.x, cz - spec.z);
    avatar.model.position.set(spec.x, gy + 0.31, spec.z);
    avatar.model.rotation.y = baseHeading;
    root.add(avatar.model);

    let badge = null;
    if (atlasTex) {
      const subTex = atlasTex.clone();
      subTex.needsUpdate = true;
      subTex.repeat.set(1, 1 / CREW_SPECS.length);
      // Canvas row 0 is at UV top (flipY = true)
      subTex.offset.set(0, 1 - (i + 1) / CREW_SPECS.length);
      const smat = new T.SpriteMaterial({ map: subTex, transparent: true, depthTest: true, depthWrite: false });
      badge = new T.Sprite(smat);
      // Prevent spray-paint raycaster from touching Sprite when ray.camera is null on remote peers
      badge.raycast = () => {};
      badge.scale.set(1.25, 0.31, 1);
      badge.position.set(spec.x, gy + 2.38, spec.z);
      badgesGroup.add(badge);
      disposables.push(subTex, smat);
    }

    members.push({
      spec,
      avatar,
      hips,
      shoulders,
      baseHeading,
      badge,
      position: avatar.model.position,
      profile: {
        name: spec.name,
        major: spec.major,
        complaint: spec.complaint,
        reply: spec.reply,
      },
    });
  }

  let armInst = null;
  let handInst = null;
  let legInst = null;
  if (sharedArmGeo && sharedLegGeo) {
    const crewBound = new T.Sphere(new T.Vector3(cx, world.ground(cx, cz) + 1.5, cz), 12);
    armInst = new T.InstancedMesh(sharedArmGeo, armMat, members.length * 2);
    handInst = new T.InstancedMesh(handGeo, armMat, members.length * 2);
    legInst = new T.InstancedMesh(sharedLegGeo, bodyMat, members.length * 2);
    const col = new T.Color();
    for (let i = 0; i < members.length; i++) {
      col.set(members[i].spec.jacket);
      armInst.setColorAt(i * 2, col);
      armInst.setColorAt(i * 2 + 1, col);
      col.set(members[i].spec.skin);
      handInst.setColorAt(i * 2, col);
      handInst.setColorAt(i * 2 + 1, col);
    }
    if (armInst.instanceColor) armInst.instanceColor.needsUpdate = true;
    if (handInst.instanceColor) handInst.instanceColor.needsUpdate = true;
    for (const inst of [armInst, handInst, legInst]) {
      inst.boundingSphere = crewBound.clone();
      inst.frustumCulled = true;
      inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(inst);
    }
  }

  function syncLimbs() {
    if (!armInst || !handInst || !legInst) return;
    root.updateMatrixWorld(true);
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      for (let s = 0; s < 2; s++) {
        if (m.shoulders[s]) {
          armInst.setMatrixAt(i * 2 + s, m.shoulders[s].matrixWorld);
          handInst.setMatrixAt(i * 2 + s, m.shoulders[s].matrixWorld);
        }
        if (m.hips[s]) {
          legInst.setMatrixAt(i * 2 + s, m.hips[s].matrixWorld);
        }
      }
    }
    armInst.instanceMatrix.needsUpdate = true;
    handInst.instanceMatrix.needsUpdate = true;
    legInst.instanceMatrix.needsUpdate = true;
  }

  function update(t, camera) {
    const dist = Math.hypot(camera.x - cx, camera.z - cz);
    // Keep 0 draw calls at 210 W Wood Street (~75m away) and across rest of campus;
    // visible cleanly from VERVE arrival (~20m) and all of S Chauncey & W Wood corner!
    const visible = dist < 62;
    root.visible = visible;
    if (!visible) return 0;

    badgesGroup.visible = dist < 34;

    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      const p = m.spec.phase;
      // Subtle natural idle conversation: alternating speaker hand gestures & gentle head/body sway
      const talkCycle = (t * 0.42 + i * 2.1) % 6.3;
      const speaking = talkCycle < 2.1;
      const sway = Math.sin(t * 1.15 + p) * 0.08;
      m.avatar.model.rotation.y = m.baseHeading + sway;
      m.avatar.pose(0, false);
      if (speaking) {
        const g1 = -0.34 - Math.sin(t * 3.4 + p) * 0.16;
        const g2 = -0.18 - Math.cos(t * 2.7 + p) * 0.10;
        m.avatar.gesture(g1, g2, 0.12, -0.10);
      } else {
        const idle = -0.06 - Math.sin(t * 1.4 + p) * 0.04;
        m.avatar.gesture(idle, -0.05, 0.04, -0.04);
      }
    }
    syncLimbs();
    return members.length;
  }

  function nearby(player, rangeSq) {
    let closest = null;
    let best = rangeSq;
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      const d = player.distanceToSquared(m.position);
      if (d < best) {
        best = d;
        closest = { position: m.position, profile: m.profile };
      }
    }
    return closest;
  }

  function dispose() {
    root.parent?.remove(root);
    for (const d of disposables) d.dispose?.();
    if (armInst) armInst.dispose?.();
    if (handInst) handInst.dispose?.();
    if (legInst) legInst.dispose?.();
  }

  return {
    update,
    nearby,
    members,
    count: members.length,
    dispose,
  };
}
