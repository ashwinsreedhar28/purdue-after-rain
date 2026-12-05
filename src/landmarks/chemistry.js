import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';
import { hippedRoof } from '../residences.js';

const WETHERILL=117146489, BROWN=117146480;
export const chemistryHeights={
  [WETHERILL]:18.55,
  [BROWN]:18.65,
};

const passage={east:120.85,clearance:3.2,pierX:[100.32,117.47],pierZ:[215.8,219.8,228.0,231.2]};
export function belowChemistryBridge(building,x,y,z){
  return building.id===BROWN&&x<passage.east&&y<building.y+passage.clearance&&
    !passage.pierX.some(px=>Math.abs(x-px)<.36&&passage.pierZ.some(pz=>Math.abs(z-pz)<.39));
}

const stone='#c8b89c', stoneLight='#d2c3a8', stoneShade='#a59782';
const bronze='#313633', frame='#333d40', brick='#81544b', copper='#536965';
const bluePanes=['#536977','#617784','#6b818d','#748993'];
const stepsStone='#a29d91', rail='#bcbeb6';
const concrete='#b0a99b', lightConcrete='#c6bfb1', darkConcrete='#918b81';
const brownBrick='#905c48', inset='#443d34';

function wall(m,b,x,z,angle){
  function xyz(u,y,d){
    return new T.Vector3(x-b.x+u*Math.cos(angle)+d*Math.sin(angle),y,z-b.z-u*Math.sin(angle)+d*Math.cos(angle));
  }
  function plane(w,h,u,y,d){
    const at=xyz(u,y,d);
    return new T.PlaneGeometry(w,h).rotateY(angle).translate(at.x,at.y,at.z);
  }
  return {
    box(w,h,t,u,y,d,color,finish=0){
      const at=xyz(u,y,d);
      m.box(w,h,t,at.x,at.y,at.z,color,finish,angle);
    },
    face(w,h,u,y,d,color,finish=0){m.add(plane(w,h,u,y,d),color,finish);},
    plane,
    bar(a,c,r,color,segments=6){
      const start=xyz(...a),end=xyz(...c), direction=end.sub(start);
      const center=start.clone().addScaledVector(direction,.5);
      const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize());
      m.add(new T.CylinderGeometry(r,r,direction.length(),segments)
        .applyQuaternion(turn).translate(center.x,center.y,center.z),color);
    },
  };
}

function edges(m,b,visit){
  const {ring}=b;
  const winding=ring.reduce((area,[x,z],i)=>area+x*ring[(i+1)%ring.length][1]-z*ring[(i+1)%ring.length][0],0);
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[ex,ez]=ring[(i+1)%ring.length];
    const dx=ex-x,dz=ez-z, span=Math.hypot(dx,dz);
    const midX=(x+ex)/2, midZ=(z+ez)/2;
    const angle=Math.atan2(dz,-dx)+(winding<0?Math.PI:0);
    visit(wall(m,b,midX,midZ,angle),span,{x:midX,z:midZ,angle});
  }
}

function inscriptions(m,items){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=items.length*54;
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';ctx.textBaseline='middle';
  const geometries=[];
  for(let i=0;i<items.length;i++){
    const {on,label,w,h,x,y,d,color}=items[i];
    ctx.font='500 31px Georgia, serif';
    ctx.fillStyle=color;
    ctx.fillText(label,512,i*54+27,980);
    const g=on.plane(w,h,x,y,d);
    const uv=g.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setY(j,1-(i+1-uv.getY(j))/items.length);
    geometries.push(g);
  }
  const geometry=mergeGeometries(geometries);
  for(const g of geometries)g.dispose();
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  m.model.add(new T.Mesh(geometry,new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.9})));
}

function pane(on,x,y,w,h,variant,detailed,depth=.16){
  const lit=Math.abs(Math.round(x*3+y*5+variant))%3===0;
  on.face(w+.15,h+.16,x,y,depth,frame,0);
  on.face(w,h,x,y,depth+.017,lit?'#d9a45c':bluePanes[variant%bluePanes.length],lit?5:6);
  on.face(w,.29,x,y-h/2+.15,depth+.020,'#52636a',0);
  const bars=detailed?3:1;
  for(let i=1;i<=bars;i++)on.face(.037,h,x+w*(i/(bars+1)-.5),y,depth+.026,'#354347',0);
  for(const off of detailed?[-.25,0,.25]:[0])on.face(w,.045,x,y+h*off,depth+.026,'#354347',0);
}

