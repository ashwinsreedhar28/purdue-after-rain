import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

const x=108.8, z=530, floor=-35;
const colors={
  plaster:'#d1c7b6', ceiling:'#c6c2b4', oak:'#6a4932', edge:'#9e7149', dark:'#392b23',
  navy:'#354858', leather:'#654839', blue:'#7c9295', rug:'#69514a', brass:'#c09d60',
  window:'#89a0a9', frame:'#c0b298', light:'#f8db9a', black:'#292e30',
};

function graphics(model){
  const art=document.createElement('canvas');
  art.width=1024;art.height=512;
  const c=art.getContext('2d');
  const pieces=[];
  function panel(col,row,x,y,z,w,h,angle,draw){
    c.save();c.translate(col*256,row*256);draw(c);c.restore();
    const g=new T.PlaneGeometry(w,h);
    const uv=g.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+col)/4,(uv.getY(i)+1-row)/2);
    g.rotateY(angle).translate(x,y,z);pieces.push(g);
  }
  function inscription(ctx,background,heading,subtitle){
    ctx.fillStyle=background;ctx.fillRect(0,0,256,256);
    ctx.strokeStyle='#b6a07c';ctx.lineWidth=2;ctx.strokeRect(12,12,232,232);
    ctx.fillStyle='#e2c893';ctx.textAlign='center';
    ctx.font='bold 26px Georgia';ctx.fillText(heading,128,114,220);
    ctx.font='14px system-ui';ctx.fillText(subtitle,128,149,220);
  }
  panel(0,0,0,2.56,-6.52,1.65,.42,0,ctx=>inscription(ctx,'#303c44','STATE STREET','PHI DELTA THETA'));
  panel(1,0,-2.75,2.64,7.89,2.55,.48,Math.PI,ctx=>inscription(ctx,'#354452','NEIL A. ARMSTRONG','LIBRARY & EXHIBIT'));
  panel(2,0,-4.98,1.91,7.88,1.06,1.25,Math.PI,ctx=>{
    ctx.fillStyle='#1d2c3f';ctx.fillRect(0,0,256,256);
    ctx.fillStyle='#e1d5b0';ctx.beginPath();ctx.arc(132,95,61,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#607184';ctx.fillRect(80,78,104,38);
    ctx.fillStyle='#e1d5b0';ctx.beginPath();ctx.moveTo(60,219);ctx.lineTo(205,219);ctx.lineTo(178,147);ctx.lineTo(86,147);ctx.fill();
    ctx.fillStyle='#8a633e';ctx.fillRect(110,157,42,29);
    for(let i=0;i<19;i++)ctx.fillRect((i*73)%251,(i*47)%224,2,2);
  });
  panel(3,0,-.62,1.86,7.88,.92,.99,Math.PI,ctx=>{
    ctx.fillStyle='#b7a77e';ctx.fillRect(0,0,256,256);
    ctx.strokeStyle='#9c8b61';ctx.strokeRect(13,13,230,230);
    for(let row=0;row<7;row++)for(let col=0;col<8;col++){
      const x=26+col*29,y=29+row*32;
      ctx.fillStyle=(row+col)%3?'#807459':'#625a46';ctx.fillRect(x,y,19,21);
      ctx.fillStyle='#c5af7d';ctx.beginPath();ctx.arc(x+9,y+8,4,0,Math.PI*2);ctx.fill();
    }
  });
  panel(0,1,7.40,2.08,6.13,1.72,.69,-Math.PI/2,ctx=>inscription(ctx,'#4b392a','INDIANA THETA','PHI DELTA THETA · PURDUE'));
  panel(1,1,-3.62,1.86,7.88,1.29,1.0,Math.PI,ctx=>{
    ctx.fillStyle='#c1a36f';ctx.fillRect(0,0,256,256);
    ctx.fillStyle='#23364a';ctx.fillRect(16,20,224,214);
    ctx.fillStyle='#dfc691';ctx.textAlign='center';
    ctx.font='bold 35px Georgia';ctx.fillText('PURDUE',128,91);
    ctx.font='bold 43px Georgia';ctx.fillText('Φ Δ Θ',128,153);
    ctx.font='15px system-ui';ctx.fillText('INDIANA THETA',128,192);
  });
  const atlas=new T.CanvasTexture(art);
  atlas.colorSpace=T.SRGBColorSpace;
  atlas.anisotropy=4;
  const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshBasicMaterial({map:atlas,color:'#f2e0bd'}));
  for(const g of pieces)g.dispose();
  model.add(mesh);
}

