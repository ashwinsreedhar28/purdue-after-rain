import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

export const mcdonaldBranches=[
  {id:256640455,branch:'Stadium Avenue',address:'605 W Stadium Ave.',arrival:[60,-294,.03],lookAt:[53,-273],sign:[75.5,-291.5],nwSign:[33.2,-258.4]},
  {id:116427228,branch:'State Street',address:'124 E State St.',arrival:[756,642,.03],lookAt:[765,662],sign:[779,644]},
];

// Standalone West Lafayette restaurant buildings upgraded from inflated OSM boxes to photo-referenced 1-story landmarks.
export const standaloneRestaurantSpecs=[
  {id:116427250,name:'Triple XXX Family Restaurant',height:5.3,style:'triplexxx',frontHint:[695.4,648.6]},
  {id:116427243,name:"O'Bryan's Nine Irish Brothers",height:5.6,style:'nineirish',frontHint:[884.1,627.8]},
  {id:116427235,name:"Bruno's Pizza",height:5.4,style:'brunos',frontHint:[905.0,692.0]},
  {id:71497490,name:'Chipotle',height:5.0,style:'chipotle',frontHint:[565.0,570.0],sideHint:[581.8,547.3]},
  {id:116427259,name:"Wendy's",height:4.7,style:'wendys',frontHint:[991.1,773.0]},
  {id:71497488,name:'Panda Express',height:5.0,style:'panda',frontHint:[493.0,431.7],sideHint:[510.2,413.6]},
  {id:283273595,name:'La Hacienda',height:5.3,style:'lahacienda',frontHint:[923.2,581.0],sideHint:[948.5,599.0]},
  {id:116427223,name:"Jimmy John's",height:4.9,style:'jimmyjohns',frontHint:[459.1,513.7],sideHint:[445.0,526.0]},
];

export const standaloneRestaurantIds=new Set(standaloneRestaurantSpecs.map(s=>s.id));
export const standaloneRestaurantHeights=Object.fromEntries(standaloneRestaurantSpecs.map(s=>[s.id,s.height]));
export const standaloneRestaurantFronts=Object.fromEntries(standaloneRestaurantSpecs.map(s=>[s.id,s.frontHint]));

function drawGoldenArches(ctx,x,y,w,h){
  ctx.save();
  ctx.translate(x,y);ctx.scale(w/100,h/65);
  // Subtle warm drop glow behind the arches so they read cleanly on dark charcoal or brick
  ctx.shadowColor='rgba(255,199,44,0.42)';
  ctx.shadowBlur=6;
  ctx.fillStyle='#ffc72c';
  ctx.beginPath();ctx.moveTo(3,64);
  ctx.bezierCurveTo(3,28,12,0,28,0);
  ctx.bezierCurveTo(40,0,47,15,50,31);
  ctx.bezierCurveTo(53,15,60,0,72,0);
  ctx.bezierCurveTo(88,0,97,28,97,64);
  ctx.lineTo(85,64);ctx.bezierCurveTo(85,28,79,6,72,6);
  ctx.bezierCurveTo(64,6,58,24,57,64);ctx.lineTo(43,64);
  ctx.bezierCurveTo(42,24,36,6,28,6);
  ctx.bezierCurveTo(21,6,15,28,15,64);
  ctx.closePath();ctx.fill();
  ctx.restore();
}

function makeSignTexture(w,h,draw){
  if(typeof document==='undefined')return new T.MeshBasicMaterial({color:'#efe7d8'});
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,alphaTest:.08});
}

function label(ctx,text,x,y,size,color,family='system-ui, sans-serif',weight='bold',maxW){
  ctx.fillStyle=color;
  ctx.font=`${weight} ${size}px ${family}`;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  if(maxW)ctx.fillText(text,x,y,maxW);else ctx.fillText(text,x,y);
}