function sill(on,x,y,w,depth){
  on.box(w,.13,.22,x,y,depth,stoneShade,3);
  on.box(w+.10,.06,.22,x,y+.093,depth+.02,stoneLight,3);
}

function historicEntrance(on,labels){
  // The five-bay Ionic front has a three-door landing at the middle.
  on.box(20.65,8.84,.14,0,7.00,.10,stone,3);
  for(let i=0;i<6;i++){
    const x=(i-2.5)*3.98;
    on.box(.91,8.2,.28,x,6.96,.34,stoneLight,3);
    on.box(1.25,.24,.53,x,2.94,.36,stoneShade,3);
    on.box(1.34,.15,.54,x,3.13,.37,stoneLight,3);
    on.box(1.30,.29,.45,x,10.94,.37,stoneLight,3);
    for(const sign of [-1,1])on.bar([x+sign*.54,10.95,.51],[x+sign*.54,10.95,.68],.15,stoneShade,10);
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*3.98;
    pane(on,x,4.97,2.25,2.72,i,true,.213);
    pane(on,x,9.07,2.25,2.50,i+1,true,.213);
    sill(on,x,3.57,2.36,.20);
    on.box(2.28,1.12,.10,x,7.13,.20,stoneLight,3);
    labels.push({on,label:['ANALYTICAL','INORGANIC','ORGANIC','PHYSICAL','BIOLOGICAL'][i],w:2.16,h:.76,x,y:7.07,d:.255,color:'#746955'});
    for(const side of [-1,1]){
      const offset=side*.49;
      on.bar([x+offset,7.29,.254],[x+offset+side*.32,7.42,.254],.028,stoneShade);
      on.bar([x+offset+side*.32,7.42,.254],[x+offset+side*.36,7.31,.254],.026,stoneShade);
    }
  }
  on.box(20.9,.48,.29,0,11.62,.25,stoneLight,3);
  labels.push({on,label:'WETHERILL LABORATORY OF CHEMISTRY',w:20.1,h:.72,x:0,y:11.62,d:.397,color:'#756b59'});
  for(const x of [-3.98,0,3.98]){
    on.box(2.52,2.76,.28,x,2.01,.14,stoneLight,3);
    on.face(2.03,2.42,x,1.88,.286,'#343935',0);
    on.face(1.71,1.73,x,1.99,.302,'#dfb068',5);
    on.face(.057,2.37,x,1.89,.324,bronze);
    on.face(1.8,.043,x,1.48,.324,bronze);
    on.box(2.67,.16,.44,x,3.31,.24,stoneLight,3);
    on.bar([x,3.41,.49],[x,3.41,.63],.17,stoneShade,10);
  }
  for(let i=0;i<9;i++){
    const y=.69-i*.15;
    on.box(12.50,.20,1.65+i*.49,0,y-.10,(1.65+i*.49)/2,stepsStone,4);
  }
  for(const x of [-6.04,-2.03,2.03,6.04]){
    on.bar([x,1.64,.71],[x,.42,5.44],.039,rail);
    for(let p=0;p<3;p++){
      const t=(p+1)/3.20, y=1.64-1.22*t, z=.71+4.73*t;
      on.bar([x,y-1.02,z],[x,y,z],.039,rail);
    }
  }
  on.box(.62,.46,.052,-7.25,1.78,.16,'#4b4940');
  labels.push({on,label:'HISTORIC CHEMICAL LANDMARK',w:.60,h:.22,x:-7.25,y:1.83,d:.188,color:'#d8c8a2'});
}

