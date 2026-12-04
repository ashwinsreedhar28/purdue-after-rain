import * as T from 'three';

export const snowballSpeed = 17;
export const snowballGravity = 13;
const duration = 2.6;
const burstDuration = .52;
const burstCount = 12;

export function snowballContact(position, from, to, radius = .60, height = 1.87) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const fraction = T.MathUtils.clamp(((position.x - from.x) * dx + (position.z - from.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  const hitHeight = T.MathUtils.lerp(from.y, to.y, fraction) - position.y;
  return hitHeight > .26 && hitHeight < height &&
    Math.hypot(position.x - from.x - fraction * dx, position.z - from.z - fraction * dz) < radius;
}

export function snowballs(scene, world, contact) {
  const material = new T.MeshLambertMaterial({ color: '#f3f7ff', emissive: '#384354' });
  const cloudMaterial = new T.MeshBasicMaterial({ color: '#ffffff' });
  const geometry = new T.IcosahedronGeometry(.14, 1);
  const puff = new T.IcosahedronGeometry(.068, 0);

  const active = [];
  const shotPool = [];
  const activeBursts = [];
  const burstPool = [];
  const before = new T.Vector3(), now = new T.Vector3();
  const particle = new T.Object3D();
  const flakePalette = [new T.Color('#ffffff'), new T.Color('#e2f0ff'), new T.Color('#cbe2fb')];

  function acquireShot() {
    if (shotPool.length) {
      const shot = shotPool.pop();
      shot.model.visible = true;
      return shot;
    }
    const model = new T.Mesh(geometry, material);
    scene.add(model);
    return { model, velocity: new T.Vector3(), age: 0, catchUp: 0, sender: null, spinX: 0, spinZ: 0 };
  }

  function releaseShot(index) {
    const shot = active[index];
    shot.model.visible = false;
    shot.sender = null;
    shotPool.push(shot);
    active.splice(index, 1);
  }

  function acquireBurst() {
    if (burstPool.length) {
      const slot = burstPool.pop();
      slot.mesh.visible = true;
      return slot;
    }
    const mesh = new T.InstancedMesh(puff, cloudMaterial, burstCount);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (let j = 0; j < burstCount; j++) {
      mesh.setColorAt(j, flakePalette[j % flakePalette.length]);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
    return { mesh, time: 0, seed: 0 };
  }

  function releaseBurst(index) {
    const slot = activeBursts[index];
    slot.mesh.visible = false;
    burstPool.push(slot);
    activeBursts.splice(index, 1);
  }

  let burstSeq = 0;
  function toss(origin, heading, lift, sender = null, delay = 0) {
    if (active.length >= 48) return;
    const shot = acquireShot();
    shot.model.position.set(origin[0], origin[1], origin[2]);
    shot.model.rotation.set(0, heading, 0);
    const horizontal = Math.sqrt(Math.max(0, 1 - lift * lift)) * snowballSpeed;
    shot.velocity.set(Math.sin(heading) * horizontal, lift * snowballSpeed, -Math.cos(heading) * horizontal);
    shot.age = 0;
    shot.catchUp = T.MathUtils.clamp(delay, 0, .45);
    shot.sender = sender;
    shot.spinX = 11.5 + (burstSeq % 5) * 1.4;
    shot.spinZ = (burstSeq % 2 ? 1 : -1) * (5.2 + (burstSeq % 3) * 1.6);
    burstSeq++;
    active.push(shot);
  }

  function burst(at) {
    if (activeBursts.length >= 10) return;
    const slot = acquireBurst();
    slot.mesh.position.copy(at);
    slot.time = 0;
    slot.seed = (burstSeq++ * 1.6180339) % (Math.PI * 2);
    activeBursts.push(slot);
  }

  function update(dt) {
    for (let i = active.length - 1; i >= 0; i--) {
      const shot = active[i];
      const step = dt + Math.min(.028, shot.catchUp);
      shot.catchUp = Math.max(0, shot.catchUp - .028);
      shot.age += step;
      before.copy(shot.model.position);
      shot.velocity.y -= snowballGravity * step * .5;
      now.copy(before).addScaledVector(shot.velocity, step);
      shot.velocity.y -= snowballGravity * step * .5;
      const building = world.buildingAt(now.x, now.z, now.y);
      if (shot.age > duration || now.y <= world.ground(now.x, now.z) + .32 ||
          building && now.y <= building.top || contact(before, now, shot.sender)) {
        burst(now);
        releaseShot(i);
      } else {
        shot.model.position.copy(now);
        shot.model.rotation.x += shot.spinX * step;
        shot.model.rotation.z += shot.spinZ * step;
      }
    }
    for (let i = activeBursts.length - 1; i >= 0; i--) {
      const slot = activeBursts[i];
      const age = slot.time + dt;
      if (age > burstDuration) {
        releaseBurst(i);
        continue;
      }
      slot.time = age;
      const progress = age / burstDuration;
      const fade = Math.max(0, 1 - progress * progress);
      const mesh = slot.mesh;
      const seed = slot.seed;
      for (let j = 0; j < burstCount; j++) {
        const angle = seed + j * 2.399963;
        const speed = .82 + (j % 4) * .28;
        const spread = age * speed * (1.28 - progress * .38);
        const lift = age * (.92 + (j % 5) * .18) - age * age * 3.4;
        const scale = fade * (.68 + (j % 3) * .26);
        particle.position.set(Math.cos(angle) * spread, lift, Math.sin(angle) * spread);
        particle.rotation.set(age * 7 + j, angle, age * 5 - j);
        particle.scale.setScalar(scale);
        particle.updateMatrix();
        mesh.setMatrixAt(j, particle.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  function dispose() {
    for (let i = 0; i < active.length; i++) scene.remove(active[i].model);
    for (let i = 0; i < shotPool.length; i++) scene.remove(shotPool[i].model);
    active.length = 0;
    shotPool.length = 0;
    for (let i = 0; i < activeBursts.length; i++) {
      scene.remove(activeBursts[i].mesh);
      activeBursts[i].mesh.dispose();
    }
    for (let i = 0; i < burstPool.length; i++) {
      scene.remove(burstPool[i].mesh);
      burstPool[i].mesh.dispose();
    }
    activeBursts.length = 0;
    burstPool.length = 0;
    geometry.dispose();
    puff.dispose();
    material.dispose();
    cloudMaterial.dispose();
  }

  return { toss, update, dispose, get count() { return active.length; } };
}
