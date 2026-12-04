import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {landmarkMaterial} from '../facades.js';

export const EDGE_ID=886359911;
export const EDGE_HEIGHT=32.4;

const brick='#8b5348';
const shadowBrick='#76473e';
const palePanel='#b7b2a5';
const steel='#797c7c';
const dark='#303a43';
const glass='#5a737d';
const warmGlass='#d9a054';
const upperStart=7.25;
const floorHeight=3.08;
const roof='#565c5d';

function batch(evening){
  const parts=[];
  function add(geometry,tint,roomSeed=0){
    const mesh=geometry.index?geometry.toNonIndexed():geometry;
    if(mesh!==geometry)geometry.dispose();
    mesh.deleteAttribute('uv');
    const count=mesh.attributes.position.count;
    const color=new T.Color(tint);
    const array=new Float32Array(count*3);
    for(let i=0;i<array.length;i+=3)color.toArray(array,i);
    mesh.setAttribute('color',new T.BufferAttribute(array,3));
    mesh.setAttribute('roomSeed',new T.BufferAttribute(new Float32Array(count).fill(roomSeed),1));
    parts.push(mesh);
  }
  function box(x,y,z,w,h,d,color,angle=0,roomSeed=0){
    add(new T.BoxGeometry(w,h,d).rotateY(angle).translate(x,y,z),color,roomSeed);
  }
  function plane(x,y,z,w,h,color,angle,roomSeed=0){
    add(new T.PlaneGeometry(w,h).rotateY(angle).translate(x,y,z),color,roomSeed);
  }
  function block(ring,y,height,color){
    const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(x,-z)));
    add(new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false})
      .rotateX(-Math.PI/2).translate(0,y,0),color,0);
  }
  function finish(scene){
    const geometry=mergeGeometries(parts);
    const mesh=new T.Mesh(geometry,landmarkMaterial(evening,{perPane:true}));
    mesh.name='Campus Edge on Pierce';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.matrixAutoUpdate=false;
    mesh.updateMatrix();
    scene.add(mesh);
    parts.forEach(g=>g.dispose());
  }
  return {add,box,plane,block,finish};
}

function facade(model,a,b,outX,outZ,base){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const angle=Math.atan2(outX,outZ);
  function point(u,y,offset){
    return [a[0]+dx*u/length+outX*offset,base+y,a[1]+dz*u/length+outZ*offset];
  }
  return {
    length,angle,point,
    flat(u,y,w,h,color,offset=.05,roomSeed=0){
      model.plane(...point(u,y,offset),w,h,color,angle,roomSeed);
    },
    panel(u,y,w,h,d,color,offset=.05,roomSeed=0){
      model.box(...point(u,y,offset),w,h,d,color,angle,roomSeed);
    }
  };
}

function windows(face,kind,phase=0){
  const paneCount=Math.max(1,Math.round(face.length/2.9));
  const bay=face.length/paneCount;
  for(let i=0;i<paneCount;i++){
    const u=(i+.5)*bay;
    const metal=kind==='pierce'&&(i+phase)%9<7;
    const tall=metal&&(i+phase)%8<5;
    if(metal)face.flat(u,19.75,bay-.025,24.9,(i+phase)%5===3?palePanel:steel,.035);
    for(let floor=0;floor<8;floor++){
      const y=upperStart+1.57+floor*floorHeight;
      const w=bay*(tall?.79:metal?.67:.61),h=tall?2.59:1.49;
      const lite=(i*19+floor*7+phase)%9===0?warmGlass:glass;
      const suite=((i+floor+phase)%3!==0)?Math.floor((i+(floor&1))*.5):i+50;
      const [wx,wy,wz]=face.point(suite*bay,y,0);
      const rSeed=.06+(Math.abs(Math.sin(wx*12.9898+wy*78.233+wz*37.719+phase*5.17)*43758.5453)%1)*.92;
      face.flat(u,y,w+.12,h+.13,dark,.073);
      face.flat(u,y,w-.02,h-.03,lite,.084,rSeed);
      if(w>1.45)face.flat(u,y,.055,h,dark,.097);
      if(tall)face.flat(u,y+.44,w,.055,dark,.099);
      if(kind==='end'&&(i+phase)%5===1&&floor>0){
        face.panel(u,y-.79,w+.63,.15,1.55,dark,.73);
        face.panel(u,y-.28,w+.63,.08,.08,dark,1.46);
        for(const side of [-1,1]){
          face.panel(u+side*(w+.54)/2,y-.48,.065,.59,.07,dark,1.46);
          face.panel(u+side*(w+.54)/2,y-.27,.063,.08,1.47,dark,.74);
        }
      }
    }
  }
  face.flat(face.length/2,EDGE_HEIGHT-.55,face.length,.24,roof,.10);
}

function podium(face){
  const columns=Math.round(face.length/3.55);
  const spacing=face.length/columns;
  for(let i=0;i<columns;i++){
    const x=(i+.5)*spacing;
    const isDoor=i<2;
    face.flat(x,1.91,spacing*.94,3.18,dark);
    const gSeed=-(.10+(Math.abs(Math.sin(i*37.13+1.7)*43758.5453)%1)*.85);
    face.flat(x,1.91,spacing*.84,2.99,isDoor||i%3===1?warmGlass:'#5e747c',.065,gSeed);
    face.flat(x,1.91,.085,3.03,dark,.10);
    face.flat(x,2.58,spacing*.84,.083,dark,.10);
    face.flat(x,4.47,spacing*.81,1.65,dark,.075);
    face.flat(x,4.47,spacing*.74,1.49,glass,.088,gSeed*.85);
    face.flat(x,4.47,.07,1.53,dark,.105);
    if(i%2===0)face.panel(x-spacing*.47,2.94,.24,5.37,.26,shadowBrick,.14);
  }
}

