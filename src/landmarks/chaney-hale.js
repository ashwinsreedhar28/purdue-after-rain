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
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=104;
  const context=canvas.getContext('2d');
  context.clearRect(0,0,canvas.width,canvas.height);
  context.font='700 50px system-ui, -apple-system, sans-serif';
  context.textAlign='center';
  context.textBaseline='middle';
  // Crisp warm-white illuminated halo lettering over the main entrance canopy fascia
  context.shadowColor='rgba(255, 236, 186, 0.92)';
  context.shadowBlur=16;
  context.fillStyle='#fffaf0';
  context.fillText('CHANEY-HALE HALL OF SCIENCE',512,54,964);
  context.shadowBlur=4;
  context.fillText('CHANEY-HALE HALL OF SCIENCE',512,54,964);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.PlaneGeometry(10.5,.96),new T.MeshBasicMaterial({
    map,transparent:true,alphaTest:.04,depthWrite:false,
  }));
  const r=2.14;
  plate.position.set(x+mark*Math.cos(angle)+r*Math.sin(angle),3.46,
    z-mark*Math.sin(angle)+r*Math.cos(angle));
  plate.rotation.y=angle;
  model.add(plate);
}

function addBowlPlanter(m,b,world,lx,lz,yaw,phase=0){
  // Sculptural curved swooping pale-concrete bowl planter with dark mulch & golden-green ornamental grass
  const baseY=(world?world.ground(b.x+lx,b.z+lz)+.28:b.y)-b.y;
  const segs=20;
  const rxBot=.90, rzBot=.48, rxMid=1.34, rzMid=.72, rxTop=1.64, rzTop=.88;
  const rxIn=1.46, rzIn=.72;
  const cY=Math.cos(yaw), sY=Math.sin(yaw);
  const pt=(x,y,z)=>[lx+x*cY+z*sY, baseY+y, lz-x*sY+z*cY];
  const rimH=a=>.72+.15*Math.cos(a-phase);

  function addQuadStrip(ringA,ringB,color,finish){
    const verts=[];
    for(let k=0;k<segs;k++){
      const n=(k+1)%segs;
      const a0=ringA[k], a1=ringA[n], b0=ringB[k], b1=ringB[n];
      verts.push(...a0,...b1,...a1, ...a0,...b0,...b1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(verts),3));
    geo.computeVertexNormals();
    m.add(geo,color,finish);
  }

  const rSkirt=[], rMid=[], rTopOut=[], rTopIn=[], rSoilEdge=[];
  for(let k=0;k<segs;k++){
    const a=(k/segs)*Math.PI*2;
    const ca=Math.cos(a), sa=Math.sin(a), h=rimH(a);
    rSkirt.push(pt(ca*rxBot,-.22,sa*rzBot));
    rMid.push(pt(ca*rxMid,h*.48,sa*rzMid));
    rTopOut.push(pt(ca*rxTop,h,sa*rzTop));
    rTopIn.push(pt(ca*rxIn,h+.01,sa*rzIn));
    rSoilEdge.push(pt(ca*(rxIn-.08),h-.14,sa*(rzIn-.06)));
  }
  // Flared pale-concrete sculptural bowl wall + bevelled swooping rim lip + inner well
  addQuadStrip(rSkirt,rMid,'#cdc8bc',4);
  addQuadStrip(rMid,rTopOut,'#dcd7cc',4);
  addQuadStrip(rTopOut,rTopIn,'#e6e1d7',4);
  addQuadStrip(rTopIn,rSoilEdge,'#b8b3a8',4);

  // Dark mulch mound filling the bowl interior
  const soilCenter=pt(0,.68,0);
  const soilVerts=[];
  for(let k=0;k<segs;k++){
    const n=(k+1)%segs;
    soilVerts.push(...soilCenter,...rSoilEdge[n],...rSoilEdge[k]);
  }
  const soilGeo=new T.BufferGeometry();
  soilGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(soilVerts),3));
  soilGeo.computeVertexNormals();
  m.add(soilGeo,'#3c2d22',0);

  // Arching golden-green ornamental grass tufts fanning cleanly out of the dark mulch
  const grassCols=['#959b4e','#aba552','#647b43','#b7ad5e','#798c46'];
  for(let k=0;k<16;k++){
    const a=(k/16)*Math.PI*2+phase*.37;
    const rad=.24+((k*7)%5)*.16;
    const gx=Math.cos(a)*rad*1.45, gz=Math.sin(a)*rad*.72;
    const tilt=.28+((k*5)%4)*.11;
    const h=.52+((k*3)%4)*.11;
    const [wx,wy,wz]=pt(gx,.66+h*.40,gz);
    const blade=new T.BoxGeometry(.095,h,.055)
      .rotateZ(Math.cos(a)*tilt)
      .rotateX(Math.sin(a)*tilt)
      .rotateY(yaw+a*.5)
      .translate(wx,wy,wz);
    m.add(blade,grassCols[k%grassCols.length],0);
  }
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
    if(east){
      // Crisp dark-bronze architectural sign fascia & warm recessed canopy soffit glow
      box(entryWidth+.46,.74,.14,entrance,3.47,2.03,'#252c31',2);
      box(entryWidth+.50,.06,.18,entrance,3.85,2.03,upperTrim,2);
      box(entryWidth-.3,.05,.38,entrance,2.99,1.15,'#f5d896',5);
      sign(m.model,px,pz,angle,entrance);
      // 6 sculptural curved swooping pale-concrete bowl planters along the wet red-brick promenade
      // (spaced cleanly between existing plaza trees & clear of main entry walk and NE footway)
      const planters=[
        [-28.3,5.2,.25],
        [-11.0,5.2,2.85],
        [-2.2,5.3,.55],
        [6.9,5.6,3.05],
        [16.2,5.4,.35],
        [24.8,5.2,2.95],
      ];
      for(const [u,dOut,phase] of planters){
        addBowlPlanter(m,b,world,px+u*c+dOut*s,pz-u*s+dOut*c,angle,phase);
      }
    }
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
