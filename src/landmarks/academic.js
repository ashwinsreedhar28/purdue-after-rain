import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

export const academicIds=[117146497,117146493];
export const academicHeights={117146497:17.25,117146493:12.6};
const mortar='#a49a88', limestone='#b7ae99', brick='#87574a', glass='#344d59', mullion='#737c7d';

// Forney Hall NE sunken amphitheater-style entrance (facing Stadium Mall Dr / Physics Building).
// Local frame anchored at OSM entrance v6=(10.5, -111.0): px points NW along e6, pz points NE toward bike path.
export const FORNEY_PIT_DROP = -2.55;
const FRNY_OX = 10.5, FRNY_OZ = -111.0;
const FRNY_ANG = Math.atan2(0.7776, -0.6287); // 2.2506 rad: cos=-0.6287, sin=+0.7776
const FRNY_CA = Math.cos(FRNY_ANG), FRNY_SA = Math.sin(FRNY_ANG);
const FRNY_PXC = 2.0, FRNY_RX = 8.6, FRNY_RZ = 6.45, FRNY_RHO_IN = 0.45;
const FRNY_SE_WALL = -4.65;

function toForneyPitLocal(x, z) {
  const dx = x - FRNY_OX, dz = z - FRNY_OZ;
  return [dx * FRNY_CA - dz * FRNY_SA, dx * FRNY_SA + dz * FRNY_CA];
}

function inForneyBowl(px, pz) {
  if (pz < -0.1 || px < FRNY_SE_WALL) return false;
  const nx = (px - FRNY_PXC) / FRNY_RX;
  const nz = Math.max(0, pz) / FRNY_RZ;
  return nx * nx + nz * nz <= 1.0;
}

// 5m terrain-grid cutout predicate for Forney's NE sunken amphitheater (0 intruding terrain triangles).
// Hook into src/world.js alongside isInHicksPit / isInWlplPit (AABB: x in [1.5..22.5], z in [-129.5..-104.0]).
export function isInForneyPit(cx, cz) {
  if (cx < 1.5 || cx > 22.5 || cz < -129.5 || cz > -104.0) return false;
  const [px, pz] = toForneyPitLocal(cx, cz);
  if (px < -6.5 || px > 13.2 || pz < -3.6 || pz > 8.6) return false;
  const nx = (px - FRNY_PXC) / (FRNY_RX + 3.2);
  const nz = Math.max(0, pz) / (FRNY_RZ + 2.5);
  return nx * nx + nz * nz <= 1.0 && pz <= 8.6;
}
export const forneyAmphitheaterCutout = isInForneyPit;

// Suppress redundant flat OSM footways/steps (roads #3186, #3187, #3188, and curved #3178 arc) & hardscape tiles
// strictly inside Forney's NE sunken amphitheater bowl while preserving the Stadium Mall bike path (pz ~ 10.2).
export function isForneyPitSurface(x, z) {
  if (x < 0.0 || x > 22.5 || z < -130.5 || z > -104.0) return false;
  const [px, pz] = toForneyPitLocal(x, z);
  if (px < -5.3 || px > 11.4 || pz < -0.25 || pz > 7.65) return false;
  const nx = (px - FRNY_PXC) / (FRNY_RX + 0.85);
  const nz = Math.max(0, pz) / (FRNY_RZ + 0.85);
  return nx * nx + nz * nz <= 1.0;
}

// Walkable ground elevation offset integrated into world.ground(x, z):
// - 0 on surrounding Stadium Mall sidewalks & bike path
// - Smooth descent down the curved amphitheater tiers & central staircase (0 -> -2.55m)
// - Flat -2.55m sunken entrance plaza in front of Forney's lower-level glass atrium doors
export function forneyPitOffset(x, z) {
  if (x < 0.5 || x > 21.5 || z < -129.0 || z > -105.0) return 0;
  const [px, pz] = toForneyPitLocal(x, z);
  if (!inForneyBowl(px, pz)) return 0;
  const rho = Math.hypot((px - FRNY_PXC) / FRNY_RX, Math.max(0, pz) / FRNY_RZ);
  if (rho <= FRNY_RHO_IN) return FORNEY_PIT_DROP;
  const t = Math.min(1, Math.max(0, (rho - FRNY_RHO_IN) / (1 - FRNY_RHO_IN)));
  return FORNEY_PIT_DROP * (1 - t);
}
export const forneyAmphitheaterFloorAt = forneyPitOffset;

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