function addWireMeshBench(m,b,wx,wz,baseY){
  // Distinctive curved silver wire-mesh Purdue bench facing south (+Z)
  const lx=wx-b.x, lz=wz-b.z;
  const wire='#bcc4ca', wireBright='#cdd4d9', legCol='#7f878d', footCol='#555b60';
  const len=1.86;
  // Twin curved pedestal legs + bolted sidewalk foot pads
  for(const side of [-.68,.68]){
    m.box(.12,.04,.46,lx+side,baseY+.02,lz+.02,footCol,2);
    m.box(.065,.42,.08,lx+side,baseY+.22,lz-.08,legCol,2);
    m.box(.065,.38,.08,lx+side,baseY+.20,lz+.16,legCol,2);
    m.box(.06,.05,.36,lx+side,baseY+.40,lz+.04,legCol,2);
    // Curved tubular armrests at bench ends
    m.box(.045,.22,.045,lx+side*1.32,baseY+.52,lz+.18,wireBright,2);
    m.box(.045,.045,.42,lx+side*1.32,baseY+.63,lz-.01,wireBright,2);
    m.box(.045,.20,.045,lx+side*1.32,baseY+.53,lz-.20,wireBright,2);
  }
  // Curved wire-mesh seat & backrest profile: [localZ, localY, tiltX, widthZ]
  const slats=[
    [.28,.41,.72,.10],   // rolled front knee waterfall lip
    [.15,.44,.08,.18],   // front seat pan
    [-.03,.42,-.12,.18], // scooped rear seat pan
    [-.18,.53,-1.28,.17],// lower lumbar curve
    [-.24,.71,-1.42,.18],// upper backrest
    [-.27,.84,-1.08,.11],// rolled top crest
  ];
  for(const [dz,dy,rx,w] of slats){
    const g=new T.BoxGeometry(len,.028,w).rotateX(rx).translate(lx,baseY+dy,lz+dz);
    m.add(g,wire,2);
  }
  // Crisp vertical wire-grid framing ribs across seat & backrest
  for(let i=0;i<7;i++){
    const ux=(i/6-.5)*(len-.08);
    const thick=i===0||i===6?.036:.018;
    m.add(new T.BoxGeometry(thick,.032,.46).rotateX(-.04).translate(lx+ux,baseY+.435,lz+.06),wireBright,2);
    m.add(new T.BoxGeometry(thick,.44,.032).rotateX(-.18).translate(lx+ux,baseY+.65,lz-.22),wireBright,2);
  }
}

function addTrashRecyclingPair(m,b,wx,wz,baseY){
  // Paired brown Purdue trash can + dark-grey recycling can
  const cans=[
    [-.36,'#5b3e2c','#3a271c',null],
    [.36,'#44494e','#2c3136','#3d6c8e'],
  ];
  for(const [dx,bodyCol,lidCol,bandCol] of cans){
    const lx=wx+dx-b.x, lz=wz-b.z;
    m.add(new T.CylinderGeometry(.27,.29,.08,10).translate(lx,baseY+.04,lz),darkConcrete,4);
    m.add(new T.CylinderGeometry(.25,.25,.76,10).translate(lx,baseY+.45,lz),bodyCol,2);
    m.add(new T.CylinderGeometry(.17,.26,.16,10).translate(lx,baseY+.91,lz),lidCol,2);
    m.box(.22,.12,.06,lx,baseY+.89,lz+.21,'#1a1715',0);
    if(bandCol){
      m.add(new T.CylinderGeometry(.258,.258,.085,10).translate(lx,baseY+.78,lz),bandCol,0);
    }
  }
}

