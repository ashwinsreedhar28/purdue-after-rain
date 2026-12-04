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
  const sides=[-.257,.257], axles=[-.253,0,.253];
  batch([
    rounded(0,.425,0,.554,.315,.746,.065),
    rounded(0,.596,-.023,.525,.12,.632,.053),
  ],matte('#f1efea'));
  batch([
    rounded(0,.267,0,.457,.23,.665,.05),
    rounded(0,.408,.356,.367,.083,.045,.014),
    rounded(0,.384,-.357,.310,.079,.042,.014),
    ...sides.flatMap(x=>axles.map(z=>cylinder(x,.112,z,.113,.061,true))),
    cylinder(.16,.950,-.253,.007,.672),
  ],matte('#23262a'));
  batch([
    ...[-.289,.289].flatMap(x=>axles.map(z=>cylinder(x,.112,z,.057,.012,true))),
    ...[-.139,0,.139].map(x=>box(x,.412,.380,.026,.018,.005)),
  ],matte('#535a61'));
  batch([
    new T.BoxGeometry(.123,.123,.009).rotateZ(Math.PI*.25).translate(.16,1.266,-.254),
  ],new T.MeshStandardMaterial({color:'#fa711f',roughness:.9,emissive:'#f5691c',emissiveIntensity:.15}));

  const side=document.createElement('canvas');
  side.width=512;side.height=240;
  const paint=side.getContext('2d');
  paint.textAlign='center';paint.fillStyle='#29323a';paint.font='800 68px system-ui';
  paint.fillText('STARSHIP',256,96,458);
  paint.font='650 39px system-ui';
  paint.fillText('I deliver to Boilermakers',256,172,453);
  const wrap=new T.CanvasTexture(side);
  wrap.colorSpace=T.SRGBColorSpace;
  batch([
    new T.PlaneGeometry(.49,.214).rotateY(halfTurn).translate(.279,.447,-.021),
    new T.PlaneGeometry(.49,.214).rotateY(-halfTurn).translate(-.279,.447,-.021),
  ],new T.MeshBasicMaterial({map:wrap,transparent:true,depthWrite:false,toneMapped:false}));
  batch([box(-.111,.397,-.380,.052,.018,.005),box(.111,.397,-.380,.052,.018,.005)],
    new T.MeshBasicMaterial({color:'#e94135',toneMapped:false}));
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
    root.name='Starship delivery robot';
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
