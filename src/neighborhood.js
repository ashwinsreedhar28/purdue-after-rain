import { studentProfile } from './majors.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from './landmark-builder.js';
import { person } from './people.js';
import { policeCarModel } from './street-life.js';
import { buildJohnstonPark } from './landmarks/johnston-park.js';
import { buildThirdStreetPlaza } from './landmarks/third-street-plaza.js';
import { buildApartmentGarages } from './landmarks/apartment-garages.js';
import { buildPaoSculptures } from './landmarks/pao-sculptures.js';
import { createBarNightlife } from './bar-crowds.js';
import { createBarLighting } from './bar-lighting.js';
import { createBarLines } from './bar-lines.js';
import { createSportsActivities } from './sports-activities.js';
import { createVarsityTeams } from './varsity-teams.js';
import { createClappingHammocks } from './hammocks.js';
import { buildChaunceyCruisers } from './chauncey-cruisers.js';
import { buildVerveCrew } from './landmarks/verve-crew.js';
import { createMarchingBand } from './landmarks/marching-band.js';
import { enhanceCharacterMaterial } from './character-lighting.js';

export const parkCenter={x:491,z:750};
export const rawlsLawnCenter={x:359.7,z:555.8};
export const chillerImSpot={x:-1036.8,z:-67.5};
const verve={x:542,z:729};
const dancers=48;
const ampmGuest={x:554.9,z:509.0};
export const ampmOfficerPoint={x:566.3,z:510.5};
const isCookoutHour=hour=>hour>=10&&hour<21;
const isChillerNightHour=hour=>hour>=20.5||hour<5.0;
export const ampmOfferDistance=3.7;
export const distanceToAmpmGuest=position=>Math.hypot(position.x-ampmGuest.x,position.z-ampmGuest.z);
const palette=['#c07b55','#e5c482','#638f89','#9e666d','#6b7d99','#c1a89b','#8e9c63','#966b57'];
const complexions=['#714833','#8c5c42','#5f392d','#9e6950','#603a2c','#b07a5e','#79533c','#4e3027'];

