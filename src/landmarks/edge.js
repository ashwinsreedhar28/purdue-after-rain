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
const balconySlab='#c8c3b8';
const balconyRail='#1d2228';
const balconyGlass='#4b6472';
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

function addBalcony(face,u,yFloor,width,depth=1.26){
  const out0=.04;
  const railH=1.00;
  const dFront=out0+depth-.05;
  // 1) Cantilevered concrete slab
  face.panel(u,yFloor-.095,width,.19,depth,balconySlab,out0+depth*.5);
  // 2) Matte-black top handrail along front
  face.panel(u,yFloor+railH,width+.04,.06,.06,balconyRail,dFront);
  // 3) Tinted architectural glass front balustrade
  face.panel(u,yFloor+railH*.49,width-.10,railH-.14,.045,balconyGlass,dFront-.01);
  // 4) Side return rails
  for(const side of [-1,1]){
    face.panel(u+side*(width*.5-.035),yFloor+railH*.50,.06,railH,depth-.04,balconyRail,out0+depth*.5);
  }
}

function windows(face,kind,phase=0,opts={}){
  const paneCount=Math.max(1,Math.round(face.length/2.9));
  const bay=face.length/paneCount;
  const balconySet=opts.balconyCols?new Set(opts.balconyCols):null;
  const minBalconyFloor=opts.minBalconyFloor??0;
  const balDepth=opts.balconyDepth??1.26;
  const signClearU=opts.signClearU??0;
  for(let i=0;i<paneCount;i++){
    const u=(i+.5)*bay;
    const metal=kind==='pierce'&&(i+phase)%9<7;
    const tall=metal&&(i+phase)%8<5;
    if(metal)face.flat(u,19.75,bay-.025,24.9,(i+phase)%5===3?palePanel:steel,.035);
    const colHasBalcony=balconySet?balconySet.has(i):false;
    for(let floor=0;floor<8;floor++){
      const yFloor=upperStart+floor*floorHeight;
      const clearOfSign=!(floor===0&&signClearU>0&&u<signClearU);
      const hasBalcony=colHasBalcony&&floor>=minBalconyFloor&&clearOfSign;
      const y=hasBalcony?yFloor+1.26:yFloor+1.57;
      const w=hasBalcony?Math.min(bay*.84,2.38):bay*(tall?.79:metal?.67:.61);
      const h=hasBalcony?2.36:(tall?2.59:1.49);
      const lite=(i*19+floor*7+phase)%9===0?warmGlass:glass;
      const suite=((i+floor+phase)%3!==0)?Math.floor((i+(floor&1))*.5):i+50;
      const [wx,wy,wz]=face.point(suite*bay,y,0);
      const rSeed=.06+(Math.abs(Math.sin(wx*12.9898+wy*78.233+wz*37.719+phase*5.17)*43758.5453)%1)*.92;
      face.flat(u,y,w+.12,h+.13,dark,.073);
      face.flat(u,y,w-.02,h-.03,lite,.084,rSeed);
      if(w>1.45)face.flat(u,y,.055,h,dark,.097);
      if(tall&&!hasBalcony)face.flat(u,y+.44,w,.055,dark,.099);
      if(hasBalcony){
        const balW=Math.min(Math.max(w+.82,3.05),face.length-.6);
        addBalcony(face,u,yFloor,balW,balDepth);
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
  // East driveway facade (73.3m, ~25 bays): 5 stacked balcony columns verified on aerial
  windows(facade(model,ne,se,1,0,y),'inset',6,{balconyCols:[2,7,12,17,22],balconyDepth:1.20});
  // North angled facade (~36m, ~12 bays): 3 stacked balcony columns
  windows(facade(model,rearNorth,ne,.38,-.93,y),'end',4,{balconyCols:[2,6,10],balconyDepth:1.24});
  // South W Wood St facade (~33m, ~11 bays): 3 stacked balcony columns above podium/garage
  windows(facade(model,se,rearSouth,0,1,y),'end',2,{balconyCols:[2,5,8],balconyDepth:1.28});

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
    windows(front,'pierce',i*5,{
      balconyCols:i===0?[2,5,8]:[2,5],
      balconyDepth:1.26,
      signClearU:i===0?11.5:0,
    });
    const northReturn=facade(model,a,d,.38,-.93,y);
    // Keep Wing 0 north return clear for the upper CAMPUS EDGE ON PIERCE sign; add courtyard balconies on Wings 1 & 2
    windows(northReturn,'end',i+2,i>0?{balconyCols:[0],minBalconyFloor:1,balconyDepth:1.14}:{});
    const southReturn=facade(model,c,b,0,1,y);
    // Wing 2 south return aligns with W Wood St; Wings 0 & 1 face the recessed Pierce St sky-courtyards
    windows(southReturn,'end',i+3,{
      balconyCols:[0],
      minBalconyFloor:i===2?0:1,
      balconyDepth:i===2?1.24:1.14,
    });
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
