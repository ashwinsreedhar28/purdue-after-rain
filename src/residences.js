import * as T from 'three';

const greek=/\b(?:alpha|beta|gamma|delta|epsilon|zeta|theta|iota|kappa|lambda|omega|phi|pi|psi|rho|sigma|tau|chi)\b/i;
const historic=/cary|windsor|duhme|shealy/i;
const newer=/meredith hall south|south hall|parker|honors|3rd and west|first street/i;
const rowStreets=new Set(['Waldron Street','North Russell Street','David Ross Road','Tower Drive']);
const warmMasonry=['#94695d','#a47667','#996b5b'];
const paleMasonry=['#a99172','#b29d85','#9f846a'];
const darkMasonry=['#88594f','#97675a','#a06d5e'];

const dorm={
  classic:{walls:warmMasonry,roof:'#555653',floors:3.35,bay:2.48,type:5},
  newer:{walls:darkMasonry,roof:'#51565a',floors:3.55,bay:2.62,type:6},
  historic:{walls:darkMasonry,roof:'#555d68',floors:3.65,bay:2.68,type:7,hip:true},
};
const chapters=[
  {walls:darkMasonry,roof:'#565754',floors:3.12,bay:2.9,type:8,hip:true},
  {walls:paleMasonry,roof:'#655a51',floors:3.15,bay:2.81,type:8,hip:true},
  {walls:warmMasonry,roof:'#4c5159',floors:3.15,bay:2.91,type:8,hip:true},
];

export function residentialDesign(roads,places){
  const chaptersByPlace=places.filter(([name,,,type])=>(type==='social_centre'||type==='fraternity')&&greek.test(name))
    .map(([,x,z])=>[x/10,z/10]);
  const row=roads.filter(([,name])=>rowStreets.has(name)).flatMap(([, , ,line])=>line.slice(1).map((point,i)=>[line[i],point]));
  function distance(x,z,[[ax,az],[bx,bz]]){
    const dx=bx-ax,dz=bz-az;
    const t=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
    return Math.hypot(x-ax-t*dx,z-az-t*dz);
  }
  return (id,name,type,box)=>{
    if(type==='dormitory')return historic.test(name)?dorm.historic:newer.test(name)?dorm.newer:dorm.classic;
    const [west,north,east,south]=box;
    const x=(west+east)*.5,z=(north+south)*.5;
    const size=Math.max(east-west,south-north),short=Math.min(east-west,south-north);
    const tagged=type==='fraternity'||greek.test(name)||chaptersByPlace.some(([px,pz])=>px>=west&&px<=east&&pz>=north&&pz<=south);
    const inTowerAcres=x<-880&&x>-1180&&z<-435&&z>-770;
    const rowHouse=!name&&short>=10&&size<=58&&(
      ['yes','house','detached'].includes(type)&&row.some(line=>distance(x,z,line)<46)||
      type==='school'&&inTowerAcres
    );
    if(!tagged&&!rowHouse)return null;
    if(/chi omega|kappa sigma/i.test(name))return chapters[0];
    if(/zeta tau alpha|pi kappa phi/i.test(name))return chapters[1];
    return chapters[Math.abs(id)%chapters.length];
  };
}

// Height above the mapped walls increases with distance from the eaves.
export function hippedRoof(shape,ring,eaves,rise){
  if(ring.length<4)return null;
  let face=new T.ShapeGeometry(shape).rotateX(-Math.PI/2);
  if(face.index){const indexed=face;face=indexed.toNonIndexed();indexed.dispose();}
  const p=face.attributes.position;
  const coords=[];
  function height(x,z){
    let nearest=Infinity;
    for(let i=0;i<ring.length;i++){
      const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length],dx=bx-ax,dz=bz-az;
      const t=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
      nearest=Math.min(nearest,Math.hypot(x-ax-dx*t,z-az-dz*t));
    }
    return eaves+Math.min(rise,nearest*.63);
  }
  function subdivide(a,b,c,depth){
    if(depth===0){
      for(const [x,z] of [a,b,c])coords.push(x,height(x,z),z);
      return;
    }
    const mid=(u,v)=>[(u[0]+v[0])*.5,(u[1]+v[1])*.5];
    const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
    subdivide(a,ab,ca,depth-1);subdivide(ab,b,bc,depth-1);subdivide(ca,bc,c,depth-1);subdivide(ab,bc,ca,depth-1);
  }
  const point=i=>[p.getX(i),p.getZ(i)];
  for(let i=0;i<p.count;i+=3)subdivide(point(i),point(i+1),point(i+2),3);
  face.dispose();
  const roof=new T.BufferGeometry();
  roof.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  roof.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(coords.length/3*2),2));
  roof.computeVertexNormals();
  return roof;
}
