import { punchFlag, waveFlag } from './emotes.js';
import { studentProfile } from './majors.js';
import * as T from 'three';
import { makeRouter } from './routing.js';

const geometries={
  head:new T.IcosahedronGeometry(.137,2),
  chest:new T.CapsuleGeometry(.193,.28,3,8),
  leg:new T.CapsuleGeometry(.071,.57,2,6),
  arm:new T.CapsuleGeometry(.054,.44,2,6),
  pack:new T.BoxGeometry(.29,.33,.15),
  foot:new T.BoxGeometry(.147,.09,.26),
};
const trousers=new T.MeshLambertMaterial({color:'#27323d'});
const pack=new T.MeshLambertMaterial({color:'#252a2c'});
function part(group,geo,mat,x,y,z){
  const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);group.add(mesh);return mesh;
}
export const jacketColors=['#d4b782','#8a5963','#79949d'];
export function person(jacket,skin='#ac765b'){
  const model=new T.Group(), coat=new T.MeshLambertMaterial({color:jacket});
  const tone=new T.MeshLambertMaterial({color:skin});
  const torso=new T.Group();
  model.add(torso);
  part(torso,geometries.chest,coat,0,1.19,0);
  part(torso,geometries.head,tone,0,1.65,.025);
  part(torso,geometries.pack,pack,0,1.24,-.20);
  const pivots=[];
  let low=0;
  for(const side of [-1,1]){
    const hip=new T.Group(), shoulder=new T.Group();
    hip.position.set(side*.105,.88,0);shoulder.position.set(side*.225,1.39,0);
    part(hip,geometries.leg,trousers,0,-.32,0);
    part(hip,geometries.foot,pack,0,-.77,.06);
    part(shoulder,geometries.arm,coat,0,-.235,0);
    model.add(hip);torso.add(shoulder);pivots.push([hip,shoulder]);
  }
  function height(amount){
    if(amount===low)return;
    low=amount;
    torso.position.y=-amount*.38;
    torso.position.z=amount*.10;
    for(const [hip] of pivots){
      hip.position.y=.88-amount*.31;
      hip.scale.y=1-amount*.34;
    }
  }
  function pose(distance,moving,air=false,crouch=0,action=0,elapsed=0){
    height(crouch);
    pivots.forEach(([hip,shoulder],i)=>{
      const step=moving?Math.sin(distance*4.6+i*Math.PI)*(.48-crouch*.18):0;
      hip.rotation.x=air?-.26+i*.42:step-crouch*.34;
      shoulder.rotation.x=air?-1.2:-step*.84;
      shoulder.rotation.z=0;
    });
    const right=pivots[1][1];
    if(action===punchFlag){
      const reach=T.MathUtils.smoothstep(elapsed,.03,.16)*(1-T.MathUtils.smoothstep(elapsed,.22,.43));
      right.rotation.x=T.MathUtils.lerp(right.rotation.x,-1.73,reach);
      right.rotation.z=-.14*reach;
      pivots[0][1].rotation.x-=reach*.54;
    }else if(action===waveFlag){
      const raised=T.MathUtils.smoothstep(elapsed,0,.20)*(1-T.MathUtils.smoothstep(elapsed,.91,1.18));
      right.rotation.x=-.25*raised;
      right.rotation.z=raised*(2.47+Math.sin(elapsed*26)*.26);
    }
  }
  function ride(distance){
    height(0);
    const bob = Math.sin(distance * .94) * .035;
    pivots.forEach(([hip,shoulder],i)=>{
      hip.rotation.x=i===0?.22:-.20;
      shoulder.rotation.x=-.95+bob;
      shoulder.rotation.z=i===0?.17:-.17;
    });
  }
  function gesture(left,right,leftSpread,rightSpread){
    pivots[0][1].rotation.x=left;pivots[1][1].rotation.x=right;
    pivots[0][1].rotation.z=leftSpread;pivots[1][1].rotation.z=rightSpread;
  }
  function relaxed(){height(0);pivots.forEach(([,shoulder])=>shoulder.rotation.z=0);}
  function dispose(){coat.dispose();tone.dispose();}
  return {model,coat,pose,ride,gesture,relaxed,dispose};
}