function lettering(scene,front,upper){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=210;
  const ctx=canvas.getContext('2d');
  const swatches=['#eeb34d','#c7d2d4','#d8d1bd','#f1ead4'];
  swatches.forEach((color,i)=>{
    ctx.fillStyle=color;
    ctx.fillRect(18+(i%2)*68,25+Math.floor(i/2)*68,60,60);
  });
  ctx.font='800 94px sans-serif';
  ctx.fillStyle='#eeb34d';
  ctx.fillText('CAMPUS',175,105);
  ctx.fillStyle='#e4e3d9';
  ctx.font='600 91px sans-serif';
  ctx.fillText('EDGE',625,105);
  ctx.font='700 57px sans-serif';
  ctx.fillText('ON PIERCE',179,179);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  function mount(side,u,y,w,h,offset,name){
    const decal=new T.Mesh(new T.PlaneGeometry(w,h),
      new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.25}));
    decal.position.set(...side.point(u,y,offset));
    decal.rotation.y=side.angle;
    decal.name=name;
    scene.add(decal);
  }
  mount(front,6.2,6.95,8.7,1.28,.24,'Campus Edge on Pierce entrance sign');
  mount(upper,upper.length*.52,EDGE_HEIGHT-1.32,Math.min(7.4,upper.length-.30),1.04,.23,'Campus Edge on Pierce upper sign');
}

export function buildEdge(scene,world){
  const building=world.buildings.find(record=>record.id===EDGE_ID);
  if(!building)return;
  const {ring,y}=building;
  const [nw,ne,se,sw]=ring;
  if(ring.length!==4)return;
  const model=batch(world.evening);
  const north=nw[1],south=sw[1],length=south-north;
  const ground=Math.min(y,...ring.map(([x,z])=>world.ground(x,z)))-.36;
  const west=z=>nw[0]+(sw[0]-nw[0])*(z-north)/length;
  const cantilever=4.7;
  const rearNorth=[nw[0]+cantilever,nw[1]+1.93];
  const rearSouth=[sw[0]+cantilever,sw[1]-.05];
  const core=[rearNorth,ne,se,rearSouth];
  const coreX=z=>rearNorth[0]+(rearSouth[0]-rearNorth[0])*(z-rearNorth[1])/(rearSouth[1]-rearNorth[1]);
  model.block(core,ground,y+upperStart-ground,'#545a5d');
  model.block(core,y+upperStart,EDGE_HEIGHT-upperStart-.19,shadowBrick);
  model.block(core,y+EDGE_HEIGHT-.19,.19,roof);

  const street=facade(model,rearNorth,rearSouth,-1,0,y);
  podium(street);
  windows(street,'inset',3);
  windows(facade(model,ne,se,1,0,y),'inset',6);
  windows(facade(model,rearNorth,ne,.38,-.93,y),'end',4);
  windows(facade(model,se,rearSouth,0,1,y),'end',2);

  // The recesses between the three upper wings are visible from Pierce Street.
  const wings=[[0,.32],[.40,.66],[.74,1]];
  for(let i=0;i<wings.length;i++){
    const [start,end]=wings[i];
    const z0=north+length*start,z1=north+length*end;
    const a=[west(z0),z0],b=[west(z1),z1];
    const innerStart=z0+(i===0?1.93:0);
    const c=[coreX(z1),z1],d=[coreX(innerStart),innerStart];
    const wing=[a,d,c,b];
    model.block(wing,y+6.14,EDGE_HEIGHT-6.14-.19,brick);
    model.block(wing,y+EDGE_HEIGHT-.19,.19,roof);
    const front=facade(model,a,b,-1,0,y);
    front.flat(front.length/2,6.8,front.length,1.32,brick,.115);
    windows(front,'pierce',i*5);
    const northReturn=facade(model,a,d,.38,-.93,y);
    windows(northReturn,'end',i+2);
    windows(facade(model,c,b,0,1,y),'end',i+3);
    if(i===0){
      northReturn.flat(northReturn.length/2,EDGE_HEIGHT-1.31,northReturn.length-.17,1.26,'#a7a6a0',.18);
      lettering(scene,front,northReturn);
    }
    const support=front.point(i===0?2.1:1.5,0,-.8);
    const supportGround=world.ground(support[0],support[2]);
    const supportTop=y+6.25;
    const supportHeight=supportTop-supportGround;
    model.add(new T.CylinderGeometry(.32,.36,supportHeight,8)
      .translate(support[0],supportGround+supportHeight/2,support[2]),dark);
    model.box(support[0],supportGround+1.36,support[2],.97,2.68,.96,brick);
  }
  const entry=street.point(6.4,3.16,1.1);
  model.box(...entry,8.6,.25,2.2,dark,street.angle);
  for(let i=0;i<4;i++){
    const planter=street.point(10.5+i*7,0,2.5);
    const ground=world.ground(planter[0],planter[2]);
    model.box(planter[0],ground+.23,planter[2],3.05,.42,.93,'#9a9690',street.angle);
    model.box(planter[0],ground+.45,planter[2],2.8,.09,.74,'#5a6954',street.angle);
  }
  model.finish(scene);
}
