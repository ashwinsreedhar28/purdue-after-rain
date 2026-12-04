import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const steel='#32383a', darkIron='#24292b', brushed='#586163';
const board='#8d6443', boardDark='#7d573a';
const gold='#cfa856', goldMuted='#b89650';
const stoneBase='#8e8679', stoneWall='#b7ad9c', stoneCap='#ccc3b4', mulch='#33261d';
const material=new T.MeshLambertMaterial({vertexColors:true});
const transform=new T.Object3D();
const up=new T.Vector3(0,1,0);
const hash=(x,z,s)=>((Math.imul(Math.round(x*131)^(Math.round(z*73)<<7)^s,1597334677)>>>0)%8191)/8190;

function model(build){
  const parts=[];
  function add(source,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const geometry=source.index?source.toNonIndexed():source;
    if(geometry!==source)source.dispose();
    if(rx)geometry.rotateX(rx);
    if(ry)geometry.rotateY(ry);
    if(rz)geometry.rotateZ(rz);
    const rgb=new T.Color(color),count=geometry.attributes.position.count;
    const colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)rgb.toArray(colors,i*3);
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    geometry.translate(x,y,z);
    parts.push(geometry);
  }
  build({
    box:(w,h,d,x,y,z,color,rx=0,ry=0,rz=0)=>add(new T.BoxGeometry(w,h,d),color,x,y,z,rx,ry,rz),
    cylinder:(a,b,h,x,y,z,color,segs=7,open=false,rx=0,ry=0,rz=0)=>add(new T.CylinderGeometry(a,b,h,segs,1,open),color,x,y,z,rx,ry,rz),
    rail:(radius,length,x,y,z,color,segs=5)=>add(new T.CylinderGeometry(radius,radius,length,segs,1,true).rotateZ(Math.PI/2),color,x,y,z),
    rod:(from,to,rt,rb,color,segs=5)=>{
      const a=new T.Vector3(...from),b=new T.Vector3(...to),d=b.clone().sub(a);
      const geo=new T.CylinderGeometry(rt,rb,d.length(),segs,1,true);
      geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()));
      add(geo,color,(a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5);
    },
    mound:(rad,sx,sy,sz,x,y,z,color)=>{
      const geo=new T.SphereGeometry(rad,5,4);
      geo.scale(sx,sy,sz);
      add(geo,color,x,y,z);
    },
  });
  const geometry=mergeGeometries(parts);
  parts.forEach(part=>part.dispose());
  return geometry;
}

// Warm slatted cedar wood + curved dark cast-iron legs & armrests
function bench(){
  return model(({box,rail,rod})=>{
    for(const x of [-.84,.84]){
      // Grounded foot pads sunk slightly into pavement/lawn
      box(.09,.12,.46,x,-.02,.02,darkIron);
      // Curved cast-iron front & rear leg uprights
      rod([x,.03,.19],[x,.45,.17],.032,.038,steel,5);
      rod([x,.03,-.18],[x,.46,-.20],.032,.038,steel,5);
      // Seat cradle & reclined backrest spine
      box(.056,.055,.46,x,.445,-.01,steel);
      rod([x,.45,-.21],[x,.93,-.30],.028,.034,steel,5);
      // Sculpted cast-iron armrest loop
      rod([x,.45,.19],[x,.65,.16],.024,.026,darkIron,5);
      rod([x,.65,.16],[x,.67,-.23],.026,.026,darkIron,5);
    }
    // Center leg support bracket & bottom tie rail
    box(.048,.43,.34,0,.22,-.02,darkIron);
    rail(.028,1.72,0,.24,-.04,steel,5);
    // Warm slatted cedar seat boards (ergonomic gentle slope)
    const seatZ=[-.175,-.048,.078,.202];
    seatZ.forEach((z,i)=>box(1.94,.044,.098,0,.485-.005*i,z,i%2?boardDark:board,.04));
    // Reclined slatted backrest boards
    const back=[[0,.635,-.245],[0,.765,-.270],[0,.892,-.294]];
    back.forEach(([x,y,z],i)=>box(1.94,.096,.042,x,y,z,i%2?boardDark:board,-.18));
  });
}