function npcLabel(name, dialogue = []) {
  const canvas = document.createElement('canvas');
  const hasDialogue = dialogue.length > 0;
  canvas.width = hasDialogue ? 368 : 128;
  canvas.height = hasDialogue ? 136 : 58;
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const boxBottom = height - (hasDialogue ? 16 : 3);
  ctx.fillStyle = '#141b24';
  ctx.strokeStyle = '#c7a46c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(3, 3, width - 6, boxBottom - 3, 13);
  ctx.fill();
  ctx.stroke();

  if (hasDialogue) {
    ctx.beginPath();
    ctx.moveTo(width / 2 - 11, boxBottom - 1);
    ctx.lineTo(width / 2, height - 2);
    ctx.lineTo(width / 2 + 11, boxBottom - 1);
    ctx.fill();
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f9daa0';
  ctx.font = '700 29px system-ui, sans-serif';
  ctx.fillText(name, width / 2, hasDialogue ? 27 : height / 2);
  ctx.fillStyle = '#fff6e8';
  ctx.font = '600 25px system-ui, sans-serif';
  dialogue.forEach((line, i) => ctx.fillText(line, width / 2, 65 + i * 31, width - 24));

  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
  const scale = hasDialogue ? 3.4 : 0.96;
  sprite.scale.set(scale, scale * height / width, 1);
  sprite.center.set(0.5, 0);
  sprite.position.y = 1.96;
  sprite.raycast = () => {};
  return sprite;
}

function ampmSleeper(scene, world) {
  const x = 566.0, z = 509.1;
  // Rests cleanly on top of the raised concrete corner tree planter terrace (+0.58m wall + 0.045m cap above groundAt)
  const yTop = world.ground(568.2, 510.8) + 0.913;
  const group = new T.Group();
  group.name = 'South St raised planter sleeper';
  group.position.set(x, yTop, z);
  group.rotation.y = -0.32;

  const mat = color => new T.MeshLambertMaterial({ color });
  // Flattened corrugated cardboard sleeping pad
  const pad = new T.Mesh(new T.BoxGeometry(1.78, 0.024, 0.82), mat('#9b7c56'));
  pad.position.set(0.02, 0.012, 0.0);
  group.add(pad);
  // Worn dark-grey backpack used as a pillow (at -X head end)
  const pillow = new T.Mesh(new T.BoxGeometry(0.38, 0.18, 0.34), mat('#353a40'));
  pillow.position.set(-0.72, 0.11, -0.02);
  pillow.rotation.y = 0.16;
  group.add(pillow);
  // Olive-drab sleeping bag + folded rust-brown wool blanket covering legs & torso
  const bag = new T.Mesh(new T.CylinderGeometry(0.21, 0.18, 1.12, 10), mat('#4b5847'));
  bag.rotation.z = Math.PI / 2;
  bag.scale.set(0.74, 1, 1.18);
  bag.position.set(0.24, 0.15, 0.0);
  group.add(bag);
  const blanket = new T.Mesh(new T.BoxGeometry(0.74, 0.06, 0.60), mat('#7a5945'));
  blanket.position.set(0.08, 0.27, 0.02);
  blanket.rotation.z = -0.05;
  group.add(blanket);
  // Crushed paper coffee cup sitting on the concrete coping ledge beside him
  const cup = new T.Mesh(new T.CylinderGeometry(0.042, 0.030, 0.11, 8), mat('#d9d2c4'));
  cup.position.set(-0.34, 0.06, 0.34);
  group.add(cup);

  // Character inside sleepPivot: lies on back (+Y face up), feet inside bag (+X), head propped on backpack pillow (-X)
  const sleepPivot = new T.Group();
  sleepPivot.position.set(0.80, 0.14, 0.0);
  sleepPivot.rotation.y = Math.PI / 2;
  group.add(sleepPivot);
  const dude = person('#5a6268', '#a3785d', 4);
  dude.model.rotation.set(-Math.PI / 2 + 0.14, 0, 0);
  sleepPivot.add(dude.model);

  const askBubble = npcLabel('Sleeping Man', ['Zzz… hey, could you buy me', 'something from AM:PM?']);
  askBubble.position.set(-0.1, 1.28, 0);
  askBubble.visible = false;
  group.add(askBubble);

  const thanksBubble = npcLabel('South St Friend', ['You’re a lifesaver — thanks', 'for the AM:PM run! Boiler Up!']);
  thanksBubble.position.set(-0.1, 1.95, 0);
  thanksBubble.visible = false;
  group.add(thanksBubble);

  group.visible = false;
  scene.add(group);

  let helped = false;
  let givenItem = null;

  function nearby(player) {
    return player.distanceToSquared(group.position) < 6.4 * 6.4;
  }

  function giveItem(item) {
    helped = true;
    givenItem = item;
    // Sit up happily on the concrete planter ledge facing South St
    sleepPivot.position.set(-0.08, -0.34, 0.18);
    sleepPivot.rotation.set(0, 0.22, 0);
    dude.model.position.set(0, 0, 0);
    dude.model.rotation.set(0, 0, 0);
    bag.position.set(0.45, 0.12, -0.14);
    bag.rotation.set(0, 0.35, Math.PI / 2);
    blanket.position.set(0.42, 0.20, -0.14);
    askBubble.visible = false;
    thanksBubble.visible = true;
    return `You gave him a ${item} from AM:PM. “Appreciate you so much — Boiler Up!”`;
  }

  function update(t, camera, player) {
    group.visible = group.position.distanceToSquared(camera) < 58 * 58;
    if (!group.visible) return;
    const near = player.distanceToSquared(group.position) < 7.8 * 7.8;
    askBubble.visible = !helped && near;
    thanksBubble.visible = helped && near;
    if (!helped) {
      // Gentle sleeping breathing motion while resting on the raised concrete ledge
      const breath = Math.sin(t * 1.45);
      sleepPivot.position.y = 0.14 + breath * 0.012;
      dude.pose(0, false, false, 0, 0, t);
      dude.gesture(-0.35, 0.25, 0.15, -0.12);
    } else {
      // Seated & warmly waving when player is nearby
      dude.pose(0, false, false, 0.65, 0, t);
      const wave = near ? Math.sin(t * 4.2) * 0.35 : 0;
      dude.gesture(-1.15 + wave, -0.15, 0.25, -0.12);
      if (near) {
        const dx = player.x - x, dz = player.z - z;
        sleepPivot.rotation.y = Math.atan2(dx, dz) - group.rotation.y;
      }
    }
  }

  return {
    position: group.position,
    nearby,
    helped: () => helped,
    givenItem: () => givenItem,
    giveItem,
    update,
  };
}

function earhartLuke(scene, world) {
  const x = -939, z = 344;
  const luke = person('#74638e', '#ba8d71', 12);
  luke.model.name = 'Luke · Earhart Hall';
  luke.model.position.set(x, world.ground(x, z) + 0.3, z);
  const bubble = npcLabel('Luke', ['man I loooove freshman!', 'They are the baddest']);
  const reportKey = 'purdue-earhart-luke-reported';
  let reported = localStorage.getItem(reportKey) === 'yes';
  bubble.visible = false;
  luke.model.add(bubble);
  luke.model.visible = false;
  scene.add(luke.model);

  function nearby(player) {
    return !reported && luke.model.position.distanceToSquared(player) < 11 * 11;
  }

  function update(t, camera, player) {
    if (reported) return;
    luke.model.visible = luke.model.position.distanceToSquared(camera) < 55 * 55;
    bubble.visible = luke.model.visible && nearby(player);
    if (!luke.model.visible) return;
    luke.pose(0, false, false, 0, 0, t);
    if (bubble.visible) luke.model.rotation.y = Math.atan2(player.x - x, player.z - z);
  }

  function report() {
    reported = true;
    luke.model.visible = false;
    bubble.visible = false;
    localStorage.setItem(reportKey, 'yes');
  }

  return { nearby, report, update };
}

function modelPhi(scene,world){
  const x=104.7,z=513.9;
  const actor=person('#505d82','#b98f6f',9);
  const bubble=npcLabel('Model Phi',['DOOOOOOOOOD']);
  const group=new T.Group();
  group.name='Model Phi';
  actor.model.scale.set(1.35,.77,1.60);
  bubble.position.y=1.56;
  group.add(actor.model,bubble);
  group.visible=false;
  group.position.set(x,world.ground(x,z)+.30,z);
  scene.add(group);
  let leavingAt=null;
  function nearby(player){
    return leavingAt===null&&group.position.distanceToSquared(player)<9**2;
  }
  function update(time,camera,player){
    const elapsed=leavingAt===null?0:time-leavingAt;
    const walking=leavingAt!==null&&elapsed>0;
    if(walking){
      const walkX=x-Math.min(elapsed,3.4)*2.75;
      group.position.set(walkX,world.ground(walkX,z)+.30,z);
      group.rotation.y=-Math.PI/2;
    }else if(nearby(player))group.rotation.y=Math.atan2(player.x-x,player.z-z);
    group.visible=elapsed<3.4&&group.position.distanceToSquared(camera)<50**2;
    bubble.visible=group.visible&&(nearby(player)||(walking&&elapsed<1.7));
    if(group.visible)actor.pose(elapsed*2.75,walking,false,0,0,time);
  }
  return {nearby,update,ignore:time=>{leavingAt=time;},departed:()=>leavingAt!==null};
}

function dance(scene,world){
  const {x,z}=parkCenter;
  const crowd=new T.Group();crowd.name='Tommy Johnston Neighborhood Park cookout';scene.add(crowd);
  const dummy=new T.Object3D(), tint=new T.Color();
  const paint=enhanceCharacterMaterial(new T.MeshLambertMaterial({color:'#ffffff'}));
  const shapes={
    body:new T.CapsuleGeometry(.185,.28,3,8),
    head:new T.SphereGeometry(.132,10,8), hair:new T.IcosahedronGeometry(1,1),
    leg:new T.CapsuleGeometry(.068,.72,2,6), foot:new T.BoxGeometry(.125,.081,.22),
    sleeve:new T.CapsuleGeometry(.057,.25,2,6), hand:new T.SphereGeometry(.057,7,5),
    cup:new T.CylinderGeometry(.045,.034,.093,7),
  };
  const paired=new Set(['leg','foot','sleeve','hand']);
  const meshes=Object.fromEntries(Object.entries(shapes).map(([name,geometry])=>{
    const mesh=new T.InstancedMesh(geometry,paint,dancers*(paired.has(name)?2:1));
    mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);crowd.add(mesh);
    return [name,mesh];
  }));
  const people=Array.from({length:dancers},(_,i)=>{
    const col=i%12,row=Math.floor(i/12);
    const px=x-1.4+(col-5.5)*1.34+Math.sin(i*2.3)*.38;
    const pz=z-1.0+(row-1.5)*1.55+Math.cos(i*1.91)*.31+.057*(col-5.5)**2;
    const skin=complexions[(i*5+Math.floor(i/3))%complexions.length], top=palette[(i*3)%palette.length];
    for(const [name,mesh] of Object.entries(meshes)){
      const texture=name==='cup'?['#aa493b','#aa9b73','#d3c9a8'][i%3]:name==='hand'||name==='head'?skin:name==='hair'?'#282124':name==='leg'?['#303844','#4d4542','#484c50'][i%3]:name==='foot'?'#3c3732':top;
      const count=paired.has(name)?2:1;
      for(let j=0;j<count;j++)mesh.setColorAt(i*count+j,tint.set(texture));
    }
    return {x:px,z:pz,y:world.ground(px,pz)+.30,profile:studentProfile(i+96),h:.83+(i%7)*.042,yaw:.33*Math.sin(i*2.84)+Math.PI*Number(row<2),phase:i*1.781,hasCup:i%3===0};
  });

  function update(t){
    function put(key,index,person,x,y,z,yaw,rx=0,rz=0,sx=1,sy=1,sz=1){
      const cy=Math.cos(yaw),sn=Math.sin(yaw),h=person.h;
      dummy.position.set(person.x+h*(x*cy+z*sn),person.y+h*y,person.z+h*(-x*sn+z*cy));
      dummy.rotation.set(rx,yaw,rz);dummy.scale.set(h*sx,h*sy,h*sz);
      dummy.updateMatrix();meshes[key].setMatrixAt(index,dummy.matrix);
    }
    for(let i=0;i<people.length;i++){
      const p=people[i],a=t*6.35+p.phase*.35,b=t*3.175+p.phase;
      const side=Math.sin(b)*.16, bounce=(.5+.5*Math.sin(a))*.085;
      const yaw=p.yaw+Math.sin(b*.50)*.48, tilt=Math.sin(b)*.17;
      put('body',i,p,side,1.13+bounce,0,yaw,0,tilt);
      put('head',i,p,side*.84,1.57+bounce,.019,yaw,.09*Math.sin(a),tilt*.6);
      put('hair',i,p,side*.84,1.65+bounce,-.020,yaw,0,tilt,.125,.074+(i%4)*.018,.122);
      const gestureTime=(t+p.phase)%8.2;
      const raising=p.hasCup?T.MathUtils.smoothstep(gestureTime,2.7,3.3)*(1-T.MathUtils.smoothstep(gestureTime,4.2,4.9)):0;
      for(let j=0;j<2;j++){
        const sgn=j===0?-1:1,phase=b+j*Math.PI,step=Math.sin(phase)*.19,lifted=Math.max(0,Math.cos(phase))*.13;
        const lift=j===1?raising:0;
        const reach=sgn*(.31+.16*Math.sin(a*.5+j*1.35)),wave=.48*Math.sin(b+j*1.8);
        const hx=side+T.MathUtils.lerp(reach+sgn*.10,.061,lift);
        const hy=T.MathUtils.lerp(1.10+wave*.38,1.50,lift)+bounce;
        const hz=T.MathUtils.lerp(.17+wave*.24,.16,lift);
        put('leg',i*2+j,p,side*.47+.10*sgn,.49+lifted*.5,step*.42,yaw,-step*.65,-tilt*.58);
        put('foot',i*2+j,p,side*.35+.10*sgn,.071+lifted,step,yaw);
        put('sleeve',i*2+j,p,(side+reach+hx)/2,hy-.081,hz-.069,yaw,-.42-wave-lift*.42,sgn*(.48+Math.abs(wave))*(1-lift*.75));
        put('hand',i*2+j,p,hx,hy,hz,yaw);
        if(j===1){
          const cup=Number(p.hasCup);
          put('cup',i,p,hx+.014,hy+.040,hz+.037,yaw,-lift*.45,0,cup,cup,cup);
        }
      }
    }
    for(const mesh of Object.values(meshes))mesh.instanceMatrix.needsUpdate=true;
  }
  function nearby(player,range){
    if(!crowd.visible)return null;
    let closest=null;
    for(const person of people){
      const distance=player.distanceToSquared(person);
      if(distance>=range)continue;
      closest={profile:person.profile,position:person};
      range=distance;
    }
    return closest;
  }
  return {crowd,update,nearby};
}

