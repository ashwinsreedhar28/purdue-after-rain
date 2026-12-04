import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

export const mcdonaldBranches=[
  {id:256640455,branch:'Stadium Avenue',address:'605 W Stadium Ave.',arrival:[60,-294,.03],lookAt:[53,-273],sign:[78,-287]},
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
  ctx.fillStyle='#ffcb26';
  ctx.beginPath();ctx.moveTo(3,64);
  ctx.bezierCurveTo(3,28,12,0,28,0);
  ctx.bezierCurveTo(40,0,47,15,50,31);
  ctx.bezierCurveTo(53,15,60,0,72,0);
  ctx.bezierCurveTo(88,0,97,28,97,64);
  ctx.lineTo(86,64);ctx.bezierCurveTo(86,28,79,5,72,5);
  ctx.bezierCurveTo(64,5,58,24,57,64);ctx.lineTo(43,64);
  ctx.bezierCurveTo(42,24,36,5,28,5);
  ctx.bezierCurveTo(21,5,14,28,14,64);
  ctx.closePath();ctx.fill();ctx.restore();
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
  // Combine planes sharing a material or attach lightweight static meshes
  for(const {mat,w,h,x,y,z,angle} of planes){
    const sign=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    sign.position.set(x,y,z);sign.rotation.y=angle;
    sign.matrixAutoUpdate=false;sign.updateMatrix();
    model.add(sign);
  }
}

function mcdSigns(){
  const arches=makeSignTexture(256,170,c=>drawGoldenArches(c,14,10,228,150));
  const wordmark=makeSignTexture(512,136,c=>{
    drawGoldenArches(c,14,20,124,96);
    c.font='bold 63px system-ui, Arial';c.textBaseline='middle';c.fillStyle='#fff4e2';
    c.fillText('McDonald’s',160,72,338);
  });
  const direction=makeSignTexture(320,110,c=>{
    c.fillStyle='#242628';c.fillRect(0,0,320,110);
    c.strokeStyle='#ffcb26';c.lineWidth=4;c.strokeRect(6,6,308,98);
    c.fillStyle='#ffce37';c.font='bold 34px system-ui, Arial';c.textBaseline='middle';c.textAlign='center';
    c.fillText('DRIVE THRU →',160,57);
  });
  const menuBoard=makeSignTexture(320,192,c=>{
    c.fillStyle='#1d2023';c.fillRect(0,0,320,192);
    c.fillStyle='#2b3035';c.fillRect(10,12,144,168);c.fillRect(166,12,144,168);
    c.fillStyle='#b8212b';c.fillRect(14,16,136,34);
    c.fillStyle='#ffcb26';c.fillRect(170,16,136,34);
    label(c,'COMBO MEALS',82,33,14,'#fff5e4');
    label(c,'McCAFÉ & FRIES',238,33,14,'#221c18');
    c.fillStyle='#f4ead5';
    for(let r=0;r<5;r++){
      c.fillRect(20,62+r*22,88,6);c.fillRect(118,62+r*22,26,6);
      c.fillRect(176,62+r*22,86,6);c.fillRect(274,62+r*22,26,6);
    }
  });
  return {arches,wordmark,direction,menuBoard};
}