// Architectural Purdue campus trash/recycling receptacle with wood slats & rain hood
function bin(){
  return model(({box,cylinder})=>{
    cylinder(.255,.275,.14,0,-.01,0,darkIron,7,true);
    cylinder(.265,.235,.72,0,.40,0,steel,7,true);
    cylinder(.278,.278,.055,0,.76,0,goldMuted,7,false);
    cylinder(.275,.275,.045,0,.11,0,darkIron,7,true);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(.048,.58,.038,Math.sin(a)*.252,.43,Math.cos(a)*.252,i%2?'#5b4737':'#695340',0,a,0);
    }
    // Rain hood struts & beveled architectural canopy cap
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+Math.PI/4;
      box(.032,.14,.032,Math.sin(a)*.22,.85,Math.cos(a)*.22,darkIron);
    }
    cylinder(.14,.295,.11,0,.95,0,darkIron,7,false);
    cylinder(.145,.145,.025,0,1.01,0,brushed,7,false);
  });
}

// Sleek Purdue inverted-U-loop campus bike rack (4 tubular steel hoops on twin anchor rails)
function rack(){
  return model(({box,rail,rod})=>{
    // Twin flush anchor rails with sunk foot plates
    for(const z of [-.27,.27]){
      box(1.76,.035,.065,0,.018,z,darkIron);
      for(const x of [-.82,.82])box(.07,.10,.09,x,-.03,z,darkIron);
      box(.045,.042,.072,-.86,.02,z,goldMuted);
      box(.045,.042,.072,.86,.02,z,goldMuted);
    }
    // 4 clean inverted-U tubular hoops
    for(const x of [-.69,-.23,.23,.69]){
      rod([x,.02,-.27],[x,.60,-.27],.026,.028,steel,5);
      rod([x,.02,.27],[x,.60,.27],.026,.028,steel,5);
      rod([x,.60,-.27],[x,.72,-.16],.025,.026,brushed,5);
      rod([x,.60,.27],[x,.72,.16],.025,.026,brushed,5);
      rod([x,.72,-.16],[x,.72,.16],.026,.026,brushed,5);
    }
    rail(.016,1.42,0,.18,0,darkIron,5);
  });
}

// Crisp black & Old Gold Purdue campus bollard
function bollard(){
  return model(({cylinder})=>{
    cylinder(.128,.142,.15,0,-.02,0,darkIron,7,false);
    cylinder(.088,.098,.78,0,.43,0,'#262b2d',8,true);
    cylinder(.097,.097,.048,0,.64,0,gold,8,true);
    cylinder(.095,.095,.048,0,.73,0,gold,8,true);
    cylinder(.082,.092,.045,0,.83,0,darkIron,8,true);
    cylinder(.035,.082,.040,0,.87,0,brushed,8,false);
  });
}

