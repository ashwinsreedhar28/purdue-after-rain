import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

export const academicIds=[117146497,117146493];
export const academicHeights={117146497:17.25,117146493:12.6};
const mortar='#a49a88', limestone='#b7ae99', brick='#87574a', glass='#344d59', mullion='#737c7d';

function front(m,x,z,angle){
  function box(w,h,d,px,y,pz,color,finish=0){
    m.box(w,h,d,x+px*Math.cos(angle)+pz*Math.sin(angle),y,z-px*Math.sin(angle)+pz*Math.cos(angle),color,finish,angle);
  }
  function bush(rx,ry,rz,px,y,pz,color,rot=0){
    const g=new T.IcosahedronGeometry(1,0);
    g.scale(rx,ry,rz);
    g.rotateY(rot+angle);
    g.translate(x+px*Math.cos(angle)+pz*Math.sin(angle),y,z-px*Math.sin(angle)+pz*Math.cos(angle));
    m.add(g,color,0);
  }
  function shape(points,depth,px,y,pz,color,finish=0){
    const profile=new T.Shape(points.map(([u,v])=>new T.Vector2(u,v)));
    m.add(new T.ExtrudeGeometry(profile,{depth,bevelEnabled:false})
      .translate(px,y,pz).rotateY(angle).translate(x,0,z),color,finish);
  }
  function column(radius,height,px,y,pz,color,finish=3){
    m.add(new T.CylinderGeometry(radius*.85,radius,height,10).translate(px,y,pz)
      .rotateY(angle).translate(x,0,z),color,finish);
  }
  function toLocal(px,y,pz){
    return [x+px*Math.cos(angle)+pz*Math.sin(angle),y,z-px*Math.sin(angle)+pz*Math.cos(angle),angle];
  }
  function label(text,width,height,px,y,pz,color='#564a3a'){
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=128;
    const ctx=canvas.getContext('2d');
    ctx.font='600 75px Georgia';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.fillText(text,512,66,986);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const face=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    face.position.set(x+px*Math.cos(angle)+pz*Math.sin(angle),y,z-px*Math.sin(angle)+pz*Math.cos(angle));
    face.rotation.y=angle;
    m.model.add(face);
  }
  return {box,bush,shape,column,label,toLocal};
}

function frontage(m,b,visit){
  const ring=b.ring;
  const winding=ring.reduce((area,[x,z],i)=>area+x*ring[(i+1)%ring.length][1]-z*ring[(i+1)%ring.length][0],0);
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[ex,ez]=ring[(i+1)%ring.length];
    const dx=ex-x,dz=ez-z, span=Math.hypot(dx,dz);
    if(span<2.2)continue;
    const angle=Math.atan2(dz,-dx)+(winding<0?Math.PI:0);
    visit(front(m,(x+ex)/2-b.x,(z+ez)/2-b.z,angle),span,i);
  }
}

function stairs(m,width,pitch,steps,x=0){
  for(let i=0;i<steps;i++)m.box(width,(steps-i)*.17,1.1+i*pitch,x,(steps-i)*.085,.48+i*pitch/2,'#8e8a81',4);
}

function stoneWindow(m,x,y,w,h,paneColor='#3d494e',paneFinish=0){
  m.box(w+.22,h+.21,.085,x,y,.065,mortar,3);
  m.box(w,h,.055,x,y,.124,paneColor,paneFinish);
  m.box(.08,h,.034,x,y,.168,'#a29d8b');
  m.box(w,.07,.035,x,y+.23,.168,'#918d80');
  m.box(w+.37,.14,.19,x,y-h/2-.09,.10,limestone,3);
}

function hovde(m,b){
  m.footprint(13.4,brick,1,-.18);
  m.footprint(.12,'#5c5550',2,13.40);
  frontage(m,b,(wall,span)=>{
    wall.box(span+.08,1.34,.15,0,.62,.025,mortar,3);
    wall.box(span+.12,.42,.36,0,12.86,.12,limestone,3);
    wall.box(span+.08,.30,.25,0,13.28,.065,mortar,3);
    const bays=Math.floor(span/3.15);
    for(let i=0;i<bays;i++)for(const y of [2.85,6.25,9.7]){
      stoneWindow(wall,(i+.5-bays/2)*3.13,y,1.28,2.03);
    }
  });
  const entry=front(m,-42.1-b.x,36.2-b.z,2.24);
  entry.box(13.5,10.7,1.0,0,5.5,-.54,limestone,3);
  stairs(entry,14.2,.50,7);
  entry.box(13.7,.38,3.3,0,1.23,1.22,limestone,3);
  entry.box(14.2,1.02,3.7,0,10.68,1.20,limestone,3);
  entry.shape([[-6.95,0],[6.95,0],[0,3.11]],3.84,0,11.18,-.72,'#9b917c',3);
  entry.shape([[-7.21,0],[7.21,0],[0,3.35],[0,3.11]],.25,0,11.18,3.12,limestone,3);
  for(let i=0;i<6;i++){
    const x=(i-2.5)*2.05;
    entry.column(.43,8.4,x,5.74,2.16,limestone);
    entry.box(1,.22,1,x,1.52,2.16,mortar,3);
    entry.box(1.02,.29,1,x,9.96,2.16,limestone,3);
  }
  for(const x of [-3.2,0,3.2])entry.box(1.6,3.06,.15,x,2.8,.042,'#302a24');
}

