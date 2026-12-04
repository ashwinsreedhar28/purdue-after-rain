import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

const court={west:53.15,east:66.15,north:550.45,south:565.05};
const iron='#383e42', wood='#7d6451', ink='#e3ded1';

function bench(b,world,x,z,material){
  const y=world.ground(x,z)+.30;
  b.box(2.48,.09,1.01,x,y-.013,z,'#827d76',4);
  for(const offset of [-.86,.86]){
    b.box(.084,.44,.075,x+offset,y+.23,z-.20,iron);
    b.box(.084,.84,.075,x+offset,y+.42,z+.215,iron);
    b.box(.13,.078,.57,x+offset,y+.43,z,iron);
    b.box(.085,.053,.55,x+offset,y+.66,z-.015,iron);
    b.box(.065,.23,.065,x+offset,y+.53,z-.26,iron);
  }
  for(const offset of [-.184,-.060,.060,.184]){
    b.box(2.12,.058,.112,x,y+.47,z+offset,wood);
  }
  for(const height of [.60,.735,.87])b.box(2.12,.112,.065,x,y+height,z+.19,wood);
  b.box(1.49,.101,.026,x,y+.738,z+.148,'#3b403e');
  const label=new T.Mesh(new T.PlaneGeometry(1.42,.095),material);
  label.position.set(x,y+.739,z+.131);
  label.rotation.y=Math.PI;
  b.model.add(label);
}

function paintCourt(b,world){
  const {west,east,north,south}=court;
  const center=(west+east)/2, baseline=south-.20;
  function strip(a,c,width,rise,color,finish=0){
    const length=Math.hypot(c[0]-a[0],c[1]-a[1]);
    const count=Math.ceil(length/1.5), across=Math.ceil(width/1.5);
    const normal=[(a[1]-c[1])*width/(2*length),(c[0]-a[0])*width/(2*length)];
    const vertices=[];
    const point=(step,side)=>{
      const x=T.MathUtils.lerp(a[0],c[0],step/count)+side*normal[0];
      const z=T.MathUtils.lerp(a[1],c[1],step/count)+side*normal[1];
      return [x,world.ground(x,z)+rise,z];
    };
    for(let i=0;i<count;i++)for(let j=0;j<across;j++){
      const left=2*j/across-1,right=2*(j+1)/across-1;
      const near=point(i,left),far=point(i,right),next=point(i+1,right),end=point(i+1,left);
      vertices.push(...near,...far,...next,...near,...next,...end);
    }
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    mesh.computeVertexNormals();
    b.add(mesh,color,finish);
  }
  const line=(a,c)=>strip(a,c,.064,.355,ink);
  const arc=(x,z,r,from,to)=>{
    const points=Array.from({length:31},(_,i)=>{
      const angle=T.MathUtils.lerp(from,to,i/30);
      return [x+Math.cos(angle)*r,z+Math.sin(angle)*r];
    });
    for(let i=1;i<points.length;i++)line(points[i-1],points[i]);
  };
  strip([west,(north+south)/2],[east,(north+south)/2],south-north,.340,'#535e60',4);
  strip([center,baseline-4.26],[center,baseline-.03],3.65,.348,'#43566b',4);
  const left=west+.18,right=east-.18, far=north+.18;
  for(const [a,c] of [
    [[left,far],[right,far]],[[right,far],[right,baseline]],[[right,baseline],[left,baseline]],[[left,baseline],[left,far]],
    [[center-1.82,baseline],[center-1.82,baseline-4.28]],[[center+1.82,baseline],[center+1.82,baseline-4.28]],
    [[center-1.82,baseline-4.28],[center+1.82,baseline-4.28]],
  ])line(a,c);
  arc(center,baseline-4.28,1.82,Math.PI,Math.PI*2);
  arc(center,baseline-1.84,5.36,Math.PI,Math.PI*2);
  for(const side of [-1,1])line([center+side*5.36,baseline],[center+side*5.36,baseline-1.84]);

  const base=world.ground(center,south+.74)+.32;
  b.box(.19,3.55,.19,center,base+1.775,south+.74,iron);
  b.box(.20,.15,1.32,center,base+3.44,south+.10,'#59646a');
  b.box(1.83,1.07,.11,center,base+3.43,south-.47,'#c9c9c5');
  for(const dx of [-.30,.30])b.box(.043,.47,.023,center+dx,base+3.27,south-.532,'#3c4346');
  for(const dy of [3.035,3.505])b.box(.64,.043,.023,center,base+dy,south-.532,'#3c4346');
  const rimZ=south-.87;
  b.add(new T.TorusGeometry(.235,.019,7,18).rotateX(Math.PI/2).translate(center,base+3.05,rimZ),'#b85434');
  const up=new T.Vector3(0,1,0);
  for(let i=0;i<12;i++){
    const angle=i*Math.PI/6;
    for(const side of [-1,1]){
      const start=new T.Vector3(center+Math.cos(angle)*.225,base+3.027,rimZ+Math.sin(angle)*.225);
      const end=new T.Vector3(center+Math.cos(angle+side*.34)*.139,base+2.69,rimZ+Math.sin(angle+side*.34)*.139);
      const direction=end.clone().sub(start);
      const rotation=new T.Quaternion().setFromUnitVectors(up,direction.clone().normalize());
      b.add(new T.CylinderGeometry(.006,.006,direction.length(),4).applyQuaternion(rotation)
        .translate(...start.lerp(end,.5).toArray()),'#ddd9cc');
    }
  }
  for(const [radius,y] of [[.192,2.91],[.155,2.76]]){
    b.add(new T.TorusGeometry(radius,.007,4,12).rotateX(Math.PI/2).translate(center,base+y,rimZ),'#d9d4c9');
  }
}

export function buildPhiGrounds(scene,world,material){
  const b=landmarkBuilder(scene,{x:0,y:0,z:0},material);
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#d7cbb7';ctx.font='700 38px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('PHI DELTA THETA',320,34);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const plaque=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.1});
  bench(b,world,101.0,517.35,plaque);
  bench(b,world,115.8,517.35,plaque);
  paintCourt(b,world);
  return b.finish('Phi Delta Theta lawn benches and half-court');
}
