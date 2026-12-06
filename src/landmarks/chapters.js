import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';
import { buildDeltCourt } from './delt-court.js';

const stone='#aa9b80';
const bedding='#85765e';
const slate='#4b5052';
const mortar='#755040';
const panes=['#3c464a','#4c5557','#554b41','#43515a'];
const chapters=[
  {id:860901808,name:'Delta Tau Delta',face:[0,1],brick:'#864e3e',frame:'#ab9e89',
    bays:2.8,eaves:7.8,front:[332.8,71.25,0],sign:['DELTA TAU DELTA','GAMMA LAMBDA CHAPTER','FOUNDED 1907','400 NORTHWESTERN'],
    roofs:[[319.35,339.0,31.15,42.7,4.55,0],[321.55,338.9,42.4,55.1,4.05,1],[323,341.7,54.8,62.15,3.5,0],[327.7,338,59.8,71.45,4.35,0]]},
  {id:671108496,name:'Kappa Sigma',face:[0,1],brick:'#885843',frame:'#baa68e',
    bays:2.83,eaves:8.0,front:[380.7,284.65,0],sign:['ΚΣ','KAPPA SIGMA · CHI CHAPTER','308 NORTH STREET'],
    roofs:[[361.3,384.85,263.5,282.8,4.85,1],[382.75,403.55,268.55,282.65,4.56,1],[375.6,383.25,274.7,285.0,4.05,0],[396.9,403.35,278.4,286.0,3.55,0]]},
  {id:301840867,name:'Alpha Tau Omega',face:[1,0],brick:'#895c48',frame:'#b5a185',
    bays:3.4,eaves:7.1,front:[-476.2,-97.4,Math.PI/2],sign:['ALPHA','TAU','OMEGA','GAMMA OMICRON · 1904'],
    roofs:[[-495.4,-481.3,-125.8,-101.5,5.5,0],[-501.4,-476.0,-102.15,-89.0,5.25,1]]},
];
export const chapterIds=chapters.map(chapter=>chapter.id);
export const chapterFronts=chapters.map(({name,front:[x,z],face:[nx,nz]})=>({name,x,z,nx,nz}));

function face(builder,building,x,z,angle){
  const cos=Math.cos(angle),sin=Math.sin(angle);
  function box(w,h,d,u,y,v,color,finish){
    builder.box(w,h,d,x-building.x+u*cos+v*sin,y,z-building.z-u*sin+v*cos,color,finish,angle);
  }
  function profile(vertices,depth,u,y,v,color,finish){
    const shape=new T.Shape(vertices.map(([x,y])=>new T.Vector2(x,y)));
    const part=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false})
      .translate(u,y,v).rotateY(angle).translate(x-building.x,0,z-building.z);
    builder.add(part,color,finish);
  }
  return {box,profile};
}

function windowBay(wall,x,y,w,h,frame,pane,lit=false){
  wall.box(w+.26,h+.24,.16,x,y,.032,frame,3);
  wall.box(w,h,.048,x,y,.126,lit?'#d9a45c':pane,lit?5:6);
  wall.box(.048,h,.035,x,y,.155,'#b7b098',0);
  wall.box(w,.049,.035,x,y-.13,.155,'#b7b098',0);
  wall.box(w+.32,.116,.25,x,y-h/2-.13,.085,frame,3);
}

function walls(builder,building,style){
  const ring=building.ring;
  const sign=Math.sign(ring.reduce((sum,[x,z],i)=>sum+x*ring[(i+1)%ring.length][1]-z*ring[(i+1)%ring.length][0],0));
  builder.footprint(style.eaves+.24,style.brick,1,-.24);
  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length];
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    if(length<.7)continue;
    const nx=sign*dz/length,nz=-sign*dx/length,x=(ax+bx)/2,z=(az+bz)/2;
    const wall=face(builder,building,x,z,Math.atan2(nx,nz));
    wall.box(length+.018,.42,.13,0,.30,.025,bedding,3);
    wall.box(length+.10,.18,.30,0,style.eaves-.12,.075,'#83796a',2);
    if(length<2.45)continue;
    const bays=Math.max(1,Math.round(length/style.bays));
    for(let slot=0;slot<bays;slot++){
      const u=(slot+.5-bays/2)*length/bays;
      const distance=Math.hypot(x+u*nz-style.front[0],z-u*nx-style.front[1]);
      for(const [floor,y] of [2.30,5.26].entries()){
        if(distance<1.4&&nx*style.face[0]+nz*style.face[1]>.65)continue;
        const width=Math.min(length/bays*.56,style.id===301840867?1.58:1.37);
        const lit=(slot*5+floor*3+i)%5<2;
        windowBay(wall,u,y,width,floor?1.38:1.55,style.frame,panes[(slot*3+floor+i)%panes.length],lit);
      }
      if(length>6&&slot%2===0)wall.box(.62,.41,.15,u,.76,.038,'#584f49');
    }
  }
}

