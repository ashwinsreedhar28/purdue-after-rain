import * as T from 'three';

const greek=/\b(?:alpha|beta|gamma|delta|epsilon|zeta|theta|iota|kappa|lambda|mu|nu|xi|omicron|pi|psi|rho|sigma|tau|upsilon|phi|chi|omega|acacia|farmhouse|triangle|cooperative|co-op|shoemaker|twin pines|fairway|circle pines|glenwood|maclure|marwood|devonshire|gemini|ann tweedale)\b/i;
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
  // 0: Tudor / Deep Georgian Clinker Brick & Slate Roof
  {walls:darkMasonry,roof:'#464c54',floors:3.16,bay:2.82,type:8,hip:true,roofRise:3.7},
  // 1: Colonial Revival Painted Cream / Pale Limestone Brick & Weathered Slate
  {walls:paleMasonry,roof:'#5d564e',floors:3.18,bay:2.76,type:8,hip:true,roofRise:3.5},
  // 2: Classic Purdue Georgian Red Brick & Charcoal Shingle Roof
  {walls:warmMasonry,roof:'#494e56',floors:3.14,bay:2.86,type:8,hip:true,roofRise:3.6},
  // 3: Warm Buff / Heritage Cooperative Masonry & Architectural Shingle
  {walls:buffMasonry,roof:'#514d49',floors:3.12,bay:2.72,type:8,hip:true,roofRise:3.3},
  // 4: Stately Southern Colonial Whitewashed / Ivory Brick & Dark Slate (Sorority Mansions)
  {walls:['#cfc6b6','#c7beae','#d6cebf'],roof:'#454a52',floors:3.22,bay:2.88,type:8,hip:true,roofRise:3.8},
  // 5: Historic Collegiate Red-Tiled Roof Bluff Manor (Sigma Chi 202 Littleton & East Bluff)
  {walls:['#8c4d3e','#965545'],roof:'#7c3f34',floors:3.22,bay:2.85,type:8,hip:true,roofRise:3.9},
  // 6: Flat-Roofed Modernist Light Precast Concrete / Cream Stucco (Alpha Phi 801, Phi Sigma Rho 1001)
  {walls:['#d2cdc3','#dad5cb'],roof:'#595c60',floors:3.35,bay:2.95,type:6,hip:false,roofRise:0},
  // 7: Flat-Roofed Modernist Warm Tan / Beige Brick & Siding (Gamma Phi Beta 810, ZBT Pavilion 900, Crosswalk 925)
  {walls:['#c2b39c','#b7a48a'],roof:'#56595d',floors:3.35,bay:2.90,type:6,hip:false,roofRise:0},
  // 8: Flat-Roofed Modernist Dark Red-Brown Brick (Circle Pines 1000, Alpha Sigma Phi 951)
  {walls:['#7b473b','#864e41'],roof:'#4b4e52',floors:3.30,bay:2.85,type:6,hip:false,roofRise:0},
  // 9: Flat-Roofed Modernist Deep Charcoal / Dark Brown Residential Wing (ZBT SE Wing 900, Alpha Epsilon Pi 1051)
  {walls:['#584840','#4f423c'],roof:'#d4d6d8',floors:3.30,bay:2.80,type:6,hip:false,roofRise:0},
  // 10: Crisp White Painted-Brick Flat-Roofed Classical Colonial Mansion (Phi Kappa Sigma "Skulls", 234 Littleton St)
  {walls:['#f2f0ea','#eceae3'],roof:'#e0ded6',floors:3.38,bay:2.52,type:8,hip:false,roofRise:0,seed:0.12},
];
// Verified Purdue Greek Life (Fraternity / Sorority) & Cooperative House building IDs -> palette index
const greekCoopStyleById=new Map([
  // Tower Acres (David Ross Rd, Tower Dr, W Stadium Ave, Hilltop Dr — April 2026 Street View verified)
  [220568267,2], // BYX Fairway House: red brick + dark gray hipped
  [301841256,2], // Delta Upsilon: red brick + dark gray gable
  [301841257,2], // Phi Kappa Psi: red brick + dark gray pitched
  [301841330,2], // Sigma Nu: red brick + dark gray pitched
  [301841328,2], // Theta Chi: red brick + low charcoal hipped
  [301841329,7], // Gamma Phi Beta: 2-story flat-roofed cream/tan modernist!
  [301841331,6], // Alpha Phi: 3-story flat-roofed light precast concrete!
  [301841332,9], // Zeta Beta Tau SE Wing: 3-story flat-roofed dark brown!
  [301841334,7], // Zeta Beta Tau Front Pavilion: 2-story flat-roofed tan/glass!
  [301841602,0], // Alpha Chi Omega: red brick + dark charcoal mansard
  [301841603,8], // Alpha Sigma Phi: dark red-brown brick low-roof modernist
  [301841607,6], // Phi Sigma Rho: 3-story flat-roofed white/cream brick!
  [301841605,9], // Alpha Epsilon Pi: 3-story flat-roofed dark brown brick/mansard!
  [301841608,1], // Alpha Gamma Delta: light gray-tan / taupe stucco gable
  [301841610,2], // Evans Scholars: red-brown brick + dark charcoal hipped
  [301841609,8], // Circle Pines Cooperative: 2-story flat-roofed dark red brick!
  [301841600,2], // Chi Psi: medium-dark red brick hipped
  [231217849,7], // Crosswalk Commons: 3-story flat-roofed beige/brown siding!
  [301841601,3], // Delta Zeta: tan/buff brick steep gable
  [301841333,3], // Delta Delta Delta: buff/tan brick pitched gable
  // North Island (4th St to Stadium Ave: Waldron / Russell / University)
  [301841245,4],[301841244,0],[301840869,2],[301841249,3],[301841248,0],[301841254,4],
  [7091598,4],[301837281,2],[301837282,1],[301841251,2],[301841250,0],[301841253,2],[301841252,1],
  // South Island (Mitch Daniels Blvd to 4th St: Waldron / Russell / University)
  [301923755,0],[301921258,2],[159752228,0],[301921255,1],[301836574,4],[301934833,2],
  [301840872,4],[301934836,3],
  // East Campus & North Co-op (Northwestern / Grant / Wiggins / Fowler)
  [860826642,3],[860826643,0],[860903228,0],[558268041,3],[970736993,3],[1034040098,3],
  // Littleton / Salisbury / South Chauncey / Wabash Bluff Row
  [955889851,3],[955889855,3],[955677970,3],[1497291150,3],[955677971,5],[955677968,1],[955677969,5],[955677973,10],[955677976,2],[970743900,0],[1093265928,3],[970455240,3],
]);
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
    if(greekCoopStyleById.has(id))return chapters[greekCoopStyleById.get(id)];
    const [west,north,east,south]=box;
    const x=(west+east)*.5,z=(north+south)*.5;
    const size=Math.max(east-west,south-north),short=Math.min(east-west,south-north);
    const tagged=type==='fraternity'||greek.test(name)||chaptersByPlace.some(([px,pz])=>px>=west&&px<=east&&pz>=north&&pz<=south);
    const inTowerAcres=x<-840&&x>-1180&&z<-340&&z>-860;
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
  const depth=ring.length>10?2:3;
  for(let i=0;i<p.count;i+=3)subdivide(point(i),point(i+1),point(i+2),depth);
  face.dispose();
  const roof=new T.BufferGeometry();
  roof.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  roof.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(coords.length/3*2),2));
  roof.computeVertexNormals();
  return roof;
}
