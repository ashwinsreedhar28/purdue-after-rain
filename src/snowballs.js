import * as T from 'three';

export const snowballSpeed = 17;
export const snowballGravity = 13;
const duration = 2.6;

export function snowballContact(position, from, to, radius=.60, height=1.87) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const fraction = T.MathUtils.clamp(((position.x - from.x) * dx + (position.z - from.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  const hitHeight=T.MathUtils.lerp(from.y,to.y,fraction)-position.y;
  return hitHeight>.26&&hitHeight<height&&
    Math.hypot(position.x-from.x-fraction*dx,position.z-from.z-fraction*dz)<radius;
}

export function snowballs(scene, world, contact) {
  const material = new T.MeshLambertMaterial({ color: '#f1f5ff', emissive: '#343b49' });
  const cloudMaterial = new T.MeshBasicMaterial({ color: '#e0eeff' });
  const geometry = new T.IcosahedronGeometry(.14, 1), puff = new T.IcosahedronGeometry(.062, 0);
  const active = [], bursts = [];
  const before = new T.Vector3(), now = new T.Vector3();

  function toss(origin, heading, lift, sender = null, delay = 0) {
    if (active.length >= 48) return;
    const model = new T.Mesh(geometry, material);
    model.position.set(...origin);
    scene.add(model);
    const horizontal = Math.sqrt(1 - lift * lift) * snowballSpeed;
    const velocity = new T.Vector3(Math.sin(heading) * horizontal, lift * snowballSpeed, -Math.cos(heading) * horizontal);
    active.push({ model, velocity, age: 0, catchUp: T.MathUtils.clamp(delay, 0, .45), sender });
  }

  function burst(at) {
    if (bursts.length >= 9) return;
    const mesh = new T.InstancedMesh(puff, cloudMaterial, 7);
    mesh.position.copy(at);
    scene.add(mesh);
    bursts.push({ mesh, time: 0 });
  }
  const particle = new T.Object3D();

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
        scene.remove(shot.model);
        active.splice(i, 1);
      } else shot.model.position.copy(now);
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const {mesh, time} = bursts[i];
      const age = time + dt;
      if (age > .45) {
        scene.remove(mesh);
        mesh.dispose();
        bursts.splice(i, 1);
        continue;
      }
      bursts[i].time = age;
      for (let j = 0; j < mesh.count; j++) {
        const angle = j * 2.399963;
        particle.position.set(Math.cos(angle) * age * .86, age * (.84 + j * .14) - age * age * 3, Math.sin(angle) * age * .86);
        particle.scale.setScalar(1 - age / .49);
        particle.updateMatrix();
        mesh.setMatrixAt(j, particle.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return { toss, update, get count(){return active.length;} };
}