function elliott(m,b){
  m.footprint(15.3,'#805045',1,-.25);
  m.footprint(.15,'#625654',2,15.27);
  frontage(m,b,(wall,span)=>{
    wall.box(span+.06,1.57,.15,0,.84,.025,'#8f8577',3);
    wall.box(span+.12,.34,.26,0,14.91,.10,mortar,3);
    wall.box(span+.14,.20,.31,0,15.31,.12,'#795d4f',2);
    const bays=Math.max(1,Math.ceil(span/5.8));
    for(let i=0;i<bays;i++){
      const x=(i+.5-bays/2)*span/bays;
      wall.box(.31,11.2,.26,x,8.61,.145,'#8d5e50',1);
      if(span>6)stoneWindow(wall,x+1,2.71,1.24,1.1);
    }
  });
  const entry=front(m,-61.7-b.x,70-b.z,1.05);
  entry.box(13,18.2,3.5,0,9.02,-1.15,'#86574a',1);
  entry.box(7.6,13.1,.54,0,8.0,.68,limestone,3);
  entry.shape([[-3,0],[3,0],[3,4],[2.6,5.3],[1.6,6.24],[0,6.65],[-1.6,6.24],[-2.6,5.3],[-3,4]],.08,0,1.67,.97,'#445258');
  for(const x of [-1.9,-.96,0,.96,1.9])entry.box(.075,6,.03,x,4.68,1.07,mortar);
  for(const y of [3.5,5.5,7.1])entry.box(5.8,.09,.035,0,y,1.11,mortar);
  entry.box(8,.36,.75,0,14.65,.72,mortar,3);
  stairs(entry,8.25,.47,6);
}

function curtain(wall,span,h,base,frame=mullion){
  wall.box(span,h,.13,0,base+h/2,.05,glass);
  const bays=Math.max(1,Math.ceil(span/2.2));
  for(let i=0;i<=bays;i++){
    const x=(i/bays-.5)*span;
    wall.box(.10,h+.13,.16,x,base+h/2,.115,frame);
    if(i<bays&&i%3===0)wall.box(span/bays-.14,h-.37,.08,x+span/bays*.5,base+h/2,.13,'#43616b');
  }
  for(let y=base;y<=base+h+.04;y+=2.6)wall.box(span,.09,.14,0,y,.14,frame);
}

function armstrong(m,b){
  m.footprint(14.5,'#87554a',1,-.25);
  m.footprint(.14,'#545a59',2,14.50);
  frontage(m,b,(wall,span)=>{
    if(span<7)return;
    wall.box(span+.10,.83,.24,0,.46,.08,'#9b9385',3);
    curtain(wall,span*.89,2.7,3.55);
    curtain(wall,span*.89,2.7,7.0);
    wall.box(span,.39,.31,0,14.6,.1,'#6c6861',2);
  });
  const entry=front(m,-52-b.x,-239-b.z,.62);
  curtain(entry,20,12,1.1);
  entry.box(22,.71,3.6,0,13.8,1.3,'#777068',4);
  entry.shape([[-12,0],[12,0],[8,3.2]],6,0,13.9,-2.6,'#88483c',1);
  stairs(entry,16.4,.48,5);
  entry.box(10,.30,3.8,0,3.15,1.4,'#6f6c63',4);
  for(const x of [-7.8,7.8])entry.column(.19,3,x,1.65,2.35,'#a2988a');
}

function lawson(m,b){
  m.footprint(15.55,'#995f50',1,-.15);
  m.footprint(.14,'#565955',2,15.55);
  frontage(m,b,(wall,span,i)=>{
    wall.box(span+.12,.83,.23,0,.43,.06,'#989384',3);
    wall.box(span+.13,.32,.31,0,14.93,.105,'#ab9f8d',3);
    if(i>=6&&i<=17)curtain(wall,span-.08,10.4,1.32,'#828b8e');
    else if(span>5)for(const y of [2.4,6.3,10.2])curtain(wall,span*.82,2.08,y);
  });
  const entry=front(m,-263-b.x,127.5-b.z,-.6);
  curtain(entry,11.25,4.4,.78);
  entry.box(13.2,.48,3.7,0,5.23,1.34,'#9d9386',4);
  entry.box(11,.36,2.3,0,.99,1.4,'#938b7e',3);
  stairs(entry,10.7,.42,5);
}

function mappedEntry(m,b,x,z){
  const ring=b.ring;
  const area=ring.reduce((sum,[ax,az],i)=>sum+ax*ring[(i+1)%ring.length][1]-az*ring[(i+1)%ring.length][0],0);
  let nearest=Infinity,entry;
  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length],dx=bx-ax,dz=bz-az;
    const t=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
    const px=ax+t*dx,pz=az+t*dz,distance=Math.hypot(x-px,z-pz);
    if(distance>=nearest)continue;
    nearest=distance;
    entry=[px-b.x,pz-b.z,Math.atan2(dz,-dx)+(area<0?Math.PI:0)];
  }
  return front(m,...entry);
}

function doorway(wall,x,base,w,h,front=.21,glassColor='#34454b',glassFinish=0){
  wall.box(w,h,.054,x,base+h/2,front,glassColor,glassFinish);
  for(const dx of [-w/2,0,w/2])wall.box(.07,h+.11,.07,x+dx,base+h/2,front+.043,'#9d9e91');
  for(const y of [base+.10,base+h*.72,base+h])wall.box(w,.065,.065,x,y,front+.046,'#9d9e91');
  for(const dx of [-.12,.12])wall.box(.04,.27,.082,x+dx,base+1.04,front+.055,'#a59d84');
}

function arch(wall,rx,rz,base,depth,z,color){
  const steps=12,thickness=.31;
  for(let i=0;i<steps;i++){
    const a=Math.PI*i/steps+.014,b=Math.PI*(i+1)/steps-.014;
    const polar=(theta,rise)=>[(rx+rise)*Math.cos(theta),(rz+rise)*Math.sin(theta)];
    wall.shape([polar(a,0),polar(b,0),polar(b,thickness),polar(a,thickness)],depth,0,base,z,color,3);
  }
}

function forneySconce(wall,px,y,pz=.18,scale=1){
  // Classic Purdue dark-bronze architectural carriage sconce with warm emissive lantern globe (finish 7)
  wall.box(.18*scale,.32*scale,.08*scale,px,y,pz,'#262a2e',2);
  wall.box(.26*scale,.07*scale,.24*scale,px,y+.22*scale,pz+.10*scale,'#262a2e',2);
  wall.box(.20*scale,.30*scale,.18*scale,px,y+.02*scale,pz+.11*scale,'#ffe3a0',7);
  wall.box(.22*scale,.05*scale,.20*scale,px,y-.15*scale,pz+.10*scale,'#262a2e',2);
}