export function buildPhiInterior(scene, material){
  const finish=material.clone();
  finish.emissive.set('#433325');
  finish.emissiveIntensity=.33;
  const builder=landmarkBuilder(scene,{x,y:floor,z},finish);
  const {box,add}=builder;
  const solids=[];
  const slab=(w,h,d,x,y,z,color,kind=0)=>box(w,h,d,x,y,z,colors[color],kind);
  function obstacle(w,h,d,x,y,z,color,kind=0){
    slab(w,h,d,x,y,z,color,kind);
    solids.push([x-w/2,x+w/2,z-d/2,z+d/2]);
  }

  slab(15.4,.20,15.1,0,-.10,.64,'oak');
  slab(15.4,.25,15.1,0,3.725,.64,'ceiling');
  for(let row=0;row<37;row++){
    const pz=-6.72+row*.405;
    for(let col=0;col<5;col++){
      const variation=(row*11+col*7)%9;
      box(3.015,.018,.389,-6.04+col*3.02,.003,pz,
        ['#8e6244','#936648','#855b40','#996c49','#8a624a','#956b51','#8b6247','#8e674c','#9a6e51'][variation]);
    }
  }

  // Main rooms share an open corridor. The joins leave usable door openings.
  function horizontal(w,x,z,partition=false){
    slab(w,3.64,.21,x,1.81,z,'plaster');
    const trimWidth=partition?w+.035:w-.34;
    slab(trimWidth,.116,.26,x,.066,z,'dark');
    slab(trimWidth,.88,.24,x,.578,z,'oak');
    slab(trimWidth,.115,.30,x,1.018,z,'edge');
    slab(trimWidth,.13,.29,x,3.457,z,'frame');
    for(let px=x-w/2+.43;px<x+w/2-.3;px+=.79){
      slab(.53,.55,.03,px,.56,z+.136,'edge');
      slab(.53,.55,.03,px,.56,z-.136,'edge');
    }
  }
  function vertical(d,x,z){
    slab(.22,3.64,d,x,1.81,z,'plaster');
    slab(.27,.116,d,x,.071,z,'dark');
    slab(.25,.88,d,x,.58,z,'oak');
    slab(.29,.115,d,x,1.02,z,'edge');
    slab(.30,.13,d,x,3.46,z,'frame');
    for(let pz=z-d/2+.43;pz<z+d/2-.3;pz+=.79){
      slab(.03,.55,.53,x+.144,.56,pz,'edge');
      slab(.03,.55,.53,x-.144,.56,pz,'edge');
    }
  }
  horizontal(15.4,0,-6.75);
  horizontal(15.4,0,8.06);
  vertical(14.8,-7.58,.66);
  vertical(14.8,7.58,.66);
  for(const [width,cx,cz] of [[4.12,-5.52,-2.2],[4.12,5.52,-2.2],[3.65,-5.75,3.52],[3.65,5.75,3.52]]){
    horizontal(width,cx,cz,true);
    solids.push([cx-width/2,cx+width/2,cz-.15,cz+.15]);
  }
  // The glazed front door reads as an exit next to the sidelights.
  slab(2.40,2.47,.16,0,1.23,-6.56,'dark');
  slab(1.84,2.26,.085,0,1.13,-6.44,'oak');
  slab(1.62,1.01,.028,0,1.61,-6.39,'window');
  slab(.045,1.01,.035,0,1.61,-6.369,'frame');
  slab(1.63,.04,.035,0,1.61,-6.368,'frame');
  slab(.15,.08,.06,.63,1.11,-6.35,'brass');
  for(const dx of [-1.21,1.21])slab(.34,1.74,.08,dx,1.36,-6.53,'window');
  slab(2.55,.025,1.37,0,.019,-5.55,'navy');

  function windowOnSide(side,pz){
    const px=side*7.42;
    slab(.12,1.86,1.38,px,2.25,pz,'frame');
    slab(.13,1.61,1.21,px-side*.026,2.25,pz,'window');
    slab(.17,.06,1.23,px-side*.031,2.26,pz,'frame');
    slab(.17,1.65,.058,px-side*.031,2.25,pz,'frame');
    slab(.35,.09,1.50,px-side*.12,1.34,pz,'edge');
    slab(.17,1.70,.16,px-side*.055,2.25,pz-.63,'navy');
    slab(.17,1.70,.16,px-side*.055,2.25,pz+.63,'navy');
  }
  for(const side of [-1,1])for(const pz of [-4.28,-.48,2.01])windowOnSide(side,pz);

  function rug(w,d,x,z){
    slab(w,.019,d,x,.020,z,'rug');
    for(const offset of [-1,1]){
      slab(w-.18,.007,.04,x,.033,z+offset*(d/2-.14),'brass');
      slab(.04,.007,d-.26,x+offset*(w/2-.13),.033,z,'brass');
    }
  }
  rug(4.7,4.38,-4.52,.61);
  rug(2,8.1,0,1.22);

  obstacle(.91,.48,2.64,-6.39,.26,.56,'leather');
  slab(.29,.58,2.68,-6.72,.64,.56,'leather');
  for(const dz of [-.91,0,.91]){
    slab(.62,.19,.81,-6.28,.55,.56+dz,'edge');
    slab(.23,.45,.83,-6.54,.75,.56+dz,'leather');
  }
  for(const dz of [-1.31,1.31])slab(.90,.42,.22,-6.40,.56,.56+dz,'leather');
  obstacle(1.06,.45,1.72,-4.50,.228,.29,'dark');
  slab(1.12,.083,1.82,-4.50,.488,.29,'edge');
  slab(.28,.04,.38,-4.52,.54,.45,'navy');
  for(const [cx,cz] of [[-3.00,1.60],[-3.12,-.86]]){
    obstacle(.88,.48,.85,cx,.26,cz,'leather');
    slab(.15,.48,.87,cx+.39,.62,cz,'leather');
    for(const dz of [-.36,.36])slab(.64,.29,.13,cx,.60,cz+dz,'oak');
  }

  function diningTable(cx,cz){
    obstacle(1.25,.078,2.73,cx,.77,cz,'edge');
    for(const dx of [-.43,.43])for(const dz of [-1.11,1.11]){
      slab(.12,.74,.12,cx+dx,.37,cz+dz,'dark');
    }
    for(const dx of [-.89,.89])for(const dz of [-.86,0,.86]){
      obstacle(.52,.10,.51,cx+dx,.46,cz+dz,'oak');
      slab(.065,.58,.49,cx+dx+Math.sign(dx)*.22,.73,cz+dz,'edge');
      for(const a of [-.19,.19])for(const b of [-.19,.19]){
        slab(.057,.46,.057,cx+dx+a,.23,cz+dz+b,'dark');
      }
    }
    for(const dz of [-.87,0,.87])for(const dx of [-.34,.34]){
      add(new T.CylinderGeometry(.15,.15,.018,12).translate(cx+dx,.822,cz+dz),'#cabda2');
    }
  }
  diningTable(4.85,-.15);
  diningTable(4.85,5.25);
  obstacle(.54,.91,2.75,7.12,.46,4.71,'oak');
  slab(.63,.085,2.90,7.12,.94,4.71,'edge');

  // Oak display case and framed gallery are based on the chapter’s published library photo.
  obstacle(4.04,.14,.78,-2.89,.79,7.36,'edge');
  for(const cx of [-4.79,-.99])for(const cz of [7.03,7.68]){
    slab(.105,1.19,.103,cx,.595,cz,'oak');
  }
  for(const dz of [-.368,.368])slab(4.04,.058,.075,-2.89,1.19,7.36+dz,'edge');
  for(const dx of [-1.987,1.987])slab(.073,.058,.70,-2.89+dx,1.19,7.36,'edge');
  for(let i=0;i<5;i++){
    box(.37,.035,.30,-4.48+i*.56,.887,7.33,['#a38c65','#c0ac89','#94734c','#544b39','#a39270'][i]);
    slab(.31,.018,.24,-4.47+i*.56,.914,7.36,'frame');
  }
  for(const [px,py,w,h] of [[-4.98,1.91,1.11,1.30],[-3.62,1.86,1.34,1.05],[-.62,1.86,.97,1.04]]){
    slab(w,h,.074,px,py,7.931,'dark');
  }
  obstacle(.38,1.91,2.42,-7.22,.95,6.17,'oak');
  for(let row=0;row<3;row++){
    slab(.43,.055,2.24,-7.16,.42+row*.47,6.17,'edge');
    for(let i=0;i<13;i++){
      box(.26,.19+(i*7%5)*.029,.09+(i%3)*.029,-7.09,.56+row*.47,5.18+i*.153,
        ['#534b38','#766451','#958260','#35495a','#7b4939'][i%5]);
    }
  }

  const bulbs=[];
  for(const [px,pz] of [[0,-4.48],[-4.50,.22],[4.77,-.20],[-2.80,5.65],[4.76,5.18]]){
    slab(.09,.34,.09,px,3.41,pz,'brass');
    slab(.74,.065,.74,px,3.22,pz,'oak');
    add(new T.CylinderGeometry(.29,.41,.21,10).translate(px,3.11,pz),colors.light);
    const bulb=new T.PointLight('#ffdbac',10.5,8.5,2);
    bulb.position.set(px,2.91,pz);
    bulbs.push(bulb);
  }
  const model=builder.finish('Phi Delta Theta common rooms');
  model.children[0].castShadow=false;
  model.children[0].receiveShadow=false;
  for(const bulb of bulbs)model.add(bulb);
  graphics(model);
  const panes=[
    new T.PlaneGeometry(3.83,.33).rotateY(Math.PI).translate(-2.89,1.007,6.974),
    new T.PlaneGeometry(3.83,.65).rotateX(-Math.PI/2).translate(-2.89,1.195,7.36),
  ];
  const glass=new T.Mesh(mergeGeometries(panes),new T.MeshStandardMaterial({
    color:'#9fbabf',roughness:.34,transparent:true,opacity:.26,depthWrite:false,
  }));
  glass.name='Armstrong exhibit glazing';
  model.add(glass);
  for(const pane of panes)pane.dispose();
  model.visible=false;
  function blocked(px,pz){
    const u=px-x,v=pz-z,radius=.22;
    if(Math.abs(u)>7.23||v<-6.28||v>7.70)return true;
    return solids.some(([left,right,north,south])=>
      u>left-radius&&u<right+radius&&v>north-radius&&v<south+radius);
  }
  return {floor,spawn:[x,z-4.2],exit:[x,z-5.8],lookAt:[x,z+2],blocked,model};
}