function barbecue(scene,world,material){
  const {x,z}=parkCenter, y=world.ground(x,z)+.30;
  const furniture=landmarkBuilder(scene,{x,y,z},material);
  const wood='#835e43',metal='#3b4141';
  for(const [dx,dz] of [[-7.4,-8.9],[-6.1,-6.2],[9.4,-4.5]]){
    const floor=world.ground(x+dx,z+dz)-world.ground(x,z);
    furniture.box(1.96,.11,.74,dx,floor+.76,dz,wood);
    for(const j of [-1,1]){
      furniture.box(1.96,.10,.22,dx,floor+.45,dz+j*.59,wood);
      furniture.box(.14,.72,.14,dx+j*.70,floor+.36,dz,metal);
      furniture.box(1.48,.12,.13,dx,floor+.29,dz+j*.36,metal);
    }
    furniture.box(.27,.15,.25,dx+.51,floor+.88,dz-.12,'#a34c37');
    furniture.box(.53,.03,.36,dx-.39,floor+.84,dz+.09,'#aea094');
  }
  const dx=-10.8,dz=-4.1,gy=world.ground(x+dx,z+dz)-world.ground(x,z);
  furniture.box(1.07,.28,.65,dx,gy+.94,dz,'#242829');
  furniture.box(1.12,.075,.71,dx,gy+1.105,dz,'#5c5e59');
  furniture.box(.99,.065,.54,dx,gy+1.163,dz,'#473831');
  for(const side of [-1,1]){
    furniture.box(.074,.89,.074,dx+side*.39,gy+.44,dz-.22,metal);
    furniture.box(.074,.89,.074,dx+side*.39,gy+.44,dz+.22,metal);
  }
  for(let i=0;i<10;i++){
    furniture.box(.033,.024,.56,dx+(i-4.5)*.10,gy+1.20,dz,'#222727');
    if(i<7)furniture.add(new T.CylinderGeometry(.073,.074,.045,9)
      .translate(dx+(i%4-1.5)*.19,gy+1.234,dz+(i>3?.107:-.102)),'#9e5a30');
  }
  furniture.box(.96,.31,.07,dx,gy+1.39,dz-.36,metal);
  furniture.finish('Tommy Johnston Park picnic tables and grill');
  const haze=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({
    color:'#bdbfc0',transparent:true,opacity:.115,depthWrite:false,
  }),10);
  haze.position.set(x+dx,y+gy+1.22,z+dz);haze.frustumCulled=false;scene.add(haze);
  const dummy=new T.Object3D();
  return (t,visible)=>{
    haze.visible=visible;
    if(!visible)return;
    for(let i=0;i<haze.count;i++){
      const age=(t*.42+i*.193)%1;
      dummy.position.set(Math.sin(t*.66+i)*.18+age*.52,age*3.1,Math.cos(t*.54+i)*.19+age*.31);
      dummy.scale.setScalar((.14+age*.49)*(1-.35*age));
      dummy.updateMatrix();haze.setMatrixAt(i,dummy.matrix);
    }
    haze.instanceMatrix.needsUpdate=true;
  };
}