function forneyGrandSteps(entry,width,pitch,steps,railColor='#25292d'){
  // Limestone steps flanked by stepped Indiana-limestone cheek walls, coping caps & dark-bronze handrails
  stairs(entry,width,pitch,steps);
  const totalDepth=1.1+(steps-1)*pitch;
  const topH=steps*.17;
  const halfW=width*.5;
  for(const side of [-1,1]){
    const cx=side*(halfW+.24);
    // Stepped limestone cheek wall with beveled coping cap
    entry.box(.46,topH+.26,1.25,cx,(topH+.26)*.5,.62,limestone,3);
    entry.box(.54,.08,1.32,cx,topH+.30,.62,'#cdc5b2',3);
    const midDepth=totalDepth-1.15;
    if(midDepth>.3){
      entry.box(.46,topH*.58+.22,midDepth,cx,(topH*.58+.22)*.5,1.15+midDepth*.5,limestone,3);
      entry.box(.54,.08,midDepth+.06,cx,topH*.58+.26,1.15+midDepth*.5,'#cdc5b2',3);
    }
    // Flanking limestone pedestal planter box at the base of each cheek wall with sculpted organic evergreen topiary globe
    const pz=totalDepth+.38;
    entry.box(.72,.66,.72,cx,.33,pz,limestone,3);
    entry.box(.80,.09,.80,cx,.70,pz,'#d0c8b6',3);
    entry.box(.56,.08,.56,cx,.72,pz,'#3b2c22',0);
    entry.bush(.33,.30,.33,cx,.96,pz,'#355833',side*.7);
    entry.bush(.22,.20,.22,cx+side*.08,1.16,pz-.05,'#456d40',side*1.9);
  }
  // 3 dark-bronze tubular steel handrails (left, center, right) with vertical stanchions
  for(const rx of [-halfW+.18,0,halfW-.18]){
    entry.box(.045,.90,.045,rx,topH+.45,.52,railColor,2);
    entry.box(.045,.90,.045,rx,topH*.5+.45,.52+totalDepth*.45,railColor,2);
    entry.box(.045,.90,.045,rx,.52,totalDepth-.14,railColor,2);
    // Sloped rail bar (stepped segments to match exact stair rake cleanly)
    const segs=4;
    for(let s=0;s<segs;s++){
      const f0=s/segs, f1=(s+1)/segs, fm=(f0+f1)*.5;
      const ry=topH*(1-fm)+.88;
      const rz=.52+(totalDepth-.66)*fm;
      entry.box(.045,.055,(totalDepth-.55)/segs+.08,rx,ry,rz,railColor,2);
    }
  }
}

