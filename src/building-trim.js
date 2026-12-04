import * as T from 'three';
import { facadeAttributes } from './facades.js';

const box=new T.BoxGeometry(1,1,1).toNonIndexed();
const noBottomBox=(()=>{
  const pos=box.attributes.position, norm=box.attributes.normal, uv=box.attributes.uv;
  const p=[], n=[], u=[];
  for(let i=0;i<pos.count;i+=3){
    if(norm.getY(i)<-.5&&norm.getY(i+1)<-.5&&norm.getY(i+2)<-.5)continue;
    for(let k=0;k<3;k++){
      p.push(pos.getX(i+k),pos.getY(i+k),pos.getZ(i+k));
      n.push(norm.getX(i+k),norm.getY(i+k),norm.getZ(i+k));
      u.push(uv.getX(i+k),uv.getY(i+k));
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
  return g;
})();

export function addBuildingTrim(ring,holes,style,id,base,wallTop,roof,inside,append,skipCanopy=false){
  const height=wallTop-base;
  const brick=style.type===0||style.type===1||style.type===5||style.type===7||style.type===8||style.type===10||style.type===11;
  const modern=style.type===2||style.type===6||style.type===12;
  const parking=style.type===13;
  const apartment=style.type===14;
  const pilasterStyle=brick||parking||style.type===6;
  const copingColor=parking?'#b3aea3':style.type===8?'#d4cdc0':brick?'#a49685':apartment?'#8b857e':'#777c7f';
  const roofColor=parking?'#969289':modern?'#747e82':copingColor;
  const pilasterColor=parking?'#ada89d':style.type===8?'#c9c0b0':style.type===1?'#b2a696':brick?'#9a8978':'#7e8388';
  const add=(width,h,depth,x,y,z,theta,color,grounded=false)=>{
    const geometry=(grounded?noBottomBox:box).clone().scale(width,h,depth).rotateY(theta).translate(x,y,z);
    append(facadeAttributes(geometry,{...style,type:9,walls:[color],roof:color},id,ring[0],base,wallTop));
  };

  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(let i=0;i<ring.length;i++){
    const [rx,rz]=ring[i];
    if(rx<minX)minX=rx;if(rx>maxX)maxX=rx;
    if(rz<minZ)minZ=rz;if(rz>maxZ)maxZ=rz;
  }
  const spanX=maxX-minX, spanZ=maxZ-minZ;
  const span=Math.max(spanX,spanZ), minSpan=Math.min(spanX,spanZ);
  const hash=Math.abs(id);

  // Track edge metadata for corner quoins and 1–2 longest street-facing entrance canopies.
  const edges=[];
  let bestEdge=null, secondEdge=null;

  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%ring.length];
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    edges.push({ax,az,bx,bz,dx,dz,length});
    if(length<1.25)continue;
    const x=(ax+bx)/2,z=(az+bz)/2,theta=Math.atan2(-dz,dx);
    let nx=-dz/length,nz=dx/length;
    if(!inside(x+nx*.31,z+nz*.31,ring)){nx=-nx;nz=-nz;}
    edges[i].nx=nx;edges[i].nz=nz;edges[i].x=x;edges[i].z=z;edges[i].theta=theta;
    // Skip protruding plinth/cornice/pilasters/canopies on the two Gumball Alley mural walls (308 & 314 W State St)
    const isGumballAlleyEdge=(id===116427226&&nx<-.7)||(id===116427249&&nx>.7);

    // Grounded foundation plinth trim
    if(!isGumballAlleyEdge)add(length+.09,.82,.19,x-nx*.025,base+.41,z-nz*.025,theta,parking?'#827e76':brick?'#7a7165':'#767574',true);

    // Brick/limestone overhanging top cornice & mid-height water-table belt course
    if(!isGumballAlleyEdge&&brick&&height>7&&length>1.8){
      add(length+.12,.26,.28,x-nx*.06,wallTop-.63,z-nz*.06,theta,copingColor);
      if(height>14&&length>4.2){
        add(length+.08,.20,.20,x-nx*.04,base+3.65,z-nz*.04,theta,copingColor);
      }
    }else if(!isGumballAlleyEdge&&apartment&&height>11&&length>8){
      add(length+.08,.18,.18,x-nx*.04,base+3.65,z-nz*.04,theta,copingColor);
    }

    // Flat-roof parapet wall & overhanging coping cap
    if(!roof&&height>4.8){
      const insideX=x+nx*.24,insideZ=z+nz*.24;
      if(inside(insideX,insideZ,ring)){
        add(length-.14,.61,.29,insideX,wallTop+.305,insideZ,theta,roofColor,true);
        if(length>2.1)add(length-.09,.12,.40,insideX,wallTop+.66,insideZ,theta,copingColor);
      }
    }

    // 3D Vertical Masonry Pilasters / Precast Structural Piers on significant walls (skip type 8 chapter/co-op mid-wall pilasters so centered porticos stay unobstructed)
    if(!isGumballAlleyEdge&&pilasterStyle&&style.type!==8&&length>=16&&height>=7.5){
      const spacing=parking?12.8:13.2;
      const count=Math.min(5,Math.max(1,Math.floor(length/spacing)-1));
      const pw=parking?.54:.42, pd=parking?.30:.24;
      // On 314-316 W State St retail block (116427226), start upper pilasters above the 1st-floor storefront bays
      const baseLift=id===116427226?3.72:.42;
      const ph=Math.max(1,height-(brick?.75:.45)-(baseLift-.42));
      const py=base+baseLift+ph*.5;
      const out=pd*.44;
      for(let k=1;k<=count;k++){
        const t=k/(count+1);
        add(pw,ph,pd,ax+dx*t-nx*out,py,az+dz*t-nz*out,theta,pilasterColor,true);
      }
    }

    // Track 1–2 longest walls for 3D ground-floor entrance canopies (skip bespoke storefronts/overlays & type 8 chapters/co-ops)
    if(!skipCanopy&&!isGumballAlleyEdge&&style.type!==3&&style.type!==4&&style.type!==8&&!parking&&length>=18&&height>=7){
      const cand=edges[i];
      if(!bestEdge||length>bestEdge.length){
        if(bestEdge&&(!secondEdge||bestEdge.length>secondEdge.length))secondEdge=bestEdge;
        bestEdge=cand;
      }else if(!secondEdge||length>secondEdge.length){
        secondEdge=cand;
      }
    }
  }

  // 3D Corner Quoins / Structural Piers at major right-angle corners (max 4 per building)
  if(pilasterStyle&&height>=9.0&&span>=20){
    const ph=Math.max(1,height-.52);
    const py=base+.42+ph*.5;
    const cw=parking?.60:.50;
    let placed=0;
    for(let i=0;i<edges.length&&placed<4;i++){
      const prev=edges[(i+edges.length-1)%edges.length], curr=edges[i];
      if(prev.length<10||curr.length<10)continue;
      const dot=(prev.dx*curr.dx+prev.dz*curr.dz)/(prev.length*curr.length);
      if(Math.abs(dot)>.35)continue;
      const [vx,vz]=ring[i];
      if((id===116427226&&vx>439)||(id===116427249&&vx<445))continue;
      add(cw,ph,cw,vx,py,vz,curr.theta,pilasterColor,true);
      placed++;
    }
  }

  // 3D Ground-Floor Entrance Canopies / Limestone Portico Hoods (1–2 per large non-service building)
  if(bestEdge){
    const canopyTargets=[bestEdge];
    if(secondEdge&&secondEdge.length>=34){
      const dot=(bestEdge.dx*secondEdge.dx+bestEdge.dz*secondEdge.dz)/(bestEdge.length*secondEdge.length);
      if(Math.abs(dot)<.72)canopyTargets.push(secondEdge);
    }
    const stonePortico=style.type===1||style.type===7||style.type===10;
    const hoodColor=stonePortico?'#aea291':'#34393e';
    const postColor=stonePortico?'#3b3733':'#2c3035';
    for(const e of canopyTargets){
      const tx=e.dx/e.length, tz=e.dz/e.length;
      const cx=e.x, cz=e.z;
      // Ensure canopy extends outward into open street/plaza space, never into an interior notch
      if(inside(cx-e.nx*1.45,cz-e.nz*1.45,ring))continue;
      add(4.6,.22,1.50,cx-e.nx*.72,base+3.45,cz-e.nz*.72,e.theta,hoodColor);
      add(.14,3.34,.14,cx+tx*2.04-e.nx*1.32,base+1.67,cz+tz*2.04-e.nz*1.32,e.theta,postColor,true);
      add(.14,3.34,.14,cx-tx*2.04-e.nx*1.32,base+1.67,cz-tz*2.04-e.nz*1.32,e.theta,postColor,true);
    }
  }

  // 3D Rooftop Architectural Silhouettes on flat-roofed buildings
  if(roof||height<8.5)return;
  const cx=ring.reduce((total,[x])=>total+x,0)/ring.length;
  const cz=ring.reduce((total,[,z])=>total+z,0)/ring.length;
  const safe=(px,pz,hw,hd)=>{
    const pts=[[0,0],[-hw,-hd],[hw,-hd],[-hw,hd],[hw,hd]];
    return pts.every(([ox,oz])=>inside(px+ox,pz+oz,ring)&&!holes.some(hole=>inside(px+ox,pz+oz,hole)));
  };

  // Stair / elevator penthouse bulkheads with overhanging coping caps
  const wantPenthouse=(modern&&height>=8.5)||(height>=14&&span>=18)||(height>=11&&span>=18&&(hash%3)!==0);
  let pentX=cx, pentZ=cz, hasPenthouse=false;
  if(wantPenthouse){
    const bw=3.6+(hash%3)*.55;
    const bd=2.3+(hash%2)*.55;
    const bh=(height>=15?1.95:1.15)+(hash%6)*.15;
    const ox=((hash%5)-2)*Math.min(2.2,minSpan*.10);
    const oz=(((hash>>2)%5)-2)*Math.min(2.2,minSpan*.10);
    const candidates=[[cx+ox,cz+oz],[cx,cz]];
    for(const [px,pz] of candidates){
      if(safe(px,pz,bw*.5+.5,bd*.5+.5)){
        const wallCol=parking?'#8e8a82':brick?(hash%2?'#8c6b5c':'#9f9384'):'#687277';
        const capCol=parking?'#b3aea3':brick?copingColor:'#879093';
        add(bw,bh,bd,px,wallTop+bh*.5,pz,0,wallCol,true);
        add(bw+.26,.14,bd+.26,px,wallTop+bh+.05,pz,0,capCol);
        pentX=px;pentZ=pz;hasPenthouse=true;
        break;
      }
    }
  }

  // Paired dark-grey HVAC chiller units / mechanical screen enclosures on large institutional/lab/dorm roofs
  if(!parking&&minSpan>=22){
    const dir=(hash%2)?1:-1;
    const shift=Math.min(8.5,minSpan*.24);
    const candidates=hasPenthouse
      ?[[pentX+dir*shift,pentZ],[pentX,pentZ+dir*shift],[pentX-dir*shift,pentZ]]
      :[[cx,cz],[cx+dir*4,cz]];
    for(const [hx,hz] of candidates){
      if(minSpan>=34&&height>=11&&safe(hx,hz,2.8,1.8)){
        // Louvered rooftop mechanical screen enclosure
        add(5.0,1.35,3.0,hx,wallTop+.675,hz,0,'#5d646b',true);
        add(5.18,.11,3.18,hx,wallTop+1.38,hz,0,'#464c52');
        break;
      }else if(safe(hx,hz,2.4,1.3)){
        // Paired dark-grey HVAC rooftop chiller units
        add(2.15,1.12,1.45,hx-1.25,wallTop+.56,hz,0,'#545a60',true);
        add(1.75,.92,1.25,hx+1.15,wallTop+.46,hz,0,'#484e54',true);
        break;
      }
    }
  }
}