function addWetherillEmbankments(m,b,world){
  const gAt=(wx,wz)=>(world?world.ground(wx,wz)+.28:b.y)-b.y;
  const wallCol='#b3aca0', wallCap='#d2c6b0', jointCol='#8f887d';
  const grassA='#445f39', grassB='#4d6940', shrubCol='#314b2b';

  function buildEmbankment(x0,x1,zBackWing,zBackCenter,xCenterSplit,dropEast){
    const zFront=272.12;
    const segs=Math.max(2,Math.round((x1-x0)/5.2));
    for(let i=0;i<segs;i++){
      const xa=x0+(x1-x0)*(i/segs), xb=x0+(x1-x0)*((i+1)/segs);
      const xm=(xa+xb)*.5, segW=xb-xa+.04;
      const ya=gAt(xa,zFront), yb=gAt(xb,zFront), ym=(ya+yb)*.5;
      const tilt=Math.atan2(yb-ya,xb-xa);
      const wallH=dropEast&&i===segs-1?.52:.86;
      const skirt=.38, bodyH=wallH+skirt-.11;
      // Front poured-concrete retaining wall + limestone coping cap
      m.add(new T.BoxGeometry(segW,bodyH,.38).rotateZ(tilt).translate(xm-b.x,ym-skirt+bodyH*.5,zFront-b.z),wallCol,4);
      m.add(new T.BoxGeometry(segW+.04,.12,.48).rotateZ(tilt).translate(xm-b.x,ym+wallH-.06,zFront-b.z),wallCap,3);
      if(i>0)m.box(.035,wallH-.12,.04,xa-b.x,ya+wallH*.46,zFront+.19-b.z,jointCol,4);
      // Sloped green grass lawn embankment rising gently toward Wetherill's water table
      const zWall=(xm>=44.9&&xm<=74.3)?zBackCenter:zBackWing;
      const depth=zFront-zWall-.18;
      if(depth>.5){
        const zMid=(zFront-.14+zWall)*.5;
        const yFrontTop=ym+wallH-.04;
        const yBackTop=Math.max(yFrontTop+.16,gAt(xm,zWall)+1.02);
        const pitch=Math.atan2(yBackTop-yFrontTop,depth);
        const slopeLen=Math.hypot(depth,yBackTop-yFrontTop)+.08;
        // Solid earth fill under the turf so edges never show hollow underside
        m.box(segW,wallH+.20,depth-.08,xm-b.x,ym+(wallH-.12)*.5,zMid-b.z,'#4f463b',0);
        m.add(new T.BoxGeometry(segW+.03,.14,slopeLen).rotateX(pitch).translate(xm-b.x,(yFrontTop+yBackTop)*.5-.02,zMid-b.z),i%2===0?grassA:grassB,0);
        // Subtle low foundation yew shrubs tucked along Wetherill's brick wall
        if(!(dropEast&&i===segs-1)&&i%2===0){
          m.add(new T.DodecahedronGeometry(.52,0).scale(1.2,.68,.85).translate(xm-b.x,yBackTop+.22,zWall+.78-b.z),shrubCol,0);
        }
      }
    }
    // Step-cheek & outer return retaining walls
    const cheekX=dropEast?x0:x1;
    const cheekZ0=zBackCenter, cheekZ1=zFront;
    const yc=gAt(cheekX,(cheekZ0+cheekZ1)*.5);
    m.box(.36,1.18,cheekZ1-cheekZ0+.10,cheekX-b.x,yc+.26,(cheekZ0+cheekZ1)*.5-b.z,wallCol,4);
    m.box(.46,.12,cheekZ1-cheekZ0+.18,cheekX-b.x,yc+.82,(cheekZ0+cheekZ1)*.5-b.z,wallCap,3);

    const outerX=dropEast?x1:x0;
    const outerZ0=zBackWing, outerZ1=zFront;
    const yo=gAt(outerX,(outerZ0+outerZ1)*.5);
    if(dropEast){
      // Clean stepped drop-off before Wetherill's SE corner (x=98.0) & east side door walk
      m.box(.36,.88,(outerZ1-outerZ0)*.52,outerX-b.x,yo+.12,outerZ0+(outerZ1-outerZ0)*.26-b.z,wallCol,4);
      m.box(.46,.11,(outerZ1-outerZ0)*.54,outerX-b.x,yo+.56,outerZ0+(outerZ1-outerZ0)*.26-b.z,wallCap,3);
      m.box(.36,.58,(outerZ1-outerZ0)*.48,outerX-b.x,yo-.02,outerZ0+(outerZ1-outerZ0)*.76-b.z,wallCol,4);
      m.box(.46,.11,(outerZ1-outerZ0)*.50,outerX-b.x,yo+.28,outerZ0+(outerZ1-outerZ0)*.76-b.z,wallCap,3);
    }else{
      m.box(.36,1.18,outerZ1-outerZ0+.10,outerX-b.x,yo+.26,(outerZ0+outerZ1)*.5-b.z,wallCol,4);
      m.box(.46,.12,outerZ1-outerZ0+.18,outerX-b.x,yo+.82,(outerZ0+outerZ1)*.5-b.z,wallCap,3);
    }
  }

  // West embankment (x = 22.0 .. 53.1) & East embankment (x = 66.1 .. 95.8, dropping off cleanly before east door walk)
  buildEmbankment(22.0,53.1,264.25,266.75,45.1,false);
  buildEmbankment(66.1,95.8,263.95,266.75,74.1,true);

  // Curved silver wire-mesh Purdue benches lining the sidewalk face of both embankments
  for(const bx of [31.5,44.5,74.5,87.2]){
    addWireMeshBench(m,b,bx,272.74,gAt(bx,272.74));
  }
  // Paired brown trash & dark-grey recycling cans flanking the steps & east drop-off
  for(const cx of [49.8,69.2,92.2]){
    addTrashRecyclingPair(m,b,cx,272.64,gAt(cx,272.64));
  }
  // Wetherill east side door surround at (97.9, 254.0) beside the embankment drop-off & skybridge approach
  const eastDoor=wall(m,b,97.95,254.0,Math.PI/2);
  const edy=gAt(98.2,254.0);
  eastDoor.box(2.75,3.15,.22,0,edy+1.58,.08,stoneLight,3);
  eastDoor.box(3.05,.24,.68,0,edy+3.22,.32,stone,3);
  eastDoor.face(2.10,2.52,0,edy+1.36,.20,'#e2b870',5);
  eastDoor.face(.07,2.52,0,edy+1.36,.22,bronze,0);
  eastDoor.face(2.10,.07,0,edy+2.10,.22,bronze,0);
  eastDoor.box(2.90,.16,1.10,0,edy+.08,.56,stepsStone,4);
}