function addForneyWashMesh(model,washes,eveningUniform){
  if(!washes.length)return;
  const pos=[], uvs=[], cols=[];
  for(const [lx,ly,lz,ang,w,h,strength] of washes){
    const ca=Math.cos(ang), sa=Math.sin(ang);
    const hw=w*.5, hh=h*.5;
    const pts=[[-hw,-hh,0,0],[hw,-hh,1,0],[hw,hh,1,1],[-hw,-hh,0,0],[hw,hh,1,1],[-hw,hh,0,1]];
    for(const [ux,uy,u,v] of pts){
      pos.push(lx+ux*ca,ly+uy,lz-ux*sa);
      uvs.push(u,v);
      cols.push(strength,strength,strength);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  const mat=new T.ShaderMaterial({
    uniforms:{uEvening:eveningUniform||{value:.8}},
    vertexShader:`
      attribute vec3 color;
      varying vec2 vUv;
      varying float vStrength;
      void main(){
        vUv=uv; vStrength=color.r;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform float uEvening;
      varying vec2 vUv;
      varying float vStrength;
      void main(){
        float dusk=smoothstep(.22,.72,uEvening);
        if(dusk<.005)discard;
        vec2 p=(vUv-vec2(.5,.32))*vec2(2.0,1.45);
        float glow=exp(-dot(p,p)*2.2)*smoothstep(0.,.18,vUv.y)*smoothstep(1.,.22,vUv.y);
        vec3 col=mix(vec3(1.0,.76,.42),vec3(1.0,.90,.66),glow*.55);
        gl_FragColor=vec4(col*glow*vStrength*dusk,1.);
      }
    `,
    transparent:true,
    depthWrite:false,
    blending:T.AdditiveBlending,
    polygonOffset:true,
    polygonOffsetFactor:-1,
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Forney architectural wall wash';
  mesh.raycast=()=>{};
  model.add(mesh);
}

function forneyPlantingBed(m,entry,u0,u1,outDepth,skipUs=[],washes=null){
  // Grounded Indiana-limestone curbed foundation bed + cedar mulch + layered organic evergreen/boxwood/spirea shrubs + warm facade uplights
  const len=u1-u0;
  if(len<2.5)return;
  const uMid=(u0+u1)*.5;
  const curbH=.34;
  // Low dressed-limestone retaining curb & overhanging coping cap + dark cedar mulch fill
  entry.box(len+.16,curbH+.24,.22,uMid,(curbH-.24)*.5,outDepth,limestone,3);
  entry.box(len+.24,.07,.28,uMid,curbH+.03,outDepth,'#d2cab8',3);
  for(const end of [u0,u1]){
    entry.box(.22,curbH+.24,outDepth,end,(curbH-.24)*.5,outDepth*.5,limestone,3);
    entry.box(.28,.07,outDepth+.06,end,curbH+.03,outDepth*.5,'#d2cab8',3);
  }
  entry.box(len-.08,.26,outDepth-.16,uMid,.13,outDepth*.5,'#3d2d22',0);
  // Subtle ground-level warm architectural facade uplights nestled inside the mulch bed (finish 7 + night brick wash)
  const nLights=Math.max(2,Math.floor(len/6.2));
  for(let i=0;i<nLights;i++){
    const lu=u0+(i+.5)*len/nLights;
    entry.box(.24,.09,.24,lu,.30,.68,'#2a2e32',2);
    entry.box(.18,.04,.18,lu,.36,.68,'#ffe39f',7);
    if(washes){
      const [wx,wy,wz,wa]=entry.toLocal(lu,2.15,.22);
      washes.push([wx,wy,wz,wa,3.4,3.8,.22]);
    }
  }
  // Layered organic faceted evergreen & broadleaf foundation shrubs + hydrangea accents (clearing basement sills & tree trunks)
  const shrubCols=['#2f4d2d','#3a5e36','#476d40','#3d5f38','#5d363d','#4c7344'];
  const step=1.65;
  let idx=0;
  for(let u=u0+1.0;u<=u1-1.0;u+=step,idx++){
    if(skipUs.some(su=>Math.abs(u-su)<1.45))continue;
    const hHash=Math.abs(Math.sin(u*11.73+outDepth*5.31)*43758.5)%1;
    const isAccent=idx%5===2;
    const colA=shrubCols[idx%shrubCols.length];
    const colB=isAccent?'#724047':'#527a48';
    const dOff=.66+(idx%2)*.52;
    const rx=.58+hHash*.24, ry=.42+hHash*.20, rz=.48+hHash*.18;
    // Two overlapping faceted organic dome lobes (IcosahedronGeometry(1,0) — natural silhouette, stays cleanly below basement window sills)
    entry.bush(rx,ry,rz,u,.30+ry*.62,dOff,colA,idx*1.1);
    entry.bush(rx*.72,ry*.78,rz*.74,u+(idx%2?.24:-.24),.32+ry*.82,dOff+.10,colB,idx*2.3+.5);
    // Low front ornamental grass / creamy hydrangea bloom cluster
    if(idx%3===0){
      const fz=Math.min(outDepth-.40,dOff+.54);
      entry.bush(.30,.22,.28,u+.28,.40,fz,'#547b49',idx*.9);
      if(idx%6===0)entry.bush(.14,.11,.14,u+.26,.58,fz,'#ded9c4',idx*.4);
    }
  }
}

function forney(m,b,world){
  const washes=[];
  m.footprint(17.75,'#8c5849',1,-.5);
  m.footprint(.12,'#57615a',2,17.13);
  frontage(m,b,(wall,span,edgeIdx)=>{
    wall.box(span+.10,.46,.27,0,16.96,.10,'#50665c',2);
    for(const [y,h] of [[.44,.56],[2.95,.31],[12.86,.27],[13.28,.15]])wall.box(span+.14,h,.19,0,y,.066,limestone,3);
    const count=Math.floor(span/3.1);
    for(let i=0;i<count;i++){
      const x=(i+.5-count/2)*span/count;
      // Warm architectural night-lit research lab & office windows (~78% finish=5 auto-varied, ~22% cool reflective finish=6)
      for(let fl=0;fl<4;fl++){
        const [y,w,h]=[[1.55,1.05,1.16],[5.06,1.47,2.58],[9.36,1.47,2.67],[15.22,1.24,2.08]][fl];
        const seed=(edgeIdx*31+i*17+fl*13)%9;
        const lit=fl===0?seed!==1:seed<7;
        stoneWindow(wall,x,y,w,h,lit?'#e8c67e':'#445a65',lit?5:6);
      }
      wall.box(.26,9.54,.17,x-span/count/2,8,.08,'#905e50',1);
      // Warm bronze belt-course wall sconces along the long SW (DSAI) and SE (Engineering Mall) public facades
      if(span>45&&i%2===1&&Math.abs(x)>3.6){
        forneySconce(wall,x,3.16,.17,.92);
        const [wx,wy,wz,wa]=wall.toLocal(x,3.55,.22);
        washes.push([wx,wy,wz,wa,2.8,2.9,.24]);
      }
    }
  });
  // 1) SW Stadium Mall Entrance (directly across from Hall of Data Science & AI / DSAI)
  const swEntry=mappedEntry(m,b,-40,-84.9);
  swEntry.box(5.8,12.25,.28,0,6.14,.21,'#89574b',1);
  for(const x of [-1.92,1.92])swEntry.box(.54,3.55,.36,x,2.08,.40,limestone,3);
  arch(swEntry,1.62,1.29,3.79,.32,.32,limestone);
  // Warm illuminated arched fanlight transom & doorway soffit glow
  swEntry.shape(Array.from({length:13},(_,i)=>[Math.cos(Math.PI*i/12)*1.52,Math.sin(Math.PI*i/12)*1.20]),
    .08,0,3.82,.42,'#eed08a',5);
  swEntry.box(2.5,.06,.30,0,3.78,.46,'#ffe3a2',7);
  forneyGrandSteps(swEntry,5.5,.44,5);
  doorway(swEntry,0,.78,2.72,3.04,.38,'#ebd092',5);
  swEntry.box(4.25,.42,.26,0,5.62,.38,limestone,3);
  swEntry.label('CHEMICAL ENGINEERING',4.05,.43,0,5.62,.52);
  swEntry.shape(Array.from({length:18},(_,i)=>[Math.cos(i*Math.PI/9)*.93,Math.sin(i*Math.PI/9)*.93]),
    .10,0,9.08,.40,limestone,3);
  for(const side of [-1,1]){
    swEntry.box(.30,1.15,.30,side*2.46,3.02,.38,'#a49b85',3);
    forneySconce(swEntry,side*2.46,3.18,.48,1.22);
    const [wx,wy,wz,wa]=swEntry.toLocal(side*2.46,3.6,.56);
    washes.push([wx,wy,wz,wa,3.0,3.4,.32]);
  }
  {
    const [wx,wy,wz,wa]=swEntry.toLocal(0,6.1,.56);
    washes.push([wx,wy,wz,wa,6.8,5.6,.24]);
  }
  // SW Stadium Mall limestone-curbed foundation planting beds (flanking entrance steps, well clear of 6.4m sidewalk)
  forneyPlantingBed(m,swEntry,-30.5,-4.0,2.25,[],washes);
  forneyPlantingBed(m,swEntry,4.0,30.5,2.25,[],washes);

  // 2) SE Engineering Mall Entrance & Steps (facing Engineering Fountain, exact OSM steps [4.2,-77.0]->[7.2,-73.7])
  const seEntry=mappedEntry(m,b,4.2,-77.0);
  seEntry.box(6.2,11.6,.28,0,5.82,.20,'#89574b',1);
  for(const x of [-2.12,2.12])seEntry.box(.56,3.95,.38,x,2.24,.38,limestone,3);
  // Classical Indiana-limestone projecting cornice hood & carved FORNEY HALL frieze
  seEntry.box(6.5,.52,.82,0,4.46,.48,limestone,3);
  seEntry.box(6.72,.16,.94,0,4.78,.52,'#cfc7b4',3);
  seEntry.box(3.4,.06,.34,0,4.16,.56,'#ffe3a2',7); // warm recessed canopy downlight bar
  seEntry.box(4.6,.46,.24,0,5.32,.36,limestone,3);
  seEntry.label('FORNEY HALL',4.1,.44,0,5.32,.495);
  // Glowing glass vestibule doors & transom
  doorway(seEntry,0,.78,3.15,3.18,.36,'#eed192',5);
  seEntry.box(3.15,.62,.06,0,4.02,.36,'#f0d496',5);
  for(const side of [-1,1]){
    forneySconce(seEntry,side*2.48,3.12,.46,1.22);
    const [wx,wy,wz,wa]=seEntry.toLocal(side*2.48,3.5,.55);
    washes.push([wx,wy,wz,wa,3.0,3.4,.32]);
  }
  {
    const [wx,wy,wz,wa]=seEntry.toLocal(0,5.5,.54);
    washes.push([wx,wy,wz,wa,6.8,5.0,.24]);
  }
  forneyGrandSteps(seEntry,5.6,.46,5);
  // SE Engineering Mall limestone-curbed foundation planting beds (wrapping around existing OSM trees at u=+8.3 & +16.3, clear of 7.4m walkway)
  forneyPlantingBed(m,seEntry,-25.5,-4.2,2.30,[],washes);
  forneyPlantingBed(m,seEntry,4.2,25.5,2.30,[8.3,16.3],washes);
  addForneyWashMesh(m.model,washes,world?.evening);
}

function hipRoof(m,x0,x1,z0,z1,eaveY,ridgeY,alongZ,color,ridgeCol){
  const w=x1-x0, d=z1-z0, cx=(x0+x1)*.5, cz=(z0+z1)*.5;
  const inset=alongZ?Math.min(w*.5,d*.36):Math.min(d*.5,w*.36);
  const rx0=alongZ?cx:x0+inset, rx1=alongZ?cx:x1-inset;
  const rz0=alongZ?z0+inset:cz, rz1=alongZ?z1-inset:cz;
  const verts=new Float32Array([
    // South slope
    x0,eaveY,z1, x1,eaveY,z1, rx1,ridgeY,rz1,
    x0,eaveY,z1, rx1,ridgeY,rz1, rx0,ridgeY,rz1,
    // North slope
    x1,eaveY,z0, x0,eaveY,z0, rx0,ridgeY,rz0,
    x1,eaveY,z0, rx0,ridgeY,rz0, rx1,ridgeY,rz0,
    // East slope
    x1,eaveY,z1, x1,eaveY,z0, rx1,ridgeY,rz0,
    x1,eaveY,z1, rx1,ridgeY,rz0, rx1,ridgeY,rz1,
    // West slope
    x0,eaveY,z0, x0,eaveY,z1, rx0,ridgeY,rz1,
    x0,eaveY,z0, rx0,ridgeY,rz1, rx0,ridgeY,rz0,
  ]);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(verts,3));
  geo.computeVertexNormals();
  m.add(geo,color,2);
  // Crisp limestone/zinc ridge cap beam
  if(alongZ)m.box(.32,.26,Math.max(.5,rz1-rz0+.2),cx,ridgeY+.06,cz,ridgeCol,3);
  else m.box(Math.max(.5,rx1-rx0+.2),.26,.32,cx,ridgeY+.06,cz,ridgeCol,3);
}

function grissom(m,b){
  m.footprint(13.03,'#9b6050',1,-.43);
  m.footprint(.10,'#9e9fa1',2,12.5);
  frontage(m,b,(wall,span)=>{
    for(const [y,h,depth] of [[.45,.60,.21],[1.07,.20,.26],[9.05,.72,.35],[9.68,.24,.50],[12.38,.33,.43]]){
      wall.box(span+.11,h,depth,0,y,depth*.36,limestone,3);
    }
    const count=Math.floor(span/3.8);
    for(let i=0;i<count;i++){
      const x=(i+.5-count/2)*span/count;
      for(const [y,w,h] of [[2.86,1.67,2.42],[6.75,1.77,2.70],[11.02,1.48,1.52]])stoneWindow(wall,x,y,w,h);
    }
  });
  // Historic 1906 grey-slate hipped cross-wings matching high-res aerials (east wing + south wing)
  const slate='#62696f', ridgeCap='#bdb8ae';
  hipRoof(m,244.3-b.x,266.1-b.x,210.2-b.z,270.8-b.z,12.62,17.05,true,slate,ridgeCap);
  hipRoof(m,226.4-b.x,255.6-b.x,245.9-b.z,270.9-b.z,12.62,17.05,false,slate,ridgeCap);
  // Rooftop mechanical louvers/skylight penthouses seen on aerial
  m.box(3.4,1.35,2.6,251.5-b.x,14.8,220.5-b.z,'#8d9194',2);
  m.box(3.2,1.15,2.4,244.5-b.x,15.6,257.8-b.z,'#9a9e9f',2);
  // East Grant Street 4-column Ionic entrance portico
  const entry=mappedEntry(m,b,266.0,240.3);
  entry.box(12.7,.36,1.47,0,8.85,.74,limestone,3);
  entry.box(13.2,.57,1.60,0,9.24,.74,limestone,3);
  entry.box(13.4,.17,1.80,0,9.61,.77,'#c7baa2',3);
  for(const x of [-5.08,-1.69,1.69,5.08]){
    entry.column(.43,7.32,x,4.98,.77,'#c5b9a2');
    entry.box(1.15,.24,1.17,x,1.28,.73,limestone,3);
    entry.box(1.02,.28,.96,x,8.58,.77,limestone,3);
    for(const side of [-1,1])entry.shape(Array.from({length:10},(_,i)=>[Math.cos(i*Math.PI/5)*.145,Math.sin(i*Math.PI/5)*.145]),
      .14,x+side*.39,8.49,1.14,limestone,3);
  }
  entry.box(3.12,3.41,.32,0,1.97,.15,limestone,3);
  doorway(entry,0,.31,2.32,2.77,.34);
  entry.label('GRISSOM HALL',4.9,.56,0,9.26,1.57);
  // North entrance facing Lambertus Hall / Central Drive (OSM 253.5, 208.6)
  const northEntry=mappedEntry(m,b,258.2,207.0);
  northEntry.box(4.8,3.6,.34,0,2.0,.18,limestone,3);
  northEntry.box(5.2,.36,.72,0,3.88,.36,limestone,3);
  doorway(northEntry,0,.32,3.2,2.82,.36);
  stairs(northEntry,4.4,.42,3);
  // West courtyard entrance opening directly onto the de Bedout Piazza (x = 244.3, z = 221.5)
  const piazzaEntry=mappedEntry(m,b,244.3,221.5);
  piazzaEntry.box(5.4,3.5,.28,0,1.95,.14,limestone,3);
  piazzaEntry.box(5.8,.32,1.15,0,3.78,.56,'#4b5054',2);
  doorway(piazzaEntry,0,.28,4.0,2.85,.30);
  // West wing entrance facing Brown Lab plaza (OSM 222.5, 260.1)
  const westEntry=mappedEntry(m,b,222.5,260.1);
  westEntry.box(4.0,3.4,.30,0,1.95,.16,limestone,3);
  doorway(westEntry,0,.32,2.6,2.75,.34);
  stairs(westEntry,3.8,.42,3);
}

function addPhysicsCourtyard(m,b,world,entryY){
  // Physics Building west/south inset corner side exit bench courtyard (OSM edge e19: (-4.8,-163.7)->(6.3,-150.1))
  const w=mappedEntry(m,b,.8,-156.9);
  const dy=world.ground(-2.5,-154.2)+.28-entryY;
  const patioCol='#b6b0a5', jointCol='#8c867c', whiteCanopy='#eceae4', whiteTrim='#52585d';
  const limbCol='#cfc5b2', limbCap='#ddd4c3', legCol='#9a9489', iron='#22262a';

  // Recessed concrete patio slab + grounded skirt & expansion score lines (clear of footway at d=7.7m)
  w.box(15.6,.36,6.0,0,dy-.17,3.0,patioCol,4);
  w.box(15.8,.08,.22,0,dy+.03,5.94,'#9e988d',4);
  w.box(.22,.08,6.0,-7.8,dy+.03,3.0,'#9e988d',4);
  for(const u of [-5.2,-2.6,0,2.6,5.2])w.box(.035,.012,5.8,u,dy+.016,3.0,jointCol,4);
  for(const d of [2.0,4.0])w.box(15.4,.012,.035,0,dy+.016,d,jointCol,4);

  // White flat-canopy glass double-door exit with 3 slim white vertical columns & warm doorway sconce
  const ex=4.2;
  w.box(4.65,.24,2.38,ex,dy+3.28,1.19,whiteCanopy,4);
  w.box(4.72,.07,2.44,ex,dy+3.42,1.19,whiteTrim,2);
  w.box(3.4,.04,.32,ex,dy+3.14,1.15,'#f7db9a',5);
  for(const cu of [ex-2.12,ex,ex+2.12]){
    w.column(.055,3.20,cu,dy+1.60,2.10,whiteCanopy,2);
    w.box(.18,.08,.18,cu,dy+.04,2.10,'#9a948a',4);
  }
  // Recessed aluminum-framed glass double doors + threshold + warm wall sconce
  w.box(2.74,2.76,.22,ex,dy+1.38,.12,'#8d9498',2);
  w.box(2.38,2.48,.09,ex,dy+1.30,.24,'#e6be72',5);
  for(const dx of [-1.18,0,1.18])w.box(.07,2.54,.12,ex+dx,dy+1.32,.27,'#c4cacd',2);
  for(const y of [.12,1.08,2.08,2.54])w.box(2.40,.06,.11,ex,dy+y,.27,'#c4cacd',2);
  w.box(2.85,.10,.65,ex,dy+.05,.38,'#9d978c',4);
  // Warm doorway sconce beside the glass exit
  w.box(.22,.10,.20,ex-1.62,dy+2.48,.20,'#2c3135',2);
  w.box(.18,.26,.16,ex-1.62,dy+2.32,.20,'#ffe3a6',7);

  // 5 heavy rectangular Indiana-limestone slab benches on twin concrete block legs
  const benches=[
    [-6.1,4.65],[-3.3,4.65],[-.5,4.65],
    [-5.1,2.05],[-1.9,2.05],
  ];
  for(const [bu,bd] of benches){
    for(const sx of [-.66,.66])w.box(.22,.38,.48,bu+sx,dy+.19,bd,legCol,4);
    w.box(1.94,.13,.56,bu,dy+.44,bd,limbCol,3);
    w.box(1.98,.04,.60,bu,dy+.52,bd,limbCap,3);
  }

  // Short black steel chain-link stanchion border posts + draped black steel chain loops
  const frontPosts=[-7.6,-5.5,-3.4,-1.3,.8,2.3];
  const rightPosts=[6.1,7.6];
  function addPost(u,d){
    w.column(.044,.80,u,dy+.40,d,iron,2);
    w.box(.12,.04,.12,u,dy+.82,d,iron,2);
    w.box(.13,.04,.13,u,dy+.02,d,'#363b40',2);
  }
  function addChainSpan(u0,d0,u1,d1){
    const segs=3;
    for(let s=0;s<segs;s++){
      const t0=s/segs, t1=(s+1)/segs, tm=(t0+t1)*.5;
      const su0=u0+(u1-u0)*t0, sd0=d0+(d1-d0)*t0;
      const su1=u0+(u1-u0)*t1, sd1=d0+(d1-d0)*t1;
      const sag0=-Math.sin(t0*Math.PI)*.14, sag1=-Math.sin(t1*Math.PI)*.14;
      const len=Math.hypot(su1-su0,sd1-sd0,sag1-sag0);
      const yMid=dy+.72+(sag0+sag1)*.5;
      if(Math.abs(u1-u0)>=Math.abs(d1-d0)){
        w.box(len+.03,.026,.026,(su0+su1)*.5,yMid,(sd0+sd1)*.5,iron,2);
      }else{
        w.box(.026,.026,len+.03,(su0+su1)*.5,yMid,(sd0+sd1)*.5,iron,2);
      }
    }
  }
  for(const u of frontPosts)addPost(u,5.84);
  for(let i=0;i<frontPosts.length-1;i++)addChainSpan(frontPosts[i],5.84,frontPosts[i+1],5.84);
  for(const u of rightPosts)addPost(u,5.84);
  addChainSpan(rightPosts[0],5.84,rightPosts[1],5.84);
  for(const d of [3.9,1.95])addPost(-7.6,d);
  addChainSpan(-7.6,5.84,-7.6,3.9);
  addChainSpan(-7.6,3.9,-7.6,1.95);
}

function addMELoadingDock(m,b,world,entryY){
  // Mechanical Engineering south/east cantilevered concrete loading dock (OSM edge e11: (81.7,68.8)->(91.9,60.5))
  const w=mappedEntry(m,b,86.8,64.7);
  const dy=world.ground(90.0,68.5)+.28-entryY;
  const whiteFascia='#eeeae2', soffitCol='#d8d4cc', dockBrick='#955745';
  const deckCol='#ada79e', shutterSilver='#bcc3c9', shutterGroove='#7a8289';
  const yellow='#e4b628', dumpsterBlue='#265489', dumpsterDark='#1b3d66', darkSteel='#2a2f34';

  // Flush concrete loading dock apron + crisp safety-yellow painted curb border
  w.box(12.6,.36,6.1,0,dy-.17,3.05,'#9a958c',4);
  w.box(12.8,.13,.24,0,dy+.065,6.02,yellow,4);
  w.box(.24,.13,6.1,-6.28,dy+.065,3.05,yellow,4);

  // Warm brick loading dock wall cladding the lower face against ME
  w.box(12.0,4.25,.24,0,dy+2.12,.12,dockBrick,1);

  // White cantilevered concrete loading dock canopy + crisp white fascia beam + warm recessed ceiling under-lights
  w.box(12.2,.24,4.65,0,dy+4.22,2.34,soffitCol,4);
  w.box(12.3,.64,.26,0,dy+4.46,4.58,whiteFascia,4);
  w.box(.26,.64,4.72,-6.04,dy+4.46,2.34,whiteFascia,4);
  w.box(.26,.64,4.72,6.04,dy+4.46,2.34,whiteFascia,4);
  w.box(12.34,.08,4.76,0,dy+4.80,2.34,'#c9c4ba',4);
  for(const lu of [-4.2,-1.4,1.4,4.2]){
    w.box(.74,.05,.38,lu,dy+4.09,2.50,'#ffe09c',7);
    w.box(.82,.03,.46,lu,dy+4.10,2.50,'#7b7d7f',2);
  }

  // Raised concrete loading platform + rubber dock bumpers + side concrete steps with yellow handrails
  w.box(9.6,1.28,2.55,-.9,dy+.42,1.28,deckCol,4);
  w.box(9.7,.08,2.62,-.9,dy+1.06,1.28,'#c6c0b6',4);
  for(const bu of [-4.6,-2.4,-.2,2.0])w.box(.26,.44,.16,bu,dy+.80,2.62,'#212428',2);
  for(let s=0;s<4;s++){
    const sx=4.25+s*.36, sh=(4-s)*.255;
    w.box(.42,sh,1.55,sx,dy+sh*.5,.96,deckCol,4);
  }
  // Yellow tubular steel stair handrail on dock steps
  w.box(1.55,.055,.055,4.82,dy+1.45,1.68,yellow,2);
  for(const [rx,rh] of [[4.05,1.02],[5.52,.98]])w.column(.028,rh,rx,dy+(rx<4.5?1.02:.45)+rh*.45,1.68,yellow,2);

  // Silver corrugated roll-up shutter door + adjacent steel service door & warm doorway sconce
  const su=-1.7;
  w.box(3.68,3.18,.14,su,dy+2.58,.24,darkSteel,2);
  w.box(3.40,2.98,.10,su,dy+2.54,.28,shutterSilver,2);
  for(let k=0;k<11;k++){
    w.box(3.38,.04,.04,su,dy+1.20+k*.255,.34,shutterGroove,2);
  }
  w.box(3.72,.38,.36,su,dy+4.02,.32,'#8d949a',2);
  // Service man-door + warm sconce
  w.box(1.12,2.24,.12,2.65,dy+2.16,.24,'#4b5359',2);
  w.box(.96,2.10,.08,2.65,dy+2.14,.28,'#858d93',2);
  w.box(.20,.24,.16,1.72,dy+3.02,.28,'#ffdc92',7);

  // Blue commercial front-load dumpster on the paved loading dock apron
  const du=-4.15, dd=4.35;
  w.box(2.12,1.26,1.40,du,dy+.65,dd,dumpsterBlue,2);
  w.box(2.24,.22,.22,du,dy+.78,dd+.74,dumpsterDark,2);
  w.box(2.24,.22,.22,du,dy+.78,dd-.74,dumpsterDark,2);
  w.box(2.18,.14,1.48,du,dy+1.34,dd,'#1e2328',2);
  w.box(.12,.08,1.50,du,dy+1.41,dd,'#32383e',2);

  // Yellow steel safety bollards protecting loading dock corners, platform & dumpster pad
  for(const [bu,bd] of [[-5.65,3.05],[-5.65,5.25],[-2.55,5.25],[.85,3.05],[3.55,3.05],[5.75,3.05]]){
    w.column(.082,1.04,bu,dy+.52,bd,yellow,2);
    w.box(.20,.05,.20,bu,dy+.025,bd,darkSteel,2);
    w.box(.15,.04,.15,bu,dy+1.04,bd,'#f2c93d',2);
  }
}

const entryDetails=[
  [74340895,[60.8,-167.8],(entry,m,b,world,entryY)=>{
    for(const x of [-2.58,0,2.58]){
      entry.box(2.49,3.16,.30,x,1.89,.16,limestone,3);
      doorway(entry,x,.42,1.90,2.53,.34);
    }
    entry.box(8.13,.48,.42,0,3.50,.22,limestone,3);
    entry.label('PHYSICS',4.85,.49,0,3.50,.46);
    stairs(entry,8.0,.42,3);
    addPhysicsCourtyard(m,b,world,entryY);
  }],
  [158307862,[24.3,49.4],(entry,m,b,world,entryY)=>{
    for(const x of [-1.73,1.73])entry.box(.48,3.01,.32,x,1.62,.23,limestone,3);
    arch(entry,1.50,1.19,3.14,.35,.12,'#caac89');
    doorway(entry,0,.18,2.86,2.85);
    entry.box(3.36,.38,.40,0,3.15,.31,'#c2ad8f',3);
    entry.label('MECHANICAL ENGINEERING',3.30,.39,0,3.15,.525);
    addMELoadingDock(m,b,world,entryY);
  }],
  [158307860,[189.3,38.2],(entry)=>{
    for(const x of [-2.53,0,2.53]){
      entry.box(2.43,3.44,.27,x,1.97,.12,limestone,3);
      doorway(entry,x,.31,1.89,2.79,.29);
      entry.box(2.62,.26,.44,x,3.68,.17,'#cec1a8',3);
    }
    entry.label('MAX W AND MAILEEN BROWN FAMILY HALL',9.5,.57,0,4.40,.19,'#e5ddca');
    entry.box(13.5,.67,.24,0,13.03,.15,limestone,3);
    entry.label('ELECTRICAL ENGINEERING',12.9,.61,0,13.03,.29);
  }],
  [117147170,[141.7,143.8],(entry)=>{
    entry.box(7.8,.64,3.71,0,3.33,1.63,'#b1a693',4);
    doorway(entry,0,.56,5.7,2.51);
    stairs(entry,7.2,.43,4);
    entry.label('A. A. POTTER ENGINEERING CENTER',7.14,.60,0,3.34,3.50);
  }],
  [158307858,[82.1,-71.0],(entry)=>{
    // MSEE Engineering-Mall two-story glass atrium entrance bay & brick pilasters
    entry.box(11.6,7.6,.34,0,3.8,.17,'#2d3338');
    for(const x of [-5.55,-2.85,2.85,5.55])entry.box(.72,7.8,.48,x,3.9,.24,'#875548',1);
    entry.box(12.2,.48,.58,0,7.88,.29,limestone,3);
    entry.box(12.0,.28,.46,0,4.05,.24,limestone,3);
    // Upper two-story reflective & warm-backlit atrium curtain wall
    for(const x of [-4.2,0,4.2]){
      const w=x===0?4.8:1.85;
      entry.box(w,3.15,.08,x,5.88,.36,x===0?'#d9b16e':'#4e6a7a',x===0?5:6);
      entry.box(w+.14,.09,.12,x,5.88,.42,'#3c3834');
    }
    for(const x of [-1.2,0,1.2])entry.box(.08,3.25,.12,x,5.88,.42,'#3c3834');
    // Ground-level three-bay glazed vestibule doors & cantilevered dark-bronze canopy
    for(const x of [-2.0,0,2.0]){
      entry.box(1.82,2.68,.08,x,1.72,.35,'#deb670',5);
      entry.box(.07,2.74,.12,x,1.72,.40,'#3b3733');
    }
    entry.box(7.8,.34,1.65,0,3.42,.92,'#353a3e',2);
    entry.box(7.4,.04,.22,0,3.24,1.05,'#ecd29a',5);
    entry.box(7.9,.14,1.72,0,3.62,.92,limestone,3);
    stairs(entry,7.6,.42,3);
    entry.label('MATERIALS SCIENCE & ELECTRICAL ENGINEERING',11.2,.46,0,7.89,.59);
  }],
];

export function buildAcademic(scene,world,material){
  const recipes=[forney,grissom];
  for(let i=0;i<academicIds.length;i++){
    const b=world.buildings.find(item=>item.id===academicIds[i]);
    if(!b)continue;
    const m=landmarkBuilder(scene,b,material);
    recipes[i](m,b,world);m.finish(b.name);
  }
  for(const [id,[x,z],build] of entryDetails){
    const b=world.buildings.find(item=>item.id===id);
    if(!b)continue;
    const entryY=world.ground(x,z)+.28;
    const m=landmarkBuilder(scene,{...b,y:entryY},material);
    build(mappedEntry(m,b,x,z),m,b,world,entryY);
    m.finish(b.name+' entrance');
  }
}