// Indiana-limestone low seat-wall planter with lush greenery top (1 instanced draw call)
function planterWall(){
  return model(({box,mound})=>{
    // Sunk weathered limestone footing so planters sit solidly on gentle grades
    box(3.38,.20,1.32,0,-.02,0,stoneBase);
    // Warm Indiana limestone ashlar wall body + crisp horizontal reveal groove
    box(3.24,.44,1.18,0,.28,0,stoneWall);
    box(3.16,.04,1.12,0,.50,0,stoneBase);
    // Overhanging beveled Indiana-limestone seat coping cap framing the soil recess
    box(3.40,.085,.25,0,.555,-.51,stoneCap);
    box(3.40,.085,.25,0,.555,.51,stoneCap);
    box(.25,.085,.82,-1.575,.555,0,stoneCap);
    box(.25,.085,.82,1.575,.555,0,stoneCap);
    // Recessed dark damp mulch soil bed
    box(2.78,.06,.76,0,.515,0,mulch);
    // Layered lush boxwood & ornamental grass greenery top
    mound(.42,1.15,.68,.88,-1.02,.70,.05,'#395732');
    mound(.44,1.18,.74,.92,-.38,.74,-.04,'#48693c');
    mound(.45,1.20,.78,.94,.34,.75,.04,'#3f6036');
    mound(.41,1.12,.68,.86,1.02,.69,-.05,'#517342');
    mound(.34,1.05,.62,.82,-.68,.64,.14,'#5a7c46');
    mound(.34,1.05,.62,.82,.72,.64,-.12,'#446539');
    // Subtle Purdue golden ornamental plumes in the center of the bed
    mound(.28,.85,1.12,.72,-.04,.84,.02,'#9c8544');
    mound(.22,.78,.98,.66,.16,.80,-.06,'#ad934c');
  });
}

// Heritage Purdue ornamental cast-iron streetlamp with gold collar & architectural luminaire
function lamp(){
  return model(({box,cylinder,rod})=>{
    // Grounded cast-iron plinth & fluted tapered base pedestal
    box(.32,.20,.32,0,-.02,0,darkIron);
    cylinder(.108,.158,.64,0,.38,0,'#2c3234',7,true);
    cylinder(.132,.132,.07,0,.72,0,steel,7,false);
    // Purdue Old Gold collar ring
    cylinder(.102,.106,.065,0,.80,0,gold,7,true);
    // Tapered pole shaft + upper gold band + top finial
    cylinder(.042,.076,3.62,0,2.63,0,'#303638',6,true);
    cylinder(.058,.058,.052,0,4.20,0,gold,6,true);
    cylinder(.050,.056,.12,0,4.48,0,darkIron,6,false);
    cylinder(.012,.042,.14,0,4.61,0,goldMuted,5,true);
    // Curved gooseneck bracket arm + diagonal scroll brace
    rod([0,4.28,0],[.28,4.61,0],.034,.040,darkIron,5);
    rod([.28,4.61,0],[.54,4.55,0],.030,.034,darkIron,5);
    rod([0,3.92,0],[.31,4.45,0],.020,.022,steel,5);
    // Architectural bell/acorn luminaire housing
    cylinder(.09,.25,.14,.54,4.53,0,'#272d2f',8,false);
    cylinder(.268,.268,.040,.54,4.455,0,darkIron,8,true);
    cylinder(.025,.055,.065,.54,4.63,0,goldMuted,6,false);
  });
}

// Upgraded CityBus glass transit shelter with architectural steel frame & cedar bench
function busShelter(){
  return model(({box,cylinder})=>{
    for(const x of [-1.76,1.76])for(const z of [-.62,.58]){
      box(.16,.14,.16,x,-.02,z,darkIron);
      box(.09,.248*10,.09,x,1.26,z,steel);
      cylinder(.062,.062,.05,x,.55,z,goldMuted,8);
    }
    // Cantilevered architectural roof canopy + fascia trim + bright underside soffit
    box(3.88,.14,1.64,0,2.58,0,'#2b3234');
    box(3.92,.045,1.68,0,2.65,0,darkIron);
    box(3.56,.03,1.38,0,2.50,0,'#d4ccbc');
    // Rear & side glass mullion frame rails
    box(3.62,.075,.09,0,.20,-.62,steel);
    box(3.52,.09,.07,0,1.28,-.62,steel);
    box(3.54,.095,.08,0,2.36,-.62,steel);
    for(const x of [-1.76,1.76]){
      box(.07,.07,1.20,x,.20,-.02,steel);
      box(.07,.07,1.20,x,2.36,-.02,steel);
    }
    // Warm slatted cedar passenger bench on steel brackets
    for(const z of [-.48,-.35,-.22])box(2.38,.05,.10,0,.49,z,board);
    box(2.38,.09,.045,0,.74,-.54,boardDark);
    for(const x of [-.92,.92])box(.075,.50,.36,x,.24,-.35,darkIron);
  });
}