function wetherill(scene,b,material,world){
  const m=landmarkBuilder(scene,b,material);
  const labels=[];
  m.footprint(15.96,brick,1,-1.05);
  const localRing=b.ring.map(([x,z])=>[x-b.x,z-b.z]);
  const roofShape=new T.Shape(localRing.map(([x,z])=>new T.Vector2(x,-z)));
  m.add(hippedRoof(roofShape,localRing,14.90,3.65),'#5b6059',2);
  for(const [dx,dz,w] of [[-20,-6,8],[19,4,11]]){
    m.box(w,.95,4.5,dx,18.04,dz,'#756d5c',2);
    m.box(w+.22,.12,4.65,dx,18.56,dz,'#4c5653',2);
  }
  edges(m,b,(on,span,{x,z})=>{
    on.box(span+.08,.44,.48,0,14.74,.15,bronze);
    on.box(span+.11,.25,.62,0,15.05,.21,copper,2);
    on.box(span+.09,.14,.45,0,14.50,.13,'#545851');
    on.box(span+.06,.31,.30,0,11.72,.059,stoneLight,3);
    on.box(span+.07,.16,.25,0,12.01,.07,stoneShade,3);
    on.box(span+.08,.35,.31,0,3.25,.055,stone,3);
    on.box(span+.09,.24,.41,0,2.88,.14,stoneLight,3);
    on.box(span+.11,.14,.19,0,.07,.048,stoneShade,3);
    for(const side of [-1,1]){
      const width=span<4?span*.46:1.17;
      const cx=side*(span-width)*.5;
      on.box(width,14.54,.108,cx,7.18,.029,stone,3);
      for(let y=.28;y<14.4;y+=.78)on.face(width,.04,cx,y,.086,stoneShade);
    }
    if(span<4)return;
    const front=z>260, center=front&&x>45&&x<74;
    const bays=center?7:Math.max(1,Math.round((span-1.72)/(front?3.97:3.75)));
    const step=(span-2.06)/bays;
    for(let i=0;i<bays;i++){
      const p=(i+.5-bays/2)*step;
      const w=Math.min(2.27,step*.68);
      on.box(w+.30,2.36,.10,p,13.23,.065,stone,3);
      pane(on,p,13.25,w,1.86,i+1,front,.127);
      if(center&&Math.abs(p)<10.2)continue;
      const name=front&&x>74?['BERZELIUS','BUNSEN','CURIE','DALTON','DAVY','FARADAY'][i]:null;
      on.box(w+.33,8.21,.072,p,7.43,.058,stone,3);
      on.box(w+.19,1.21,.08,p,7.17,.103,stoneLight,3);
      if(name)labels.push({on,label:name,w:w+.02,h:.82,x:p,y:7.13,d:.146,color:'#716652'});
      for(const [j,y] of [5.02,9.2].entries()){
        pane(on,p,y,w,2.90,i+j,front,.139);
        sill(on,p,y-1.47,w+.14,.13);
      }
      if(!center)pane(on,p,1.61,w,1.65,i,false,.099);
    }
    if(center){
      on.box(23.0,2.83,.15,0,1.59,.064,stone,3);
      historicEntrance(on,labels);
    }
    if(x<22&&span>20){
      for(const p of [-10.2,16.3]){
        on.box(2.49,2.91,.13,p,1.0,.10,stoneLight,3);
        on.face(1.91,2.38,p,.96,.169,'#303534');
        on.face(.051,2.28,p,.96,.176,stoneShade);
      }
    }
  });
  addWetherillEmbankments(m,b,world);
  inscriptions(m,labels);
  m.finish(b.name);
}

