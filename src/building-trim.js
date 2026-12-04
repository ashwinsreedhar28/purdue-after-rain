import * as T from 'three';
import { facadeAttributes } from './facades.js';

const box=new T.BoxGeometry(1,1,1).toNonIndexed();

export function addBuildingTrim(ring,holes,style,id,base,wallTop,roof,inside,append){
  const brick=style.type===0||style.type===1||style.type===5||style.type===7||style.type===8||style.type===10||style.type===11;
  const modern=style.type===2||style.type===6||style.type===12;
  const copingColor=brick?'#a49685':'#777c7f';
  const roofColor=modern?'#747e82':copingColor;
  const add=(width,height,depth,x,y,z,theta,color)=>{
    const geometry=box.clone().scale(width,height,depth).rotateY(theta).translate(x,y,z);
    append(facadeAttributes(geometry,{...style,type:9,walls:[color],roof:color},id,ring[0],base,wallTop));
  };
  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%ring.length];
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    if(length<1.25)continue;
    const x=(ax+bx)/2,z=(az+bz)/2,theta=Math.atan2(-dz,dx);
    let nx=-dz/length,nz=dx/length;
    if(!inside(x+nx*.31,z+nz*.31,ring)){nx=-nx;nz=-nz;}
    add(length+.09,.82,.19,x-nx*.025,base+.41,z-nz*.025,theta,brick?'#7a7165':'#767574');
    if(brick&&wallTop-base>7&&length>1.8){
      add(length+.12,.26,.28,x-nx*.06,wallTop-.63,z-nz*.06,theta,copingColor);
      if(wallTop-base>14&&length>4.2){
        add(length+.08,.20,.20,x-nx*.04,base+3.65,z-nz*.04,theta,copingColor);
      }
    }
    if(!roof&&wallTop-base>4.8){
      const insideX=x+nx*.24,insideZ=z+nz*.24;
      if(inside(insideX,insideZ,ring)){
        add(length-.14,.61,.29,insideX,wallTop+.305,insideZ,theta,roofColor);
        if(length>2.1)add(length-.09,.12,.40,insideX,wallTop+.66,insideZ,theta,copingColor);
      }
    }
  }
  if(roof||!modern||wallTop-base<7)return;
  const x=ring.reduce((total,[x])=>total+x,0)/ring.length;
  const z=ring.reduce((total,[,z])=>total+z,0)/ring.length;
  const corners=[[-2,-1.3],[2,-1.3],[-2,1.3],[2,1.3]];
  const safe=(dx,dz)=>inside(x+dx,z+dz,ring)&&!holes.some(hole=>inside(x+dx,z+dz,hole));
  if(!corners.every(([dx,dz])=>safe(dx,dz)))return;
  const height=.95+(Math.abs(id)%7)*.13;
  add(3.65,height,2.25,x,wallTop+height/2,z,0,'#6b7679');
  add(3.88,.12,2.45,x,wallTop+height,z,0,'#879093');
}