const navy=enhanceCharacterMaterial(new T.MeshLambertMaterial({color:'#25303a'}));
const badge=new T.MeshLambertMaterial({color:'#a68b56'});
function uniform(officer){
  const cap=new T.Mesh(new T.CylinderGeometry(.118,.138,.074,12),navy);
  cap.position.set(0,1.77,.017);
  const brim=new T.Mesh(new T.BoxGeometry(.194,.021,.14),navy);brim.position.set(0,1.748,.126);
  const pin=new T.Mesh(new T.BoxGeometry(.063,.075,.025),badge);pin.position.set(-.084,1.26,.193);
  officer.model.add(cap,brim,pin);
}

function ampmCharacters(scene,world){
  const guest=person('#66695e','#926b54');
  const officers=[person('#253746','#ad795e'),person('#263443','#805645')];
  guest.model.name='Fictional AM:PM street encounter';
  guest.model.position.set(ampmGuest.x,world.ground(ampmGuest.x,ampmGuest.z)+.30,ampmGuest.z);
  const bedding=new T.Mesh(new T.CylinderGeometry(.15,.15,.46,9),
    new T.MeshLambertMaterial({color:'#625a50'}));
  bedding.position.set(-.38,.16,-.28);bedding.rotation.z=Math.PI/2;
  guest.model.add(bedding);
  scene.add(guest.model);
  for(const officer of officers){uniform(officer);scene.add(officer.model);}
  const starts=[ampmOfficerPoint,{x:566.0,z:512.1}];
  let chase=null;
  function beginChase(){
    chase={age:0,agents:officers.map(officer=>({
      point:officer.model.position.clone(),steps:0,route:[],planAt:0,
    }))};
  }
  function resetChase(){chase=null;}
  function pursue(dt,player,plan){
    if(!chase)return null;
    chase.age+=dt;
    const active=chase.age>1.3;
    let closest=Infinity;
    const clear=(x,z,tx,tz)=>{
      const steps=Math.ceil(Math.hypot(tx-x,tz-z)/1.2);
      for(let i=1;i<=steps;i++){
        if(world.buildingAt(T.MathUtils.lerp(x,tx,i/steps),T.MathUtils.lerp(z,tz,i/steps)))return false;
      }
      return true;
    };
    for(const [i,officer] of officers.entries()){
      const actor=chase.agents[i], p=actor.point;
      let moving=false;
      if(active){
        const distance=Math.hypot(player.x-p.x,player.z-p.z);
        if(distance<1.16&&Math.abs(player.y-p.y)<2)return 'caught';
        let target=[player.x,player.z];
        if(!clear(p.x,p.z,...target)){
          if(chase.age>=actor.planAt){
            actor.route=plan(p,player).slice(1);actor.planAt=chase.age+.9;
          }
          while(actor.route.length&&Math.hypot(actor.route[0][0]-p.x,actor.route[0][1]-p.z)<1.25)actor.route.shift();
          target=actor.route[0]??target;
        }
        const heading=Math.atan2(target[0]-p.x,target[1]-p.z);
        const step=Math.min((6.55-i*.45)*dt,Math.hypot(target[0]-p.x,target[1]-p.z));
        for(const offset of [0,-.60,.60,-1.14,1.14]){
          const angle=heading+offset, x=p.x+Math.sin(angle)*step,z=p.z+Math.cos(angle)*step;
          if(world.buildingAt(x,z))continue;
          p.set(x,world.ground(x,z)+.3,z);
          officer.model.rotation.y=angle;
          actor.steps+=step;moving=step>0;
          break;
        }
      }
      officer.model.position.copy(p);
      officer.model.visible=true;
      officer.pose(actor.steps,moving);
      closest=Math.min(closest,Math.hypot(player.x-p.x,player.z-p.z));
    }
    if(active&&(closest>21||chase.age>14))return 'escaped';
    return null;
  }
  function update(visible,player,elapsed){
    guest.model.visible=visible;
    if(visible){
      guest.model.rotation.y=Math.atan2(player.x-ampmGuest.x,player.z-ampmGuest.z);
      guest.pose(0,false);
      if(elapsed!==null&&elapsed<1.30)guest.gesture(-.26,-1.16,.12,-.11);
    }
    if(chase)return;
    for(let i=0;i<officers.length;i++){
      const officer=officers[i], delay=i*.29;
      officer.model.visible=elapsed!==null&&elapsed>.45+delay;
      if(!officer.model.visible)continue;
      const start=starts[i];
      const march=T.MathUtils.smoothstep(elapsed-delay,.55,2.92);
      const heading=Math.atan2(player.x-start.x,player.z-start.z);
      const distance=i===0?.92:1.96;
      const endX=player.x-Math.sin(heading)*distance,endZ=player.z-Math.cos(heading)*distance;
      const x=T.MathUtils.lerp(start.x,endX,march),z=T.MathUtils.lerp(start.z,endZ,march);
      officer.model.position.set(x,world.ground(x,z)+.30,z);
      officer.model.rotation.y=heading;
      officer.pose(elapsed*3.5,march<.99);
      if(march>=.99&&i===0)officer.gesture(-.94,-.85,.12,-.15);
    }
  }
  return {update,beginChase,resetChase,pursue};
}

