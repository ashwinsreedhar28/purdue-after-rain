import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

export const parkShelterId=860808220;
export const parkShelterHeight=4.1;
const bounds={left:471.9,right:498.5,north:753,south:769.3};
const post='#69503c',roof='#695044', trim='#97806a';

function parkSign(b,x,z){
  for(const side of [-1,1])b.box(.16,1.35,.18,x+side*1.03,.70,z,post);
  b.box(2.38,.58,.15,x,1.26,z,'#5b4335');
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=138;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#584034';ctx.fillRect(0,0,512,138);
  ctx.strokeStyle='#cfb78d';ctx.lineWidth=3;ctx.strokeRect(7,7,498,124);
  ctx.fillStyle='#eee0be';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 33px Georgia';ctx.fillText('TOMMY JOHNSTON',256,46);
  ctx.font='bold 24px Georgia';ctx.fillText('NEIGHBORHOOD PARK',256,83);
  ctx.font='15px system-ui';ctx.fillText('WEST LAFAYETTE PARKS AND RECREATION',256,113);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const plaque=new T.Mesh(new T.PlaneGeometry(2.31,.55),new T.MeshLambertMaterial({map}));
  plaque.position.set(x,1.26,z-.080);plaque.rotation.y=Math.PI;
  b.model.add(plaque);
}

function shelter(scene,world,material){
  const building=world.buildings.find(b=>b.id===parkShelterId);
  if(!building)return;
  const b=landmarkBuilder(scene,building,material);
  const {x,z,ring}=building;
  b.footprint(.10,'#8d867d',4,.29);
  const cap=[];
  for(const [px,pz] of ring){
    const bx=(px-x)*1.10,bz=(pz-z)*1.10;
    b.box(.21,2.8,.21,(px-x)*.90,1.78,(pz-z)*.90,post);
    b.box(.32,.39,.32,(px-x)*.90,.54,(pz-z)*.90,'#a58e79',3);
    cap.push([bx,3.15,bz]);
  }
  const points=[];
  for(let i=0;i<cap.length;i++){
    const a=cap[i],c=cap[(i+1)%cap.length];
    points.push(...a,0,4.11,0,...c);
    const dx=c[0]-a[0],dz=c[2]-a[2];
    b.box(Math.hypot(dx,dz)+.08,.20,.17,(a[0]+c[0])/2,3.14,(a[2]+c[2])/2,trim,2,Math.atan2(-dz,dx));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.computeVertexNormals();
  // Match the mapped ring's winding so the roof is visible from above.
  if(g.attributes.normal.getY(0)<0){
    for(let i=0;i<points.length;i+=9){
      const a=points.slice(i+3,i+6),c=points.slice(i+6,i+9);
      points.splice(i+3,6,...c,...a);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.computeVertexNormals();
  }
  b.add(g,roof,2);
  const underside=[];
  for(let i=0;i<points.length;i+=9){
    for(const corner of [i,i+6,i+3])underside.push(points[corner],points[corner+1]-.05,points[corner+2]);
  }
  const ceiling=new T.BufferGeometry();
  ceiling.setAttribute('position',new T.Float32BufferAttribute(underside,3));
  ceiling.computeVertexNormals();
  b.add(ceiling,post,2);
  b.box(1.1,.08,1.1,0,3.18,0,'#efd293',5);
  b.add(new T.ConeGeometry(.22,.42,8).translate(0,4.11,0),trim,2);
  b.finish('Tommy Johnston Park picnic shelter');
}

function parkGround(scene,world,material){
  const b=landmarkBuilder(scene,{x:0,y:0,z:0},material);
  function strip(a,c,w,rise,color,finish=0){
    const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);
    const sx=-dz/length*w/2,sz=dx/length*w/2;
    const vertices=[];
    for(let i=0;i<Math.ceil(length/2);i++){
      const n=Math.ceil(length/2);
      const at=(i,sign)=>{
        const x=a[0]+dx*i/n+sign*sx,z=a[1]+dz*i/n+sign*sz;
        return [x,world.ground(x,z)+rise,z];
      };
      vertices.push(...at(i,-1),...at(i,1),...at(i+1,1),...at(i,-1),...at(i+1,1),...at(i+1,-1));
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.computeVertexNormals();b.add(g,color,finish);
  }
  const {left:l,right:r,north:n,south:s}=bounds,middle=(l+r)/2,midZ=(n+s)/2;
  strip([l,midZ],[r,midZ],s-n,.340,'#596261',4);
  const ink='#c9c5a9';
  for(const [a,c] of [
    [[l+.28,n+.29],[r-.28,n+.29]],[[l+.28,s-.29],[r-.28,s-.29]],
    [[l+.28,n+.29],[l+.28,s-.29]],[[r-.28,n+.29],[r-.28,s-.29]],
    [[middle,n+.29],[middle,s-.29]],
  ])strip(a,c,.08,.352,ink);
  const arc=(x,z,r,start,end)=>{
    const points=Array.from({length:17},(_,i)=>[x+Math.cos(start+(end-start)*i/16)*r,z+Math.sin(start+(end-start)*i/16)*r]);
    for(let i=1;i<points.length;i++)strip(points[i-1],points[i],.076,.357,ink);
  };
  arc(middle,midZ,1.64,0,Math.PI*2);
  for(const side of [-1,1]){
    const edge=side<0?l+.29:r-.29,free=edge-side*4.3;
    for(const z of [midZ-1.7,midZ+1.7])strip([edge,z],[free,z],.08,.352,ink);
    strip([free,midZ-1.7],[free,midZ+1.7],.08,.352,ink);
    arc(free,midZ,1.7,side<0?-Math.PI/2:Math.PI/2,side<0?Math.PI/2:3*Math.PI/2);
    const x=edge+side*1.1,y=world.ground(x,midZ)+.30;
    b.box(.12,3.50,.12,x,y+1.75,midZ,'#5f6766');
    b.box(1.10,.09,.12,x-side*.50,y+3.40,midZ,'#626b6a');
    b.box(.085,1.09,1.83,x-side*1.05,y+3.34,midZ,'#d8d6c4');
    const rim=new T.TorusGeometry(.24,.019,8,16).rotateX(Math.PI/2)
      .translate(x-side*1.36,y+3.05,midZ);
    b.add(rim,'#a85b34');
  }
  for(const [a,c] of [
    [[503.1,731.7],[492.9,740.8]],
    [[492.9,740.8],[484.3,741.6]],
    [[492.9,740.8],[500.9,757.1]],
    [[500.9,757.1],[498.5,766.9]],
  ])strip(a,c,1.55,.331,'#898982',4);
  b.finish('Tommy Johnston Park court and walks');

  const sx=504.3,sz=735.1;
  const sign=landmarkBuilder(scene,{x:sx,y:world.ground(sx,sz)+.30,z:sz},material);
  parkSign(sign,0,0);
  sign.finish('Tommy Johnston Neighborhood Park entrance sign');
}

export function buildJohnstonPark(scene,world,material){
  shelter(scene,world,material);
  parkGround(scene,world,material);
}