function addForneyAmphitheater(m,b,world,washes){
  // Sample surrounding Stadium Mall upper sidewalk grade OUTSIDE the amphitheater bowl
  // so topY is 100% invariant whether or not world.js has wired forneyPitOffset into world.ground().
  const topY=world.ground(18.6,-111.3)+.275-b.y;
  const pitY=topY+FORNEY_PIT_DROP;
  const ox=FRNY_OX-b.x, oz=FRNY_OZ-b.z;
  const pit=front(m,ox,oz,FRNY_ANG);

  const conc='#a8a399', concDark='#8e8980', limbCap='#cfc7b5', limbWall='#bfb6a2';
  const bronze='#25292e', steel='#c4cacf', glassGlow='#efd18c', glassCool='#3b525e';
  const stairX0=-.55, stairX1=2.05, stairCx=(stairX0+stairX1)*.5;

  // Helper: extrude a 2D polygon in Forney pit local (px, pz) vertically from y0 to y1
  function extrudeLocal(pts,y0,y1,color,finish=4){
    if(pts.length<3||y1<=y0)return;
    const shape=new T.Shape(pts.map(([u,v])=>new T.Vector2(u,-v)));
    const geo=new T.ExtrudeGeometry(shape,{depth:y1-y0,bevelEnabled:false});
    geo.rotateX(-Math.PI/2);
    geo.translate(0,y0,0);
    geo.rotateY(FRNY_ANG);
    geo.translate(ox,0,oz);
    m.add(geo,color,finish);
  }

  // Compute exact ellipse point at angle theta in [0..PI], clamped to SE retaining wall px >= FRNY_SE_WALL
  function arcPt(rho,theta){
    const px=Math.max(FRNY_SE_WALL,FRNY_PXC+FRNY_RX*rho*Math.cos(theta));
    const pz=Math.max(0,FRNY_RZ*rho*Math.sin(theta));
    return [px,pz];
  }

  // Exact ellipse theta for a given px on radius rho (for splitting cleanly around the central stair flight)
  function thetaForPx(rho,px){
    const c=T.MathUtils.clamp((px-FRNY_PXC)/(FRNY_RX*rho),-1,1);
    return Math.acos(c);
  }

  // 1) Sunken concrete entrance plaza floor & subtle expansion joints + recessed threshold drain
  {
    const segs=8;
    const pts=[[FRNY_SE_WALL,0]];
    for(let i=0;i<=segs;i++){
      const th=Math.PI*i/segs;
      const [px,pz]=arcPt(FRNY_RHO_IN+.03,th);
      if(px>=FRNY_SE_WALL-.01)pts.push([px,pz]);
    }
    pts.push([FRNY_PXC+FRNY_RX*(FRNY_RHO_IN+.03),0]);
    extrudeLocal(pts,pitY-.22,pitY,conc,4);
    pit.box(3.4,.025,.22,stairCx,pitY+.014,.42,'#3c4146',2); // entrance trench drain grate
  }

  // 2) Five broad curved amphitheater terraced concrete/limestone seating tiers (NW & SE wings flanking central stairs)
  const tiers=5, tierRise=-FORNEY_PIT_DROP/tiers;
  for(let k=0;k<tiers;k++){
    const r0=FRNY_RHO_IN+(k/tiers)*(1-FRNY_RHO_IN);
    const r1=FRNY_RHO_IN+((k+1)/tiers)*(1-FRNY_RHO_IN);
    const yTop=pitY+(k+1)*tierRise;

    // Build curved annular-arc tier wing between [thStart..thEnd]
    const buildWing=(th0,th1,segs)=>{
      if(th1-th0<.04)return;
      const outer=[], inner=[];
      for(let s=0;s<=segs;s++){
        const th=th0+(th1-th0)*s/segs;
        outer.push(arcPt(r1+.015,th));
      }
      for(let s=segs;s>=0;s--){
        const th=th0+(th1-th0)*s/segs;
        inner.push(arcPt(r0-.015,th));
      }
      extrudeLocal([...outer,...inner],pitY-.18,yTop-.085,concDark,4);
      // Overhanging dressed Indiana limestone seating cap slab
      const capOuter=[], capInner=[];
      for(let s=0;s<=segs;s++){
        const th=th0+(th1-th0)*s/segs;
        capOuter.push(arcPt(r1+.022,th));
      }
      for(let s=segs;s>=0;s--){
        const th=th0+(th1-th0)*s/segs;
        capInner.push(arcPt(r0-.026,th));
      }
      extrudeLocal([...capOuter,...capInner],yTop-.085,yTop,limbCap,3);
      // Subtle warm recessed under-nosing step accent glow on key tiers at dusk
      if(k===1||k===3){
        const glowOuter=[], glowInner=[];
        for(let s=0;s<=segs;s++){
          const th=th0+(th1-th0)*s/segs;
          glowOuter.push(arcPt(r0+.005,th));
        }
        for(let s=segs;s>=0;s--){
          const th=th0+(th1-th0)*s/segs;
          glowInner.push(arcPt(r0-.014,th));
        }
        extrudeLocal([...glowOuter,...glowInner],yTop-.13,yTop-.085,'#ffe09c',7);
      }
    };

    // NW curved seating arc: theta from 0 (NW wall px = PXC+RX*r) to stairX1
    const thStairNW=thetaForPx((r0+r1)*.5,stairX1);
    buildWing(0,thStairNW,4);
    // SE curved seating arc: theta from stairX0 to SE cheek wall (px = FRNY_SE_WALL)
    const thStairSE=thetaForPx((r0+r1)*.5,stairX0);
    const thSE=thetaForPx((r0+r1)*.5,FRNY_SE_WALL);
    buildWing(thStairSE,thSE,2);
  }

  // 3) 10-step central walking staircase + 3 brushed-steel handrails
  const nSteps=10;
  const stZ0=FRNY_RZ*FRNY_RHO_IN-.05, stZ1=FRNY_RZ+.05;
  const stRun=(stZ1-stZ0)/nSteps, stRise=-FORNEY_PIT_DROP/nSteps;
  const stW=stairX1-stairX0;
  for(let s=0;s<nSteps;s++){
    const zNear=stZ0+s*stRun, zFar=stZ0+(s+1)*stRun+.04;
    const yStep=pitY+(s+1)*stRise;
    const hStep=yStep-(pitY-.18);
    pit.box(stW+.06,hStep,zFar-zNear,stairCx,(pitY-.18+yStep)*.5,(zNear+zFar)*.5,limbCap,3);
  }
  // 3 sleek brushed-steel / dark-bronze handrails (left, center, right) with sloped rail bars
  const stLen=Math.hypot(stZ1-stZ0,-FORNEY_PIT_DROP);
  const stPitch=Math.atan2(-FORNEY_PIT_DROP,stZ1-stZ0);
  for(const rx of [stairX0+.09,stairCx,stairX1-.09]){
    for(const f of [0,.5,1.0]){
      const sy=pitY+f*(-FORNEY_PIT_DROP);
      const sz=stZ0+f*(stZ1-stZ0);
      pit.box(.042,.92,.042,rx,sy+.46,sz,bronze,2);
    }
    const bar=new T.BoxGeometry(.044,.048,stLen+.12);
    bar.rotateX(-stPitch);
    bar.translate(rx,pitY+(-FORNEY_PIT_DROP)*.5+.92,(stZ0+stZ1)*.5);
    bar.rotateY(FRNY_ANG);
    bar.translate(ox,0,oz);
    m.add(bar,steel,2);
  }

  // 4) Curved concrete/limestone perimeter retaining wall + matte-black pipe guardrails + low glowing bollards
  const thGapNW=thetaForPx(1.0,stairX1+.14);
  const thGapSE=thetaForPx(1.0,stairX0-.14);
  const thRimSE=thetaForPx(1.0,FRNY_SE_WALL);
  const addRimArc=(th0,th1,segs)=>{
    if(th1-th0<.04)return;
    const outer=[], inner=[];
    for(let s=0;s<=segs;s++){
      const th=th0+(th1-th0)*s/segs;
      outer.push(arcPt(1.055,th));
    }
    for(let s=segs;s>=0;s--){
      const th=th0+(th1-th0)*s/segs;
      inner.push(arcPt(.995,th));
    }
    extrudeLocal([...outer,...inner],topY-.10,topY+.26,limbCap,3);
    // Matte-black pipe guardrail posts & twin horizontal bars along rim
    for(let s=0;s<=segs;s++){
      const th=th0+(th1-th0)*s/segs;
      const [px,pz]=arcPt(1.025,th);
      pit.box(.052,.82,.052,px,topY+.64,pz,bronze,2);
      if(s<segs){
        const thN=th0+(th1-th0)*(s+1)/segs;
        const [pxN,pzN]=arcPt(1.025,thN);
        const mx=(px+pxN)*.5, mz=(pz+pzN)*.5;
        const len=Math.hypot(pxN-px,pzN-pz);
        const segAng=Math.atan2(pzN-pz,pxN-px);
        for(const ry of [topY+.62,topY+1.00]){
          const bar=new T.BoxGeometry(len+.04,.042,.042);
          bar.rotateY(-segAng);
          bar.translate(mx,ry,mz);
          bar.rotateY(FRNY_ANG);
          bar.translate(ox,0,oz);
          m.add(bar,bronze,2);
        }
      }
    }
  };
  addRimArc(0,thGapNW,4);
  addRimArc(thGapSE,thRimSE,2);

  // SE flank brick-and-limestone retaining cheek wall connecting SE wing corner (e4) cleanly to amphitheater rim
  {
    const seRimZ=FRNY_RZ*Math.sin(thRimSE);
    const wLen=seRimZ+.35;
    pit.box(.48,topY-pitY+.48,wLen,FRNY_SE_WALL-.20,(pitY-.18+topY+.26)*.5,wLen*.5,'#89574b',1);
    pit.box(.58,.10,wLen+.08,FRNY_SE_WALL-.20,topY+.29,wLen*.5,limbCap,3);
    for(const rz of [2.5,seRimZ])pit.box(.05,.80,.05,FRNY_SE_WALL-.20,topY+.66,rz,bronze,2);
    for(const ry of [topY+.64,topY+1.00])pit.box(.042,.042,Math.max(.5,seRimZ-2.1),FRNY_SE_WALL-.20,ry,(2.3+seRimZ)*.5,bronze,2);
  }

  // 4 warm glowing architectural low bollards flanking stair head & curved rim
  for(const [bx,bz] of [
    arcPt(1.08,thGapNW-.04),
    arcPt(1.08,thGapSE+.04),
    arcPt(1.08,thGapNW*.42),
    [FRNY_SE_WALL-.15,FRNY_RZ*Math.sin(thRimSE)+.38],
  ]){
    pit.box(.17,.62,.17,bx,topY+.31,bz,bronze,2);
    pit.box(.16,.14,.16,bx,topY+.67,bz,'#ffe39e',7);
  }

  // 5) Watertight upper concrete promenade collar & under-bike-path sealing skirt (zero terrain seams!)
  {
    const collar=new T.Shape([
      new T.Vector2(-6.8,0),
      new T.Vector2(13.4,0),
      new T.Vector2(13.4,-9.22),
      new T.Vector2(-6.8,-9.22),
    ]);
    const holePts=[new T.Vector2(FRNY_SE_WALL,0)];
    for(let s=0;s<=10;s++){
      const th=thRimSE*(1-s/10);
      const [px,pz]=arcPt(1.01,th);
      holePts.push(new T.Vector2(px,-pz));
    }
    holePts.push(new T.Vector2(FRNY_PXC+FRNY_RX*1.01,0));
    const hole=new T.Path(holePts);
    collar.holes=[hole];
    const geo=new T.ExtrudeGeometry(collar,{depth:.18,bevelEnabled:false});
    geo.rotateX(-Math.PI/2);
    geo.translate(0,topY-.188,0);
    geo.rotateY(FRNY_ANG);
    geo.translate(ox,0,oz);
    m.add(geo,'#ada9a0',4);
    // Sub-base sealing slab under the bike path (pz=9.15..11.8) strictly below bike path grade
    pit.box(20.6,.18,2.75,3.3,topY-.36,10.48,'#4d5747',0);
  }

  // 6) Lower-level glass atrium entrance tucked cleanly beneath the curved bay at pit floor level
  {
    const atrW=8.4, atrCx=2.6, atrH=3.32;
    // Recessed dark aluminum curtain-wall surround & warm interior lobby glow
    pit.box(atrW+.32,atrH+.18,.34,atrCx,pitY+atrH*.5,.08,bronze,2);
    pit.box(atrW,atrH-.12,.09,atrCx,pitY+atrH*.5,.24,glassGlow,5);
    // Vertical aluminum storefront mullions + horizontal transom bar
    for(let u=-1.55;u<=6.85;u+=1.38)pit.box(.075,atrH,.14,u,pitY+atrH*.5,.29,steel,2);
    pit.box(atrW+.10,.085,.14,atrCx,pitY+2.42,.29,steel,2);
    pit.box(atrW+.10,.12,.16,atrCx,pitY+.06,.29,bronze,2);
    // Central double glass entrance doors aligned directly with the central amphitheater staircase
    pit.box(2.58,2.44,.12,stairCx,pitY+1.22,.28,'#f3d896',5);
    for(const dx of [-1.26,0,1.26])pit.box(.075,2.48,.16,stairCx+dx,pitY+1.24,.32,steel,2);
    for(const dx of [-.14,.14])pit.box(.035,.46,.08,stairCx+dx,pitY+1.06,.37,'#d8dde2',2);
    // Projecting architectural limestone & dark-metal entrance canopy + recessed warm soffit glow bar
    pit.box(atrW+.60,.46,1.35,atrCx,pitY+atrH+.24,.64,limbWall,3);
    pit.box(atrW+.72,.12,1.44,atrCx,pitY+atrH+.52,.66,limbCap,3);
    pit.box(atrW+.48,.08,1.28,atrCx,pitY+atrH-.02,.60,bronze,2);
    pit.box(4.8,.05,.24,stairCx,pitY+atrH-.06,.72,'#ffe4a4',7);
    // Crisp architectural entrance sign on the canopy fascia
    pit.box(6.6,.34,.10,atrCx,pitY+atrH+.24,1.33,'#25292d',2);
    pit.label('FORNEY HALL OF CHEMICAL ENGINEERING',6.35,.32,atrCx,pitY+atrH+.24,1.40,'#ece4d2');
    // Flanking carriage sconces & dusk wall washes inside the sunken plaza
    for(const sx of [stairCx-1.65,stairCx+1.65]){
      forneySconce(pit,sx,pitY+2.28,.30,1.0);
    }
    if(washes){
      const [wx,wy,wz,wa]=pit.toLocal(stairCx,pitY+2.3,.45);
      washes.push([wx,wy,wz,wa,7.4,4.2,.30]);
    }
  }

  // 7) Dark vertical glazed stair tower bay (e5: px = -4.45..-1.65) rising from sunken plaza up to roof parapet
  {
    const stx=-3.05, stw=2.70;
    const towerTop=16.2;
    const towerH=towerTop-pitY;
    pit.box(stw+.28,towerH,.32,stx,pitY+towerH*.5,.08,bronze,2);
    for(let fl=0;fl<5;fl++){
      const fy=pitY+1.55+fl*3.25;
      if(fy+1.2>towerTop)break;
      pit.box(stw-.18,2.55,.10,stx,fy,.23,fl%2===0?glassGlow:glassCool,fl%2===0?5:6);
      pit.box(stw+.10,.34,.18,stx,fy+1.45,.26,'#363b40',2); // dark metal floor spandrel
    }
    for(const dx of [-stw*.5,0,stw*.5])pit.box(.08,towerH,.18,stx+dx,pitY+towerH*.5,.28,'#42484e',2);
    pit.box(stw+.44,.32,.40,stx,towerTop+.16,.18,limbCap,3);
  }
}