export function students(scene,world,landmarks){
  const router=makeRouter(world.roads);
  const keys=['Shreve Hall','Engineering Fountain','Purdue Memorial Union',"Harry’s Chocolate Shop",'Target','Mackey Arena','Neon Cactus','WALC','Earhart Hall','VERVE West Lafayette','Campus Edge on Pierce','RISE on Chauncey','Windsor Halls'];
  const goals=keys.map(name=>landmarks.find(p=>p.name===name)).filter(Boolean);
  const links=goals.map(p=>router.near(p.x,p.z));
  const paths=links.map(a=>links.map(b=>router.route(a,b)));
  const people=[];
  const departure=[1,1,1,1,2,2,3,3,4,4,0,5,6,7,7,7,8,9,10,11,12,0,2,1,7,12,6];
  for(let i=0;i<96;i++){
    const avatar=person(['#8e615f','#777f8b','#b39767','#657f7d','#566367','#9b9084'][i%6],['#a6755b','#ca9c7e','#744a39','#996750'][i%4]);
    // Put the first groups on pedestrian routes leaving familiar destinations.
    const a=departure[i]??i%goals.length;
    let b=(i*5+Math.floor(i/goals.length)*3+1)%goals.length;
    if(a===b)b=(b+2)%goals.length;
    const path=paths[a][b];
    if(path.length<2)continue;
    let segment=1, point=path[0];
    if(i<departure.length){
      let remaining=7+(i%4)*7;
      while(segment<path.length){
        const [ax,az]=path[segment-1],[bx,bz]=path[segment];
        const length=Math.hypot(bx-ax,bz-az);
        if(remaining<=length){
          const t=remaining/Math.max(length,.01);
          point=[ax+(bx-ax)*t,az+(bz-az)*t];
          break;
        }
        remaining-=length;
        point=path[segment++];
      }
    }else{
      segment=Math.min(path.length-1,Math.max(1,Math.floor((i%9+1)*path.length/10)));
      point=path[segment-1];
    }
    const [x,z]=point;
    avatar.model.position.set(x,world.ground(x,z)+.30,z);
    scene.add(avatar.model);
    people.push({avatar,position:avatar.model.position,profile:studentProfile(people.length),a,b,path,segment,pause:0,hit:0,distance:0,speed:1.18+(i%7)*.12});
  }
  function schedule(hour,b,i){
    const ordering=hour<9?[1,2,7,8,12]:hour<12?[1,2,5,7]:hour<14?[2,3,4,8]:hour<17?[1,5,0,7,12]:hour<21?[2,3,4,5,6,9,10,11]:[6,3,0,8,9,10,11,12];
    return ordering[(i+b)%ordering.length]%goals.length;
  }
  function update(dt,hour,player,talking=null){
    people.forEach((p,i)=>{
      const {model,pose}=p.avatar;
      model.visible=model.position.distanceToSquared(player)<22500;
      p.hit=Math.max(0,p.hit-dt);
      model.rotation.z=Math.sin(p.hit*11)*p.hit*.55;
      if(p===talking){
        model.rotation.y=Math.atan2(player.x-model.position.x,player.z-model.position.z);
        pose(0,false);
        return;
      }
      if(p.pause>0){p.pause-=dt;return;}
      if(p.segment>=p.path.length){
        p.a=p.b;p.b=schedule(hour,p.b,i);
        if(p.a===p.b)p.b=(p.b+1)%goals.length;
        p.path=paths[p.a][p.b];p.segment=1;p.pause=5+i%8;
        pose(0,false);
        return;
      }
      const [x,z]=p.path[p.segment], dx=x-model.position.x,dz=z-model.position.z;
      const length=Math.hypot(dx,dz);
      const step=p.speed*dt;
      if(length<step+.08){p.segment++;return;}
      model.position.x+=dx*step/length;model.position.z+=dz*step/length;
      model.position.y=world.ground(model.position.x,model.position.z)+.29;
      model.rotation.y=Math.atan2(dx,dz);
      p.distance+=step;
      if(model.visible)pose(p.distance,true);
    });
  }
  function hit(find){
    const student=people.find(({avatar})=>avatar.model.visible&&find(avatar.model.position));
    if(!student)return false;
    student.hit=.65;
    student.pause=Math.max(student.pause,.40);
    student.avatar.pose(0,false,true);
    return true;
  }
  function nearby(player,maxDistance=4.5){
    let closest=null,range=maxDistance**2;
    for(const student of people){
      const distance=student.avatar.model.position.distanceToSquared(player);
      if(distance>=range)continue;
      closest=student;
      range=distance;
    }
    return closest;
  }
  return {update,hit,nearby,count:people.length};
}