function gabledRoof(builder,building,style,[left,right,north,south,rise,direction]){
  const cx=(left+right)/2,cz=(north+south)/2;
  const across=direction?south-north:right-left;
  const depth=direction?right-left:south-north;
  const angle=direction?Math.PI/2:0;
  const wall=face(builder,building,cx,cz,angle);
  const trim=across/2;
  wall.profile([[-trim,0],[trim,0],[0,rise]],depth,0,style.eaves,-depth/2,style.brick,1);
  const slope=Math.hypot(trim,rise);
  const tilt=Math.atan2(rise,trim);
  for(const sign of [-1,1]){
    const roof=new T.BoxGeometry(slope+.37,.13,depth+.44).rotateZ(-sign*tilt)
      .translate(sign*trim/2,style.eaves+rise/2+.14,0)
      .rotateY(angle).translate(cx-building.x,0,cz-building.z);
    builder.add(roof,slate,2);
  }
  wall.box(.14,.14,depth+.32,0,style.eaves+rise+.19,0,'#4d5252',2);
}

function archedEntry(wall,width,y,depth,pointed=false){
  function opening(scale){
    const radius=width*.5*scale, spring=1.58;
    const points=[[-radius,0],[radius,0]];
    for(let i=0;i<=10;i++){const a=i*Math.PI/10;
      points.push([Math.cos(a)*radius,spring+Math.sin(a)*radius*(pointed?1.34:1)]);
    }
    return points;
  }
  wall.profile(opening(1.18),.16,0,y,depth,stone,3);
  wall.profile(opening(1),.035,0,y+.035,depth+.164,'#362a25');
  wall.box(.052,1.93,.03,0,y+1.01,depth+.205,'#7a6251');
  wall.box(width-.06,.062,.034,0,y+1.69,depth+.207,'#867968',0);
  wall.box(width*.68,.46,.03,0,y+1.96,depth+.195,'#dfb068',5);
  for(const x of [-.12,.12])wall.box(.036,.16,.05,x,y+1.07,depth+.204,'#b3a080',0);
}

function steps(wall,width,height,depth,x=0){
  const count=Math.ceil(height/.17);
  for(let i=0;i<count;i++){
    const h=height*(1-i/count);
    wall.box(width,h,.35,x,h/2,depth+i*.30,'#8f8b80',4);
  }
  const run=count*.30;
  const endZ=depth+run;
  const iron='#2b2f33';
  for(const s of [-1,1]){
    const rx=x+s*(width*.5-.10);
    wall.box(.055,.86,.055,rx,height+.43,depth-.04,iron,0);
    wall.box(.055,.86,.055,rx,.43,endZ-.04,iron,0);
    wall.box(.055,.055,run+.12,rx,height*.5+.82,depth+run*.5,iron,0);
  }
  // Paved brick entry walk + trimmed front boxwood hedges
  wall.box(width*.86,.10,3.2,x,.04,endZ+1.55,'#875645',1);
  for(const s of [-1,1]){
    wall.box(1.55,.78,.86,x+s*(width*.5+1.05),.39,depth+.38,'#395939',0);
    wall.box(1.42,.18,.74,x+s*(width*.5+1.05),.82,depth+.38,'#466a44',0);
  }
}

function porchLanterns(wall,span,y,depth){
  for(const s of [-1,1]){
    wall.box(.15,.07,.15,s*span,y+.16,depth,'#282c30',0);
    wall.box(.13,.05,.13,s*span,y-.14,depth,'#282c30',0);
    wall.box(.11,.22,.11,s*span,y+.01,depth,'#e8b96a',5);
  }
}