function forney(m,b,world){
  const washes=[];
  m.footprint(20.6,'#8c5849',1,-3.35);
  m.footprint(.12,'#57615a',2,17.13);
  frontage(m,b,(wall,span,edgeIdx)=>{
    wall.box(span+.10,.46,.27,0,16.96,.10,'#50665c',2);
    const skipLowerBelt=edgeIdx===5||edgeIdx===6;
    for(const [y,h] of [[.44,.56],[2.95,.31],[12.86,.27],[13.28,.15]]){
      if(skipLowerBelt&&y<1.0)continue;
      wall.box(span+.14,h,.19,0,y,.066,limestone,3);
    }
    // Crisp smooth light-grey concrete/limestone 1-story flat-roofed curved bay parapet coping along e7..e10
    if(edgeIdx>=7&&edgeIdx<=10){
      wall.box(span+.22,.34,.42,0,3.16,.18,'#cbc6bc',3);
      wall.box(span+.26,.11,.50,0,3.38,.20,'#dad5cb',3);
    }
    const count=Math.floor(span/3.1);
    for(let i=0;i<count;i++){
      const x=(i+.5-count/2)*span/count;
      // Warm architectural night-lit research lab & office windows (~78% finish=5 auto-varied, ~22% cool reflective finish=6)
      for(let fl=0;fl<4;fl++){
        if(edgeIdx===5)continue; // dark vertical glazed stair tower replaces standard windows on e5
        if(edgeIdx===6&&fl===0)continue; // lower-level glass atrium entrance occupies ground level of e6
        const [y,w,h]=[[1.55,1.05,1.16],[5.06,1.47,2.58],[9.36,1.47,2.67],[15.22,1.24,2.08]][fl];
        const seed=(edgeIdx*31+i*17+fl*13)%9;
        const lit=fl===0?seed!==1:seed<7;
        stoneWindow(wall,x,y,w,h,lit?'#e8c67e':'#445a65',lit?5:6);
      }
      if(edgeIdx!==5)wall.box(.26,9.54,.17,x-span/count/2,8,.08,'#905e50',1);
      // Warm bronze belt-course wall sconces along the long SW (DSAI) and SE (Engineering Mall) public facades
      if(span>45&&i%2===1&&Math.abs(x)>3.6){
        forneySconce(wall,x,3.16,.17,.92);
        const [wx,wy,wz,wa]=wall.toLocal(x,3.55,.22);
        washes.push([wx,wy,wz,wa,2.8,2.9,.24]);
      }
    }
  });
  // 0) NE Sunken Amphitheater Entrance facing Stadium Mall Dr / Physics Building
  addForneyAmphitheater(m,b,world,washes);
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

function addPhysicsNorthwesternEntrance(entry,washes){
  // Monumental 1941 Scholer Architecture Northwestern Ave (East) main entrance:
  // 3 recessed double-door portals framed by fluted Indiana limestone pilasters & carved medallions,
  // surmounted by 3 tall vertical glass-block stair/lobby window bays flanked by brick piers,
  // crowned by a carved limestone PHYSICS frieze with flanking relief panels.
  const stone='#c3baa7', stoneCap='#d2cab8', stoneDeep='#a99f8b';
  const physBrick='#855649', bronze='#282c30', glassBlock='#ebd08f';

  // Backing masonry reveal slab spanning full height (grounded into plinth)
  entry.box(10.6,13.6,.36,0,6.65,.12,physBrick,1);
  // 4 tall projecting red-brown brick structural piers flanking the 3 tall vertical glass-block bays
  for(const px of [-4.55,-1.58,1.58,4.55]){
    entry.box(px===4.55||px===-4.55?1.15:.84,8.65,.54,px,8.35,.26,physBrick,1);
    entry.box(px===4.55||px===-4.55?1.24:.92,.24,.62,px,4.02,.28,stone,3);
    entry.box(px===4.55||px===-4.55?1.24:.92,.22,.62,px,12.56,.28,stone,3);
  }

  // Lower monumental Indiana limestone portal surround + 4 fluted limestone pilasters
  entry.box(10.4,3.88,.44,0,2.08,.22,stone,3);
  for(const px of [-4.22,-1.44,1.44,4.22]){
    entry.box(.72,3.62,.58,px,2.04,.30,stoneCap,3);
    // 3 vertical classical fluting ribs on each limestone pilaster face
    for(const fx of [-.20,0,.20])entry.box(.08,3.26,.09,px+fx,2.04,.60,stoneDeep,3);
    entry.box(.82,.22,.66,px,.32,.32,stone,3);
    entry.box(.82,.24,.68,px,3.82,.34,stoneCap,3);
  }

  // 3 recessed double doors + carved limestone lintels & relief medallions
  for(const dx of [-2.83,0,2.83]){
    entry.box(2.14,2.86,.32,dx,1.76,.32,'#26221e',0); // deep portal reveal
    doorway(entry,dx,.42,1.94,2.56,.44,'#ebd08c',5);
    entry.box(2.18,.22,.48,dx,3.18,.42,stoneCap,3); // carved door lintel
    entry.box(1.76,.05,.24,dx,2.98,.52,'#ffe4a4',7); // recessed portal soffit glow
    entry.box(.48,.48,.10,dx,3.62,.52,stoneCap,3); // carved limestone relief medallion
  }

  // Projecting molded limestone intermediate entablature above the 3 entry portals
  entry.box(10.8,.38,.76,0,4.12,.38,stoneCap,3);

  // 3 tall vertical glass-block stair/lobby window bays (y = 4.55 .. 12.15)
  for(const dx of [-3.06,0,3.06]){
    const bw=dx===0?2.16:2.04;
    entry.box(bw+.28,7.75,.28,dx,8.35,.26,stone,3); // limestone jamb surround
    entry.box(bw,7.48,.10,dx,8.35,.38,glassBlock,5); // warm backlit translucent glass-block panel
    entry.box(.06,7.48,.07,dx,8.35,.44,'#a8a092',3);
    for(const gy of [6.0,8.35,10.7])entry.box(bw,.055,.07,dx,gy,.44,'#a8a092',3);
  }

  // Crowned carved Indiana limestone frieze reading PHYSICS + flanking carved relief panels
  entry.box(11.2,1.16,.64,0,13.18,.34,stone,3);
  entry.box(11.6,.22,.82,0,13.86,.42,stoneCap,3);
  entry.label('PHYSICS',5.2,.68,0,13.18,.68);
  for(const side of [-1,1]){
    const rx=side*4.15;
    entry.box(2.15,.82,.14,rx,13.18,.68,stoneDeep,3);
    entry.box(1.72,.52,.10,rx,13.18,.75,stoneCap,3);
  }

  // Grounded monumental limestone entry steps, stepped cheek walls, dark-bronze handrails & sconces
  stairs(entry,9.2,.44,4);
  for(const side of [-1,1]){
    entry.box(.48,.96,2.42,side*4.82,.48,1.18,stone,3);
    entry.box(.56,.08,2.50,side*4.82,.98,1.18,stoneCap,3);
    forneySconce(entry,side*4.68,2.78,.52,1.18);
    if(washes){
      const [wx,wy,wz,wa]=entry.toLocal(side*4.68,3.2,.60);
      washes.push([wx,wy,wz,wa,3.2,3.6,.28]);
    }
  }
  for(const rx of [-4.4,0,4.4]){
    entry.box(.045,.88,.045,rx,1.10,.55,bronze,2);
    entry.box(.045,.88,.045,rx,.48,2.25,bronze,2);
    entry.box(.045,.05,1.82,rx,1.18,1.40,bronze,2);
  }
  if(washes){
    const [wx,wy,wz,wa]=entry.toLocal(0,6.8,.62);
    washes.push([wx,wy,wz,wa,9.4,7.8,.22]);
  }
}

function addPhysicsSouthEntrance(m,b,world,entryY,washes){
  // South Courtyard Entrance (e2, (61.8,-124.5)) facing tree-shaded courtyard toward MSEE.
  // Width kept <= 8.2m so it cleanly clears the MSEE skybridge (1033674918) at px = +4.76!
  const se=mappedEntry(m,b,61.8,-124.5);
  const dy=world.ground(61.8,-124.5)+.28-entryY;
  const stone='#c2b9a6', stoneCap='#d1c9b7', bronze='#272b30', warmGlass='#ecd08d';

  // Full 3-bay tall vertical portal frame with 4 limestone pilasters (y = dy .. dy + 11.1)
  se.box(8.1,11.3,.32,0,dy+5.55,.12,'#845649',1);
  for(const px of [-3.82,-1.28,1.28,3.82]){
    se.box(.54,11.2,.48,px,dy+5.58,.24,stone,3);
    se.box(.62,.18,.56,px,dy+11.18,.28,stoneCap,3);
  }
  // Intermediate lintel band & crowning limestone entablature
  se.box(8.25,.38,.58,0,dy+3.62,.30,stone,3);
  se.box(8.45,.14,.68,0,dy+3.86,.34,stoneCap,3);
  se.box(8.4,.52,.64,0,dy+11.42,.32,stone,3);
  se.box(8.65,.16,.76,0,dy+11.74,.36,stoneCap,3);

  // 3 glazed vestibule doors at base + 3 tall upper vertical lobby glass bays with warm dusk glow
  for(const dx of [-2.55,0,2.55]){
    se.box(1.92,2.72,.08,dx,dy+1.84,.32,warmGlass,5);
    se.box(.065,2.76,.11,dx,dy+1.84,.36,'#9d9e91',2);
    se.box(1.96,.07,.11,dx,dy+2.62,.36,'#9d9e91',2);
    se.box(1.94,.05,.24,dx,dy+3.36,.46,'#ffe4a4',7); // warm soffit downlight
    // Tall vertical lobby window bay above each vestibule door
    se.box(1.96,6.65,.10,dx,dy+7.45,.30,warmGlass,5);
    for(const hy of [dy+6.2,dy+8.7])se.box(2.00,.14,.14,dx,hy,.36,stone,3);
  }

  // Concrete/limestone entry landing + 3 exterior steps (seated deep into grade) + bronze handrails
  const landH=.48;
  se.box(8.4,landH+.45,1.45,0,dy+(landH-.45)*.5,.72,'#9c978d',4);
  se.box(8.52,.07,1.52,0,dy+landH+.03,.72,stoneCap,3);
  for(let s=0;s<3;s++){
    const sy=dy+landH-(s+1)*.16;
    const sz=1.45+s*.42+.21;
    se.box(7.8,Math.max(.24,sy-(dy-.42)),.44,0,(sy+dy-.42)*.5,sz,'#948f85',4);
  }
  for(const rx of [-3.72,-1.28,1.28,3.72]){
    se.box(.045,.88,.045,rx,dy+landH+.44,.95,bronze,2);
    se.box(.045,.88,.045,rx,dy+.44,2.55,bronze,2);
    se.box(.045,.05,1.72,rx,dy+landH*.5+.88,1.75,bronze,2);
  }
  for(const side of [-1,1]){
    forneySconce(se,side*4.18,dy+2.68,.44,1.08);
    if(washes){
      const [wx,wy,wz,wa]=se.toLocal(side*4.18,dy+3.1,.52);
      washes.push([wx,wy,wz,wa,3.0,3.4,.26]);
    }
  }
}

function addPhysicsEmbankmentRun(wall,b,world,entryY,u0,u1,outDepth,stepBrick=true){
  // Stepped brick-and-limestone embankment retaining wall + mulched planting bed + sloped lawn retaining curb
  // Sampled along exact world.ground() so the building base seats cleanly with ZERO floating gaps!
  const len=u1-u0;
  if(len<2.6)return;
  const segs=Math.max(1,Math.round(len/10.5));
  const segLen=len/segs;
  const stoneCap='#d0c8b5', embBrick='#845649', curbCol='#a9a499';
  const shrubCols=['#2f4d2d','#3b5e36','#476d40','#3d5f38','#4e7445'];

  for(let i=0;i<segs;i++){
    const su0=u0+i*segLen, su1=su0+segLen, su=(su0+su1)*.5;
    const [wx, ,wz]=wall.toLocal(su,0,outDepth*.5);
    const gWall=world.ground(b.x+wx,b.z+wz)-entryY;
    const [ox, ,oz]=wall.toLocal(su,0,outDepth);
    const gOut=world.ground(b.x+ox,b.z+oz)-entryY;
    const topCurb=Math.max(gWall,gOut)+.42;
    const botCurb=Math.min(gWall,gOut)-.48;
    const curbH=topCurb-botCurb;

    // Grounded outer stepped brick-and-limestone retaining wall & overhanging limestone coping cap
    wall.box(segLen+.12,curbH,.30,su,(topCurb+botCurb)*.5,outDepth,stepBrick?embBrick:curbCol,stepBrick?1:4);
    wall.box(segLen+.18,.08,.38,su,topCurb+.04,outDepth,stoneCap,3);
    // Mulched foundation planting bed fill seated between building wall and retaining curb
    if(outDepth>1.05){
      wall.box(segLen+.06,curbH-.12,outDepth-.22,su,(topCurb+botCurb)*.5-.06,outDepth*.5,'#3d2e23',0);
      // Organic low foundation evergreens nestled inside the mulched bed
      const nShrub=Math.max(1,Math.floor(segLen/6.8));
      for(let k=0;k<nShrub;k++){
        const bx=su0+(k+.5)*segLen/nShrub;
        const hash=Math.abs(Math.sin(bx*9.31+i*4.17)*1000)%1;
        const rx=.58+hash*.20, ry=.40+hash*.16, rz=.48+hash*.14;
        wall.bush(rx,ry,rz,bx,topCurb+.18,outDepth*.52,shrubCols[(i+k)%shrubCols.length],(i+k)*1.3);
      }
    }
  }
  // End return cheek walls closing the planting bed cleanly back to the building facade
  for(const eu of [u0,u1]){
    const [ex, ,ez]=wall.toLocal(eu,0,outDepth*.5);
    const gE=world.ground(b.x+ex,b.z+ez)-entryY;
    wall.box(.26,.92,outDepth,eu,gE-.04,outDepth*.5,stepBrick?embBrick:curbCol,stepBrick?1:4);
  }
}

function addPhysicsSwEntranceAndEmbankments(m,b,world,entryY,washes){
  // 1) West / SW Engineering Mall Entrance on e1 ((30.2, -117.7)) opposite Forney Hall:
  // Raised concrete/limestone landing + symmetrical double exterior steps + crisp light-metal handrails
  const sw=mappedEntry(m,b,30.2,-117.7);
  const dy=world.ground(30.2,-117.7)+.28-entryY;
  const stone='#c2b9a6', stoneCap='#d2cab8', conc='#a9a49a', metal='#cfd5db';

  // Limestone portal frame & double glazed doors with warm vestibule glow
  sw.box(5.4,4.2,.34,0,dy+2.62,.16,stone,3);
  sw.box(5.75,.34,.72,0,dy+4.86,.34,stoneCap,3);
  doorway(sw,0,dy+.84,2.85,2.92,.36,'#ecd08d',5);
  sw.box(2.9,.46,.08,0,dy+4.04,.35,'#f0d494',5);
  sw.box(3.1,.05,.24,0,dy+4.64,.48,'#ffe4a4',7);
  for(const side of [-1,1])forneySconce(sw,side*2.18,dy+3.18,.42,1.02);

  // Raised concrete/limestone landing (y = dy + 0.84m above local grade, deep grounded skirt)
  const landH=.84;
  sw.box(7.4,landH+.55,1.72,0,dy+(landH-.55)*.5,.86,conc,4);
  sw.box(7.56,.09,1.82,0,dy+landH+.04,.86,stoneCap,3);
  // Front limestone parapet cheek wall at landing center with flanking symmetrical double exterior steps!
  sw.box(2.0,.42,.26,0,dy+landH+.21,1.66,stone,3);
  sw.box(2.12,.08,.34,0,dy+landH+.46,1.66,stoneCap,3);
  // Symmetrical double exterior steps descending on BOTH left & right front bays
  for(const side of [-1,1]){
    const flightX=side*2.25;
    for(let s=0;s<5;s++){
      const sy=dy+landH-(s+1)*.168;
      const sz=1.72+s*.36+.18;
      sw.box(2.55,Math.max(.22,sy-(dy-.48)),.38,flightX,(sy+dy-.48)*.5,sz,stoneCap,3);
    }
    // Crisp brushed light-metal handrails flanking each symmetrical step flight
    for(const rx of [flightX-1.18,flightX+1.18]){
      sw.box(.04,.88,.04,rx,dy+landH+.44,1.68,metal,2);
      sw.box(.04,.88,.04,rx,dy+.44,3.44,metal,2);
      sw.box(.042,.042,1.88,rx,dy+landH*.5+.88,2.56,metal,2);
    }
    // Side landing light-metal guardrails
    sw.box(.04,.88,.04,side*3.62,dy+landH+.44,.25,metal,2);
    sw.box(.04,.88,.04,side*3.62,dy+landH+.44,1.62,metal,2);
    sw.box(.042,.042,1.42,side*3.62,dy+landH+.88,.94,metal,2);
  }
  if(washes){
    const [wx,wy,wz,wa]=sw.toLocal(0,dy+3.6,.52);
    washes.push([wx,wy,wz,wa,6.2,4.4,.24]);
  }

  // 2) Stepped brick-and-limestone embankment retaining walls, mulched beds & sloped lawn curbs
  // e1 (SW facing Stadium Mall Dr opposite Forney): flank the SW entrance cleanly (e1 spans px -22.5..+14.5)
  addPhysicsEmbankmentRun(sw,b,world,entryY,-21.4,-4.2,2.15,true);
  addPhysicsEmbankmentRun(sw,b,world,entryY,4.2,13.6,2.15,true);

  // e3 (East / Northwestern Ave sloped embankment flanking main monumental entrance, spans -34.2..+33.7)
  const eastW=mappedEntry(m,b,60.8,-167.8);
  addPhysicsEmbankmentRun(eastW,b,world,entryY,-32.5,-6.2,2.35,true);
  addPhysicsEmbankmentRun(eastW,b,world,entryY,6.2,31.8,2.35,true);

  // West/NW sloped facades (e11, e13, e15, e17) & SW junction wing (e0): seat cleanly into sloped grade!
  const ring=b.ring;
  const winding=ring.reduce((a,[x,z],i)=>a+x*ring[(i+1)%ring.length][1]-z*ring[(i+1)%ring.length][0],0);
  const edgeWall=(idx)=>{
    const [ax,az]=ring[idx], [bx,bz]=ring[(idx+1)%ring.length];
    const dx=bx-ax, dz=bz-az, span=Math.hypot(dx,dz);
    const ang=Math.atan2(dz,-dx)+(winding<0?Math.PI:0);
    return [front(m,(ax+bx)/2-b.x,(az+bz)/2-b.z,ang),span];
  };
  for(const [ei,depth,isBrick] of [[0,.82,true],[11,2.10,true],[13,.82,true],[15,1.85,true],[17,1.95,true]]){
    const [w,span]=edgeWall(ei);
    addPhysicsEmbankmentRun(w,b,world,entryY,-span*.5+.7,span*.5-.7,depth,isBrick);
  }
}

function addPhysicsBaseLightwellsAndRoofTrim(m,b,world,entryY){
  // Continuous Indiana limestone belt course + semi-sunken basement limestone-trimmed window lightwells
  // + crisp salmon-red standing-seam metal hipped roof perimeter eave trim across Physics's major facades.
  const beltY=b.y+1.78-entryY;
  const roofEaveY=b.y+17.42-entryY;
  const stone='#c1b8a5', stoneCap='#d1c9b7', wellDark='#222528', grate='#2d3237';
  const roofMetal='#a25343', roofSeam='#874133';
  const ring=b.ring;
  const winding=ring.reduce((a,[x,z],i)=>a+x*ring[(i+1)%ring.length][1]-z*ring[(i+1)%ring.length][0],0);

  // Skip ranges on edges where portals/skybridge sit so lightwells never collide with doors or steps
  const skipRanges={
    1:[[-.5,8.4]], // SW entrance (30.2,-117.7) sits at u=+3.95 relative to e1 midpoint
    2:[[-3.8,9.6]], // South Courtyard entrance (u=+1.0) + MSEE skybridge (u=+5.76..+8.75)
    3:[[-6.2,6.8]], // Northwestern Ave monumental entrance (u=+0.27)
  };

  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%ring.length];
    const dx=bx-ax, dz=bz-az, span=Math.hypot(dx,dz);
    if(span<8.5)continue;
    const ang=Math.atan2(dz,-dx)+(winding<0?Math.PI:0);
    const wall=front(m,(ax+bx)/2-b.x,(az+bz)/2-b.z,ang);

    // 1) Crisp salmon-red standing-seam metal hipped roof perimeter fascia & upper eave trim
    wall.box(span+.28,.36,.40,0,roofEaveY+.06,.18,roofMetal,2);

    // 2) Continuous Indiana limestone belt course unifying the brick facade and basement plinth
    wall.box(span+.18,.28,.26,0,beltY,.13,stone,3);

  // 3) Semi-sunken basement limestone-trimmed window lightwells on major public elevations
    if(i===1||i===2||i===3||i===11){
      const skips=skipRanges[i]||[];
      const bays=Math.floor((span-4.0)/7.6);
      for(let k=0;k<bays;k++){
        const u=(k+.5-bays/2)*7.6;
        if(skips.some(([s0,s1])=>u>=s0&&u<=s1))continue;
        const [wx, ,wz]=wall.toLocal(u,0,.45);
        const gY=world.ground(b.x+wx,b.z+wz)-entryY;
        const wellTop=gY+.26;
        const lit=(i*7+k*3)%3===0;
        // Semi-sunken limestone-trimmed basement window tucked cleanly at plinth base behind the lightwell
        wall.box(1.54,.54,.14,u,wellTop+.22,.11,stone,3);
        wall.box(1.28,.38,.08,u,wellTop+.22,.16,lit?'#8e784f':'#2e3f49',lit?0:6);
        // Projecting grounded limestone lightwell curb box + recessed dark steel safety grate
        wall.box(1.88,.54,.68,u,wellTop-.27,.36,stoneCap,3);
        wall.box(1.56,.06,.48,u,wellTop+.01,.34,grate,2);
      }
    }
  }
}

const entryDetails=[
  [74340895,[60.8,-167.8],(entry,m,b,world,entryY)=>{
    const washes=[];
    addPhysicsNorthwesternEntrance(entry,washes);
    addPhysicsSouthEntrance(m,b,world,entryY,washes);
    addPhysicsSwEntranceAndEmbankments(m,b,world,entryY,washes);
    addPhysicsBaseLightwellsAndRoofTrim(m,b,world,entryY);
    addPhysicsCourtyard(m,b,world,entryY);
    addForneyWashMesh(m.model,washes,world?.evening);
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
