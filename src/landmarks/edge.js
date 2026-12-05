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
const lobbyGlow='#eab964';
const limestone='#cfc9bc';
const cedar='#9e6e44';
const bronze='#d8b36a';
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

function podium(face,skipMinU=0,skipMaxU=0){
  const columns=Math.round(face.length/3.55);
  const spacing=face.length/columns;
  for(let i=0;i<columns;i++){
    const x=(i+.5)*spacing;
    if(x>=skipMinU&&x<=skipMaxU)continue;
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

function addShrubBed(model,x,groundY,z,w,d,angle,seed=0){
  // Architectural concrete planter box with overhanging limestone coping cap, cedar mulch & lush multi-lobe evergreen mounds
  model.box(x,groundY+.24,z,w,.48,d,'#9a968e',angle);
  model.box(x,groundY+.51,z,w+.12,.08,d+.12,limestone,angle);
  model.box(x,groundY+.49,z,w-.16,.07,d-.16,'#4d3b2d',angle);
  const cos=Math.cos(angle), sin=Math.sin(angle);
  const count=Math.max(2,Math.round(w/.72));
  const tones=['#3e5c3a','#486942','#345032','#557548'];
  for(let k=0;k<count;k++){
    const u=((k+.5)/count-.5)*(w-.55);
    const j=(Math.sin(seed*13.7+k*4.3)*.12);
    const px=x+cos*u+sin*j, pz=z-sin*u+cos*j;
    const r=.30+(Math.abs(Math.sin(seed*5.1+k*2.9))*.10);
    const sx=r*1.12, sy=r*.92, sz=r*1.05;
    model.add(new T.IcosahedronGeometry(1,0).scale(sx,sy,sz).rotateY(k*1.1+seed)
      .translate(px,groundY+.54+sy*.62,pz),tones[(k+seed)%tones.length]);
    // Secondary crown tuft for organic silhouette
    model.add(new T.IcosahedronGeometry(1,0).scale(sx*.70,sy*.68,sz*.70).rotateY(k*2.3+seed+.5)
      .translate(px+cos*.10,groundY+.56+sy*1.05,pz-sin*.10),tones[(k+seed+1)%tones.length]);
  }
}

function buildEdgeEntrance(model,street,world,y){
  // Exact ground height along the Pierce St entrance plaza (z = 622..634 sits ~+0.92m above building.y)
  const centerPt=street.point(6.4,0,2.2);
  const gWorld=world.ground(centerPt[0],centerPt[2]);
  const g=gWorld-y; // local Y matching Pierce St ground
  const uCenter=6.4;

  // 1. Flush architectural concrete / unit-paver entry courtyard apron bridging Pierce St sidewalk to recessed lobby
  street.panel(5.7,g+.02,11.6,.08,5.45,'#9f9a90',2.72);
  street.panel(uCenter,g+.045,4.2,.05,5.30,'#b5afa3',2.68); // lighter central welcome carpet strip
  street.panel(uCenter,g+.055,2.75,.04,.95,'#25282c',.72);  // recessed charcoal walk-off entry mat

  // 2. Recessed grand double-height lobby facade surround (u = 0.6..10.9, y = g..5.95)
  street.panel(5.75,g+2.55,10.5,5.15,.22,'#282e35',.06);
  // Warm limestone base plinth flanking doorway
  street.panel(2.60,g+.28,3.60,.56,.34,limestone,.16);
  street.panel(9.55,g+.28,2.50,.56,.34,limestone,.16);
  // Four architectural brick & Indiana limestone entry piers framing the lobby & flanking lounge glass
  for(const pu of [1.05,4.30,8.50,10.55]){
    street.panel(pu,g+.34,.64,.68,.46,limestone,.20);
    street.panel(pu,g+2.58,.54,3.84,.38,brick,.18);
    street.panel(pu,g+4.58,.64,.16,.46,limestone,.20);
  }

  // 3. Central glowing double-door leasing & resident vestibule (u = 6.40, width 3.68m, height 4.10m above ground)
  //    Uses lobbyGlow (#eab964, roomSeed=0) so landmarkMaterial glows warmly every dusk/night!
  const doorH=2.50, transH=1.42;
  // Deep recessed warm glowing interior lobby glass backing + subtle leasing desk & walnut slat depth inside
  street.flat(uCenter,g+2.04,3.62,3.96,lobbyGlow,.19,0);
  street.panel(uCenter,g+.56,2.15,1.02,.05,'#5e432d',.21);    // warm walnut interior leasing desk silhouette
  street.panel(uCenter,g+1.09,2.22,.06,.06,'#c9bfa9',.22);    // limestone desk counter gleam
  // Dark-bronze architectural vestibule framing, center stile & transom bar
  street.panel(uCenter,g+doorH+.05,3.66,.12,.14,'#1c2127',.26);
  street.panel(uCenter,g+doorH*.5,.08,doorH,.12,'#1c2127',.27);
  street.panel(uCenter-1.14,g+doorH*.5,.09,doorH,.14,'#1c2127',.27);
  street.panel(uCenter+1.14,g+doorH*.5,.09,doorH,.14,'#1c2127',.27);
  // Double glass door kickplates, brushed-champagne vertical ladder pull handles & horizontal push bars
  for(const side of [-1,1]){
    const du=uCenter+side*.56;
    street.panel(du,g+.15,1.02,.28,.08,'#20252b',.27);         // dark anodized kickplate
    street.panel(du,g+1.08,.90,.048,.06,bronze,.30);           // horizontal push bar
    street.panel(uCenter+side*.13,g+1.26,.042,.78,.07,bronze,.33); // tall vertical ladder pull handle
    // Flanking sidelight lower kick panels
    street.panel(uCenter+side*1.48,g+.26,.58,.52,.08,'#20252b',.25);
  }
  // Tall mullioned upper transom above the double doors
  for(const side of [-1,1]){
    street.panel(uCenter+side*.92,g+doorH+.10+transH*.5,.06,transH,.10,'#1c2127',.26);
  }
  street.panel(uCenter,g+doorH+.10+transH,.38+3.36,.14,.18,'#1c2127',.26);
  // Key-fob & video intercom callbox on right brick pier (u = 8.50)
  street.panel(8.50,g+1.34,.20,.32,.08,'#1d2228',.40);
  street.flat(8.50,g+1.38,.12,.11,'#a7dce8',.45,0);

  // 4. Flanking warm-lit resident lounge curtain-wall bays (left u = 2.68, right u = 9.52)
  for(const [bu,bw] of [[2.68,2.60],[9.52,1.46]]){
    street.flat(bu,g+2.36,bw,3.56,lobbyGlow,.19,0);
    street.panel(bu,g+2.72,bw+.04,.09,.10,'#1e232a',.24);
    if(bw>2.0)street.panel(bu,g+2.36,.07,3.60,.10,'#1e232a',.24);
    street.panel(bu,g+4.18,bw+.08,.12,.14,'#1e232a',.24);
  }

  // 5. Pair of warm modern architectural cylinder sconces on the flanking brick entry piers
  for(const su of [4.30,8.50]){
    street.panel(su,g+2.28,.16,.52,.18,'#1d2228',.44);
    street.panel(su,g+2.58,.14,.10,.16,lobbyGlow,.45); // glowing top sconce lens
    street.panel(su,g+1.98,.14,.10,.16,lobbyGlow,.45); // glowing bottom sconce lens
  }

  // 6. Signature cantilevered modern entry canopy (width 9.2m, depth 3.1m, height g + 3.48m)
  const canY=g+3.48, canD=3.10, canW=9.20;
  street.panel(uCenter,canY+.20,canW,.38,canD,'#222830',canD*.5+.10);          // matte-charcoal steel fascia
  street.panel(uCenter,canY+.41,canW+.10,.07,canD+.08,bronze,canD*.5+.12);    // champagne/Old Gold top trim
  street.panel(uCenter,canY+.03,canW-.22,.05,canD-.18,cedar,canD*.5+.08);     // warm cedar wood-slat soffit
  // 4 warm recessed LED soffit downlights along the wood soffit
  for(let i=0;i<4;i++){
    const lu=uCenter+(i-1.5)*2.05;
    street.panel(lu,canY-.01,.34,.06,.34,'#25292e',canD*.55+.08);
    street.panel(lu,canY-.045,.26,.04,.26,lobbyGlow,canD*.55+.08);
  }
  // Twin diagonal steel tension tie-rods anchoring the cantilevered canopy back into the upper podium
  for(const side of [-1,1]){
    const ru=uCenter+side*3.35;
    const pA=street.point(ru,canY+.40,canD*.72);
    const pB=street.point(ru,canY+1.52,.12);
    const rdx=pB[0]-pA[0], rdy=pB[1]-pA[1], rdz=pB[2]-pA[2];
    const rLen=Math.hypot(rdx,rdy,rdz);
    const mx=(pA[0]+pB[0])*.5, my=(pA[1]+pB[1])*.5, mz=(pA[2]+pB[2])*.5;
    const pitch=Math.atan2(rdy,Math.hypot(rdx,rdz));
    model.add(new T.BoxGeometry(.055,.055,rLen).rotateX(-pitch).rotateY(street.angle).translate(mx,my,mz),'#22272e');
  }

  // 7. Modern resident cedar-slat bench tucked neatly under the NW arcade (left of doorway, facing Pierce St)
  const bu=2.25, bOff=3.20;
  street.panel(bu,g+.46,1.86,.08,.52,cedar,bOff);
  street.panel(bu,g+.78,1.86,.32,.07,cedar,bOff-.22);
  for(const side of [-1,1]){
    street.panel(bu+side*.74,g+.23,.08,.46,.48,'#20252b',bOff);
  }
  // Matte-black architectural entrance trash bin & modern loop bike rack near south edge of forecourt
  street.panel(10.35,g+.46,.44,.90,.44,'#252a30',3.10);
  street.panel(10.35,g+.93,.48,.06,.48,'#8f949a',3.10);

  // 8. Flanking architectural lush planters framing the Pierce St entry forecourt
  for(const [pu,pw,seed] of [[3.55,1.85,1],[9.30,2.05,2]]){
    const pt=street.point(pu,0,3.65);
    addShrubBed(model,pt[0],world.ground(pt[0],pt[2]),pt[2],pw,.86,street.angle,seed);
  }
  return g;
}

function lettering(scene,front,upper,street,entryGroundLocal){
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

  // Crisp illuminated canopy brow sign ("134 PIERCE · LEASING & RESIDENT LOBBY")
  if(street&&Number.isFinite(entryGroundLocal)){
    const bCanvas=document.createElement('canvas');
    bCanvas.width=768;
    bCanvas.height=112;
    const bCtx=bCanvas.getContext('2d');
    bCtx.fillStyle='#1d232b';
    bCtx.fillRect(0,0,768,112);
    bCtx.strokeStyle='#d8b36a';
    bCtx.lineWidth=4;
    bCtx.strokeRect(4,4,760,104);
    // Mini 4-square Campus Edge mark on left
    swatches.forEach((col,i)=>{
      bCtx.fillStyle=col;
      bCtx.fillRect(24+(i%2)*28,24+Math.floor(i/2)*28,24,24);
    });
    bCtx.textBaseline='middle';
    bCtx.font='800 44px system-ui, sans-serif';
    bCtx.fillStyle='#f3d082';
    bCtx.fillText('134 PIERCE',104,44);
    bCtx.font='700 24px system-ui, sans-serif';
    bCtx.fillStyle='#e8e4da';
    bCtx.fillText('LEASING OFFICE  ·  RESIDENT LOBBY',104,84);
    const bTex=new T.CanvasTexture(bCanvas);
    bTex.colorSpace=T.SRGBColorSpace;
    const brow=new T.Mesh(new T.PlaneGeometry(5.6,.46),new T.MeshBasicMaterial({map:bTex}));
    brow.position.set(...street.point(6.4,entryGroundLocal+3.68,3.26));
    brow.rotation.y=street.angle;
    brow.name='Campus Edge on Pierce canopy sign';
    scene.add(brow);
  }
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
  podium(street,0,10.9);
  const entryGroundLocal=buildEdgeEntrance(model,street,world,y);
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
      lettering(scene,front,northReturn,street,entryGroundLocal);
    }
    const support=front.point(i===0?2.1:1.5,0,-.8);
    const supportGround=world.ground(support[0],support[2]);
    const supportTop=y+6.25;
    const supportHeight=supportTop-supportGround;
    model.add(new T.CylinderGeometry(.32,.36,supportHeight,8)
      .translate(support[0],supportGround+supportHeight/2,support[2]),dark);
    model.box(support[0],supportGround+.28,support[2],1.14,.56,1.14,limestone);
    model.box(support[0],supportGround+1.64,support[2],.98,2.18,.98,brick);
    model.box(support[0],supportGround+2.79,support[2],1.12,.14,1.12,limestone);
    if(i===0){
      // Subtle warm architectural accent light collar on the NW corner entry column
      model.box(support[0],supportGround+2.91,support[2],.86,.10,.86,lobbyGlow);
    }
  }
  for(let i=0;i<4;i++){
    const planter=street.point(14.5+i*7.0,0,2.6);
    const pg=world.ground(planter[0],planter[2]);
    addShrubBed(model,planter[0],pg,planter[2],3.05,.96,street.angle,i+10);
  }
  model.finish(scene);
}