function drawPandaEmblem(ctx,cx,cy,r){
  ctx.save();
  ctx.translate(cx,cy);
  ctx.fillStyle='#c41d25';
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#fff6e6';ctx.lineWidth=r*.09;ctx.stroke();
  // Ears
  ctx.fillStyle='#191819';
  for(const s of [-1,1]){
    ctx.beginPath();ctx.arc(s*r*.46,-r*.42,r*.21,0,Math.PI*2);ctx.fill();
  }
  // White panda head
  ctx.fillStyle='#fffaf2';
  ctx.beginPath();ctx.ellipse(0,r*.04,r*.58,r*.52,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#191819';ctx.lineWidth=r*.06;ctx.stroke();
  // Tilted black eye patches & bright eyes
  ctx.fillStyle='#191819';
  for(const s of [-1,1]){
    ctx.save();ctx.translate(s*r*.22,-r*.02);ctx.rotate(s*-.32);
    ctx.beginPath();ctx.ellipse(0,0,r*.14,r*.19,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fffaf2';ctx.beginPath();ctx.arc(s*-.03*r,-r*.04,r*.045,0,Math.PI*2);ctx.fill();
    ctx.restore();
    ctx.fillStyle='#191819';
  }
  // Nose & mouth
  ctx.beginPath();ctx.ellipse(0,r*.18,r*.11,r*.075,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#191819';ctx.lineWidth=r*.055;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(-r*.08,r*.24,r*.09,0.2,Math.PI*.85);ctx.stroke();
  ctx.beginPath();ctx.arc(r*.08,r*.24,r*.09,Math.PI*.15,Math.PI*.8);ctx.stroke();
  ctx.restore();
}

// Extract ring edges with outward normals, local tangents, neighbor-wall clearance, and street-face scoring
function analyzeRing(building,frontHint,sideHint=null,world=null){
  const {ring,x,z}=building;
  const area=ring.reduce((total,[ax,az],i)=>{
    const [bx,bz]=ring[(i+1)%ring.length];
    return total+ax*bz-az*bx;
  },0);
  const sign=Math.sign(area)||1;
  const edges=[];
  let frontEdge=null, backEdge=null, sideEdge=null;
  for(let i=0;i<ring.length;i++){
    const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];
    const length=Math.hypot(c-a,d-b);
    if(length<1.1)continue;
    const tx=(c-a)/length, tz=(d-b)/length;
    const nx=tz*sign, nz=-tx*sign;
    const px=(a+c)/2-x, pz=(b+d)/2-z;
    const wx=px+x, wz=pz+z;
    const angle=Math.atan2(-tz,tx);
    const faceYaw=Math.atan2(nx,nz);
    const toHintX=frontHint[0]-wx, toHintZ=frontHint[1]-wz;
    const hintDist=Math.hypot(toHintX,toHintZ)||1;
    const facing=(toHintX*nx+toHintZ*nz)/hintDist;
    const score=facing*length-hintDist*.22;
    let sideFacing=-1, sideScore=-1e6;
    if(sideHint){
      const sx=sideHint[0]-wx, sz=sideHint[1]-wz;
      const sd=Math.hypot(sx,sz)||1;
      sideFacing=(sx*nx+sz*nz)/sd;
      sideScore=sideFacing*length-sd*.22;
    }
    let blocked=false;
    if(world){
      for(const dist of [2.1,3.8]){
        const hit=world.buildingAt(wx+nx*dist,wz+nz*dist);
        if(hit&&hit.id!==building.id){blocked=true;break;}
      }
    }
    const edge={px,pz,tx,tz,nx,nz,length,angle,faceYaw,facing,score,sideFacing,sideScore,blocked};
    edges.push(edge);
    if(length>4.5&&!blocked&&(!frontEdge||score>frontEdge.score))frontEdge=edge;
    if(length>4.5&&(!backEdge||facing<backEdge.facing))backEdge=edge;
  }
  if(!frontEdge){
    for(const e of edges)if(e.length>4.5&&(!frontEdge||e.score>frontEdge.score))frontEdge=e;
  }
  if(sideHint){
    for(const e of edges){
      if(e!==frontEdge&&e!==backEdge&&e.length>5.5&&!e.blocked&&(!sideEdge||e.sideScore>sideEdge.sideScore))sideEdge=e;
    }
  }
  return {edges,frontEdge,backEdge,sideEdge};
}

function edgeWall(builder,e){
  return (w,h,deep,along,height,offset,color,finish=0)=>
    builder.box(w,h,deep,e.px+along*e.tx+e.nx*offset,height,e.pz+along*e.tz+e.nz*offset,color,finish,e.angle);
}

function addPatioTable(builder,lx,ly,lz){
  // Compact stylized outdoor cafe table + 2 stools fused cleanly into the landmark mesh (zero extra draw calls!)
  builder.box(.88,.055,.88,lx,ly+.74,lz,'#3f3c39',2);
  builder.box(.08,.72,.08,lx,ly+.36,lz,'#2b2d30',2);
  builder.box(.42,.04,.42,lx,ly+.02,lz,'#2b2d30',2);
  for(const s of [-.66,.66]){
    builder.box(.36,.045,.36,lx+s,ly+.45,lz,'#5a4232',0);
    builder.box(.06,.44,.06,lx+s,ly+.22,lz,'#2b2d30',2);
  }
}

function addSignPlanes(model,planes){
  // Batch planes sharing the same material into a single draw call per material
  const byMat=new Map();
  for(const {mat,w,h,x,y,z,angle} of planes){
    const geo=new T.PlaneGeometry(w,h);
    if(angle)geo.rotateY(angle);
    geo.translate(x,y,z);
    let list=byMat.get(mat);
    if(!list){list=[];byMat.set(mat,list);}
    list.push(geo);
  }
  for(const [mat,geos] of byMat.entries()){
    const merged=geos.length===1?geos[0]:mergeGeometries(geos,false);
    if(geos.length>1)for(const g of geos)g.dispose();
    const sign=new T.Mesh(merged,mat);
    sign.matrixAutoUpdate=false;sign.updateMatrix();
    model.add(sign);
  }
}

function mcdSigns(){
  const arches=makeSignTexture(256,192,c=>{
    drawGoldenArches(c,18,16,220,160);
  });
  const archesBox=makeSignTexture(256,224,c=>{
    // Crisp dark architectural sign panel with bright McDonald's Golden Arches & subtle red/gold trim
    c.fillStyle='#212327';c.fillRect(0,0,256,224);
    c.fillStyle='#c8102e';c.fillRect(0,0,256,14);
    c.fillStyle='#ffc72c';c.fillRect(0,210,256,14);
    drawGoldenArches(c,24,30,208,162);
  });
  const wordmark=makeSignTexture(560,144,c=>{
    c.fillStyle='rgba(26,28,32,0.88)';c.fillRect(0,0,560,144);
    c.fillStyle='#ffc72c';c.fillRect(0,134,560,10);
    drawGoldenArches(c,18,22,118,94);
    c.font='800 64px system-ui, Arial, sans-serif';c.textBaseline='middle';c.textAlign='left';c.fillStyle='#fff9ef';
    c.fillText('McDonald’s',156,72,386);
  });
  const direction=makeSignTexture(320,116,c=>{
    c.fillStyle='#1f2125';c.fillRect(0,0,320,116);
    c.fillStyle='#c8102e';c.fillRect(0,0,320,10);
    c.strokeStyle='#ffc72c';c.lineWidth=4;c.strokeRect(6,14,308,96);
    c.fillStyle='#ffc72c';c.font='800 34px system-ui, Arial, sans-serif';c.textBaseline='middle';c.textAlign='center';
    c.fillText('DRIVE THRU',160,52);
    c.fillStyle='#f6efe0';c.font='700 20px system-ui, Arial, sans-serif';
    c.fillText('OPEN LATE · McCAFÉ',160,88);
  });
  const menuBoard=makeSignTexture(384,220,c=>{
    c.fillStyle='#171a1e';c.fillRect(0,0,384,220);
    // Triple modern backlit digital drive-thru menu screens
    for(let s=0;s<3;s++){
      const sx=10+s*124;
      c.fillStyle='#24292f';c.fillRect(sx,10,116,200);
      c.fillStyle=s===0?'#c8102e':s===1?'#ffc72c':'#2e5b3a';
      c.fillRect(sx+4,14,108,34);
      label(c,s===0?'COMBOS':s===1?'BURGERS':'McCAFÉ',sx+58,31,14,s===1?'#1e1915':'#fff8eb');
      // Colorful food photo tiles + menu text lines
      c.fillStyle=s===0?'#d98732':s===1?'#c95128':'#6e472f';
      c.fillRect(sx+8,54,44,34);
      c.fillStyle='#f3c846';
      c.fillRect(sx+58,54,48,34);
      c.fillStyle='#f4ead5';
      for(let r=0;r<5;r++){
        c.fillRect(sx+8,98+r*20,72,6);
        c.fillStyle='#ffc72c';c.fillRect(sx+86,98+r*20,22,6);
        c.fillStyle='#f4ead5';
      }
    }
  });
  return {arches,archesBox,wordmark,direction,menuBoard};
}

function addMcdPylon(builder,signage,art,sx,sz,bx,bz,by,world,yaw=0){
  const base=world.ground(sx,sz)-by;
  const lx=sx-bx, lz=sz-bz;
  const c=Math.cos(yaw), s=Math.sin(yaw);
  // Crisp tapered modern McDonald's street monument pylon
  builder.box(.46,5.8,.36,lx,base+2.9,lz,'#2b2e33',2,yaw);
  builder.box(.94,.42,.68,lx,base+.21,lz,'#5a5854',1,yaw);
  builder.box(2.34,1.98,.38,lx,base+5.45,lz,'#222428',2,yaw);
  builder.box(2.42,.12,.44,lx,base+6.48,lz,'#ffc72c',0,yaw);
  builder.box(1.88,.72,.28,lx,base+3.92,lz,'#1f2125',2,yaw);
  // Double-sided Golden Arches cabinet + DRIVE THRU reader board
  const offA=.21, offB=.16;
  signage.push({mat:art.archesBox,w:2.22,h:1.86,x:lx+s*offA,y:base+5.45,z:lz+c*offA,angle:yaw});
  signage.push({mat:art.archesBox,w:2.22,h:1.86,x:lx-s*offA,y:base+5.45,z:lz-c*offA,angle:yaw+Math.PI});
  signage.push({mat:art.direction,w:1.78,h:.64,x:lx+s*offB,y:base+3.92,z:lz+c*offB,angle:yaw});
  signage.push({mat:art.direction,w:1.78,h:.64,x:lx-s*offB,y:base+3.92,z:lz-c*offB,angle:yaw+Math.PI});
}

function addDriveThruCanopy(builder,signage,art,wx,wz,bx,bz,by,world,angle,faceYaw,nx,nz){
  // Modern McDonald's bright-yellow-roofed drive-thru order canopy + glowing digital menu board
  const base=world.ground(wx,wz)-by;
  const lx=wx-bx, lz=wz-bz;
  // Grounded charcoal planter/curb pad + twin structural steel posts
  builder.box(3.35,.22,1.15,lx,base+.11,lz,'#4b4e52',1,angle);
  const tx=Math.cos(angle), tz=-Math.sin(angle);
  for(const side of [-1.25,1.25]){
    builder.box(.18,3.05,.18,lx+tx*side,base+1.58,lz+tz*side,'#2c2f34',2,angle);
  }
  // Signature McDonald's bright yellow roof fascia & dark-charcoal soffit overhang
  builder.box(3.95,.28,2.15,lx,base+3.24,lz,'#ffc72c',0,angle);
  builder.box(3.85,.10,2.05,lx,base+3.06,lz,'#2b2d31',2,angle);
  // Digital triple-screen menu board cabinet mounted between the canopy posts
  builder.box(2.38,1.38,.26,lx,base+1.52,lz,'#1b1d21',2,angle);
  signage.push({mat:art.menuBoard,w:2.26,h:1.26,x:lx+nx*.15,y:base+1.52,z:lz+nz*.15,angle:faceYaw});
  signage.push({mat:art.menuBoard,w:2.26,h:1.26,x:lx-nx*.15,y:base+1.52,z:lz-nz*.15,angle:faceYaw+Math.PI});
}

function buildModernMcDonalds(scene,world,material){
  const art=mcdSigns();
  for(const branch of mcdonaldBranches){
    const building=world.buildings.find(item=>item.id===branch.id);
    if(!building)continue;
    const isStadium=branch.id===256640455;
    const builder=landmarkBuilder(scene,building,material);
    // Modern 2024 McDonald's stacked non-overlapping vertical footprint bands:
    // warm charcoal brick plinth -> sleek graphite composite body -> crisp matte-black parapet -> metallic coping
    builder.footprint(1.86,'#524d48',1,-1.30);  // charcoal masonry lower plinth
    builder.footprint(2.92,'#50545b',4,.56);    // modern architectural slate-graphite mid walls
    builder.footprint(.72,'#26292e',4,3.48);    // deep matte-black parapet fascia
    builder.footprint(.16,'#686d74',2,4.20);    // brushed aluminum roof coping

    const signage=[];
    const {edges,frontEdge,backEdge}=analyzeRing(building,branch.arrival);
    const {x,z}=building;

    const addDiningBays=(w,startU,endU,yCenter=1.82,bayH=2.36)=>{
      const span=endU-startU;
      if(span<1.8)return;
      const bays=Math.max(1,Math.round(span/2.35)), bw=span/bays;
      // Warm stone/limestone surround frame + dark bronze mullioned glowing dining glazing
      w(span+.16,.24,.18,(startU+endU)/2,.52,.09,'#b8b0a4',3);
      for(let j=0;j<bays;j++){
        const pos=startU+(j+.5)*bw;
        w(bw-.16,bayH,.10,pos,yCenter,.08,'#222529',0);
        w(bw-.30,bayH-.18,.06,pos,yCenter,.13,j%3===2?'#4c626b':'#ebc074',j%3===2?6:5);
        w(bw-.16,.06,.08,pos,yCenter+.56,.16,'#222529',0);
        w(.065,bayH,.08,pos,yCenter,.16,'#222529',0);
      }
    };

    const addFeatureTower=(e,w,along,towerW=4.4)=>{
      // Iconic modern McDonald's tall dark-charcoal & warm cedar-slat feature tower crowned by Golden Arches
      w(towerW,5.15,.46,along,2.58,.23,'#2a2d32',4);
      // Warm vertical cedar wood-slat accent strips flanking the tower
      for(const side of [-1,1]){
        w(.72,4.78,.52,along+side*(towerW*.5-.42),2.42,.26,'#9b6335',0);
        w(.08,4.68,.56,along+side*(towerW*.5-.42),2.42,.28,'#6d4220',0);
      }
      // Crisp Golden Yellow accent cornice bar across top of the feature tower
      w(towerW+.24,.20,.64,along,5.16,.32,'#ffc72c',0);
      // Bold illuminated Golden Arches emblem centered on the upper tower face
      const ax=e.px+along*e.tx+e.nx*.50, az=e.pz+along*e.tz+e.nz*.50;
      signage.push({mat:art.arches,w:2.45,h:1.82,x:ax,y:3.68,z:az,angle:e.faceYaw});
    };

    for(const e of edges){
      const w=edgeWall(builder,e);
      const isNwFace=isStadium&&e.length>22&&e.nx<-.5&&e.nz>.4; // 26.3m SW face directly on Northwestern Ave!
      const isNwCorner=isStadium&&e.length>10&&e.nx<-.4&&e.nz<-.6; // 12.4m NW drive-thru entry corner
      const isSeDining=isStadium&&e.length>4.5&&e.nx>.4&&e.nz>.5; // SE dining bays facing Wang Hall
      const isFront=e===frontEdge||(!isStadium&&e.length>7&&e.facing>.35);
      const isBack=!isStadium&&(e===backEdge||(e.length>5&&e.facing<-.35));

      // Matte-black parapet fascia & crisp brushed roof coping rail
      w(e.length+.08,.68,.20,0,3.84,.09,'#232529',4);
      w(e.length+.12,.12,.26,0,4.24,.10,'#63676d',2);
      if(e.length<3.2)continue;

      if(isNwFace){
        // === 605 W Stadium Ave: Prominent 26.3m Northwestern Ave Street Elevation ===
        // Warm limestone/stone architectural contrast band behind the drive-thru wing
        w(14.5,2.85,.12,-5.4,2.02,.06,'#bfb6a8',3);
        // Sweeping bright McDonald's Golden Yellow architectural eyebrow wrapping the dining half & corner
        w(11.6,.24,.92,7.2,3.44,.48,'#ffc72c',0);
        w(11.4,.08,.86,7.2,3.28,.45,'#25272b',2);
        // Tall Cedar + Charcoal Golden Arches Feature Tower facing directly onto Northwestern Ave!
        addFeatureTower(e,w,2.2,4.5);
        // Expansive glowing floor-to-ceiling dining-room glazing on SE half (along = +4.8..+12.6)
        addDiningBays(w,4.8,12.5,1.82,2.38);
        // Dual modern Drive-Thru service windows (Pay at -8.6, Pickup at -2.4) with glowing interiors & canopies
        for(const wu of [-8.6,-2.4]){
          w(2.45,1.48,.16,wu,1.76,.11,'#202327',0);
          w(2.22,1.28,.10,wu,1.76,.16,'#efc372',5);
          w(2.60,.14,.36,wu,1.02,.18,'#8c9096',2);
          // Projecting charcoal + Golden-Yellow trimmed weather canopy over each drive-thru window
          w(3.45,.20,1.28,wu,2.86,.64,'#25272b',2);
          w(3.52,.10,1.34,wu,2.98,.66,'#ffc72c',0);
        }
        // Warm cedar wood-slat architectural panel between the two drive-thru windows
        w(2.2,2.90,.24,-5.5,2.00,.12,'#9b6335',0);
        // Bold illuminated "McDonald's" wordmark along upper Northwestern Ave fascia
        signage.push({
          mat:art.wordmark,w:5.8,h:1.38,
          x:e.px-5.5*e.tx+e.nx*.28,y:3.96,z:e.pz-5.5*e.tz+e.nz*.28,
          angle:e.faceYaw,
        });
      }else if(isNwCorner){
        // === NW Corner facing Stadium Ave / Drive-Thru Order Bay ===
        w(e.length*.76,2.82,.14,0,2.00,.07,'#9b6335',0); // warm cedar corner wrap
        w(e.length*.86,.24,.78,0,3.44,.40,'#ffc72c',0);  // sweeping golden brow wrap
        addDiningBays(w,-3.2,3.2,1.85,1.85);
        // Dual bright-yellow-roofed drive-thru order canopies & glowing menu boards matching aerial photo!
        addDriveThruCanopy(builder,signage,art,38.4,-284.4,x,z,building.y,world,e.angle,e.faceYaw,e.nx,e.nz);
        addDriveThruCanopy(builder,signage,art,44.2,-288.2,x,z,building.y,world,e.angle,e.faceYaw,e.nx,e.nz);
      }else if(isFront){
        // === Main Entrance & Dining Front (NE parking lot at Stadium Ave / Front at State St) ===
        w(e.length*.88,.24,.90,0,3.44,.46,'#ffc72c',0);
        w(e.length*.86,.08,.84,0,3.28,.43,'#24262a',2);
        // Warm cedar wood-slat entrance portal framing the center vestibule
        const portalW=Math.min(4.4,e.length*.32);
        w(portalW,3.62,.36,0,1.81,.18,'#9b6335',0);
        w(portalW+.28,.22,1.08,0,3.38,.54,'#222428',2);
        // Double glass entry doors with vertical brushed-chrome pulls
        w(2.20,2.46,.10,0,1.24,.38,'#ebc074',5);
        w(.09,2.46,.12,0,1.24,.41,'#222529',0);
        w(.06,.56,.10,-.15,1.16,.44,'#d8dce0',0);
        w(.06,.56,.10,.15,1.16,.44,'#d8dce0',0);
        // Expansive floor-to-ceiling glowing dining-room windows flanking the entry portal
        addDiningBays(w,-e.length*.48,-portalW*.54,1.82,2.38);
        addDiningBays(w,portalW*.54,e.length*.48,1.82,2.38);
        // On State Street branch, put the tall Golden Arches feature tower right on its primary front facade!
        if(!isStadium&&e===frontEdge){
          addFeatureTower(e,w,e.length*.30,4.1);
        }
        // Subtle outdoor patio tables outside the main front dining windows
        if(e===frontEdge){
          for(const side of [-1,1]){
            const along=side*Math.min(e.length*.32,4.4);
            const tx=e.px+along*e.tx+e.nx*2.25, tz=e.pz+along*e.tz+e.nz*2.25;
            if(!world.buildingAt(x+tx,z+tz)){
              addPatioTable(builder,tx,world.ground(x+tx,z+tz)-building.y,tz);
            }
          }
        }
      }else if(isSeDining){
        // === SE Dining Corner facing Wang Hall & parking ===
        w(e.length*.86,.22,.72,0,3.44,.38,'#ffc72c',0);
        addDiningBays(w,-e.length*.44,e.length*.44,1.84,2.24);
      }else if(isBack){
        // === State Street branch Drive-Thru side ===
        w(2.35,1.46,.16,0,1.74,.11,'#ebc074',5);
        w(2.50,.14,.32,0,1.00,.15,'#9e9582',3);
        w(3.55,.22,1.35,0,2.80,.62,'#25272b',2);
        w(3.60,.10,1.40,0,2.92,.64,'#ffc72c',0);
        const mx=x+e.px+e.tx*3.4+e.nx*2.9, mz=z+e.pz+e.tz*3.4+e.nz*2.9;
        addDriveThruCanopy(builder,signage,art,mx,mz,x,z,building.y,world,e.angle,e.faceYaw,e.nx,e.nz);
      }else if(e.length>5){
        // Clean architectural side windows + subtle golden accent trim
        w(e.length*.72,.18,.48,0,3.46,.24,'#ffc72c',0);
        addDiningBays(w,-e.length*.42,e.length*.42,1.88,1.92);
      }else if(isStadium&&e.length>=3.2){
        // North Stadium Ave articulated service/back-of-house bays: warm limestone & cedar cladding + clerestory accent + golden brow!
        w(e.length-.2,2.78,.14,0,1.98,.07,'#c4bbb0',3);
        w(e.length-.3,.52,.18,0,2.76,.10,'#9b6335',0);
        w(e.length*.86,.18,.44,0,3.44,.22,'#ffc72c',0);
        w(e.length*.62,.88,.10,0,2.02,.13,'#24272c',0);
        w(e.length*.54,.70,.06,0,2.02,.17,'#ebc074',5);
      }
    }

    if(frontEdge){
      const e=frontEdge;
      signage.push({mat:art.wordmark,w:5.4,h:1.32,x:e.px+e.nx*.28,y:3.96,z:e.pz+e.nz*.28,angle:e.faceYaw});
    }
    // Primary street pylon sign (W Stadium Ave / E State St)
    addMcdPylon(builder,signage,art,branch.sign[0],branch.sign[1],x,z,building.y,world,0);
    // Secondary prominent Northwestern Ave pylon sign for 605 W Stadium Ave so Golden Arches shine along NW Ave!
    if(branch.nwSign){
      addMcdPylon(builder,signage,art,branch.nwSign[0],branch.nwSign[1],x,z,building.y,world,0.68);
    }

    const model=builder.finish('McDonald’s · '+branch.branch);
    addSignPlanes(model,signage);
  }
}

// === ICONIC STANDALONE WEST LAFAYETTE RESTAURANTS ===

function buildTripleXxx(scene,world,building,material,spec){
  const builder=landmarkBuilder(scene,building,material);
  // 1929 Indiana's oldest drive-in "on the hill": cream diner base + iconic orange & black Art Deco horizontal/vertical striping!
  builder.footprint(1.30,'#46423d',4,-.75);   // deep hilltop foundation base
  builder.footprint(2.55,'#efe7d6',3,.55);    // crisp retro white/cream diner body
  builder.footprint(.32,'#1e1c1b',0,3.10);    // black Art Deco racing stripe
  builder.footprint(.64,'#e06222',0,3.42);    // iconic Triple XXX pumpkin-orange frieze
  builder.footprint(.28,'#1e1c1b',0,4.06);    // upper black trim band
  builder.footprint(.58,'#e06222',0,4.34);    // upper orange parapet band
  builder.footprint(.22,'#262422',2,4.92);    // parapet roof coping

  const {edges,frontEdge}=analyzeRing(building,spec.frontHint);
  const signage=[];

  for(const e of edges){
    const w=edgeWall(builder,e);
    const isStreet=e===frontEdge||e.facing>.18;
    // Retro vertical orange-and-black Art Deco accent ribs along the upper frieze
    const stripes=Math.max(3,Math.floor(e.length/1.15));
    for(let s=0;s<stripes;s++){
      const along=(s+.5-stripes/2)*(e.length/stripes);
      w(.36,1.18,.12,along,4.16,.07,s%2?'#1c1a19':'#eb6e28',0);
    }
    // Gleaming Art Deco horizontal chrome belt rails
    w(e.length+.14,.09,.18,0,3.12,.09,'#cfd5da',2);
    w(e.length+.14,.08,.18,0,4.06,.09,'#cfd5da',2);
    w(e.length+.16,.10,.22,0,4.94,.10,'#262422',2);

    if(e.length<3.5)continue;
    if(isStreet){
      // Wrap-around diner ribbon windows showing warm horseshoe-counter interior glow
      const bays=Math.max(2,Math.floor(e.length/2.15)), bw=e.length/bays;
      for(let j=0;j<bays;j++){
        const pos=(j+.5-bays/2)*bw;
        const isDoor=e===frontEdge&&j===Math.floor(bays/2);
        if(isDoor){
          w(1.85,2.42,.18,pos,1.76,.10,'#22201e',0);
          w(1.48,2.14,.10,pos,1.74,.18,'#f0bf6e',5);
          // Classic cantilevered orange-and-chrome entrance awning over front door
          w(3.4,.24,1.35,pos,3.02,.68,'#e06222',0);
          w(3.46,.09,1.40,pos,3.14,.70,'#d4dade',2);
          w(3.46,.10,1.40,pos,2.88,.70,'#1f1d1b',0);
        }else{
          w(bw-.22,1.62,.10,pos,2.04,.07,'#242220',0);
          w(bw-.36,1.44,.06,pos,2.04,.12,'#f0be6a',5);
          w(bw-.18,.08,.14,pos,1.22,.10,'#c6ccd1',2); // chrome sill
        }
      }
    }else if(e.length>5){
      const bays=Math.max(2,Math.floor(e.length/2.8)), bw=e.length/bays;
      for(let j=0;j<bays;j++){
        const pos=(j+.5-bays/2)*bw;
        w(bw-.6,1.42,.09,pos,2.08,.07,'#242220',0);
        w(bw-.76,1.26,.05,pos,2.08,.11,'#eab664',5);
      }
    }
  }

  // Iconic rooftop vintage neon sign structure ("TRIPLE XXX · FAMILY RESTAURANT · EST. 1929") mounted on steel struts
  if(frontEdge){
    const e=frontEdge;
    const roofY=5.14;
    for(const su of [-2.4,0,2.4]){
      builder.box(.12,1.35,.12,e.px+su*e.tx-e.nx*.55,roofY+.65,e.pz+su*e.tz-e.nz*.55,'#2a2b2d',2,e.angle);
    }
    builder.box(6.6,1.68,.26,e.px-e.nx*.45,roofY+1.45,e.pz-e.nz*.45,'#1d1b1a',2,e.angle);
    // Glowing orange neon border frame around rooftop sign cabinet
    builder.box(6.72,.10,.30,e.px-e.nx*.45,roofY+2.30,e.pz-e.nz*.45,'#ff7f2a',7,e.angle);
    builder.box(6.72,.10,.30,e.px-e.nx*.45,roofY+.60,e.pz-e.nz*.45,'#ff7f2a',7,e.angle);
    const roofSign=makeSignTexture(640,176,c=>{
      c.fillStyle='#1b1918';c.fillRect(0,0,640,176);
      c.strokeStyle='#ff8533';c.lineWidth=8;c.strokeRect(10,10,620,156);
      c.strokeStyle='#ffcb5c';c.lineWidth=2.5;c.strokeRect(20,20,600,136);
      // Iconic XXX circular emblem on left
      c.fillStyle='#e56320';c.beginPath();c.arc(88,88,54,0,Math.PI*2);c.fill();
      c.strokeStyle='#ffe19c';c.lineWidth=4;c.stroke();
      label(c,'XXX',88,90,40,'#1b1918','Georgia, serif','900');
      c.shadowColor='#ff7a1f';c.shadowBlur=12;
      label(c,'TRIPLE XXX',384,66,64,'#ffbe4d','Georgia, serif','900',450);
      c.shadowBlur=6;
      label(c,'FAMILY RESTAURANT · EST. 1929',384,126,23,'#fff0d1','system-ui, sans-serif','800',460);
      c.shadowBlur=0;
    });
    signage.push({mat:roofSign,w:6.45,h:1.62,x:e.px-e.nx*.28,y:roofY+1.45,z:e.pz-e.nz*.28,angle:e.faceYaw});
    signage.push({mat:roofSign,w:6.45,h:1.62,x:e.px-e.nx*.62,y:roofY+1.45,z:e.pz-e.nz*.62,angle:e.faceYaw+Math.PI});
  }

  // Historic covered Drive-In Canopy extending NNE behind Triple XXX across the parking lot (OSM way 955677964)
  {
    const cx=712.2, cz=634.7, yaw=-0.1658;
    const cosY=Math.cos(yaw), sinY=Math.sin(yaw);
    const cBox=(w,h,d,lx,ly,lz,color,finish=0)=>{
      const bx=cx+lx*cosY+lz*sinY-building.x;
      const bz=cz-lx*sinY+lz*cosY-building.z;
      builder.box(w,h,d,bx,ly,bz,color,finish,yaw);
    };
    const gAt=(lx,lz)=>world.ground(cx+lx*cosY+lz*sinY,cz-lx*sinY+lz*cosY)-building.y;

    const gMax=Math.max(gAt(0,10.5),gAt(0,0),gAt(0,-10.5));
    // Sit roof eaves right beneath the 1st-floor black-and-orange Art Deco frieze while maintaining >=2.95 m drive-in clearance
    const eaveBot=Math.max(3.04,gMax+2.95);

    // Corrugated white metal roof deck, low central ridge spine & standing-seam transverse ribs
    cBox(9.85,.14,22.0,0,eaveBot+.36,0,'#eeede7',4);
    cBox(1.85,.12,21.8,0,eaveBot+.46,0,'#e4e3dc',4);
    for(let rz=-10.0;rz<=10.01;rz+=2.0){
      cBox(9.72,.05,.10,0,eaveBot+.44,rz,'#d3d1c9',4);
    }
    // Dark warm timber underside ceiling soffit
    cBox(9.42,.08,21.5,0,eaveBot+.04,0,'#493222',0);
    // Wrap-around retro white gutter fascia, Triple XXX orange racing stripe & black drip edge
    cBox(9.92,.24,22.08,0,eaveBot+.24,0,'#f3f1eb',0);
    cBox(9.98,.11,22.14,0,eaveBot+.13,0,'#e06222',0);
    cBox(9.95,.07,22.11,0,eaveBot+.04,0,'#1e1c1b',0);

    // Stepped terrain-conformed central concrete carhop curb island
    for(const segZ of [-8.4,-4.2,0,4.2,8.4]){
      const gTop=gAt(0,segZ)+.18;
      cBox(1.48,.70,4.28,0,gTop-.35,segZ,'#c8c5bb',4);
    }
    // Painted yellow/black safety bumper nose at the north curb entrance
    cBox(1.52,.22,.28,0,gAt(0,-10.52)+.10,-10.54,'#d9a534',0);

    // 5 Triple XXX pumpkin-orange & black centerline columns + cantilevered transverse steel I-beams
    for(const pz of [-9.2,-4.6,0,4.6,9.2]){
      const g=gAt(0,pz);
      const colBot=g+.20, colTop=eaveBot-.06, colH=Math.max(1.8,colTop-colBot);
      cBox(.54,.55,.54,0,g+.06,pz,'#56544f',4);                  // concrete plinth base
      cBox(.34,colH,.34,0,colBot+colH*.5,pz,'#e06222',0);        // pumpkin-orange column shaft
      cBox(.40,.14,.40,0,colBot+.14,pz,'#1e1c1b',2);             // black base collar
      cBox(.42,.18,.42,0,colTop-.09,pz,'#1e1c1b',2);             // black steel capital collar
      cBox(9.26,.16,.18,0,eaveBot-.08,pz,'#22201f',2);           // cantilevered roof I-beam
      cBox(1.90,.12,.14,0,eaveBot-.20,pz,'#1e1c1b',2);           // central haunch bracket
    }

    // 8 warm under-canopy fluorescent light fixtures (clean white by day, warm glow at dusk/night)
    for(const lz of [-7.0,-2.3,2.3,7.0]){
      for(const lx of [-2.45,2.45]){
        cBox(.34,.06,2.16,lx,eaveBot-.01,lz,'#262423',2);
        cBox(.26,.06,2.04,lx,eaveBot-.05,lz,'#fff3cf',7);
      }
    }

    // 4 vintage drive-in carhop callbox / mini-menu stanchions along the central curb island
    for(const mz of [-6.9,-2.3,2.3,6.9]){
      const top=gAt(0,mz)+.18;
      cBox(.08,1.15,.08,0,top+.57,mz,'#c8ced4',2);
      cBox(.50,.36,.18,0,top+1.16,mz,'#1e1c1b',2);
      cBox(.56,.08,.24,0,top+1.36,mz,'#e06222',0);
      cBox(.42,.24,.20,0,top+1.15,mz,'#f8eac6',7);
    }

    // North-end fascia sign welcoming cars pulling in under the drive-in canopy (flush within fascia height)
    const driveInSign=makeSignTexture(512,64,c=>{
      c.fillStyle='#1c1a19';c.fillRect(0,0,512,64);
      c.fillStyle='#e06222';c.fillRect(0,0,512,8);c.fillRect(0,56,512,8);
      label(c,'TRIPLE XXX  ·  DRIVE-IN',256,33,30,'#ffcf6e','Georgia, serif','900',476);
    });
    const sx=cx+(-11.09)*sinY-building.x;
    const sz=cz+(-11.09)*cosY-building.z;
    signage.push({mat:driveInSign,w:5.6,h:.36,x:sx,y:eaveBot+.19,z:sz,angle:yaw+Math.PI});
  }

  const model=builder.finish(spec.name);
  addSignPlanes(model,signage);
}

function buildNineIrish(scene,world,building,material,spec){
  const builder=landmarkBuilder(scene,building,material);
  // Traditional Irish Pub: dark stone wainscot, rich hunter-green facade, warm oak timber pilasters, slate mansard roof
  builder.footprint(1.55,'#55534d',4,-.85);  // stone base wainscot
  builder.footprint(3.05,'#2d4e3a',1,.70);   // traditional Irish pub hunter-green paneled facade
  builder.footprint(.38,'#3d2a1e',0,3.75);   // warm dark oak cornice fascia
  builder.footprint(1.45,'#3d4348',2,4.13);  // dark-slate pub mansard roof crown

  const {edges,frontEdge}=analyzeRing(building,spec.frontHint);
  const signage=[];
  const {x,z}=building;

  for(const e of edges){
    const w=edgeWall(builder,e);
    const isStreet=e===frontEdge||e.facing>.2;
    // Projecting dark oak cornice & timber eaves trim
    w(e.length+.18,.34,.36,0,3.92,.14,'#2b1e16',0);
    w(e.length+.26,.14,.46,0,4.16,.18,'#1f1611',2);
    if(e.length<3.8)continue;

    const bays=Math.max(2,Math.floor(e.length/3.0)), bw=e.length/bays;
    for(let j=0;j<=bays;j++){
      const px=(j-bays/2)*bw;
      // Oak tavern half-timber pilasters
      w(.24,3.55,.20,px,2.15,.08,'#2e2017',0);
    }
    for(let j=0;j<bays;j++){
      const pos=(j+.5-bays/2)*bw;
      const isDoor=e===frontEdge&&j===Math.floor(bays/2);
      if(isDoor){
        // Traditional recessed timber pub entry vestibule + overhanging pitched porch canopy + brass lanterns
        w(2.65,3.25,.42,pos,1.62,.22,'#1b2e23',0);
        w(1.72,2.34,.12,pos,1.18,.44,'#472a1c',0);
        w(1.22,1.15,.08,pos,1.64,.50,'#e8ad56',5); // warm leaded upper door glass
        w(3.45,.26,1.38,pos,3.22,.68,'#1a2b21',2); // entry canopy
        // Warm brass tavern entry sconces
        for(const s of [-1.18,1.18]){
          w(.20,.32,.22,pos+s,2.22,.50,'#ffcf74',7);
        }
      }else if(isStreet||j%2===0){
        // Warm multi-pane Irish pub windows with muntin grid & brass sill
        w(bw-.72,1.86,.14,pos,2.12,.08,'#271b14',0);
        w(bw-.90,1.66,.07,pos,2.12,.14,'#e8ae54',5);
        w(.06,1.66,.09,pos,2.12,.17,'#271b14',0);
        w(bw-.90,.06,.09,pos,2.12,.17,'#271b14',0);
        w(bw-.62,.11,.24,pos,1.18,.12,'#a88a54',3); // warm sill ledge
      }
    }
    if(e===frontEdge){
      // Cozy pub sidewalk patio tables
      for(const s of [-1,1]){
        const tx=e.px+s*4.2*e.tx+e.nx*2.2, tz=e.pz+s*4.2*e.tz+e.nz*2.2;
        if(!world.buildingAt(x+tx,z+tz))addPatioTable(builder,tx,world.ground(x+tx,z+tz)-building.y,tz);
      }
    }
  }

  if(frontEdge){
    const e=frontEdge;
    const pubSign=makeSignTexture(640,168,c=>{
      c.fillStyle='#193224';c.fillRect(0,0,640,168);
      c.strokeStyle='#dfbd72';c.lineWidth=7;c.strokeRect(10,10,620,148);
      c.strokeStyle='#8f743e';c.lineWidth=2;c.strokeRect(20,20,600,128);
      // Classic golden shamrock emblem left & right
      for(const sx of [68,572]){
        c.fillStyle='#4aa35a';
        for(const [ox,oy] of [[0,-11],[-10,4],[10,4]]){
          c.beginPath();c.arc(sx+ox,82+oy,11,0,Math.PI*2);c.fill();
        }
        c.strokeStyle='#dfbd72';c.lineWidth=3;c.beginPath();c.moveTo(sx,86);c.lineTo(sx,106);c.stroke();
      }
      label(c,'O’BRYAN’S',320,38,22,'#e8cf91','Georgia, serif','bold');
      label(c,'NINE IRISH BROTHERS',320,84,42,'#faf0d2','Georgia, serif','bold',440);
      label(c,'TRADITIONAL IRISH PUB',320,130,20,'#dfbd72','system-ui, sans-serif','700');
    });
    builder.box(6.4,1.58,.22,e.px+e.nx*.46,4.78,e.pz+e.nz*.46,'#1b3424',0,e.angle);
    signage.push({mat:pubSign,w:6.2,h:1.50,x:e.px+e.nx*.59,y:4.78,z:e.pz+e.nz*.59,angle:e.faceYaw});
  }

  const model=builder.finish(spec.name);
  addSignPlanes(model,signage);
}

function buildBrunos(scene,world,building,material,spec){
  const builder=landmarkBuilder(scene,building,material);
  // Bruno's Pizza: warm heritage Indiana brick lower walls + dark-timber Swiss-chalet/tavern upper gable band & overhanging pitched eaves
  builder.footprint(1.45,'#665448',4,-.85);  // stone base
  builder.footprint(2.85,'#a35949',1,.60);   // warm Indiana brick body
  builder.footprint(.42,'#583b2a',0,3.45);   // warm chalet timber eave band
  builder.footprint(1.48,'#473c36',2,3.87);  // dark shingled pitched chalet roof crown

  const {edges,frontEdge}=analyzeRing(building,spec.frontHint);
  const signage=[];
  const {x,z}=building;

  for(const e of edges){
    const w=edgeWall(builder,e);
    const isStreet=e===frontEdge||e.facing>.18;
    // Overhanging chalet timber eaves + exposed wooden rafter tails
    w(e.length+.30,.24,.78,0,3.86,.32,'#3f291e',0);
    w(e.length+.36,.14,.84,0,4.04,.34,'#2d2522',2);
    const rafters=Math.max(4,Math.floor(e.length/1.8));
    for(let r=0;r<rafters;r++){
      const rx=(r+.5-rafters/2)*(e.length/rafters);
      w(.14,.22,.62,rx,3.68,.26,'#523526',0);
    }
    if(e.length<4)continue;
    const bays=Math.max(2,Math.floor(e.length/3.2)), bw=e.length/bays;
    for(let j=0;j<bays;j++){
      const pos=(j+.5-bays/2)*bw;
      const isDoor=e===frontEdge&&j===Math.floor(bays/2);
      if(isDoor){
        // Covered brick-pier porch portico welcoming guests into Bruno's
        w(4.2,.30,1.85,pos,3.15,.92,'#3f291e',0);
        for(const s of [-1.85,1.85]){
          w(.42,1.15,.42,pos+s,.58,1.62,'#7c3e32',1);
          w(.22,1.95,.22,pos+s,2.10,1.62,'#4a3022',0);
        }
        w(1.95,2.38,.14,pos,1.22,.16,'#3a251a',0);
        w(1.54,2.04,.08,pos,1.26,.22,'#ebb25b',5);
      }else if(isStreet||j%2===0){
        w(bw-.78,1.76,.14,pos,2.04,.08,'#3b271c',0);
        w(bw-.96,1.56,.07,pos,2.04,.14,'#ebae58',5);
        // Classic timber window shutters flanking the pizzeria glass
        for(const s of [-1,1])w(.28,1.74,.10,pos+s*(bw*.5-.26),2.04,.11,'#5e242a',0);
      }
    }
    if(e===frontEdge){
      for(const s of [-1,1]){
        const tx=e.px+s*4.8*e.tx+e.nx*2.4, tz=e.pz+s*4.8*e.tz+e.nz*2.4;
        if(!world.buildingAt(x+tx,z+tz))addPatioTable(builder,tx,world.ground(x+tx,z+tz)-building.y,tz);
      }
    }
  }

  if(frontEdge){
    const brunoSign=makeSignTexture(600,164,c=>{
      c.fillStyle='#6d1c28';c.fillRect(0,0,600,164);
      c.strokeStyle='#f5d9a0';c.lineWidth=7;c.strokeRect(10,10,580,144);
      label(c,'BRUNO’S PIZZA',300,66,58,'#fff2d6','Georgia, serif','bold',540);
      label(c,'BIG O’S SPORTS ROOM · EST. 1955',300,124,21,'#f5d590','system-ui, sans-serif','700',530);
    });
    // Place marquee cleanly above the overhanging chalet eaves on the primary & Howard Ave street-facing elevations
    const signEdges=edges.filter(ed=>ed===frontEdge||(ed.length>7.5&&(ed.nx>.5||ed.nz<-.5))).slice(0,3);
    for(const e of signEdges){
      const sw=Math.min(6.0,e.length*.74);
      builder.box(sw,1.52,.22,e.px+e.nx*.46,4.78,e.pz+e.nz*.46,'#5a1620',0,e.angle);
      signage.push({mat:brunoSign,w:sw-.2,h:1.44,x:e.px+e.nx*.60,y:4.78,z:e.pz+e.nz*.60,angle:e.faceYaw});
    }
  }

  const model=builder.finish(spec.name);
  addSignPlanes(model,signage);
}

function buildFastCasualLandmark(scene,world,building,material,spec){
  const builder=landmarkBuilder(scene,building,material);
  const s=spec.style;
  const palettes={
    chipotle:{base:'#3c3a39',wall:'#7b4c3d',wallF:1,upper:'#303235',accent:'#8e5b34',canopy:'#232528',signBg:'#4d1d18',signInk:'#fff3de',title:'CHIPOTLE',sub:'MEXICAN GRILL',badge:'C'},
    wendys:{base:'#4c4844',wall:'#b8a58e',wallF:3,upper:'#3a3b3e',accent:'#bd202e',canopy:'#35373a',signBg:'#b91f2e',signInk:'#fff7eb',title:'WENDY’S',sub:'FRESH NEVER FROZEN',badge:'W'},
    panda:{base:'#3c3c3f',wall:'#cfc2ad',wallF:3,upper:'#2c2e32',accent:'#b52028',canopy:'#27292c',signBg:'#ad1f28',signInk:'#fff6e6',title:'PANDA EXPRESS',sub:'AMERICAN CHINESE KITCHEN',badge:'P'},
    lahacienda:{base:'#7a4b38',wall:'#cf9268',wallF:3,upper:'#9b432b',accent:'#9b432b',canopy:'#8e3b26',signBg:'#873524',signInk:'#ffe8ab',title:'LA HACIENDA',sub:'AUTHENTIC MEXICAN RESTAURANT',badge:'LH'},
    jimmyjohns:{base:'#2b2b2e',wall:'#844d40',wallF:1,upper:'#1d1e20',accent:'#c4202b',canopy:'#1e1f22',signBg:'#1b1b1d',signInk:'#ffffff',title:'JIMMY JOHN’S',sub:'FREAKY FAST SANDWICHES',badge:'JJ'},
  }[s];

  const wallH=spec.height-1.45;
  builder.footprint(1.45,palettes.base,4,-.85);
  builder.footprint(wallH,palettes.wall,palettes.wallF,.60);
  builder.footprint(.85,palettes.upper,4,.60+wallH);
  builder.footprint(.14,'#4e5155',2,spec.height);

  const {edges,frontEdge,backEdge,sideEdge}=analyzeRing(building,spec.frontHint,spec.sideHint,world);
  const signage=[];
  const {x,z}=building;
  let pandaCorner=null;

  for(const e of edges){
    const w=edgeWall(builder,e);
    const isPrimary=e===frontEdge;
    const isBevelCorner=s==='panda'&&!isPrimary&&!e.blocked&&e!==sideEdge&&e.length>3.5&&e.length<5.5&&e.facing>.10&&e.sideFacing>.10;
    if(isBevelCorner)pandaCorner=e;
    const isStreetSide=!isPrimary&&!e.blocked&&(e===sideEdge||isBevelCorner||(e.length>5&&e.facing>.20));
    // Crisp parapet cornice & architectural brow
    w(e.length+.10,.78,.20,0,spec.height-.42,.09,palettes.upper,4);
    w(e.length+.16,.12,.28,0,spec.height+.04,.11,'#535558',2);

    if(e.length<3.5||e.blocked)continue;
    if(isPrimary){
      // Signature vertical architectural entrance tower / accent portal (primary street front only)
      const portalW=Math.min(3.8,e.length*.30);
      if(s==='wendys'||s==='panda'){
        w(portalW,spec.height+.72,.38,0,(spec.height+.72)*.5,.18,palettes.accent,0);
      }else if(s==='chipotle'){
        w(portalW,3.6,.32,0,1.8,.16,palettes.accent,0);
      }else if(s==='lahacienda'){
        w(portalW+.8,spec.height+.48,.34,0,(spec.height+.48)*.5,.17,palettes.wall,3);
        w(portalW+1.0,.28,.46,0,spec.height+.58,.20,palettes.accent,2);
      }else{
        w(portalW,3.7,.28,0,1.85,.14,'#1b1b1e',0);
      }
      // Deep cantilevered front entrance canopy
      w(Math.min(e.length*.86,10.5),.22,1.18,0,3.26,.58,palettes.canopy,2);
      w(Math.min(e.length*.86,10.5)+.06,.09,1.22,0,3.16,.60,palettes.accent,0);
      // Glass vestibule double doors
      w(2.05,2.44,.12,0,1.22,.36,'#e4b66d',5);
      w(.09,2.44,.14,0,1.22,.39,'#232629',0);
      // Floor-to-ceiling dark-mullioned storefront glazing across front elevation
      const bays=Math.max(3,Math.floor(e.length/2.25)), bw=e.length/bays;
      for(let j=0;j<bays;j++){
        const pos=(j+.5-bays/2)*bw;
        if(Math.abs(pos)<portalW*.52)continue;
        w(bw-.18,2.38,.09,pos,1.82,.08,'#24272a',0);
        w(bw-.30,2.18,.06,pos,1.82,.13,j%3===2?'#51666d':'#e4b468',j%3===2?6:5);
        w(bw-.18,.06,.08,pos,2.40,.16,'#24272a',0);
      }
      if(s==='chipotle'||s==='lahacienda'){
        for(const side of [-1,1]){
          const along=side*Math.min(e.length*.30,3.8);
          const tx=e.px+along*e.tx+e.nx*2.15, tz=e.pz+along*e.tz+e.nz*2.15;
          if(!world.buildingAt(x+tx,z+tz))addPatioTable(builder,tx,world.ground(x+tx,z+tz)-building.y,tz);
        }
      }
      if(s==='jimmyjohns'){
        // Authentic 311 W State St Chauncey Hill raised concrete patio terrace (+0.30m),
        // 2-riser front steps, low stone seat ledges & east OSM 3-step terraced seating nook
        const gLocal=(lx,lz)=>world.ground(x+lx,z+lz)-building.y;
        const baseY=gLocal(e.px+e.nx*1.2,e.pz+e.nz*1.2);
        const padH=.30;
        // Solid raised brushed-concrete front patio terrace flush against Jimmy John's north facade (out = 0..2.30m, keeps public sidewalk z <= 521.3 wide open)
        builder.box(e.length+.2,padH+.18,2.30,e.px+e.nx*1.15,baseY+(padH-.18)*.5,e.pz+e.nz*1.15,'#bdb8ad',3,e.angle);
        builder.box(e.length+.28,.06,2.36,e.px+e.nx*1.15,baseY+padH+.01,e.pz+e.nz*1.15,'#d0cbc0',3,e.angle);
        // Two flanking low dressed-concrete seat ledges along the terrace's front edge (out = 2.22m)
        for(const side of [-1,1]){
          const along=side*3.85;
          const sx=e.px+along*e.tx+e.nx*2.22, sz=e.pz+along*e.tz+e.nz*2.22;
          builder.box(3.35,.52,.44,sx,baseY+.26,sz,'#b6b1a6',3,e.angle);
          builder.box(3.42,.08,.50,sx,baseY+.54,sz,'#d2cdc2',3,e.angle);
        }
        // Center 2-riser architectural concrete entry steps stepping up from the State St sidewalk onto the +0.30m patio terrace
        for(let st=0;st<2;st++){
          const out=2.76-st*.34, h=.15+st*.15;
          const sx=e.px+e.nx*out, sz=e.pz+e.nz*out;
          builder.box(2.75,h+.10,0.36,sx,baseY+(h-.10)*.5,sz,'#c6c1b6',3,e.angle);
        }
        // Front patio café tables seated cleanly ON the +0.30m concrete terrace (well clear of the bus shelter at z = 519.6)
        for(const side of [-1,1]){
          const along=side*3.55;
          const tx=e.px+along*e.tx+e.nx*1.38, tz=e.pz+along*e.tz+e.nz*1.38;
          if(!world.buildingAt(x+tx,z+tz))addPatioTable(builder,tx,baseY+padH+.04,tz);
        }
        // Real OSM concrete steps immediately east of Jimmy John's ([470.8, 524.4] -> [469.2, 527.9])
        // 3 gentle risers climbing +0.36m onto a flush east seating terrace landing (no cliff drop-off!)
        const stA=[470.8-x,524.4-z], stB=[469.2-x,527.9-z];
        const sdx=stB[0]-stA[0], sdz=stB[1]-stA[1], slen=Math.hypot(sdx,sdz)||1;
        const stAng=Math.atan2(-sdz,sdx)+Math.PI/2;
        const snx=-sdz/slen, snz=sdx/slen;
        const eastBase=gLocal((stA[0]+stB[0])*.5,(stA[1]+stB[1])*.5);
        const landH=.36;
        for(let k=0;k<3;k++){
          const f=(k+.5)/4.2;
          const px=stA[0]+sdx*f, pz=stA[1]+sdz*f;
          const rise=.12*(k+1);
          builder.box(2.30,rise+.10,slen/4.0,px,eastBase+(rise-.10)*.5,pz,'#c3beb3',3,stAng);
        }
        // Flush +0.36m upper concrete landing connecting the top riser seamlessly to the east seating nook & 2 return steps on south edge
        const lx=467.6-x, lz=527.6-z;
        builder.box(4.8,landH+.14,3.4,lx,eastBase+(landH-.14)*.5,lz,'#bdb8ad',3,stAng);
        builder.box(4.88,.06,3.48,lx,eastBase+landH+.01,lz,'#d0cbc0',3,stAng);
        for(let k=0;k<2;k++){
          const rx=stB[0]+(sdx/slen)*(.45+k*.36), rz=stB[1]+(sdz/slen)*(.45+k*.36);
          const rh=.24-k*.12;
          builder.box(2.30,rh+.10,.36,rx,eastBase+(rh-.10)*.5,rz,'#c3beb3',3,stAng);
        }
        // Flanking concrete cheek walls + black steel handrails along the east steps
        for(const side of [-1,1]){
          const cx=stA[0]+sdx*.36+snx*side*1.26, cz=stA[1]+sdz*.36+snz*side*1.26;
          builder.box(.22,.48,slen*.78,cx,eastBase+.24,cz,'#ada79b',3,stAng);
          builder.box(.26,.07,slen*.80,cx,eastBase+.50,cz,'#cbc5b8',3,stAng);
          for(const end of [-.34,.34]){
            const rx=cx+sdx*end, rz=cz+sdz*end;
            builder.box(.045,.86,.045,rx,eastBase+.92,rz,'#23262a',0,stAng);
          }
          builder.box(.045,.045,slen*.72,cx,eastBase+1.34,cz,'#23262a',0,stAng);
        }
        // East terraced patio café table seated cleanly ON the +0.36m concrete landing
        const ex=466.7-x, ez=527.6-z;
        if(!world.buildingAt(x+ex,z+ez))addPatioTable(builder,ex,eastBase+landH+.04,ez);
      }
    }else if(isStreetSide){
      // Secondary street elevation: sleek wrap-around glazing & continuous eyebrow canopy (no duplicate portal tower!)
      w(Math.min(e.length*.86,10.0),.18,.88,0,3.24,.44,palettes.canopy,2);
      w(Math.min(e.length*.86,10.0)+.04,.07,.92,0,3.15,.46,palettes.accent,0);
      const bays=Math.max(1,Math.floor(e.length/2.4)), bw=e.length/bays;
      for(let j=0;j<bays;j++){
        const pos=(j+.5-bays/2)*bw;
        w(bw-.22,2.34,.09,pos,1.82,.08,'#24272a',0);
        w(bw-.34,2.14,.06,pos,1.82,.13,j%3===1?'#51666d':'#e4b468',j%3===1?6:5);
        w(bw-.22,.06,.08,pos,2.38,.16,'#24272a',0);
      }
    }else if(s==='wendys'&&e===backEdge&&e.length>5){
      // Wendy's drive-thru window + canopy
      w(2.2,1.38,.15,0,1.68,.11,'#e2b268',5);
      w(3.2,.22,1.22,0,2.74,.58,'#3a3b3e',2);
    }else if(e.length>5){
      const bays=Math.max(2,Math.floor(e.length/3.2)), bw=e.length/bays;
      for(let j=0;j<bays;j++){
        const pos=(j+.5-bays/2)*bw;
        w(bw-.72,1.88,.08,pos,1.92,.07,'#24272a',0);
        w(bw-.86,1.70,.05,pos,1.92,.11,j%2?'#50646b':'#e0b168',j%2?6:5);
      }
    }
  }

  if(frontEdge){
    const signTex=makeSignTexture(600,156,c=>{
      c.fillStyle=palettes.signBg;c.fillRect(0,0,600,156);
      c.strokeStyle=palettes.signInk;c.lineWidth=4;c.globalAlpha=.78;c.strokeRect(10,10,580,136);c.globalAlpha=1;
      if(s==='panda'){
        drawPandaEmblem(c,76,78,48);
      }else{
        // Circular brand medallion on left
        c.fillStyle=palettes.accent;c.beginPath();c.arc(76,78,44,0,Math.PI*2);c.fill();
        c.strokeStyle=palettes.signInk;c.lineWidth=3.5;c.stroke();
        label(c,palettes.badge,76,80,34,palettes.signInk,'Georgia, serif','900');
      }
      label(c,palettes.title,352,60,54,palettes.signInk,s==='lahacienda'?'Georgia, serif':'system-ui, sans-serif','900',430);
      label(c,palettes.sub,352,114,20,palettes.signInk,'system-ui, sans-serif','700',430);
    });
    // Corner eateries carry signage on both primary & unblocked street-facing side face!
    const secondary=sideEdge||edges.filter(ed=>ed!==frontEdge&&ed.length>6.5&&ed!==backEdge&&!ed.blocked).sort((a,b)=>b.length-a.length)[0];
    const signTargets=secondary&&(s==='chipotle'||s==='panda'||s==='jimmyjohns'||s==='lahacienda')?[frontEdge,secondary]:[frontEdge];
    for(const e of signTargets){
      const isMain=e===frontEdge;
      const signY=isMain&&(s==='wendys'||s==='panda')?spec.height-.14:spec.height-.38;
      const out=isMain&&(s==='wendys'||s==='panda')?.45:isMain&&s==='jimmyjohns'?.34:.26;
      signage.push({mat:signTex,w:Math.min(5.6,e.length*.72),h:1.40,x:e.px+e.nx*out,y:signY,z:e.pz+e.nz*out,angle:e.faceYaw});
    }
    if(pandaCorner){
      const cornerBadge=makeSignTexture(256,256,c=>drawPandaEmblem(c,128,128,112));
      signage.push({mat:cornerBadge,w:1.32,h:1.32,x:pandaCorner.px+pandaCorner.nx*.28,y:spec.height-.34,z:pandaCorner.pz+pandaCorner.nz*.28,angle:pandaCorner.faceYaw});
    }
  }

  const model=builder.finish(spec.name);
  addSignPlanes(model,signage);
}

export function buildMcDonalds(scene,world,material){
  buildModernMcDonalds(scene,world,material);
  for(const spec of standaloneRestaurantSpecs){
    const building=world.buildings.find(item=>item.id===spec.id);
    if(!building)continue;
    if(spec.style==='triplexxx')buildTripleXxx(scene,world,building,material,spec);
    else if(spec.style==='nineirish')buildNineIrish(scene,world,building,material,spec);
    else if(spec.style==='brunos')buildBrunos(scene,world,building,material,spec);
    else buildFastCasualLandmark(scene,world,building,material,spec);
  }
}
