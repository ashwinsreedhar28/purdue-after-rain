import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';
import { hippedRoof } from '../residences.js';

const WETHERILL=117146489, BROWN=117146480;
export const chemistryHeights={
  [WETHERILL]:18.55,
  [BROWN]:18.65,
};

const passage={east:120.85,clearance:3.2,pierX:[100.32,117.47],pierZ:[215.8,231.2]};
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

function wetherill(scene,b,material){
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
  inscriptions(m,labels);
  m.finish(b.name);
}

function brown(scene,b,material){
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
  m.box(24.0,.22,16.9,109.35-b.x,3.32,223.66-b.z,concrete,4);
  for(const x of passage.pierX)for(const z of passage.pierZ){
    m.box(.53,3.38,.59,x-b.x,1.64,z-b.z,concrete,4);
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
  const access=wall(m,b,97.88,224.3,Math.PI/2);
  access.box(2.74,3.07,.15,0,1.10,.093,lightConcrete,4);
  access.face(2.17,2.44,0,1.06,.177,'#dfb068',5);
  access.face(.08,2.38,0,1.05,.181,'#7a735f');
  if(labels.length)inscriptions(m,labels);
  m.finish(b.name);
}

export function buildChemistry(scene,world,material){
  for(const [id,build] of [[WETHERILL,wetherill],[BROWN,brown]]){
    const building=world.buildings.find(item=>item.id===id);
    if(building)build(scene,building,material);
  }
}
