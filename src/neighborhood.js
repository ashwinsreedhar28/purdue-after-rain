import { studentProfile } from './majors.js';
import * as T from 'three';
import { landmarkBuilder } from './landmark-builder.js';
import { person } from './people.js';
import { policeCarModel } from './street-life.js';
import { buildJohnstonPark } from './landmarks/johnston-park.js';

export const parkCenter={x:491,z:750};
const verve={x:542,z:729};
const dancers=48;
const ampmGuest={x:554.9,z:509.0};
export const ampmOfficerPoint={x:566.3,z:510.5};
const isCookoutHour=hour=>hour>=10&&hour<21;
export const ampmOfferDistance=3.7;
export const distanceToAmpmGuest=position=>Math.hypot(position.x-ampmGuest.x,position.z-ampmGuest.z);
const palette=['#c07b55','#e5c482','#638f89','#9e666d','#6b7d99','#c1a89b','#8e9c63','#966b57'];
const complexions=['#714833','#8c5c42','#5f392d','#9e6950','#603a2c','#b07a5e','#79533c','#4e3027'];

function dance(scene,world){
  const {x,z}=parkCenter;
  const crowd=new T.Group();crowd.name='Tommy Johnston Neighborhood Park cookout';scene.add(crowd);
  const dummy=new T.Object3D(), tint=new T.Color();
  const paint=new T.MeshLambertMaterial({color:'#ffffff'});
  const shapes={
    body:new T.CapsuleGeometry(.185,.28,3,8),
    head:new T.SphereGeometry(.132,10,8), hair:new T.IcosahedronGeometry(1,1),
    leg:new T.CapsuleGeometry(.065,.50,2,6), foot:new T.BoxGeometry(.125,.081,.22),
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
        put('leg',i*2+j,p,side*.47+.10*sgn,.43+lifted*.5,step*.42,yaw,-step*.65,-tilt*.58);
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

const navy=new T.MeshLambertMaterial({color:'#25303a'});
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

export function neighborhoodScenes(scene,world,material){
  buildJohnstonPark(scene,world,material);
  const {crowd,update:danceAt,nearby}=dance(scene,world);
  const grill=barbecue(scene,world,material);
  const police=policeScene(scene,world);
  const ampm=ampmCharacters(scene,world);
  let start=-1,lastHour=-1,state={dancers:0,arrest:false};
  function update(hour,t,camera,player,ampmArrestElapsed){
    const nearPark=Math.hypot(camera.x-parkCenter.x,camera.z-parkCenter.z)<100;
    const cookout=nearPark&&isCookoutHour(hour);
    crowd.visible=cookout;
    if(cookout)danceAt(t);
    grill(t,cookout);
    ampm.update(distanceToAmpmGuest(camera)<60,player,ampmArrestElapsed);
    const atOne=hour>=1&&hour<1.28;
    if(!atOne||hour+.05<lastHour)start=-1;
    if(atOne&&start<0)start=t;
    lastHour=hour;
    const nearVerve=Math.hypot(camera.x-verve.x,camera.z-verve.z)<115;
    const arrest=atOne&&nearVerve;
    const elapsed=arrest?Math.min(t-start,23.4):0;
    police(arrest,elapsed);
    state={dancers:cookout?dancers:0,arrest,elapsed};
  }
  return {update,nearby,state:()=>state,ampm};
}