function busModel(){
  const model=new T.Group();
  const cream=new T.MeshLambertMaterial({color:'#e9e7dc'});
  const charcoal=new T.MeshLambertMaterial({color:'#2a333c'});
  const gold=new T.MeshLambertMaterial({color:'#b58d47'});
  const marker=new T.MeshBasicMaterial({color:'#ffdfa5'});
  const box=(w,h,l,x,y,z,mat)=>part(model,new T.BoxGeometry(w,h,l),mat,x,y,z);
  box(2.6,2.6,10.3,0,1.82,0,cream);
  box(2.63,.34,10.35,0,1.12,0,gold);
  box(2.39,.94,.07,0,2.27,5.16,charcoal);
  box(2.39,.88,.07,0,2.26,-5.16,charcoal);
  for(const side of [-1,1])for(let i=0;i<5;i++)box(.05,.82,1.42,side*1.31,2.27,i*1.8-3.6,charcoal);
  for(const side of [-1,1]){
    for(const z of [-3.2,3.1]){
      const wheel=part(model,new T.CylinderGeometry(.50,.5,.25,12),charcoal,side*1.18,.52,z);
      wheel.rotation.z=Math.PI/2;
    }
    box(.35,.20,.075,side*.88,1.02,5.16,marker);
  }
  const sign=document.createElement('canvas');sign.width=192;sign.height=48;
  const ctx=sign.getContext('2d');ctx.fillStyle='#161a20';ctx.fillRect(0,0,192,48);
  ctx.fillStyle='#ffcf76';ctx.font='bold 22px monospace';ctx.textAlign='center';ctx.fillText('CAMPUS LOOP',96,32);
  box(1.88,.38,.08,0,2.95,5.16,new T.MeshBasicMaterial({map:new T.CanvasTexture(sign)}));
  return model;
}

export function campusBuses(scene,world,landmarks){
  const router=makeRouter(world.roads,true);
  const destinations=['Shreve Hall','Purdue Memorial Union','Target','Neon Cactus','Mackey Arena'];
  const stops=destinations.map(name=>landmarks.find(p=>p.name===name));
  const ids=stops.map(p=>router.near(p.x,p.z));
  const paths=ids.map((id,i)=>router.route(id,ids[(i+1)%ids.length]));
  const buses=[0,2,4].map(leg=>{
    const model=busModel(), path=paths[leg];
    scene.add(model);
    return {model,leg,segment:1,wait:15,arrived:leg,x:path[0][0],z:path[0][1],heading:0};
  });
  function update(dt){
    for(const bus of buses){
      if(bus.wait>0)bus.wait=Math.max(0,bus.wait-dt);
      else{
        const path=paths[bus.leg], [x,z]=path[bus.segment];
        const dx=x-bus.x,dz=z-bus.z,length=Math.hypot(dx,dz);
        const step=10*dt;
        if(length<=step){
          bus.x=x;bus.z=z;bus.segment++;
          if(bus.segment>=path.length){bus.leg=(bus.leg+1)%paths.length;bus.arrived=bus.leg;bus.segment=1;bus.wait=16;}
        }else{
          bus.x+=dx*step/length;bus.z+=dz*step/length;bus.heading=Math.atan2(dx,dz);
        }
      }
      bus.model.position.set(bus.x,world.ground(bus.x,bus.z)+.28,bus.z);
      bus.model.rotation.y=bus.heading;
    }
  }
  update(0);
  return {buses,update,destinations};
}
