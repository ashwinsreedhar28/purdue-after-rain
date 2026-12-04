import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRouter } from './routing.js';

const vehicleMaterial=new T.MeshLambertMaterial({vertexColors:true});
const windshieldMaterial=new T.MeshLambertMaterial({color:'#64818b',transparent:true,opacity:.62,depthWrite:false});
const colors=['#82777a','#9e4b3c','#bdc2b7','#496979','#a58d61','#354550','#5f675c'];
function vehicleMesh(scooter,index,rider=true){
  const parts=[];
  let cabin=null;
  const finish=colors[index%colors.length];
  function box(w,h,d,x,y,z,color){
    const g=new T.BoxGeometry(w,h,d).toNonIndexed().translate(x,y,z);
    add(g,color);
  }
  function add(geometry,color){
    const c=new T.Color(color), data=new Float32Array(geometry.attributes.position.count*3);
    for(let i=0;i<data.length;i+=3)c.toArray(data,i);
    geometry.setAttribute('color',new T.BufferAttribute(data,3));
    parts.push(geometry);
  }
  function wheel(x,y,z,r,w){
    const g=new T.CylinderGeometry(r,r,w,9).rotateZ(Math.PI/2).translate(x,y,z).toNonIndexed();
    add(g,'#191f21');
  }
  if(scooter){
    box(.24,.10,.97,0,.21,0,finish);
    for(const z of [-.48,.51])wheel(0,.133,z,.13,.09);
    box(.058,.86,.06,0,.62,.45,'#a6aaa2');
    box(.38,.055,.08,0,1.05,.45,'#202527');
    if(rider){
      box(.29,.49,.22,0,1.24,-.06,finish);
      box(.23,.27,.12,0,1.28,-.225,'#303633');
      box(.19,.20,.19,0,1.59,-.045,'#b28b71');
      box(.22,.10,.23,0,1.71,-.055,'#5a605f');
      for(const x of [-.09,.09]){
        box(.104,.65,.102,x,.64,-.09,'#353d44');
        const sleeve=new T.BoxGeometry(.077,.077,.44).rotateX(.33).translate(x*1.5,1.13,.22).toNonIndexed();
        add(sleeve,finish);
      }
    }
  }else{
    const length=4.18+(index%3)*.26;
    box(1.80,.59,length,0,.60,0,finish);
    cabin=new T.Mesh(new T.BoxGeometry(1.58,.50,length*.52),windshieldMaterial);
    cabin.position.set(0,1.09,-.19);
    box(1.51,.11,length*.43,0,1.39,-.22,finish);
    box(.23,.22,.20,-.40,1.16,.27,'#ad8872');
    box(.30,.19,.20,-.40,.98,.27,'#343e45');
    box(1.57,.35,length*.07,0,1.00,-length*.25,'#3f4849');
    for(const x of [-.87,.87])for(const z of [-length*.31,length*.31])wheel(x,.28,z,.30,.18);
    for(const x of [-.59,.59]){
      box(.35,.15,.042,x,.61,length/2,'#f1d9ac');
      box(.32,.14,.044,x,.63,-length/2,'#ce5a4b');
    }
    box(1.65,.12,.05,0,.46,length/2,'#262e33');
    box(1.65,.12,.05,0,.46,-length/2,'#262e33');
  }
  const mesh=new T.Mesh(mergeGeometries(parts),vehicleMaterial);
  parts.forEach(g=>g.dispose());
  if(!cabin)return mesh;
  const car=new T.Group();
  car.add(mesh,cabin);
  return car;
}
export function scooterModel(){
  return vehicleMesh(true,4,false);
}