function buildModernMcDonalds(scene,world,material){
  const art=mcdSigns();
  for(const branch of mcdonaldBranches){
    const building=world.buildings.find(item=>item.id===branch.id);
    if(!building)continue;
    const builder=landmarkBuilder(scene,building,material);
    // Strictly stacked non-overlapping vertical footprint bands (deep plinth seats cleanly into sloped State St hillside!)
    builder.footprint(1.86,'#5b4e44',1,-1.30);  // charcoal-warm brick lower plinth
    builder.footprint(2.88,'#9d8c78',3,.56);    // warm limestone/stucco mid walls
    builder.footprint(.66,'#3a3c3e',4,3.44);    // dark charcoal parapet band
    builder.footprint(.16,'#4d5052',2,4.10);    // roof coping cap

    const signage=[];
    const {edges,frontEdge,backEdge}=analyzeRing(building,branch.arrival);
    const {x,z}=building;

    for(const e of edges){
      const w=edgeWall(builder,e);
      const isFront=e===frontEdge||(e.length>7&&e.facing>.35);
      const isBack=e===backEdge||(e.length>5&&e.facing<-.35);
      // Dark metallic parapet fascia & crisp coping rail
      w(e.length+.08,.62,.20,0,3.82,.09,'#3a3d40',4);
      w(e.length+.12,.11,.26,0,4.19,.10,'#5d6062',2);
      if(e.length<3.2)continue;
      if(isFront){
        // Iconic McDonald's sweeping golden-yellow architectural brow / eyebrow overhang
        w(e.length*.78,.22,.82,0,3.42,.44,'#efb91f',0);
        // Warm cedar wood-slat entrance portal framing the center vestibule
        const portalW=Math.min(4.2,e.length*.34);
        w(portalW,3.48,.34,0,1.74,.17,'#8c5c34',0);
        w(portalW+.22,.20,.96,0,3.34,.48,'#2c2e30',2); // vestibule overhang canopy
        // Double glass entry doors with vertical brass/chrome pulls
        w(2.15,2.42,.10,0,1.22,.36,'#dfb670',5);
        w(.09,2.42,.12,0,1.22,.39,'#2c3134',0);
        w(.06,.55,.10,-.14,1.15,.42,'#d4d8dc',0);
        w(.06,.55,.10,.14,1.15,.42,'#d4d8dc',0);
        // Expansive dark-bronze floor-to-ceiling dining-room glazing on both sides of the entry
        const bays=Math.max(3,Math.floor(e.length/2.25)), width=e.length/bays;
        for(let j=0;j<bays;j++){
          const pos=(j+.5-bays/2)*width;
          if(Math.abs(pos)<portalW*.54)continue;
          w(width-.18,2.38,.09,pos,1.76,.08,'#2c3134',0);
          w(width-.30,2.18,.06,pos,1.76,.13,j%3===2?'#4f6369':'#e3b46a',j%3===2?6:5);
          w(width-.18,.06,.08,pos,2.32,.16,'#2b3033',0);
          w(.065,2.38,.08,pos,1.76,.16,'#2b3033',0);
        }
        // Subtle exterior patio tables outside the front dining windows
        if(e===frontEdge){
          for(const side of [-1,1]){
            const along=side*Math.min(e.length*.32,4.2);
            const tx=e.px+along*e.tx+e.nx*2.15, tz=e.pz+along*e.tz+e.nz*2.15;
            if(!world.buildingAt(x+tx,z+tz)){
              addPatioTable(builder,tx,world.ground(x+tx,z+tz)-building.y,tz);
            }
          }
        }
      }else if(isBack){
        // Drive-thru service window + projecting metal weather canopy + dual glowing menu board
        w(2.35,1.42,.16,0,1.70,.11,'#e2b369',5);
        w(2.50,.14,.32,0,.96,.15,'#9e9582',3);
        w(3.55,.22,1.35,0,2.76,.62,'#3c3b38',2);
        // Freestanding drive-thru menu board housing positioned along the drive-thru lane
        const mx=e.px+e.tx*3.4+e.nx*2.6, mz=e.pz+e.tz*3.4+e.nz*2.6;
        const my=world.ground(x+mx,z+mz)-building.y;
        builder.box(2.15,1.45,.24,mx,my+1.38,mz,'#25272a',2,e.angle);
        builder.box(.22,.72,.20,mx-.65,my+.36,mz,'#35383c',2,e.angle);
        builder.box(.22,.72,.20,mx+.65,my+.36,mz,'#35383c',2,e.angle);
        builder.box(2.45,.16,.95,mx,my+2.26,mz,'#3d3f42',2,e.angle);
        signage.push({mat:art.menuBoard,w:2.02,h:1.22,x:mx+e.nx*.14,y:my+1.38,z:mz+e.nz*.14,angle:e.faceYaw});
      }else if(e.length>5){
        // Side-wall warm accent windows so side elevations feel realistic too
        const bays=Math.max(2,Math.floor(e.length/3.2)), width=e.length/bays;
        for(let j=0;j<bays;j++){
          const pos=(j+.5-bays/2)*width;
          w(width-.75,1.88,.08,pos,1.88,.07,'#2c3134',0);
          w(width-.89,1.72,.05,pos,1.88,.11,j%2?'#4f6369':'#deb068',j%2?6:5);
        }
      }
    }

    if(frontEdge){
      const e=frontEdge;
      signage.push({mat:art.wordmark,w:5.15,h:1.28,x:e.px+e.nx*.28,y:3.84,z:e.pz+e.nz*.28,angle:e.faceYaw});
    }
    // Crisp double-sided Golden Arches street pylon sign
    const [sx,sz]=branch.sign;
    const base=world.ground(sx,sz)-building.y;
    builder.box(.24,4.8,.28,sx-x,base+2.4,sz-z,'#3b3d40',2);
    builder.box(1.92,1.62,.30,sx-x,base+4.65,sz-z,'#2b2a2d',2);
    builder.box(1.56,.58,.24,sx-x,base+3.48,sz-z,'#242628',2);
    signage.push({mat:art.arches,w:1.72,h:1.45,x:sx-x,y:base+4.65,z:sz-z+.17,angle:0});
    signage.push({mat:art.arches,w:1.72,h:1.45,x:sx-x,y:base+4.65,z:sz-z-.17,angle:Math.PI});
    signage.push({mat:art.direction,w:1.46,h:.50,x:sx-x,y:base+3.48,z:sz-z+.14,angle:0});
    signage.push({mat:art.direction,w:1.46,h:.50,x:sx-x,y:base+3.48,z:sz-z-.14,angle:Math.PI});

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
      if(s==='chipotle'||s==='lahacienda'||s==='jimmyjohns'){
        for(const side of [-1,1]){
          const along=side*Math.min(e.length*.30,3.8);
          const tx=e.px+along*e.tx+e.nx*2.1, tz=e.pz+along*e.tz+e.nz*2.1;
          if(!world.buildingAt(x+tx,z+tz))addPatioTable(builder,tx,world.ground(x+tx,z+tz)-building.y,tz);
        }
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
