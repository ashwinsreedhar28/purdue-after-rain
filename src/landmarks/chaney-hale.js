import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

const buildingId=866802210;
export const chaneyHaleHeights={[buildingId]:17.3};

const brick='#925f51', darkBrick='#51494a', trim='#bbaf98', upperTrim='#acac9d';
const steel='#525d62', glassTint='#62889e', sideGlass='#456575';
const lower=3.65, upper=12.44, ceiling=16.77;

function fascia(ring,m){
  // The roof reads as a single thin plate above the two intersecting lab wings.
  const outline=new T.Shape(ring.map(([x,z])=>new T.Vector2(x*1.075,-z*1.09)));
  function layer(top,thickness,color,finish){
    m.add(new T.ExtrudeGeometry(outline,{depth:thickness,bevelEnabled:false})
      .rotateX(-Math.PI/2).translate(0,top-thickness,0),color,finish);
  }
  layer(17.02,.23,'#745142',0);
  layer(17.25,.23,'#535958',2);
  layer(17.30,.05,'#889094',0);
}

function sign(model,x,z,angle,mark){
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=88;
  const context=canvas.getContext('2d');
  context.clearRect(0,0,canvas.width,canvas.height);
  context.fillStyle='#eee9dc';
  context.font='600 56px system-ui';
  context.textAlign='center';
  context.textBaseline='middle';
  context.fillText('CHANEY-HALE HALL OF SCIENCE',512,46,980);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.PlaneGeometry(10.6,.91),new T.MeshBasicMaterial({
    map,transparent:true,alphaTest:.35,depthWrite:false,
  }));
  const r=2.09;
  plate.position.set(x+mark*Math.cos(angle)+r*Math.sin(angle),3.37,
    z-mark*Math.sin(angle)+r*Math.cos(angle));
  plate.rotation.y=angle;
  model.add(plate);
}