function shelterGlassGeometry(){
  const parts=[
    new T.PlaneGeometry(3.44,2.04).translate(0,1.29,-.63),
    new T.PlaneGeometry(1.12,2.04).rotateY(Math.PI/2).translate(-1.76,1.29,-.02),
    new T.PlaneGeometry(1.12,2.04).rotateY(Math.PI/2).translate(1.76,1.29,-.02),
  ];
  const merged=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());
  return merged;
}

function shelterSign(){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#e8dfc5';ctx.fillRect(0,0,256,64);
  ctx.fillStyle='#1c3133';ctx.fillRect(5,5,246,54);
  ctx.fillStyle='#d4b782';ctx.fillRect(10,10,236,2);ctx.fillRect(10,52,236,2);
  ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#f6ebd0';ctx.fillText('CITYBUS · CAMPUS LOOP',128,33);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return new T.MeshBasicMaterial({map:texture,side:T.DoubleSide});
}

function lampHaloTexture(){
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=128;
  const ctx=canvas.getContext('2d');
  // Top half (y 0..64): warm radial lantern halo
  const halo=ctx.createRadialGradient(32,32,2,32,32,30);
  halo.addColorStop(0,'rgba(255,232,175,0.92)');
  halo.addColorStop(.32,'rgba(250,190,102,0.44)');
  halo.addColorStop(.70,'rgba(235,152,64,0.12)');
  halo.addColorStop(1,'rgba(235,148,58,0)');
  ctx.fillStyle=halo;ctx.fillRect(0,0,64,64);
  // Bottom half (y 64..128): soft downward after-rain mist cone
  const cone=ctx.createRadialGradient(32,70,2,32,96,34);
  cone.addColorStop(0,'rgba(255,216,144,0.34)');
  cone.addColorStop(.45,'rgba(242,176,88,0.14)');
  cone.addColorStop(1,'rgba(235,156,68,0)');
  ctx.fillStyle=cone;ctx.fillRect(0,64,64,64);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

function lampHaloGeometry(){
  const parts=[];
  function quad(w,h,y,yaw,vMin,vMax){
    const g=new T.PlaneGeometry(w,h).toNonIndexed();
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,vMin+uv.getY(i)*(vMax-vMin));
    g.rotateY(yaw).translate(0,y,0);
    parts.push(g);
  }
  // Crossed glowing lantern halo around fixture head
  quad(1.9,1.9,0,0,.51,.99);
  quad(1.9,1.9,0,Math.PI/2,.51,.99);
  // Crossed soft downward light-pool mist cone beneath fixture
  quad(3.5,3.9,-2.05,Math.PI/4,.02,.48);
  quad(3.5,3.9,-2.05,-Math.PI/4,.02,.48);
  const merged=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());
  return merged;
}

function inCoreCampus(x,z){
  // Bell Tower / Centennial Mall / WALC, Engineering Mall, Memorial Mall / Stewart / PMU, State Street
  return (x>-68&&x<88&&z>62&&z<235)||
    (x>-48&&x<48&&z>-68&&z<70)||
    (x>-48&&x<285&&z>315&&z<480)||
    (x>-60&&x<640&&z>480&&z<568);
}