function dormer(wall,x,y,depth,w,style){
  wall.box(w,1.72,.90,x,y,depth-.43,style.brick,1);
  wall.profile([[-w/2,0],[w/2,0],[0,.86]],.92,x,y+.87,depth-.89,style.brick,1);
  for(const sign of [-1,1]){
    const run=w/2+.15;
    wall.profile([[0,.86],[sign*run,-.09],[sign*run,.04],[0,1.02]],1.07,x,y+.87,depth-.96,slate,2);
  }
  const front={box:(bw,bh,bd,bx,by,bz,sc,tag)=>wall.box(bw,bh,bd,x+bx,by,depth+bz,sc,tag)};
  windowBay(front,0,y-.07,w*.68,1.11,style.frame,'#414c50',Math.abs(Math.round(x))%2===0);
}

function chimney(builder,b,x,z,h){
  builder.box(.97,h,.88,x-b.x,h/2,z-b.z,'#825441',1);
  builder.box(1.13,.22,1.02,x-b.x,h-.18,z-b.z,'#8c7a65',3);
  builder.box(.80,.065,.74,x-b.x,h+.04,z-b.z,'#514945',2);
}

function delta(builder,b,style,wall){
  archedEntry(wall,1.94,.69,.068);
  porchLanterns(wall,1.42,2.45,.28);
  steps(wall,2.93,.69,.38);
  windowBay(wall,0,5.05,1.75,1.76,stone,'#403f39');
  const attic=face(builder,b,332.8,71.48,0);
  windowBay(attic,0,9.42,1.74,1.04,style.frame,'#444a4a');
  const west=face(builder,b,321.75,49.46,-Math.PI/2);
  dormer(west,-2.45,8.36,.56,2.58,style);
  dormer(west,2.28,8.38,.53,2.54,style);
  for(const [x,z,h] of [[333.52,47.75,13.0],[334.2,34.18,12.5],[337.1,63,12.33]])chimney(builder,b,x,z,h);
}

function kappa(builder,b,style,wall){
  archedEntry(wall,1.64,.66,.205);
  porchLanterns(wall,1.26,2.38,.42);
  steps(wall,3.15,.66,.52);
  wall.box(5.1,.46,1.50,0,.34,.51,'#80503d',1);
  const letters=face(builder,b,374.45,282.85,0);
  const letterColor='#dfd8bd';
  letters.box(.12,1.04,.10,-.77,6.82,.23,letterColor,3);
  letters.profile([[-.74,-.04],[-.28,.52],[-.13,.52],[-.59,-.04],[-.16,-.52],[-.34,-.52]],.10,0,6.82,.17,letterColor,3);
  letters.profile([[.02,.50],[.73,.50],[.73,.35],[.28,.35],[.59,.01],[.25,-.36],[.74,-.36],[.74,-.52],[.01,-.52],[.01,-.39],[.38,.01],[.02,.38]],.10,0,6.82,.17,letterColor,3);
  const side=face(builder,b,399.8,285.75,0);
  side.box(5.53,3.77,.19,0,6.14,.14,'#b7ad94',3);
  side.profile([[-2.75,0],[2.75,0],[0,3.15]],.13,0,style.eaves,.262,'#b2a88e',3);
  for(const x of [-1.88,-.62,.62,1.88])side.box(.105,2.12,.11,x,8.7,.37,'#524737');
  for(const x of [-2.13,0,2.13])dormer(wall,x,8.58,-.15,1.36,style);
  const west=face(builder,b,369.4,282.77,0);
  west.profile([[-2.5,0],[2.5,0],[0,2.96]],1.20,0,style.eaves,-1.06,style.brick,1);
  windowBay(west,0,9.28,1.20,1.31,stone,'#485352');
  chimney(builder,b,370.4,276.8,13.35);
  chimney(builder,b,392.5,277.4,13.2);
}

function alpha(builder,b,style,wall){
  wall.box(4.71,10.2,1.01,0,5.10,.402,style.brick,1);
  wall.box(.27,10.2,.24,-2.27,5.10,1.014,stone,3);
  wall.box(.27,10.2,.24,2.27,5.10,1.014,stone,3);
  wall.box(4.98,.21,1.35,0,10.18,.422,stone,3);
  for(const x of [-1.92,-.61,.61,1.92])wall.box(.73,.61,.92,x,10.52,.48,stone,3);
  archedEntry(wall,2.0,.80,.925,true);
  porchLanterns(wall,1.48,2.55,1.14);
  steps(wall,3.2,.80,1.18);
  const outerTower=face(builder,b,style.front[0]+.92,style.front[1],Math.PI/2);
  windowBay(outerTower,0,5.23,1.82,1.92,stone,'#475155');
  const wing=face(builder,b,-482.5,-114.3,Math.PI/2);
  dormer(wing,0,8.37,1.49,2.37,style);
  dormer(wing,3.41,8.37,1.49,2.37,style);
  const porch=face(builder,b,-476.3,-95.65,Math.PI/2);
  porch.box(10.35,.65,1.60,0,.325,.93,'#855845',1);
  porch.box(10.45,.14,1.69,0,.72,.93,stone,3);
  chimney(builder,b,-491.2,-120.6,13.15);
  chimney(builder,b,-497.7,-93.3,11.87);
}

