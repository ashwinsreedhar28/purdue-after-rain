import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRouter, pedestrian } from './routing.js';

// Pickup and drop-off areas in the residence-hall district, snapped to mapped walkways.
const panera=[-739.7,342.4], hillenbrand=[-1106.7,219.5], earhartDining=[-970.1,324], windsorDining=[-610,179.1];
const trips=[
  [panera,[-606,219]], [panera,[-947,204]], [panera,[-796,334]],
  [hillenbrand,[-804,250]], [hillenbrand,[-1220,390]],
  [earhartDining,[-947,305]], [earhartDining,[-1100,395]],
  [windsorDining,[-642,15]], [windsorDining,[-796,334]],
];
const visibleRange=92;
const halfTurn=Math.PI/2;

function robotModel(){
  const rounded=(x,y,z,w,h,d,r)=>new RoundedBoxGeometry(w,h,d,1,r).translate(x,y,z);
  const box=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
  const cylinder=(x,y,z,radius,height,turned=false)=>{
    const shape=new T.CylinderGeometry(radius,radius,height,12);
    if(turned)shape.rotateZ(halfTurn);
    return shape.translate(x,y,z);
  };
  const model=new T.Group();
  function batch(parts,material){
    const flat=parts.map(geometry=>geometry.index?geometry.toNonIndexed():geometry);
    const mesh=new T.Mesh(mergeGeometries(flat),material);
    model.add(mesh);
    flat.forEach((geometry,i)=>{if(geometry!==parts[i])geometry.dispose();parts[i].dispose();});
  }
  const matte=color=>new T.MeshStandardMaterial({color,roughness:.82});
  batch([
    rounded(0,.486,0,.558,.355,.702,.048),
    rounded(0,.674,-.025,.522,.060,.560,.025),
  ],matte('#e5e6e4'));
  batch([
    rounded(0,.254,0,.456,.22,.588,.035),
    rounded(0,.496,.352,.421,.228,.019,.008),
    cylinder(-.143,.729,.089,.049,.084),
    ...[-.252,.252].flatMap(x=>[-.249,.245].map(z=>cylinder(x,.138,z,.138,.088,true))),
  ],matte('#21242b'));
  batch([
    cylinder(.16,1.006,-.187,.008,.651),
    ...[-.302,.302].flatMap(x=>[-.249,.245].map(z=>cylinder(x,.138,z,.059,.013,true))),
  ],matte('#666970'));
  batch([box(.22,1.281,-.19,.126,.125,.012)],matte('#e73123'));

  const side=document.createElement('canvas');
  side.width=512;side.height=256;
  const paint=side.getContext('2d');
  paint.font='900 82px system-ui';paint.fillStyle='#c6261c';paint.textAlign='center';
  paint.fillText('GRUBHUB',256,104,473);
  paint.font='600 35px system-ui';paint.fillStyle='#51565d';
  paint.fillText('AVRIDE',256,208,420);
  const wrap=new T.CanvasTexture(side);
  wrap.colorSpace=T.SRGBColorSpace;
  batch([
    new T.PlaneGeometry(.49,.255).rotateY(halfTurn).translate(.281,.48,-.019),
    new T.PlaneGeometry(.49,.255).rotateY(-halfTurn).translate(-.281,.48,-.019),
  ],new T.MeshBasicMaterial({map:wrap,transparent:true,depthWrite:false,toneMapped:false}));

  const pixels=[];
  for(const pupil of [-.106,.106]){
    for(let row=0;row<5;row++){
      for(let column=-row;column<=row;column++){
        pixels.push(box(pupil+column*.010,.54-row*.014,.363,.006,.008,.003));
      }
    }
  }
  batch(pixels,new T.MeshBasicMaterial({color:'#ffdda0',toneMapped:false}));
  return model;
}

export function deliveryRobots(scene,world){
  const walkways=world.roads.filter(([kind])=>pedestrian.has(kind)&&kind!=='steps');
  const router=makeRouter(walkways,false,true);
  const template=robotModel();
  const fleet=[];
  for(const [index,[pickup,dropoff]] of trips.entries()){
    const path=router.route(router.near(...pickup),router.near(...dropoff));
    if(path.length<2)continue;
    const root=template.clone();
    const first=Math.min(path.length-2,Math.floor((index%4+1)*path.length*.16));
    const [x,z]=path[first], [toX,toZ]=path[first+1];
    root.position.set(x,world.ground(x,z)+.30,z);
    root.rotation.y=Math.atan2(toX-x,toZ-z);
    root.name='Grubhub Avride delivery robot';
    root.visible=false;
    scene.add(root);
    fleet.push({root,path,next:first+1,direction:1,pause:0,speed:1.16+index%4*.09});
  }

  function update(dt,player,active){
    for(const robot of fleet){
      const {root,path}=robot, position=root.position;
      root.visible=active&&(position.x-player.x)**2+(position.z-player.z)**2<visibleRange**2;
      if(robot.pause>0){
        robot.pause=Math.max(0,robot.pause-dt);
        continue;
      }
      const [x,z]=path[robot.next];
      const dx=x-position.x,dz=z-position.z,length=Math.hypot(dx,dz);
      const step=robot.speed*dt;
      if(length<=step+.03){
        position.set(x,world.ground(x,z)+.30,z);
        const end=robot.next+robot.direction;
        if(end<0||end>=path.length){robot.direction*=-1;robot.pause=4;}
        robot.next+=robot.direction;
        continue;
      }
      const aheadX=dx/length,aheadZ=dz/length;
      const heading=Math.atan2(dx,dz);
      const turn=T.MathUtils.euclideanModulo(heading-root.rotation.y+Math.PI,Math.PI*2)-Math.PI;
      root.rotation.y+=turn*Math.min(1,dt*13);
      const px=player.x-position.x,pz=player.z-position.z;
      const ahead=px*aheadX+pz*aheadZ;
      if(active&&Math.abs(player.y-position.y)<1.2&&ahead>0&&ahead<1.45&&Math.abs(px*aheadZ-pz*aheadX)<.52)continue;
      position.x+=aheadX*step;
      position.z+=aheadZ*step;
      position.y=world.ground(position.x,position.z)+.30;
    }
  }
  return {update,fleet};
}