export function buildChaneyHale(scene,world,material){
  const b=world.buildings.find(item=>item.id===buildingId);
  if(!b)return;
  const m=landmarkBuilder(scene,b,material), glazing=[];
  const ring=b.ring.map(([x,z])=>[x-b.x,z-b.z]);
  const winding=ring.reduce((sum,[x,z],i)=>{
    const [nx,nz]=ring[(i+1)%ring.length];
    return sum+x*nz-z*nx;
  },0);
  m.footprint(.56,'#686663',4,-.49);
  fascia(ring,m);

  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[ex,ez]=ring[(i+1)%ring.length];
    const dx=ex-x,dz=ez-z,span=Math.hypot(dx,dz);
    const px=(x+ex)/2,pz=(z+ez)/2;
    const angle=Math.atan2(dz,-dx)+(winding<0?Math.PI:0);
    const c=Math.cos(angle),s=Math.sin(angle);
    function box(w,h,d,x,y,z,color,finish=0){
      m.box(w,h,d,px+x*c+z*s,y,pz-x*s+z*c,color,finish,angle);
    }
    function pane(w,h,x,y,z){
      if(w<=0||h<=0)return;
      glazing.push(new T.PlaneGeometry(w,h).rotateY(angle).translate(px+x*c+z*s,y,pz-x*s+z*c));
    }
    function masonry(left,right){
      const width=right-left,mid=(right+left)/2;
      if(width<=0)return;
      box(width+.015,lower+.37,.37,mid,(lower-.37)/2,-.16,darkBrick,1);
      box(width+.02,ceiling-lower,.42,mid,(ceiling+lower)/2,-.18,brick,1);
      box(width+.03,.17,.44,mid,lower,.01,trim,3);
      box(width+.03,.12,.39,mid,upper,.01,trim,3);
      if(width<4.5)return;
      const count=Math.floor(width/3.05);
      for(let column=0;column<count;column++){
        const x=left+(column+.5)*width/count;
        const slit=column%3===0?.66:.86;
        for(const [floor,height] of [[5.52,2.65],[9.58,2.9],[14.51,2.82]]){
          const lit=(column+Math.round(floor))%3===0;
          box(slit+.10,height+.09,.09,x,floor,.035,steel);
          box(slit,height,.05,x,floor,.09,lit?'#d9a45c':sideGlass,lit?5:6);
          box(slit,.06,.07,x,floor+.27,.122,'#a1a4a1');
        }
      }
    }

    // The tall east curtain wall faces the pedestrian plaza, and the west glass
    // marks the Armory-side entrance. The other sides hold the brick lab wings.
    const east=i===4,west=i===0;
    if(!east&&!west){masonry(-span/2,span/2);continue;}
    const left=-span/2+(east?4.9:1.35),right=span/2-(east?5.2:3.4);
    masonry(-span/2,left);
    masonry(right,span/2);
    const width=right-left,mid=(left+right)/2;
    const entrance=east?left+6.15:mid;
    const entryWidth=east?10.5:8.4;
    const bays=Math.round(width/2.7),step=width/bays;
    const innerDepth=east?3.55:2.65;
    box(width,ceiling+.33,.31,mid,(ceiling-.33)/2,-innerDepth,'#555a56');
    box(width,.35,innerDepth,mid,.06,-innerDepth/2,'#85847a',4);
    for(const floor of [lower,8.08,upper,ceiling]){
      box(width,.31,innerDepth,mid,floor-.12,-innerDepth/2,'#bdb6a7');
      if(floor!==ceiling)box(width+.11,floor===8.08?.11:.22,.45,mid,floor,.17,trim,3);
    }
    for(const side of [left,right])box(.26,ceiling,.32,side,ceiling/2,.15,upperTrim);

    for(let j=0;j<bays;j++){
      const x=left+(j+.5)*step;
      for(const [lo,hi] of [[lower,8.08],[8.08,upper],[upper,ceiling]]){
        pane(step-.035,hi-lo-.08,x,(lo+hi)/2,.26);
        box(.055,hi-lo,.08,x,(lo+hi)/2,.30,steel);
        if(j%2===0)box(step*1.43,.055,.13,x,(hi-.31),-1.38,'#efd496',5);
      }
      if(j!==0)box(.145,ceiling-lower,.21,left+j*step,(ceiling+lower)/2,.33,upperTrim);
      if(j%3!==1){
        // Simplified lab benches and backsplash read through the windows at walking distance.
        for(const level of [lower,8.08,upper]){
          const slab='#c7c0ac', casework=j%3===0?'#c1b7a4':'#9a9f91';
          box(1.78,.13,.83,x,level+.98,-2.39,slab);
          box(1.70,.76,.69,x,level+.48,-2.39,casework);
          box(1.64,.24,.09,x,level+1.12,-2.77,slab);
          box(.96,.69,.09,x-.18,level+1.46,-3.04,'#7a8482');
        }
      }
    }

    const plinth=.42,entryLeft=entrance-entryWidth/2,entryRight=entrance+entryWidth/2;
    for(const [a,z] of [[left,entryLeft],[entryRight,right]]){
      const length=z-a;
      if(length<=0)continue;
      const units=Math.max(1,Math.ceil(length/2.1));
      box(length,plinth,.36,(a+z)/2,plinth/2,.02,darkBrick,1);
      for(let j=0;j<units;j++){
        const x=a+(j+.5)*length/units;
        pane(length/units-.06,lower-plinth-.2,x,(lower+plinth)/2,.15);
        box(.075,lower-plinth,.16,x-length/units/2,(lower+plinth)/2,.17,steel);
      }
    }
    // The glazed vestibule is inset under a slender steel-and-glass marquee.
    const entranceUnits=east?6:4,doorWidth=entryWidth/entranceUnits;
    pane(entryWidth,2.73,entrance,1.43,-.41);
    pane(entryWidth,.57,entrance,3.12,-.41);
    for(let j=0;j<=entranceUnits;j++){
      const x=entryLeft+j*doorWidth;
      box(.09,2.77,.17,x,1.43,-.33,steel);
      if(j===entranceUnits)continue;
      box(.07,2.42,.16,x+doorWidth/2,1.33,-.31,steel);
      box(.28,.043,.10,x+doorWidth*.33,1.13,-.21,upperTrim);
      box(.28,.043,.10,x+doorWidth*.67,1.13,-.21,upperTrim);
    }
    for(const y of [.13,2.56,2.82,3.42])box(entryWidth,.09,.15,entrance,y,-.31,steel);
    box(entryWidth+.42,.18,2.61,entrance,3.10,.68,'#4f626a');
    box(entryWidth+.42,.22,.14,entrance,3.08,2.01,steel);
    for(let j=0;j<=entranceUnits;j++){
      box(.10,.20,2.63,entryLeft+j*doorWidth,3.14,.70,steel);
    }
    if(east)sign(m.model,px,pz,angle,entrance);
  }
  const model=m.finish(b.name);
  if(!glazing.length)return;
  const windowMaterial=new T.MeshStandardMaterial({
    color:glassTint,roughness:.12,metalness:.34,transparent:true,opacity:.32,depthWrite:false,
    emissive:'#182a36',emissiveIntensity:.16,
  });
  const glass=new T.Mesh(mergeGeometries(glazing),windowMaterial);
  glass.receiveShadow=true;
  model.add(glass);
  glazing.forEach(geometry=>geometry.dispose());
}
