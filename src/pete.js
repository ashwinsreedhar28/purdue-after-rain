import * as T from 'three';
import { snowballContact } from './snowballs.js';
import { hammerImpactPhase, makePete } from './pete-model.js';

const reach = 2.45;
const alertRange = 26;
const strikeLength = .74;
const clearance = [[0, 0], [.56, 0], [-.56, 0], [0, .56], [0, -.56]];
const steerTurns = [0, .38, -.38, .82, -.82, 1.42, -1.42];
const spawnAngles = [0, .42, -.42, .90, -.90, 1.5, -1.5, 2.2, -2.2];
const nearDistances = [2.1, 4];
const farDistances = [32, 39, 46, 27];
const coilDuration = .18;
const landDuration = .18;

export function peteEncounter(scene, world, plan, events, random = Math.random) {
  const { model, run, leap, aimStrike, strike, stagger, setAirHeight } = makePete(scene);
  const [west,north,east,south] = world.bounds;
  let difficulty = 'normal';
  let phase = 'quiet', remaining = 0, travelled = 0, elapsed = 0;
  let route = [], replan = 0, hornWait = 0, hitCount = 0;
  let snowHits=0, stunLeft=0;
  // Hard-mode athletic leap state (zero per-frame allocations)
  let leapStage = 0, leapTimer = 0, leapDuration = 1, leapPeak = 6;
  let leapStartX = 0, leapStartY = 0, leapStartZ = 0;
  let leapEndX = 0, leapEndY = 0, leapEndZ = 0;
  let leapCooldown = 0, airY = 0, fallVel = 0;
  const point = model.position, strikeTarget = new T.Vector3();

  function clearLeap(snapGround = true) {
    leapStage = 0;
    leapTimer = 0;
    fallVel = 0;
    if (snapGround) {
      airY = 0;
      point.y = world.ground(point.x, point.z) + .31;
      setAirHeight(0);
    }
  }
  function setDifficulty(mode) {
    const next = mode === 'hard' ? 'hard' : 'normal';
    if (next === difficulty) return;
    difficulty = next;
    if (difficulty === 'normal') {
      clearLeap(true);
      leapCooldown = 0;
    } else {
      leapCooldown = Math.min(leapCooldown, 1.0);
    }
  }
  function walkable(x, z) {
    if (x < west + 2 || x > east - 2 || z < north + 2 || z > south - 2) return false;
    // Clearance around the shoulders prevents the model from clipping corners.
    for (let i = 0; i < clearance.length; i++) {
      if (world.buildingAt(x + clearance[i][0], z + clearance[i][1])) return false;
    }
    return true;
  }
  function clearLine(x,z,endX,endZ) {
    const pieces = Math.ceil(Math.hypot(endX-x,endZ-z)/1.5);
    for(let i=1;i<=pieces;i++){
      if(!walkable(x+(endX-x)*i/pieces,z+(endZ-z)*i/pieces))return false;
    }
    return true;
  }
  function face(x,z) {
    model.rotation.y=Math.atan2(x-point.x,z-point.z);
  }
  function reset(first=false) {
    phase='quiet';
    snowHits=stunLeft=0;
    clearLeap(true);
    leapCooldown=0;
    remaining=first?35+random()*45:58+random()*74;
    model.visible=false;
    route=[];
  }
  function begin(player, yaw, nearest = false) {
    const side = random() < .5 ? -1 : 1;
    const distances = nearest ? nearDistances : farDistances;
    for (let d = 0; d < distances.length; d++) {
      const distance = distances[d];
      for (let a = 0; a < spawnAngles.length; a++) {
        const heading = yaw + spawnAngles[a] * side;
        const x=player.x-Math.sin(heading)*distance,z=player.z+Math.cos(heading)*distance;
        if(!walkable(x,z))continue;
        const direct=clearLine(x,z,player.x,player.z);
        const path=direct?[]:plan({x,z},player);
        if(!direct&&(path.length<2||!path.slice(1,5).some(([a,b])=>clearLine(x,z,a,b))))continue;
        point.set(x,world.ground(x,z)+.31,z);
        face(player.x,player.z);
        travelled=elapsed=replan=hornWait=hitCount=snowHits=stunLeft=0;
        clearLeap(true);
        leapCooldown=difficulty==='hard'?.75+random()*.65:0;
        route=path.slice(1);
        phase='chase';
        model.visible=true;
        run(0,difficulty==='hard');
        return true;
      }
    }
    return false;
  }

  function tryStartLeap(targetX, targetZ, dist) {
    if (dist < 8.5) return false;
    const dx = targetX - point.x, dz = targetZ - point.z;
    const dirX = dx / dist, dirZ = dz / dist;
    // Land dramatically near the target in one huge 10-26m bound without clipping buildings
    const maxSpan = Math.min(26, Math.max(10, dist - 1.35));
    for (let span = maxSpan; span >= 8.5; span -= 1.5) {
      const lx = point.x + dirX * span;
      const lz = point.z + dirZ * span;
      if (!walkable(lx, lz) || !clearLine(point.x, point.z, lx, lz)) continue;
      leapStartX = point.x;
      leapStartY = world.ground(point.x, point.z) + .31;
      leapStartZ = point.z;
      leapEndX = lx;
      leapEndY = world.ground(lx, lz) + .31;
      leapEndZ = lz;
      leapPeak = Math.min(8.4, 3.8 + span * .19);
      leapDuration = T.MathUtils.clamp(.76 + span * .022, .88, 1.32);
      leapStage = 1;
      leapTimer = 0;
      face(lx, lz);
      return true;
    }
    return false;
  }

  function catchPlayer(player, distance) {
    clearLeap(true);
    phase='caught';
    elapsed=0;
    face(player.x,player.z);
    events.caught();
    strikeTarget.set(-.12,T.MathUtils.clamp(player.y-point.y+1.36,.70,2.78),Math.max(.40,distance-.18));
    aimStrike(strikeTarget);
    strike(0);
  }
  function ambushChase(player, x, z) {
    point.set(x, world.ground(x, z) + .31, z);
    face(player.x, player.z);
    travelled = elapsed = replan = hitCount = snowHits = stunLeft = 0;
    hornWait = 3.2;
    clearLeap(true);
    leapCooldown = difficulty === 'hard' ? .65 : 0;
    route = [];
    phase = 'chase';
    model.visible = true;
    run(0, difficulty === 'hard');
    return true;
  }

  function update(dt, player, yaw, sheltered) {
    const hard = difficulty === 'hard';
    if(phase==='quiet'){
      if(sheltered||player.y-world.ground(player.x,player.z)>4)return;
      remaining-=dt;
      if(remaining<=0&&!begin(player,yaw))remaining=5;
      return;
    }
    if(phase==='caught'){
      const before=elapsed;
      elapsed+=dt;
      strike(elapsed<3*strikeLength?elapsed/strikeLength%1:1);
      const count=Math.max(0,1+Math.floor((elapsed-strikeLength*hammerImpactPhase)/strikeLength));
      if(count>hitCount&&count<=3){
        hitCount=count;
        events.hit();
      }
      if(before<2.25&&elapsed>=2.25){
        phase='down';
        events.down();
      }
      return;
    }
    if(phase==='down')return;
    elapsed+=dt;
    const distance=Math.hypot(player.x-point.x,player.z-point.z);
    const maxChaseDist = hard ? 135 : 105;
    const maxChaseTime = hard ? 88 : 72;
    if(sheltered||distance>maxChaseDist||elapsed>maxChaseTime){
      reset();
      events.escape();
      return;
    }
    // Smooth gravity fall if knocked out of mid-air by a snowball
    if (airY > 0 && leapStage !== 2) {
      fallVel += 26 * dt;
      airY = Math.max(0, airY - fallVel * dt);
      point.y = world.ground(point.x, point.z) + .31 + airY;
      setAirHeight(airY);
      if (airY <= 0) fallVel = 0;
    }
    if(stunLeft>0){
      stunLeft=Math.max(0,stunLeft-dt);
      run(travelled, hard);
      stagger(Math.min(1,stunLeft*3));
      return;
    }
    const dy=player.y-point.y;
    const direct=distance<65&&clearLine(point.x,point.z,player.x,player.z);
    if(leapStage!==2&&distance<reach&&Math.abs(dy)<1.8&&direct){
      catchPlayer(player, distance);
      return;
    }
    hornWait-=dt;
    if(distance<alertRange&&hornWait<=0){
      const pan=((point.x-player.x)*Math.cos(yaw)+(point.z-player.z)*Math.sin(yaw))/Math.max(1,distance);
      hornWait=distance<11?3.2:5.1;
      events.horn(distance,pan);
    }

    // Active Hard-mode leap state machine (1: crouch coil, 2: soaring arc, 3: landing brace)
    if (leapStage === 1) {
      leapTimer += dt;
      face(leapEndX, leapEndZ);
      leap(0, Math.min(1, leapTimer / coilDuration));
      if (leapTimer >= coilDuration) {
        leapStage = 2;
        leapTimer = 0;
        events.leap?.(Math.hypot(player.x - point.x, player.z - point.z));
      }
      return;
    }
    if (leapStage === 2) {
      leapTimer += dt;
      const t = Math.min(1, leapTimer / leapDuration);
      const x = T.MathUtils.lerp(leapStartX, leapEndX, t);
      const z = T.MathUtils.lerp(leapStartZ, leapEndZ, t);
      const groundY = world.ground(x, z) + .31;
      const arcY = T.MathUtils.lerp(leapStartY, leapEndY, t) + 4 * leapPeak * t * (1 - t);
      const y = Math.max(groundY, arcY);
      airY = Math.max(0, y - groundY);
      point.set(x, y, z);
      setAirHeight(airY);
      face(leapEndX, leapEndZ);
      leap(t, 0);
      if (t >= 1) {
        point.set(leapEndX, world.ground(leapEndX, leapEndZ) + .31, leapEndZ);
        airY = 0;
        setAirHeight(0);
        leapStage = 3;
        leapTimer = 0;
        leapCooldown = 2.3 + random() * 1.4;
        const landDist = Math.hypot(player.x - point.x, player.z - point.z);
        events.land?.(landDist);
        if (landDist < reach && Math.abs(player.y - point.y) < 2.2 && clearLine(point.x, point.z, player.x, player.z)) {
          catchPlayer(player, landDist);
        }
      }
      return;
    }
    if (leapStage === 3) {
      leapTimer += dt;
      const recover = Math.max(0, 1 - leapTimer / landDuration);
      face(player.x, player.z);
      leap(1, recover * .85);
      if (leapTimer >= landDuration) {
        leapStage = 0;
        leapTimer = 0;
      }
      return;
    }

    let targetX = player.x, targetZ = player.z;
    if (!direct) {
      replan -= dt;
      if (replan <= 0) {
        route = plan(point, player).slice(1);
        replan = hard ? .65 : 1.05;
      }
      while (route.length && Math.hypot(route[0][0] - point.x, route[0][1] - point.z) < 1.5) route.shift();
      // Mapped paths sometimes hug a wall. Skip visible waypoints while keeping local clearance.
      let next = -1;
      const limit = Math.min(7, route.length);
      for (let i = 0; i < limit; i++) {
        if (clearLine(point.x, point.z, route[i][0], route[i][1])) next = i;
      }
      if (next >= 0) {
        if (next > 0) route.splice(0, next);
        targetX = route[0][0];
        targetZ = route[0][1];
      }
    }

    if (hard) {
      leapCooldown = Math.max(0, leapCooldown - dt);
      const targetDist = Math.hypot(targetX - point.x, targetZ - point.z);
      if (leapCooldown <= 0 && airY <= 0 && targetDist >= 8.5 && targetDist <= 38) {
        if (tryStartLeap(targetX, targetZ, targetDist)) return;
        leapCooldown = .45;
      }
    }

    const aim = Math.atan2(targetX - point.x, targetZ - point.z);
    const speed = hard ? (distance > 28 ? 13.8 : 11.4) : (distance > 33 ? 9.0 : 7.5);
    const nearAirborne = distance < 1.8 && Math.abs(dy) >= 1.8;
    const step = nearAirborne ? 0 : Math.min(speed * dt, Math.hypot(targetX - point.x, targetZ - point.z));
    for (let i = 0; i < steerTurns.length; i++) {
      const direction = aim + steerTurns[i];
      const x = point.x + Math.sin(direction) * step, z = point.z + Math.cos(direction) * step;
      if (step <= 0 || !walkable(x, z)) continue;
      point.set(x, world.ground(x, z) + .31 + airY, z);
      const angle = T.MathUtils.euclideanModulo(direction - model.rotation.y + Math.PI, 2 * Math.PI) - Math.PI;
      model.rotation.y += angle * Math.min(1, dt * (hard ? 23 : 17));
      travelled += step;
      break;
    }
    run(travelled, hard);
  }
  function snowHit(from,to){
    if(phase!=='chase'||!snowballContact(point,from,to,.96,3.7))return 0;
    if(++snowHits===3){
      reset();
      return 3;
    }
    // Knock Pete cleanly out of mid-air leap if struck by a snowball
    if (leapStage !== 0) {
      leapStage = 0;
      leapTimer = 0;
      fallVel = 1.5;
      leapCooldown = 2.0;
    }
    stunLeft=difficulty==='hard'?.65:.95;
    return snowHits;
  }
  function marker() {
    return model.visible?point:null;
  }
  function warmRender(renderer,camera){
    if(renderer.getContext().isContextLost())return;
    const savedPosition=point.clone(), wasVisible=model.visible;
    const scissor=renderer.getScissor(new T.Vector4()), wasScissored=renderer.getScissorTest();
    const size=renderer.getSize(new T.Vector2());
    try{
      // Use the real scene and canvas so lighting and output match the chase pass.
      camera.getWorldDirection(point).multiplyScalar(7).add(camera.position);
      point.y-=2;
      model.visible=true;
      renderer.setScissor(Math.floor(size.x/2),Math.floor(size.y/2),1,1);
      renderer.setScissorTest(true);
      renderer.render(scene,camera);
    }finally{
      model.visible=wasVisible;
      point.copy(savedPosition);
      renderer.setScissor(scissor);
      renderer.setScissorTest(wasScissored);
    }
  }
  async function prepareRender(renderer,camera){
    await renderer.compileAsync(model,camera,scene);
    warmRender(renderer,camera);
  }
  return {
    begin,ambushChase,update,reset,marker,snowHit,setDifficulty,prepareRender,warmRender,
    get difficulty(){return difficulty;},
    get phase(){return phase;},
    get stunned(){return stunLeft>0;},
    get leaping(){return leapStage!==0;},
    get airHeight(){return airY;},
  };
}