function policeScene(scene,world){
  const group=new T.Group();group.name='Fictional 1 AM VERVE police scene';group.visible=false;scene.add(group);
  const officers=[person('#263443','#ae7c61'),person('#283745','#92654d')];
  const stopped=person('#a28274','#b18068');
  stopped.model.name = 'Luke · VERVE arrest scene';
  stopped.model.add(npcLabel('Luke'));
  for(const officer of officers){uniform(officer);group.add(officer.model);}
  stopped.model.scale.setScalar(.79);group.add(stopped.model);
  const cuffs=new T.Mesh(new T.TorusGeometry(.05,.009,6,12),new T.MeshLambertMaterial({color:'#a68b56'}));
  cuffs.rotation.y=Math.PI/2;cuffs.position.set(0,1.05,-.17);stopped.model.add(cuffs);
  const cruiser=policeCarModel();group.add(cruiser.model);
  function locate(object,x,z,heading){
    object.position.set(x,world.ground(x,z)+.31,z);object.rotation.y=heading;
  }
  function update(active,elapsed){
    group.visible=active;
    if(!active)return;
    const approach=T.MathUtils.smoothstep(elapsed,0,4.7);
    const cuffed=elapsed>=6.0;
    const escort=T.MathUtils.smoothstep(elapsed,9.8,17.6);
    const drive=T.MathUtils.smoothstep(elapsed,18.2,23.4);
    const x=verve.x,z=verve.z;
    locate(cruiser.model,x+1.7+drive*11,z-5.1-drive*11,.77);
    cruiser.lights(elapsed);
    locate(stopped.model,x+escort*1.6,z-escort*3.7,.45+escort*2.37);
    stopped.model.visible=escort<.99;
    cuffs.visible=cuffed;
    stopped.pose(escort*3,escort>0&&escort<.99);
    if(cuffed)stopped.gesture(.83,.88,.18,-.14);
    for(let i=0;i<officers.length;i++){
      const officer=officers[i];
      locate(officer.model,x+(i===0?-1.55:1.05)*(1-.38*approach)+escort*.7,
        z-3.4+approach*(i===0?3.1:2.43)-escort*(i===0?1.6:2.85),i===0?.95:-.74);
      officer.pose(elapsed*1.8,approach<.995||escort>0&&escort<.995);
      if(approach>.995&&escort<.03)officer.gesture(i===0?-.9:-.34,-.42,.1,-.13);
      officer.model.visible=elapsed<18.15;
    }
  }
  return update;
}

function colorCigPart(geo, hex, z) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, z);
  const c = new T.Color(hex);
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
  g.setAttribute('color', new T.BufferAttribute(arr, 3));
  return g;
}

