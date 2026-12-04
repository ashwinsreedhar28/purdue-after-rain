import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inRing } from './world.js';

const neighborhoods=[
  [0,85],[-310,58],[-745,130],[-965,285],[-780,-388],[-220,-395],
  [-112,382],[297,324],[490,635],[984,655],
];
const perNeighborhood=10;
const minimumSpacing=18;
export const squirrelCount=neighborhoods.length*perNeighborhood;

export function squirrelSpots(world){
  let state=1647;
  const random=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
  const pondAreas=world.areas.filter(([kind])=>kind==='water').map(([,points])=>points);
  const clear=[[0,0],[-1.3,0],[1.3,0],[0,-1.3],[0,1.3]];
  const spots=[];
  function add(x,z,card){
    const [west,north,east,south]=world.bounds;
    if(x<west+5||z<north+5||x>east-5||z>south-5||
        spots.some(spot=>Math.hypot(spot.x-x,spot.z-z)<minimumSpacing)||
        clear.some(([dx,dz])=>world.buildingAt(x+dx,z+dz))||
        pondAreas.some(points=>inRing(x,z,points)))return false;
    spots.push({x,z,card,phase:random()*Math.PI*2});
    return true;
  }
  for(const [i,[cx,cz]] of neighborhoods.entries()){
    const winner=Math.floor(random()*perNeighborhood);
    const candidates=world.trees.filter(([x,z])=>Math.hypot(x-cx,z-cz)<170);
    let count=0;
    if(i===0&&add(5,28,winner===0))count++;
    // Prefer a little clearing beside a mapped tree, away from building footprints.
    while(count<perNeighborhood&&candidates.length){
      const [x,z]=candidates.splice(Math.floor(random()*candidates.length),1)[0];
      const yaw=random()*Math.PI*2;
      if(add(x+Math.sin(yaw)*2.6,z+Math.cos(yaw)*2.6,count===winner))count++;
    }
    for(let attempts=0;count<perNeighborhood&&attempts<500;attempts++){
      const angle=random()*Math.PI*2,radius=12+random()*155;
      if(add(cx+Math.sin(angle)*radius,cz+Math.cos(angle)*radius,count===winner))count++;
    }
  }
  return spots;
}

function ellipsoid(x,y,z,width,height,depth,tilt=0){
  return new T.SphereGeometry(1,8,6).scale(width,height,depth).rotateX(tilt).translate(x,y,z);
}

export function campusSquirrels(scene,world){
  const spots=squirrelSpots(world);
  function model(color,parts,emissive){
    const material=new T.MeshStandardMaterial({color,roughness:1,emissive,emissiveIntensity:.13});
    const mesh=new T.InstancedMesh(mergeGeometries(parts),material,spots.length);
    for(const part of parts)part.dispose();
    mesh.count=0;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  }
  const models=[
    model('#97644c',[
      ellipsoid(0,.26,0,.138,.154,.234),ellipsoid(0,.38,.205,.108,.108,.116),
      ellipsoid(-.075,.465,.18,.040,.085,.038),ellipsoid(.075,.465,.18,.040,.085,.038),
      ellipsoid(0,.34,-.29,.096,.17,.13,.55),ellipsoid(0,.56,-.41,.125,.24,.112,.38),
      ellipsoid(0,.74,-.42,.082,.13,.077,-.27),
    ],'#f8bd86'),
    model('#c8a380',[
      ellipsoid(0,.225,.085,.116,.119,.167),ellipsoid(0,.331,.287,.072,.055,.069),
      ...[-.085,.085].flatMap(x=>[ellipsoid(x,.10,.18,.038,.04,.076),ellipsoid(x,.085,-.105,.057,.044,.106)]),
    ],'#f7d6ae'),
    model('#261e1a',[
      ellipsoid(-.087,.40,.265,.025,.026,.023),ellipsoid(.087,.40,.265,.025,.026,.023),
      ellipsoid(0,.36,.341,.031,.021,.021),
    ],'#442714'),
  ];
  const pose=new T.Object3D();
  let found=0,cards=0;
  function update(now,player,enabled,reducedMotion){
    let visible=0;
    for(const spot of spots){
      if(!enabled||spot.collected||(spot.x-player.x)**2+(spot.z-player.z)**2>70**2)continue;
      const hop=now*1.35+spot.phase;
      const movement=reducedMotion?0:Math.sin(hop);
      spot.px=spot.x+Math.cos(spot.phase)*movement;
      spot.pz=spot.z+Math.sin(spot.phase)*movement;
      pose.position.set(spot.px,world.ground(spot.px,spot.pz)+.15+
        (reducedMotion?0:Math.max(0,Math.sin(hop*3))*.074),spot.pz);
      pose.rotation.y=Math.PI/2-spot.phase+(Math.cos(hop)<0?Math.PI:0);
      pose.scale.setScalar(1.24);
      pose.updateMatrix();
      for(const mesh of models)mesh.setMatrixAt(visible,pose.matrix);
      visible++;
    }
    for(const mesh of models){mesh.count=visible;mesh.instanceMatrix.needsUpdate=true;}
  }
  function nearby(player){
    let closest=null,distance=2.55;
    for(const spot of spots){
      if(spot.collected)continue;
      const d=Math.hypot((spot.px??spot.x)-player.x,(spot.pz??spot.z)-player.z);
      if(d<distance){distance=d;closest=spot;}
    }
    return closest;
  }
  function collect(player){
    const spot=nearby(player);
    if(!spot)return null;
    spot.collected=true;found++;
    if(spot.card)cards++;
    return spot;
  }
  function protect(){
    if(cards===0)return false;
    cards--;
    return true;
  }
  return {update,nearby,collect,protect,spots,get found(){return found;},get cards(){return cards;}};
}