function canvasSign(style){
  const canvas=document.createElement('canvas');
  const tall=style.id===301840867;
  canvas.width=tall?320:512;canvas.height=tall?416:176;
  const ctx=canvas.getContext('2d');
  const x=canvas.width/2;
  ctx.fillStyle=style.id===671108496?'#a3977e':'#b7a281';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#322c29';ctx.textAlign='center';ctx.textBaseline='middle';
  if(tall){
    ctx.fillStyle=style.brick;ctx.fillRect(0,0,canvas.width,canvas.height);
    style.sign.forEach((line,i)=>{
      ctx.fillStyle='#b7a281';ctx.fillRect(20,18+i*98,280,76);
      ctx.fillStyle='#322c29';ctx.font=i<3?'bold 48px Georgia, serif':'bold 22px system-ui';
      ctx.fillText(line,x,57+i*98,262);
    });
  }else{
    ctx.strokeStyle='#89785e';ctx.lineWidth=4;ctx.strokeRect(7,7,498,162);
    ctx.font='bold 42px Georgia, serif';ctx.fillText(style.sign[0],x,47,460);
    ctx.font='bold 21px system-ui';
    style.sign.slice(1).forEach((line,i)=>ctx.fillText(line,x,89+i*26,455));
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshLambertMaterial({map});
}

function addMonument(builder,world,b,style){
  const [fx,fz,angle]=style.front;
  const dx=Math.sin(angle),dz=Math.cos(angle),offset=style.id===860901808?7.75:5.6;
  const side=style.id===301840867?3.0:3.75;
  const x=fx+dx*offset+dz*side,z=fz+dz*offset-dx*side;
  const base=world.ground(x,z)-b.y+.27;
  const sign=face(builder,b,x,z,angle);
  let width=2.12,height=.71,center=.63,surface=.119;
  if(style.id===301840867){
    sign.box(1.50,1.72,.54,0,base+.86,0,style.brick,1);
    sign.box(1.64,.12,.64,0,base+1.74,0,stone,3);
    width=1.27;height=1.42;center=.88;surface=.274;
  }else if(style.id===671108496){
    sign.profile([[-1.45,0],[1.48,0],[1.36,.87],[1.13,1.12],[-.90,1.17],[-1.29,.98]],.55,0,base,-.23,'#958a74',3);
    width=2.33;height=.82;center=.57;surface=.324;
  }else{
    for(const along of [-1.18,1.18]){
      sign.box(.32,1.13,.50,along,base+.56,0,style.brick,1);
      sign.box(.43,.12,.60,along,base+1.15,0,stone,3);
    }
    sign.box(2.30,.18,.53,0,base+.08,0,mortar,1);
    sign.box(2.17,.74,.23,0,base+.63,0,stone,3);
  }
  const board=new T.Mesh(new T.PlaneGeometry(width,height),canvasSign(style));
  board.position.set(x-b.x+dx*surface,base+center,z-b.z+dz*surface);board.rotation.y=angle;
  board.name=style.name+' chapter sign';
  return board;
}

export function buildChapters(scene,world,material){
  const details=[delta,kappa,alpha];
  for(let index=0;index<chapters.length;index++){
    const style=chapters[index],building=world.buildings.find(({id})=>id===style.id);
    if(!building)continue;
    const builder=landmarkBuilder(scene,building,material);
    walls(builder,building,style);
    for(const roof of style.roofs)gabledRoof(builder,building,style,roof);
    details[index](builder,building,style,face(builder,building,...style.front));
    const monument=addMonument(builder,world,building,style);
    builder.finish(style.name).add(monument);
  }
  const updateDeltCourt=buildDeltCourt(scene,world,material);
  return function updateChapters(camera,tier=1){
    updateDeltCourt?.(camera,tier);
  };
}