function rawlsSmokers(scene, world) {
  const group = new T.Group();
  group.name = 'Rawls Hall rear lawn smokers';
  group.visible = false;
  scene.add(group);

  // Shared merged cigarette geometry (tan filter + crisp white paper + charcoal ash ring)
  const cigParts = [
    colorCigPart(new T.CylinderGeometry(0.0085, 0.0085, 0.028, 6), '#cfa066', 0.004),
    colorCigPart(new T.CylinderGeometry(0.0082, 0.0082, 0.072, 6), '#f2efe7', 0.054),
    colorCigPart(new T.CylinderGeometry(0.0084, 0.0080, 0.014, 6), '#52575c', 0.097),
  ];
  const cigGeo = mergeGeometries(cigParts);
  for (const g of cigParts) g.dispose();
  const cigMat = new T.MeshLambertMaterial({ vertexColors: true });
  const emberGeo = new T.IcosahedronGeometry(0.0105, 0);

  // Check nearby trees from world.trees so no smoker ever clips a tree trunk
  function clearOfTrees(x, z) {
    let px = x, pz = z;
    if (!world.trees) return [px, pz];
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < world.trees.length; i++) {
        const tx = world.trees[i][0], tz = world.trees[i][1];
        const dx = px - tx, dz = pz - tz;
        const d = Math.hypot(dx, dz);
        if (d < 1.8 && d > 0.001) {
          const push = (1.85 - d) / d;
          px += dx * push;
          pz += dz * push;
        }
      }
    }
    return [px, pz];
  }

  // 4 stylized Purdue students hanging out in a casual circle on the grass directly behind Rawls Hall
  const specs = [
    { x: 357.8, z: 555.5, yaw: 0.96, jacket: '#4b584d', skin: '#b48367', style: 11, scale: 1.00, period: 8.6, offset: 0.6 },
    { x: 360.2, z: 554.9, yaw: -0.74, jacket: '#7f4f58', skin: '#c99a7d', style: 14, scale: 0.97, period: 9.8, offset: 3.1 },
    { x: 359.4, z: 557.1, yaw: 3.02, jacket: '#c4a262', skin: '#8d5d46', style: 15, scale: 1.02, period: 7.9, offset: 5.4 },
    { x: 361.4, z: 555.9, yaw: -1.82, jacket: '#495b6a', skin: '#a6755b', style: 10, scale: 0.99, period: 10.4, offset: 7.2 },
  ];

  const smokers = specs.map((s, idx) => {
    const [sx, sz] = clearOfTrees(s.x, s.z);
    const sy = world.ground(sx, sz) + 0.30;
    const avatar = person(s.jacket, s.skin, s.style);
    avatar.model.position.set(sx, sy, sz);
    avatar.model.rotation.y = s.yaw;
    avatar.model.scale.setScalar(s.scale);
    group.add(avatar.model);

    // Attach cigarette + glowing ember directly to the right shoulder group so it tracks hand gestures
    const torso = avatar.model.children[0];
    const rightShoulder = torso?.children?.[5];
    const emberMat = new T.MeshBasicMaterial({ color: '#d85424' });
    const cigRig = new T.Group();
    cigRig.position.set(-0.012, -0.472, 0.024);
    cigRig.rotation.set(1.62, 0.18, 0.10);
    const cigMesh = new T.Mesh(cigGeo, cigMat);
    const emberMesh = new T.Mesh(emberGeo, emberMat);
    emberMesh.position.set(0, 0, 0.108);
    cigRig.add(cigMesh, emberMesh);
    if (rightShoulder) rightShoulder.add(cigRig);

    return {
      ...s,
      x: sx,
      y: sy,
      z: sz,
      avatar,
      emberMesh,
      emberMat,
      profile: studentProfile(160 + idx),
      position: avatar.model.position,
      dirX: Math.sin(s.yaw),
      dirZ: Math.cos(s.yaw),
    };
  });

  // Single InstancedMesh for ALL rising smoke wisps & exhaled plumes (1 draw call, zero per-frame allocs)
  const puffsPerSmoker = 7;
  const totalPuffs = smokers.length * puffsPerSmoker;
  const smokeGeo = new T.IcosahedronGeometry(1, 1);
  const smokeMat = new T.MeshBasicMaterial({
    color: '#d8dfe4',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const smokeMesh = new T.InstancedMesh(smokeGeo, smokeMat, totalPuffs);
  smokeMesh.frustumCulled = false;
  smokeMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(smokeMesh);

  const dummy = new T.Object3D();
  const tipPos = new T.Vector3();
  const emberIdle = new T.Color('#b8441e');
  const emberGlow = new T.Color('#ff9d3b');

  function update(t, visible) {
    group.visible = visible;
    if (!visible) return;
    let inst = 0;
    for (let i = 0; i < smokers.length; i++) {
      const s = smokers[i];
      // Staggered natural smoking cycle: idle -> raise -> drag (ember brightens) -> lower -> exhale
      const cycle = (t + s.offset) % s.period;
      const lift =
        T.MathUtils.smoothstep(cycle, 0.6, 1.35) *
        (1 - T.MathUtils.smoothstep(cycle, 2.25, 3.05));
      const drag =
        T.MathUtils.smoothstep(cycle, 1.25, 1.65) *
        (1 - T.MathUtils.smoothstep(cycle, 2.05, 2.45));

      s.avatar.pose(0, false, false, 0, 0, t + s.offset);
      // Subtle conversational sway & head turn toward the circle
      s.avatar.model.rotation.y = s.yaw + Math.sin(t * 0.48 + s.offset) * 0.14;
      const leftX = -0.22 + Math.sin(t * 1.15 + s.offset) * 0.12;
      const rightX = T.MathUtils.lerp(-0.62 + Math.sin(t * 0.72 + s.offset) * 0.06, -2.02, lift);
      const rightZ = T.MathUtils.lerp(-0.08, -0.42, lift);
      s.avatar.gesture(leftX, rightX, 0.06, rightZ);

      // Pulse glowing cigarette ember during inhale
      s.emberMat.color.lerpColors(emberIdle, emberGlow, drag);
      s.emberMesh.scale.setScalar(0.95 + drag * 0.42);

      // Compute world-space ember tip once per smoker (zero allocations)
      s.avatar.model.updateMatrixWorld(true);
      s.emberMesh.getWorldPosition(tipPos);

      // 4 continuous thin curling wisps rising from the cigarette tip
      for (let p = 0; p < 4; p++) {
        const age = (t * 0.36 + p * 0.25 + i * 0.17) % 1;
        const driftX = Math.sin(t * 1.25 + p * 2.1 + i) * (0.04 + age * 0.14) + age * 0.26;
        const driftZ = Math.cos(t * 1.05 + p * 1.7 + i) * (0.04 + age * 0.11) + age * 0.14;
        const fade = Math.sin(age * Math.PI);
        const r = (0.022 + age * 0.095) * (0.45 + 0.55 * fade);
        dummy.position.set(tipPos.x + driftX, tipPos.y + 0.03 + age * 0.92, tipPos.z + driftZ);
        dummy.rotation.set(age * 1.2, t * 0.4 + p, 0);
        dummy.scale.set(r, r * 1.25, r);
        dummy.updateMatrix();
        smokeMesh.setMatrixAt(inst++, dummy.matrix);
      }

      // 3 exhaled smoke plume wisps drifting out from the mouth right after a drag (cycle 2.55..5.6)
      for (let p = 0; p < 3; p++) {
        const exTime = cycle - (2.55 + p * 0.28);
        const exAge = exTime / 2.6;
        if (exAge > 0 && exAge < 1) {
          const fade = Math.sin(exAge * Math.PI);
          const mouthY = s.y + 1.56 * s.scale;
          const forward = 0.22 + exAge * 0.72;
          const r = (0.045 + exAge * 0.16) * (0.35 + 0.65 * fade);
          dummy.position.set(
            s.x + s.dirX * forward + Math.sin(t * 0.9 + p + i) * 0.08 + exAge * 0.28,
            mouthY + exAge * 1.18,
            s.z + s.dirZ * forward + Math.cos(t * 0.8 + p + i) * 0.07 + exAge * 0.14,
          );
          dummy.rotation.set(exAge * 1.5, p * 1.4, exAge * 0.8);
          dummy.scale.set(r * 1.15, r * 0.95, r * 1.15);
        } else {
          dummy.position.set(s.x, -100, s.z);
          dummy.scale.setScalar(0.0001);
        }
        dummy.updateMatrix();
        smokeMesh.setMatrixAt(inst++, dummy.matrix);
      }
    }
    smokeMesh.instanceMatrix.needsUpdate = true;
  }

  function nearby(player, range) {
    if (!group.visible) return null;
    let closest = null;
    for (let i = 0; i < smokers.length; i++) {
      const s = smokers[i];
      const distance = player.distanceToSquared(s.position);
      if (distance >= range) continue;
      closest = { profile: s.profile, position: s.position };
      range = distance;
    }
    return closest;
  }

  return { update, nearby, count: smokers.length };
}

function chillerImSmoker(scene, world) {
  const group = new T.Group();
  group.name = 'Northwest Chiller Plant IM Fields night smoker';
  group.visible = false;
  scene.add(group);

  // Merged tapered cone joint geometry (unbleached crutch + slightly tapered rolling paper + ash ring)
  const jointParts = [
    colorCigPart(new T.CylinderGeometry(0.0084, 0.0076, 0.026, 6), '#c49d69', 0.005),
    colorCigPart(new T.CylinderGeometry(0.0114, 0.0084, 0.086, 6), '#ece6d8', 0.061),
    colorCigPart(new T.CylinderGeometry(0.0112, 0.0102, 0.015, 6), '#484d52', 0.111),
  ];
  const jointGeo = mergeGeometries(jointParts);
  for (const g of jointParts) g.dispose();
  const jointMat = new T.MeshLambertMaterial({ vertexColors: true });

  // Runtime tree-clearance guard so he never clips into any procedural or OSM tree
  let sx = chillerImSpot.x;
  let sz = chillerImSpot.z;
  if (world.trees) {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < world.trees.length; i++) {
        const tx = world.trees[i][0];
        const tz = world.trees[i][1];
        const dx = sx - tx;
        const dz = sz - tz;
        const d = Math.hypot(dx, dz);
        if (d < 2.0 && d > 0.001) {
          const push = (2.05 - d) / d;
          sx += dx * push;
          sz += dz * push;
        }
      }
    }
  }
  const sy = world.ground(sx, sz) + 0.30;
  const baseYaw = -1.95; // Facing out over the dark open IM fields with NW Chiller Plant behind him

  // Lone chill student in forest-green hoodie + charcoal/gold beanie
  const avatar = person('#3a4f40', '#b88669', 2);
  avatar.model.position.set(sx, sy, sz);
  avatar.model.rotation.y = baseYaw;
  avatar.model.scale.setScalar(1.01);
  group.add(avatar.model);

  const torso = avatar.model.children[0];
  const rightShoulder = torso?.children?.[5];
  const emberMat = new T.MeshBasicMaterial({ color: '#d44c1c' });
  const haloMat = new T.MeshBasicMaterial({
    color: '#ff7d26',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const jointRig = new T.Group();
  jointRig.position.set(-0.012, -0.472, 0.025);
  jointRig.rotation.set(1.60, 0.16, 0.08);
  const jointMesh = new T.Mesh(jointGeo, jointMat);
  const emberMesh = new T.Mesh(new T.IcosahedronGeometry(0.0122, 0), emberMat);
  emberMesh.position.set(0, 0, 0.123);
  const haloMesh = new T.Mesh(new T.IcosahedronGeometry(0.036, 1), haloMat);
  haloMesh.position.set(0, 0, 0.123);
  jointRig.add(jointMesh, emberMesh, haloMesh);
  if (rightShoulder) rightShoulder.add(jointRig);

  // Single InstancedMesh for rising tip wisps (4) + lazy exhaled night cloud (6) = 1 draw call
  const smokeGeo = new T.IcosahedronGeometry(1, 1);
  const smokeMat = new T.MeshBasicMaterial({
    color: '#cfd8df',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const smokeMesh = new T.InstancedMesh(smokeGeo, smokeMat, 10);
  smokeMesh.frustumCulled = false;
  smokeMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(smokeMesh);

  const dummy = new T.Object3D();
  const tipPos = new T.Vector3();
  const emberIdle = new T.Color('#b63c18');
  const emberGlow = new T.Color('#ff952e');
  const profile = studentProfile(175);
  const period = 11.4;

  function update(t, visible) {
    group.visible = visible;
    if (!visible) return;

    const cycle = (t + 2.3) % period;
    // Slow chill solo sesh: raise -> deep slow drag -> brief hold -> lean back & exhale lazy cloud
    const lift =
      T.MathUtils.smoothstep(cycle, 0.7, 1.55) *
      (1 - T.MathUtils.smoothstep(cycle, 2.55, 3.45));
    const drag =
      T.MathUtils.smoothstep(cycle, 1.35, 1.85) *
      (1 - T.MathUtils.smoothstep(cycle, 2.35, 2.85));
    const exhaleTilt =
      T.MathUtils.smoothstep(cycle, 3.3, 4.0) *
      (1 - T.MathUtils.smoothstep(cycle, 5.2, 6.4));

    avatar.pose(0, false, false, 0, 0, t * 0.85);
    const yaw = baseYaw + Math.sin(t * 0.34) * 0.18;
    avatar.model.rotation.y = yaw;
    if (torso) {
      torso.rotation.x = -exhaleTilt * 0.11 + Math.sin(t * 1.45) * 0.018;
      torso.rotation.z = Math.sin(t * 0.55) * 0.025;
    }

    const leftX = -0.16 + Math.sin(t * 0.72) * 0.07;
    const rightX = T.MathUtils.lerp(-0.56 + Math.sin(t * 0.58) * 0.05, -2.04, lift);
    const rightZ = T.MathUtils.lerp(-0.08, -0.44, lift);
    avatar.gesture(leftX, rightX, 0.05, rightZ);

    // Cherry ember & soft additive halo flare brightly in the dark on inhale
    emberMat.color.lerpColors(emberIdle, emberGlow, drag);
    emberMesh.scale.setScalar(0.95 + drag * 0.45);
    haloMesh.scale.setScalar(0.85 + drag * 0.95 + Math.sin(t * 6.5) * 0.06);
    haloMat.opacity = 0.16 + drag * 0.28;

    avatar.model.updateMatrixWorld(true);
    emberMesh.getWorldPosition(tipPos);

    let inst = 0;
    // 4 continuous thin curling wisps off the burning joint tip
    for (let p = 0; p < 4; p++) {
      const age = (t * 0.31 + p * 0.25) % 1;
      const driftX = Math.sin(t * 1.05 + p * 2.1) * (0.04 + age * 0.16) + age * 0.28;
      const driftZ = Math.cos(t * 0.92 + p * 1.7) * (0.04 + age * 0.13) + age * 0.16;
      const fade = Math.sin(age * Math.PI);
      const r = (0.026 + age * 0.11) * (0.45 + 0.55 * fade);
      dummy.position.set(tipPos.x + driftX, tipPos.y + 0.03 + age * 1.05, tipPos.z + driftZ);
      dummy.rotation.set(age * 1.1, t * 0.35 + p, 0);
      dummy.scale.set(r, r * 1.25, r);
      dummy.updateMatrix();
      smokeMesh.setMatrixAt(inst++, dummy.matrix);
    }

    // 6 fuller, lazy exhaled plumes drifting upward into the night sky (cycle 3.35..7.55)
    const dirX = Math.sin(yaw);
    const dirZ = Math.cos(yaw);
    for (let p = 0; p < 6; p++) {
      const exTime = cycle - (3.35 + p * 0.26);
      const exAge = exTime / 3.4;
      if (exAge > 0 && exAge < 1) {
        const fade = Math.sin(exAge * Math.PI);
        const mouthY = sy + 1.58 * 1.01;
        const forward = 0.24 + exAge * 0.96;
        const r = (0.06 + exAge * 0.24) * (0.35 + 0.65 * fade);
        dummy.position.set(
          sx + dirX * forward + Math.sin(t * 0.78 + p * 1.3) * 0.12 + exAge * 0.36,
          mouthY + exAge * 1.55,
          sz + dirZ * forward + Math.cos(t * 0.71 + p * 1.1) * 0.10 + exAge * 0.20,
        );
        dummy.rotation.set(exAge * 1.4, p * 1.1, exAge * 0.7);
        dummy.scale.set(r * 1.22, r * 0.95, r * 1.18);
      } else {
        dummy.position.set(sx, -100, sz);
        dummy.scale.setScalar(0.0001);
      }
      dummy.updateMatrix();
      smokeMesh.setMatrixAt(inst++, dummy.matrix);
    }
    smokeMesh.instanceMatrix.needsUpdate = true;
  }

  function nearby(player, range) {
    if (!group.visible) return null;
    const distance = player.distanceToSquared(avatar.model.position);
    return distance < range ? { profile, position: avatar.model.position } : null;
  }

  return { update, nearby };
}

export function neighborhoodScenes(scene,world,material){
  buildJohnstonPark(scene,world,material);
  const {crowd,update:danceAt,nearby:danceNearby}=dance(scene,world);
  const grill=barbecue(scene,world,material);
  const police=policeScene(scene,world);
  const luke=earhartLuke(scene,world);
  const phi=modelPhi(scene,world);
  const ampm=ampmCharacters(scene,world);
  const sleeper=ampmSleeper(scene,world);
  const rawls=rawlsSmokers(scene,world);
  const chiller=chillerImSmoker(scene,world);
  const bars=createBarNightlife(scene,world);
  const barLights=createBarLighting(scene,world);
  const barLines=createBarLines(scene,world);
  const thirdStPlaza=buildThirdStreetPlaza(scene,world,material);
  const paoSculptures=buildPaoSculptures(scene,world,material);
  const sports=createSportsActivities(scene,world);
  const varsity=createVarsityTeams(scene,world);
  const hammocks=createClappingHammocks(scene,world);
  const apartmentGarages=buildApartmentGarages(scene,world,material);
  const chaunceyCruisers=buildChaunceyCruisers(scene,world);
  const verveCrew=buildVerveCrew(scene,world);
  const marchingBand=createMarchingBand(scene,world);
  const nearbySources=[danceNearby,rawls.nearby,chiller.nearby,bars.nearby,barLines.nearby,thirdStPlaza.nearby,sports.nearby,varsity.nearby,hammocks.nearby,chaunceyCruisers.nearby,verveCrew.nearby,marchingBand.nearby];
  let start=-1,lastHour=-1;
  const state={dancers:0,arrest:false,elapsed:0,rawlsSmokers:0,chillerSmoker:false,barCrowds:0,barLines:0,sportsPlayers:0,varsityAthletes:0,clappingHammocks:0,garageCars:0,chaunceyCruisers:false,chaunceyTruck:null,chaunceyCyclists:[],verveCrew:0,marchingBand:0};
  const truckSnapshot={x:0,y:0,z:0,heading:0};
  const cyclistSnapshots=chaunceyCruisers.cyclists.map(r=>({name:r.spec.name,x:r.x,y:r.y,z:r.z,heading:r.heading}));
  state.chaunceyCyclists=cyclistSnapshots;
  function update(hour,t,camera,player,ampmArrestElapsed,dt=0.016,yaw=0,allowSports=true,notify=null,weather=null){
    const nearPark=Math.hypot(camera.x-parkCenter.x,camera.z-parkCenter.z)<100;
    const cookout=nearPark&&isCookoutHour(hour);
    crowd.visible=cookout;
    if(cookout)danceAt(t);
    grill(t,cookout);
    ampm.update(distanceToAmpmGuest(camera)<60,player,ampmArrestElapsed);
    sleeper.update(t,camera,player);
    const atOne=hour>=1&&hour<1.28;
    if(!atOne||hour+.05<lastHour)start=-1;
    if(atOne&&start<0)start=t;
    lastHour=hour;
    const nearVerve=Math.hypot(camera.x-verve.x,camera.z-verve.z)<115;
    const arrest=atOne&&nearVerve;
    const elapsed=arrest?Math.min(t-start,23.4):0;
    police(arrest,elapsed);
    luke.update(t,camera,player);
    phi.update(t,camera,player);
    const nearRawls=Math.hypot(camera.x-rawlsLawnCenter.x,camera.z-rawlsLawnCenter.z)<115;
    rawls.update(t,nearRawls);
    const nearChiller=Math.hypot(camera.x-chillerImSpot.x,camera.z-chillerImSpot.z)<115;
    const chillerActive=nearChiller&&isChillerNightHour(hour);
    chiller.update(t,chillerActive);
    const barCount=bars.update(hour,t,camera);
    const lineCount=barLines.update(hour,t,camera);
    barLights.update(hour,t,camera);
    thirdStPlaza.update(t,camera);
    paoSculptures.update(camera);
    const sportsCount=sports.update(hour,t,camera,dt,player,yaw,allowSports,notify);
    const varsityCount=varsity.update(hour,t,camera);
    const hammockCount=hammocks.update(hour,t,camera,weather);
    const garageCarCount=apartmentGarages.update(t,camera);
    const cruisersActive=chaunceyCruisers.update(hour,t,camera,player);
    const verveCrewCount=verveCrew.update(t,camera);
    const marchingBandCount=marchingBand.update(hour,t,camera);
    state.dancers=cookout?dancers:0;
    state.arrest=arrest;
    state.elapsed=elapsed;
    state.rawlsSmokers=nearRawls?rawls.count:0;
    state.chillerSmoker=chillerActive;
    state.barCrowds=barCount+lineCount;
    state.barLines=lineCount;
    state.sportsPlayers=sportsCount;
    state.varsityAthletes=varsityCount;
    state.clappingHammocks=hammockCount;
    state.garageCars=garageCarCount;
    state.chaunceyCruisers=cruisersActive;
    state.verveCrew=verveCrewCount;
    state.marchingBand=marchingBandCount;
    if(chaunceyCruisers.truck){
      truckSnapshot.x=chaunceyCruisers.truck.x;
      truckSnapshot.y=chaunceyCruisers.truck.y;
      truckSnapshot.z=chaunceyCruisers.truck.z;
      truckSnapshot.heading=chaunceyCruisers.truck.heading;
      state.chaunceyTruck=truckSnapshot;
    }
    for(let i=0;i<cyclistSnapshots.length;i++){
      const r=chaunceyCruisers.cyclists[i],s=cyclistSnapshots[i];
      s.x=r.x;s.y=r.y;s.z=r.z;s.heading=r.heading;
    }
  }
  function nearby(player,range){
    let closest=null,best=range;
    for(let i=0;i<nearbySources.length;i++){
      const candidate=nearbySources[i](player,best);
      if(!candidate)continue;
      const distance=player.distanceToSquared(candidate.position);
      if(distance<best){best=distance;closest=candidate;}
    }
    return closest;
  }
  return {update,nearby,state:()=>state,ampm,ampmSleeper:sleeper,earhartLuke:luke,modelPhi:phi,sports};
}
