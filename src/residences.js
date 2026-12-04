import * as T from 'three';

const greek=/\b(?:alpha|beta|gamma|delta|epsilon|zeta|theta|iota|kappa|lambda|omega|phi|pi|psi|rho|sigma|tau|chi)\b/i;
const cary=/cary/i;
const windsor=/windsor|duhme|shealy/i;
const honors=/honors/i;
const firstStreet=/first street/i;
const newer=/meredith hall south|south hall|parker|3rd and west/i;
const hQuad=/wiley|tarkington|owen/i;
const towerDorm=/earhart|harrison|mccutcheon|shreve|hawkins/i;
const meredith=/meredith/i;
const hillenbrand=/hillenbrand/i;
const rowStreets=new Set(['Waldron Street','North Russell Street','David Ross Road','Tower Drive']);
const warmMasonry=['#8f5b4c','#9f6956','#96604e'];
const paleMasonry=['#b39e82','#bcb09a','#a68d72'];
const darkMasonry=['#804e43','#915c4e','#996150'];
const buffMasonry=['#a38164','#9b775b','#aa896c'];

const dorm={
  classic:{walls:warmMasonry,roof:'#555653',floors:3.35,bay:2.48,type:5},
  hQuad:{walls:['#935847','#9c5f4c','#8b5344'],roof:'#565552',floors:3.30,bay:2.38,type:5},
  tower:{walls:['#9b6d56','#a47860','#8f6350'],roof:'#525558',floors:3.22,bay:2.68,type:5},
  meredith:{walls:['#9c7559','#946d54'],roof:'#595550',floors:3.18,bay:2.42,type:5},
  hillenbrand:{walls:['#a87a65','#9f725e'],roof:'#575856',floors:3.48,bay:2.84,type:5},
  newer:{walls:['#7d5248','#8b5d50','#966454'],roof:'#4e5358',floors:3.55,bay:2.66,type:6},
  honors:{walls:['#854f43','#8d5649'],roof:'#4d5359',floors:3.65,bay:2.75,type:6},
  firstStreet:{walls:['#945949','#8a5244'],roof:'#50555a',floors:3.45,bay:2.55,type:6},
  cary:{walls:['#78463c','#824d41'],roof:'#464e59',floors:3.68,bay:2.66,type:7,hip:true,roofRise:3.9},
  windsor:{walls:['#895345','#915a4b'],roof:'#525861',floors:3.58,bay:2.62,type:7,hip:true,roofRise:3.6},
};
const chapters=[
  {walls:darkMasonry,roof:'#4a4f57',floors:3.16,bay:2.88,type:8,hip:true},
  {walls:paleMasonry,roof:'#655a51',floors:3.18,bay:2.81,type:8,hip:true},
  {walls:warmMasonry,roof:'#4c5159',floors:3.14,bay:2.92,type:8,hip:true},
  {walls:buffMasonry,roof:'#534f4c',floors:3.15,bay:2.84,type:8,hip:true},
];
const neighborhoodHouses=[
  // Historic New Chauncey / Wood St bungalows (warm cream, sage, muted cedar, heritage tan)
  {walls:['#b0a695','#93a094','#a69280','#a89d8b'],roof:'#474a4d',floors:2.82,bay:2.38,type:3},
  // West Lafayette residential streets (classic clapboard slate-blue, putty, warm gray, pale ochre)
  {walls:['#8e9aa3','#a5a096','#9b9d97','#aa9b86'],roof:'#4c5054',floors:2.88,bay:2.56,type:3},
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
    if(type==='dormitory'){
      if(cary.test(name))return dorm.cary;
      if(windsor.test(name))return dorm.windsor;
      if(honors.test(name))return dorm.honors;
      if(firstStreet.test(name))return dorm.firstStreet;
      if(newer.test(name))return dorm.newer;
      if(hQuad.test(name))return dorm.hQuad;
      if(towerDorm.test(name))return dorm.tower;
      if(hillenbrand.test(name))return dorm.hillenbrand;
      if(meredith.test(name))return dorm.meredith;
      return dorm.classic;
    }
    const [west,north,east,south]=box;
    const x=(west+east)*.5,z=(north+south)*.5;
    const size=Math.max(east-west,south-north),short=Math.min(east-west,south-north);
    const tagged=type==='fraternity'||greek.test(name)||chaptersByPlace.some(([px,pz])=>px>=west&&px<=east&&pz>=north&&pz<=south);
    const inTowerAcres=x<-880&&x>-1180&&z<-435&&z>-770;
    const rowHouse=!name&&short>=10&&size<=58&&(
      ['yes','house','detached'].includes(type)&&row.some(line=>distance(x,z,line)<46)||
      type==='school'&&inTowerAcres
    );
    if(tagged||rowHouse){
      if(/chi omega|kappa sigma/i.test(name))return chapters[0];
      if(/zeta tau alpha|pi kappa phi/i.test(name))return chapters[1];
      if(/delta tau delta|phi delta theta/i.test(name))return chapters[3];
      return chapters[Math.abs(id)%chapters.length];
    }
    if(/^(house|detached|semidetached_house|bungalow)$/.test(type)){
      const inChaunceyOrSouth=x>120&&z>-240;
      return neighborhoodHouses[inChaunceyOrSouth?0:1];
    }
    return null;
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