export function policeCarModel(){
  const model=vehicleMesh(false,2);
  model.name='Police cruiser';
  const housing=new T.MeshLambertMaterial({color:'#333b46'});
  const base=new T.Mesh(new T.BoxGeometry(.91,.093,.25),housing);
  base.position.set(0,1.48,-.19);model.add(base);
  const beacons=[0,1].map(i=>{
    const strip=new T.Mesh(new T.BoxGeometry(.35,.101,.21),new T.MeshBasicMaterial());
    strip.position.set((i-.5)*.47,1.554,-.19);model.add(strip);return strip.material;
  });
  for(const direction of [-1,1]){
    const stripe=new T.Mesh(new T.BoxGeometry(.022,.22,2.48),housing);
    stripe.position.set(direction*.905,.70,-.025);model.add(stripe);
  }
  const lights=t=>{
    const left=Math.floor(t*5)%2===0;
    beacons[0].color.set(left?'#f54435':'#5c3030');
    beacons[1].color.set(left?'#2d3c69':'#7daaff');
  };
  return {model,lights};
}
function loopFor(router,points){
  const ids=points.map(([x,z])=>router.near(x,z));
  const line=[];
  for(let i=0;i<ids.length;i++){
    const leg=router.route(ids[i],ids[(i+1)%ids.length]);
    if(leg.length<2)return [];
    line.push(...leg.slice(0,-1));
  }
  return line.map((a,i)=>{
    const b=line[(i+1)%line.length],mx=b[0]-a[0],mz=b[1]-a[1];
    const length=Math.hypot(mx,mz);
    return {a,b,length,dx:mx/(length||1),dz:mz/(length||1)};
  }).filter(segment=>segment.length>.05);
}
const carLoops=[
  [[390,512],[762,664],[1084,718],[388,717],[298,515]],
  [[199,507],[387,511],[485,318],[290,173],[267,409]],
  [[-901,491],[-456,489],[-349,-63],[-591,-318],[-1018,-120]],
  [[-200,-520],[295,-260],[490,246],[435,529],[-456,510],[-451,-300]],
];
const scooterLoops=[
  [[-5,13],[6,150],[201,428],[402,529],[258,407]],
  [[-885,205],[-616,220],[-471,98],[-106,-20],[-512,-120]],
  [[390,611],[534,723],[695,650],[851,620],[490,527]],
];

export function streetLife(scene,world,traffic){
  const cars=makeRouter(world.roads,true);
  const rideable=world.roads.filter(([type,,,,walk])=>walk!==false&&!['trunk','primary_link','trunk_link','motorway','steps'].includes(type));
  const scooters=makeRouter(rideable,false,true);
  const agents=[];
  function spawn(loops,router,scooter,count){
    loops.forEach((waypoints,routeIndex)=>{
      const path=loopFor(router,waypoints);
      if(!path.length)return;
      const total=path.reduce((sum,edge)=>sum+edge.length,0);
      const stops=path.map(edge=>traffic.ruleFor(...edge.b,edge.dx,edge.dz));
      for(let i=0;i<count;i++){
        const mesh=vehicleMesh(scooter,routeIndex*count+i);
        scene.add(mesh);
        let offset=i===0?4+routeIndex*3:total*(i+.15+routeIndex*.04)/count,index=0;
        while(index<path.length-1&&offset>=path[index].length)offset-=path[index++].length;
        const speed=scooter?4.6+(i%4)*.42:8.4+(i%4)*.72;
        agents.push({mesh,path,stops,index,offset,topSpeed:speed,speed,wait:0,held:-1,scooter});
      }
    });
  }
  spawn(carLoops,cars,false,5);
  spawn(scooterLoops,scooters,true,4);
  function update(dt,seconds,player){
    for(const a of agents){
      let segment=a.path[a.index];
      const left=segment.length-a.offset, rule=a.stops[a.index];
      const shouldHold=rule?.kind==='stop'&&a.held!==a.index;
      const red=rule?.kind==='traffic_signals'&&!traffic.green(rule,seconds);
      const stopping=left<17&&(shouldHold||red);
      const goal=stopping?Math.min(a.topSpeed,Math.max(0,(left-1.5)*1.35)):a.topSpeed;
      if(shouldHold&&left<2.3&&a.speed<1.25){a.wait=1.25;a.held=a.index;}
      a.wait=Math.max(0,a.wait-dt);
      a.speed=T.MathUtils.lerp(a.speed,a.wait>0?0:goal,Math.min(1,dt*(stopping?5:2.2)));
      const advance=a.wait>0?0:a.speed*dt;
      a.offset+=red&&stopping?Math.min(advance,Math.max(0,left-.8)):advance;
      while(a.offset>=segment.length){
        a.offset-=segment.length;a.index=(a.index+1)%a.path.length;
        a.held=-1;segment=a.path[a.index];
      }
      const lane=a.scooter?.76:1.46;
      const x=segment.a[0]+segment.dx*a.offset-segment.dz*lane,z=segment.a[1]+segment.dz*a.offset+segment.dx*lane;
      a.mesh.position.set(x,world.ground(x,z)+.31,z);
      a.mesh.visible=(x-player.x)**2+(z-player.z)**2<330**2;
      let heading=Math.atan2(segment.dx,segment.dz);
      if(a.offset<3){
        const previous=a.path[(a.index+a.path.length-1)%a.path.length];
        const initial=Math.atan2(previous.dx,previous.dz);
        const turn=Math.atan2(Math.sin(heading-initial),Math.cos(heading-initial));
        heading=initial+turn*a.offset/3;
      }
      a.mesh.rotation.y=heading;
    }
  }
  const scooterCount=agents.filter(a=>a.scooter).length;
  const poses=()=>agents.map(a=>[a.mesh.position.x,a.mesh.position.z]);
  return {update,poses,stats:{cars:agents.length-scooterCount,scooters:scooterCount}};
}