export function peteSound() {
  let audio=null;
  const sounds=new Set();
  function unlock() {
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    try{
      audio??=new Context();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{
      // Chase visuals work with audio unavailable.
    }
  }
  function play(notes,volume,pan,when,duration,filter,type='sawtooth') {
    if(!audio||audio.state!=='running')return;
    const now=audio.currentTime+when;
    const gain=audio.createGain(), tone=audio.createBiquadFilter(), stereo=audio.createStereoPanner();
    tone.type='lowpass';tone.frequency.value=filter;tone.Q.value=.55;
    stereo.pan.value=T.MathUtils.clamp(pan,-1,1);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(volume,now+.05);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    gain.connect(tone).connect(stereo).connect(audio.destination);
    const voices=notes.map(frequency=>{
      const voice=audio.createOscillator();
      voice.type=type;
      voice.frequency.setValueAtTime(frequency*.93,now);
      voice.frequency.exponentialRampToValueAtTime(frequency,now+.09);
      voice.frequency.exponentialRampToValueAtTime(frequency*.91,now+duration);
      voice.connect(gain);
      voice.start(now);voice.stop(now+duration);
      return voice;
    });
    const sound={gain,voices};
    sounds.add(sound);
    voices[0].onended=()=>{
      gain.disconnect();tone.disconnect();stereo.disconnect();sounds.delete(sound);
    };
  }
  function horn(distance,pan) {
    const volume=T.MathUtils.lerp(.078,.026,T.MathUtils.clamp(distance/alertRange,0,1));
    const chord=[146.8,174.6,220,261.6,311.1];
    play(chord,volume,pan,0,.4,760);
    play(chord,volume*.85,pan,.53,.78,820);
  }
  function impact() {
    play([53,89],.14,0,0,.22,158,'triangle');
  }
  function bellToll() {
    // Deep bronze Purdue Carillon toll when cursed under the Bell Tower
    play([98,196,293.7,392],.11,0,0,1.9,920,'sine');
    play([196,587.3],.06,0,.04,1.3,1450,'triangle');
  }
  function yell(distance = 12) {
    try {
      const synth = typeof window !== 'undefined' && window.speechSynthesis;
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return;
      synth.cancel();
      const line = new SpeechSynthesisUtterance('A leap for mankind!');
      line.lang = 'en-US';
      line.pitch = .72;
      line.rate = 1.08;
      line.volume = T.MathUtils.lerp(1, .35, T.MathUtils.clamp(distance / 55, 0, 1));
      synth.speak(line);
    } catch {
      // Speech synthesis is optional and degrades silently if unavailable.
    }
  }
  function silence() {
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
    } catch {
      // Ignore speech cancellation errors.
    }
    if(!audio)return;
    for(const {gain,voices} of sounds){
      gain.disconnect();
      voices.forEach(voice=>voice.stop(audio.currentTime));
    }
  }
  return {unlock,horn,impact,bellToll,yell,silence};
}