function brown(scene,b,material,world){
  const m=landmarkBuilder(scene,b,material);
  const labels=[];
  // The mapped west wing is elevated over the north-south walk.
  const clipX=passage.east, mainRing=[];
  for(let i=0;i<b.ring.length;i++){
    const a=b.ring[i],c=b.ring[(i+1)%b.ring.length];
    if(a[0]>=clipX)mainRing.push(a);
    if((a[0]>=clipX)!==(c[0]>=clipX)){
      mainRing.push([clipX,T.MathUtils.lerp(a[1],c[1],(clipX-a[0])/(c[0]-a[0]))]);
    }
  }
  const mainShape=new T.Shape(mainRing.map(([x,z])=>new T.Vector2(x-b.x,b.z-z)));
  m.footprint(14.68,brownBrick,1,3.43);
  m.add(new T.ExtrudeGeometry(mainShape,{depth:4.05,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,-.56,0),brownBrick,1);
  m.footprint(.28,'#62615a',2,18.07);
  const gAt=(wx,wz)=>(world?world.ground(wx,wz)+.28:b.y)-b.y;
  const colWhite='#dfdbd2', colCap='#eae6dd', soffitBeam='#d2ccc0';
  // Enhanced raised enclosed 2-story brick & limestone skybridge over open white-columned ground breezeway
  m.box(24.0,.28,17.1,109.35-b.x,3.34,223.66-b.z,soffitBeam,4);
  // Coffered pale-concrete cross beams & warm recessed breezeway ceiling lights so pedestrians walk cleanly under a lit colonnade
  for(const pz of [215.8,219.8,223.8,228.0,231.2]){
    m.box(22.6,.22,.56,109.2-b.x,3.16,pz-b.z,colWhite,4);
    if(pz>216&&pz<231){
      m.box(2.6,.04,.32,108.6-b.x,3.19,pz-b.z,'#f6d996',5);
    }
  }
  // Longitudinal white fascia soffit beams along the twin colonnade pier lines (x = 100.32 & 117.47)
  for(const px of passage.pierX){
    m.box(.68,.30,17.2,px-b.x,3.14,223.6-b.z,colWhite,4);
    for(const pz of passage.pierZ){
      const py=gAt(px,pz);
      const colTop=3.02, colH=Math.max(2.6,colTop-py+.25);
      // Square chamfered plinth base + crisp white architectural concrete column + flared capital
      m.box(.72,.38,.72,px-b.x,py+.08,pz-b.z,colCap,4);
      m.box(.52,colH,.54,px-b.x,colTop-colH*.5,pz-b.z,colWhite,4);
      m.box(.68,.18,.68,px-b.x,colTop-.05,pz-b.z,colCap,4);
    }
  }
  // Clean flush paved breezeway floor pad under the skybridge hugging local terrain
  for(let ix=0;ix<3;ix++){
    const wx=101.6+ix*7.4, wy=gAt(wx,223.6);
    m.box(7.5,.03,17.8,wx-b.x,wy+.01,223.6-b.z,'#b7b2a8',4);
  }
  // Crisp Indiana-limestone horizontal spandrel bands & skybridge ribbon windows along north & south skybridge faces
  for(const [sz,rot] of [[215.1,Math.PI],[232.2,0]]){
    const bw=wall(m,b,108.6,sz,rot);
    bw.box(21.4,.34,.36,0,3.52,.14,stoneLight,3);
    bw.box(21.4,.28,.30,0,7.55,.12,stoneLight,3);
    bw.box(21.4,.28,.30,0,11.45,.12,stoneLight,3);
    for(const fy of [5.55,9.52]){
      for(let k=0;k<6;k++){
        const u=(k-2.5)*3.1;
        bw.box(2.38,1.88,.12,u,fy,.14,frame,0);
        bw.face(2.14,1.62,u,fy,.21,k%2===0?'#e2b76c':'#4c6472',k%2===0?5:6);
        bw.face(.05,1.64,u,fy,.225,frame,0);
      }
    }
  }
  for(const [x,z,w] of [[137.5,226,10.5],[173.1,226,14.6],[193.5,222,6.6]]){
    m.box(w,.53,7.1,x-b.x,18.36,z-b.z,'#6b6b64',2);
  }
  edges(m,b,(on,span,{x,z})=>{
    const bridge=x<121.0&&z>213.9&&z<233.1;
    const mainEntry=(z>242.2&&x>159&&x<165)||(z<203.7&&x>158&&x<168)||(x>213&&z>220&&z<225);
    on.box(span+.09,.30,.30,0,18.25,.084,lightConcrete,4);
    if(!bridge)on.box(span+.06,.45,.14,0,.19,.055,darkConcrete,4);
    if(span<1.38)return;
    if(mainEntry){
      on.box(span,.45,1.44,0,3.58,.63,concrete,4);
      on.box(span,3.18,.15,0,1.93,.065,concrete,4);
      on.face(Math.min(span-.18,4.35),2.55,0,1.52,.145,'#dfb068',5);
      for(const u of [-1.17,0,1.17])on.face(.072,2.55,u,1.52,.151,'#aaa28d');
      on.face(Math.min(span-.2,4.3),.072,0,1.16,.151,'#8b8574');
      labels.push({on,label:'BROWN LABORATORY OF CHEMISTRY',w:Math.min(span-.23,4.23),h:.40,x:0,y:3.58,d:1.353,color:'#363631'});
    }
    const bays=Math.max(1,Math.round(span/(bridge?2.60:3.2)));
    const bay=span/bays;
    const bottom=bridge?3.49:2.86;
    const galley=17.96;
    for(let i=0;i<bays;i++){
      const p=(i+.5-bays/2)*bay;
      const broad=(!i&&span>5)||span<3.1;
      const frameWidth=span<3.1?.38:broad?.55:.26;
      const bayWidth=Math.min(1.09,bay*.39);
      const glass=bridge?'#46565d':bluePanes[(i+2)%bluePanes.length];
      const litBay=(i+Math.abs(Math.round(x+z)))%3===0;
      if(span>4.1||mainEntry){
        on.face(bayWidth+.17,galley-bottom,p,(galley+bottom)/2,.076,inset,0);
        on.face(bayWidth,galley-bottom-.13,p,(galley+bottom)/2,.086,litBay?'#d9a45c':glass,litBay?5:6);
        for(let y=5.17;y<17.6;y+=3.62){
          if(y>bottom)on.face(bayWidth,.83,p,y,.112,'#504d46');
        }
        on.face(.053,galley-bottom,p,(galley+bottom)/2,.118,'#535755');
      }
      if(i===0&&span>1.38){
        const base=bridge?3.49:.16;
        on.box(frameWidth,18.51-base,.47,-span*.5+frameWidth*.5,(18.51+base)/2,.13,lightConcrete,4);
        on.box(frameWidth*.68,18.23-base,.31,-span*.5+frameWidth*.85,(18.23+base)/2,.21,concrete,4);
      }
    }
    if(bridge)on.box(span,.33,.40,0,3.43,.13,concrete,4);
  });
  // The steps and glazing at the park-facing ground-floor entrance are below the lab bays.
  const entry=wall(m,b,162,243,0);
  entry.box(4.65,.12,1.55,0,.15,.68,darkConcrete,4);
  // Ground-floor breezeway double glass entrances at both ends (Wetherill side & Brown Lab side)
  const access=wall(m,b,97.88,224.3,Math.PI/2);
  access.box(3.15,3.18,.20,0,1.24,.10,colWhite,4);
  access.box(3.30,.24,.75,0,2.88,.34,colCap,4);
  access.face(2.38,2.48,0,1.12,.21,'#e5bc72',5);
  access.face(.07,2.48,0,1.12,.22,'#5e5a50',0);
  const brownDoor=wall(m,b,120.75,224.1,-Math.PI/2);
  brownDoor.box(3.15,3.18,.20,0,1.24,.10,colWhite,4);
  brownDoor.box(3.30,.24,.75,0,2.88,.34,colCap,4);
  brownDoor.face(2.38,2.48,0,1.12,.21,'#e5bc72',5);
  brownDoor.face(.07,2.48,0,1.12,.22,'#5e5a50',0);
  if(labels.length)inscriptions(m,labels);
  m.finish(b.name);
}

export function buildChemistry(scene,world,material){
  for(const [id,build] of [[WETHERILL,wetherill],[BROWN,brown]]){
    const building=world.buildings.find(item=>item.id===id);
    if(building)build(scene,building,material,world);
  }
}