export function buildProps(scene,world){
  function instance(geometry,surface,locations,offset=0){
    const mesh=new T.InstancedMesh(geometry,surface,locations.length);
    for(let i=0;i<locations.length;i++){
      const [x,z,angle]=locations[i];
      transform.position.set(x,world.ground(x,z)+.30+offset,z);
      transform.rotation.set(0,angle,0);
      transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
    }
    scene.add(mesh);
    return mesh;
  }

  // Spatial guards to keep props & streetlamps strictly clear of doorways, roads, bike paths, and walkways
  const entranceCells=new Map();
  if(world.entrances){
    for(const e of world.entrances){
      const key=Math.floor(e.x/12)+','+Math.floor(e.z/12);
      if(!entranceCells.has(key))entranceCells.set(key,[]);
      entranceCells.get(key).push(e);
    }
  }
  function nearEntrance(x,z,minDist=3.6){
    const cx=Math.floor(x/12),cz=Math.floor(z/12);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const list=entranceCells.get((cx+dx)+','+(cz+dz));
      if(!list)continue;
      for(const e of list)if(Math.hypot(x-e.x,z-e.z)<minDist)return true;
    }
    return false;
  }

  const walkTypes=new Set(['footway','path','pedestrian','steps','cycleway']);
  const driveCells=new Map(), cycleCells=new Map(), walkCells=new Map();
  function indexSegment(map,ax,az,bx,bz,hw){
    const len=Math.hypot(bx-ax,bz-az);
    if(len<.2)return;
    const seg=[ax,az,bx,bz,hw];
    for(let d=0;d<=len;d+=14){
      const px=ax+(bx-ax)*d/len,pz=az+(bz-az)*d/len;
      const key=Math.floor(px/20)+','+Math.floor(pz/20);
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(seg);
    }
  }
  for(const [type,name,width,points] of world.roads){
    if(type==='corridor'||/tunnel/i.test(name))continue;
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i];
      if(type==='cycleway')indexSegment(cycleCells,ax,az,bx,bz,width*.5);
      else if(type==='footway'||type==='path'||type==='steps')indexSegment(walkCells,ax,az,bx,bz,width*.5);
      else if(!walkTypes.has(type))indexSegment(driveCells,ax,az,bx,bz,width*.5);
    }
  }
  function nearestSeg(map,x,z){
    const cx=Math.floor(x/20),cz=Math.floor(z/20);
    let margin=Infinity,seg=null,px=0,pz=0;
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const list=map.get((cx+dx)+','+(cz+dz));
      if(!list)continue;
      for(const s of list){
        const [ax,az,bx,bz,hw]=s;
        const vx=bx-ax,vz=bz-az,l2=vx*vx+vz*vz||1;
        const t=T.MathUtils.clamp(((x-ax)*vx+(z-az)*vz)/l2,0,1);
        const qx=ax+vx*t,qz=az+vz*t;
        const m=Math.hypot(x-qx,z-qz)-hw;
        if(m<margin){margin=m;seg=s;px=qx;pz=qz;}
      }
    }
    return {margin,seg,px,pz};
  }
  const marginOf=(map,x,z)=>nearestSeg(map,x,z).margin;

  function clearSpot(x,z,walkPad=.55,cyclePad=.95,drivePad=.90){
    if(world.buildingAt(x,z))return false;
    if(Math.hypot(x+10,z-20)<9.5)return false;           // Spawn plaza clear
    if(Math.hypot(x-.8,z+4.7)<13.0)return false;          // Engineering Fountain basin clear
    if(Math.hypot(x+22.7,z-145.9)<5.4)return false;       // Bell Tower archway base clear
    if(nearEntrance(x,z))return false;
    if(marginOf(driveCells,x,z)<drivePad)return false;
    if(marginOf(cycleCells,x,z)<cyclePad)return false;
    if(marginOf(walkCells,x,z)<walkPad)return false;
    return true;
  }

  // Footprint-aware check for 3.40m x 1.32m limestone planters so corners never protrude into bike paths or walkways
  const planterSamples=[[0,0],[1.65,.64],[1.65,-.64],[-1.65,.64],[-1.65,-.64],[0,.64],[0,-.64]];
  function clearPlanter(x,z,angle){
    if(Math.hypot(x+10,z-20)<9.5)return false;
    if(Math.hypot(x-.8,z+4.7)<13.2)return false;
    if(Math.hypot(x+22.7,z-145.9)<6.0)return false;
    if(nearEntrance(x,z,3.6))return false;
    const c=Math.cos(angle),s=Math.sin(angle);
    for(const [lx,lz] of planterSamples){
      const px=x+lx*c+lz*s,pz=z-lx*s+lz*c;
      if(world.buildingAt(px,pz))return false;
      if(marginOf(driveCells,px,pz)<.55)return false;
      if(marginOf(cycleCells,px,pz)<.45)return false;
      if(marginOf(walkCells,px,pz)<.20)return false;
    }
    return true;
  }

  const placements=[[],[],[],[]], planters=[], occupied=new Set(), planterCells=new Set();
  const caps=[145,115,115,130];

  // Curated limestone seat-wall planters in hero Purdue plazas (verified clear of bike paths, roads & footways)
  const heroPlanters=[
    // Bell Tower & Centennial Mall promenade framing (clear of the x=-3.8 bike path)
    [-22.6,125.0,0],
    [9.8,92.5,Math.PI/2],[9.8,110.5,Math.PI/2],
    // Engineering Mall plaza edges
    [-14.5,-15.5,.35],
    // Memorial Mall / Stewart / PMU / State Street plazas
    [4.2,390,Math.PI/2],
    [164,458,0],[208,458,0],
    [338,522,0],[436,522,0],
  ];
  for(const [x,z,angle] of heroPlanters){
    const pid=Math.round(x/10)+','+Math.round(z/10);
    if(!clearPlanter(x,z,angle)||planterCells.has(pid))continue;
    planterCells.add(pid);
    occupied.add(Math.round(x/8)+','+Math.round(z/8));
    planters.push([x,z,angle]);
  }

  // Two-pass walkway furnishing: prioritize core Purdue malls/plazas first so iconic spaces are richly furnished
  for(const coreOnly of [true,false]){
    for(const [type,,width,points] of world.roads){
      if(!['footway','path','pedestrian','living_street'].includes(type))continue;
      for(let index=1;index<points.length;index++){
        const [ax,az]=points[index-1],[bx,bz]=points[index],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
        if(len<10)continue;
        const midCore=inCoreCampus((ax+bx)*.5,(az+bz)*.5);
        if(midCore!==coreOnly)continue;
        const angle=Math.atan2(-dz,dx);
        const step=coreOnly?16:22;
        for(let length=5+hash(ax,az,73)*8;length<len-4;length+=step){
          const sign=hash(ax+length,az,2)>.52?1:-1;
          const off=(width*.5+1.18)*sign;
          const x=ax+(dx*length-dz*off)/len,z=az+(dz*length+dx*off)/len;
          const id=Math.round(x/8)+','+Math.round(z/8);
          if(occupied.has(id)||!clearSpot(x,z))continue;
          // Add extra limestone seat-wall planters along core pedestrian plazas when footprint is fully clear
          if(coreOnly&&planters.length<46&&hash(x,z,613)>.80&&clearPlanter(x,z,angle)){
            const pid=Math.round(x/18)+','+Math.round(z/18);
            if(!planterCells.has(pid)){
              planterCells.add(pid);
              occupied.add(id);
              planters.push([x,z,angle]);
              continue;
            }
          }
          occupied.add(id);
          // Favor benches slightly more on core Purdue malls & Bell Tower walkways
          const r=hash(x,z,907);
          const kind=coreOnly?(r<.36?0:r<.58?1:r<.80?2:3):Math.min(3,Math.floor(r*4));
          if(placements[kind].length<caps[kind]){
            placements[kind].push([x,z,angle+(kind===0&&sign<0?Math.PI:0)]);
          }
        }
      }
    }
  }

  const meshes=[bench,bin,rack,bollard].map((make,i)=>instance(make(),material,placements[i]));
  for(const mesh of meshes)mesh.castShadow=true;

  const planterMesh=planters.length?instance(planterWall(),material,planters):null;
  if(planterMesh){
    planterMesh.name='Limestone campus planters';
    planterMesh.castShadow=true;
    planterMesh.receiveShadow=true;
  }

  // Ornamental Purdue streetlamps — nudge any lamp colliding with bike lanes, roads, or stairs outside the curb
  function lampClear(x,z){
    if(world.buildingAt(x,z))return false;
    return marginOf(driveCells,x,z)>=.55&&marginOf(cycleCells,x,z)>=.55&&marginOf(walkCells,x,z)>=.25;
  }
  const lampPoints=[];
  for(const [lx,lz] of world.lamps){
    let x=lx,z=lz,ok=lampClear(x,z);
    if(!ok){
      const checks=[
        {...nearestSeg(driveCells,x,z),need:.72},
        {...nearestSeg(cycleCells,x,z),need:.72},
        {...nearestSeg(walkCells,x,z),need:.45},
      ].sort((a,b)=>(a.margin-a.need)-(b.margin-b.need));
      const worst=checks[0];
      if(worst.seg){
        const [ax,az,bx,bz,hw]=worst.seg;
        const len=Math.hypot(bx-ax,bz-az)||1;
        const nx=-(bz-az)/len,nz=(bx-ax)/len;
        const side=((x-worst.px)*nx+(z-worst.pz)*nz)>=0?1:-1;
        for(const s of [side,-side]){
          for(const extra of [worst.need,worst.need+.6]){
            const cx=worst.px+nx*(hw+extra)*s,cz=worst.pz+nz*(hw+extra)*s;
            if(lampClear(cx,cz)){x=cx;z=cz;ok=true;break;}
          }
          if(ok)break;
        }
      }
    }
    if(ok)lampPoints.push([x,z,hash(x,z,11)*Math.PI*2]);
  }
  instance(lamp(),material,lampPoints);
  const glow=new T.MeshBasicMaterial({color:'#f8d09c'});
  glow.color.setRGB(1.06,.63,.32);
  const lampHeads=lampPoints.map(([x,z,angle])=>[x+.54*Math.cos(angle),z-.54*Math.sin(angle),angle]);
  instance(new T.CylinderGeometry(.175,.105,.12,6),glow,lampHeads,4.39);

  // Single InstancedMesh for warm streetlamp lantern halos & after-rain light pools (0 midday draw calls!)
  const haloMaterial=new T.MeshBasicMaterial({
    map:lampHaloTexture(),
    transparent:true,
    opacity:.0,
    blending:T.AdditiveBlending,
    depthWrite:false,
    side:T.DoubleSide,
  });
  const lampHalos=instance(lampHaloGeometry(),haloMaterial,lampHeads,4.36);
  lampHalos.name='Streetlamp halos';
  lampHalos.visible=false;

  // Upgraded CityBus glass shelters with warm evening interior LED strip light
  const shelters=[[-970,249,.02],[467,520,-.02],[-188,-486,Math.PI/2]];
  const glass=new T.MeshLambertMaterial({color:'#8ba7ae',transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false});
  instance(busShelter(),material,shelters);
  instance(shelterGlassGeometry(),glass,shelters);
  instance(new T.PlaneGeometry(1.90,.38).translate(0,2.34,.64),shelterSign(),shelters);
  const shelterLights=instance(new T.BoxGeometry(2.74,.042,.15).translate(0,2.47,-.04),glow,shelters);
  shelterLights.name='Bus shelter lights';

  return (_camera,tier)=>{
    const evening=world.evening.value;
    glow.color.setRGB(.44+1.06*evening,.36+.40*evening,.25+.12*evening);
    const haloAlpha=Math.max(0,(evening-.10)/.90);
    haloMaterial.opacity=haloAlpha*(tier===0?.40:.72);
    lampHalos.visible=haloAlpha>.02;
    shelterLights.visible=evening>.14;
    if(tier!==undefined){
      const minor=tier>0;
      meshes[1].visible=minor;
      meshes[3].visible=minor;
      if(planterMesh)planterMesh.visible=minor;
    }
  };
}
