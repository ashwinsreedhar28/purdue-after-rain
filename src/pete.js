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

export function peteEncounter(scene, world, plan, events, random = Math.random) {
  const { model, run, aimStrike, strike, stagger } = makePete(scene);
  const [west,north,east,south] = world.bounds;
  let phase = 'quiet', remaining = 0, travelled = 0, elapsed = 0;
  let route = [], replan = 0, hornWait = 0, hitCount = 0;
  let snowHits=0, stunLeft=0;
  const point = model.position, strikeTarget = new T.Vector3();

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
        route=path.slice(1);
        phase='chase';
        model.visible=true;
        run(0);
        return true;
      }
    }
    return false;
  }

  function update(dt, player, yaw, sheltered) {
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
    if(sheltered||distance>105||elapsed>72){
      reset();
      events.escape();
      return;
    }
    if(stunLeft>0){
      stunLeft=Math.max(0,stunLeft-dt);
      run(travelled);
      stagger(Math.min(1,stunLeft*3));
      return;
    }
    const dy=player.y-point.y;
    const direct=distance<65&&clearLine(point.x,point.z,player.x,player.z);
    if(distance<reach&&Math.abs(dy)<1.8&&direct){
      if(events.protect?.()){reset();return;}
      phase='caught';
      elapsed=0;
      face(player.x,player.z);
      events.caught();
      strikeTarget.set(-.12,T.MathUtils.clamp(player.y-point.y+1.36,.70,2.78),Math.max(.40,distance-.18));
      aimStrike(strikeTarget);
      strike(0);
      return;
    }
    hornWait-=dt;
    if(distance<alertRange&&hornWait<=0){
      const pan=((point.x-player.x)*Math.cos(yaw)+(point.z-player.z)*Math.sin(yaw))/Math.max(1,distance);
      hornWait=distance<11?3.2:5.1;
      events.horn(distance,pan);
    }

    let targetX = player.x, targetZ = player.z;
    if (!direct) {
      replan -= dt;
      if (replan <= 0) {
        route = plan(point, player).slice(1);
        replan = 1.05;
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
    const aim = Math.atan2(targetX - point.x, targetZ - point.z);
    const speed = distance > 33 ? 9.0 : 7.5;
    const nearAirborne = distance < 1.8 && Math.abs(dy) >= 1.8;
    const step = nearAirborne ? 0 : Math.min(speed * dt, Math.hypot(targetX - point.x, targetZ - point.z));
    for (let i = 0; i < steerTurns.length; i++) {
      const direction = aim + steerTurns[i];
      const x = point.x + Math.sin(direction) * step, z = point.z + Math.cos(direction) * step;
      if (step <= 0 || !walkable(x, z)) continue;
      point.set(x, world.ground(x, z) + .31, z);
      const angle = T.MathUtils.euclideanModulo(direction - model.rotation.y + Math.PI, 2 * Math.PI) - Math.PI;
      model.rotation.y += angle * Math.min(1, dt * 17);
      travelled += step;
      break;
    }
    run(travelled);
  }
  function snowHit(from,to){
    if(phase!=='chase'||!snowballContact(point,from,to,.96,3.7))return 0;
    if(++snowHits===3){
      reset();
      return 3;
    }
    stunLeft=.95;
    return snowHits;
  }
  function marker() {
    return model.visible?point:null;
  }
  return {begin,update,reset,marker,snowHit,get phase(){return phase;},get stunned(){return stunLeft>0;}};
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
  function silence() {
    if(!audio)return;
    for(const {gain,voices} of sounds){
      gain.disconnect();
      voices.forEach(voice=>voice.stop(audio.currentTime));
    }
  }
  return {unlock,horn,impact,silence};
}
