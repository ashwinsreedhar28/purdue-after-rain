import { EDGE_ID, EDGE_HEIGHT } from './landmarks/edge.js';
import { VERVE_ID, VERVE_HEIGHT } from './landmarks/verve.js';
import { WALC_ID, WALC_HEIGHT } from './landmarks/walc.js';
import { HICKS_ID, HICKS_HEIGHT } from './landmarks/hicks.js';
import { STEWART_ID, STEWART_HEIGHT } from './landmarks/stewart.js';
import { saintTomsId, saintTomsHeight } from './landmarks/saint-toms.js';
import { academicHeights, academicIds } from './landmarks/academic.js';
import { belowChemistryBridge, chemistryHeights } from './landmarks/chemistry.js';
import { chaneyHaleHeights } from './landmarks/chaney-hale.js';
import { chapterIds } from './landmarks/chapters.js';
import { mcdonaldBranches } from './landmarks/dining.js';
import { parkShelterId,parkShelterHeight } from './landmarks/johnston-park.js';
import { COREC_ID, COREC_HEIGHT } from './landmarks/corec.js';
import { residentialDesign, hippedRoof } from './residences.js';
import { facadeAttributes, facadeMaterial, facadeStyle, gable } from './facades.js';
import * as T from 'three';
import { groundDetail, groundFeatures } from './ground-detail.js';
import { addBuildingTrim } from './building-trim.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const meters = p => p.map(n => n / 10);
const cell = (x,z,size) => Math.floor(x/size)+','+Math.floor(z/size);
export async function unpack(name, type) {
  const res = await fetch('./data/'+(import.meta.env?.PACKS?.[name]??name)+'.gz');
  if (!res.ok) throw new Error('Campus data could not be loaded ('+res.status+')');
  return new Response(res.body.pipeThrough(new DecompressionStream('gzip')))[type]();
}
export function inRing(x,z,ring) {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [ax,az]=ring[i], [bx,bz]=ring[j];
    if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside;
}
function shapeOf(ring,holes=[]) {
  const points=pts=>pts.map(([x,z])=>new T.Vector2(x,-z));
  const shape=new T.Shape(points(ring));
  shape.holes=holes.map(h=>new T.Path(points(h)));
  return shape;
}
function paint(geometry,color){
  const attr=geometry.getAttribute('position');
  const c=new T.Color(color);
  const values=new Float32Array(attr.count*3);
  for(let i=0;i<attr.count;i++)c.toArray(values,i*3);
  geometry.setAttribute('color',new T.BufferAttribute(values,3));
  return geometry;
}
function batches(scene, chunks, material, castShadow=false){
  for(const list of chunks.values()){
    const merged=mergeGeometries(list);
    if(merged){
      const mesh=new T.Mesh(merged,material);
      mesh.castShadow=castShadow;mesh.receiveShadow=true;scene.add(mesh);
    }
    list.forEach(g=>g.dispose());
  }
}
function addTo(map,key,value){
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(value);
}
export function buildWorld(scene, data, rawHeight, materials) {
  const bounds=meters(data.bounds);
  const [west,north,east,south]=bounds;
  const w=Math.ceil((east-west)/5)+1, h=Math.ceil((south-north)/5)+1;
  const samples=new Int16Array(rawHeight);
  if(samples.length!==w*h)throw Error('Elevation grid dimensions do not match the campus map.');
  function ground(x,z) {
    const sx=T.MathUtils.clamp((x-west)/5,0,w-1.001), sz=T.MathUtils.clamp((z-north)/5,0,h-1.001);
    const i=Math.floor(sx),j=Math.floor(sz),u=sx-i,v=sz-j,p=j*w+i;
    return ((samples[p]*(1-u)+samples[p+1]*u)*(1-v)+(samples[p+w]*(1-u)+samples[p+w+1]*u)*v)*.01;
  }
  const snowCover={value:0};
  const groundFX=groundFeatures();
  const terrainMaterial=groundDetail(materials,T.FrontSide,snowCover,groundFX);
  const dark=new T.Color('#414a40'), light=new T.Color('#596052'), shade=new T.Color();
  for(let row=0;row<h-1;row+=45)for(let col=0;col<w-1;col+=45){
    const cols=Math.min(45,w-1-col), rows=Math.min(45,h-1-row);
    const terrain=new T.PlaneGeometry(cols*5,rows*5,cols,rows).rotateX(-Math.PI/2)
      .translate(west+col*5+cols*2.5,0,north+row*5+rows*2.5);
    const position=terrain.attributes.position;
    const colors=new Float32Array(position.count*3);
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i);
      position.setY(i,samples[(row+Math.floor(i/(cols+1)))*w+col+i%(cols+1)]*.01);
      const value=.5+.24*Math.sin(x*.019+Math.sin(z*.032))+.12*Math.sin(x*.33-z*.17);
      shade.copy(dark).lerp(light,value).toArray(colors,i*3);
    }
    terrain.setAttribute('color',new T.BufferAttribute(colors,3));
    terrain.computeVertexNormals();
    const tile=new T.Mesh(terrain,terrainMaterial);tile.receiveShadow=true;scene.add(tile);
  }
  const surface=new Map();
  const cover={water:'#334753',wood:'#414b40',forest:'#414b40',park:'#525d4b',pitch:'#556552',parking:'#555961',garden:'#626951',grass:'#59634c',grassland:'#535f4f',wetland:'#455a50',meadow:'#566251',recreation_ground:'#586055'};
  const areas=data.areas.map(([type,r])=>[type,r.map(meters)]);
  for(const [type,ring] of areas){
    const geo = new T.ShapeGeometry(shapeOf(ring)).rotateX(-Math.PI/2);
    const p=geo.attributes.position;
    // Large land patches are split to follow the elevation surface.
    const flat=geo.toNonIndexed();
    const f=flat.attributes.position;
    const coords=[];
    function triangle(a,b,c,depth=0){
      const d=(u,v)=>(u[0]-v[0])**2+(u[1]-v[1])**2;
      if(depth<8&&Math.max(d(a,b),d(b,c),d(c,a))>30**2){
        const mid=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2];
        const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
        triangle(a,ab,ca,depth+1);triangle(ab,b,bc,depth+1);triangle(ca,bc,c,depth+1);triangle(ab,bc,ca,depth+1);
      }else for(const [x,z] of [a,b,c])coords.push(x,ground(x,z)+.22,z);
    }
    const xy=i=>[f.getX(i),f.getZ(i)];
    for(let i=0;i<f.count;i+=3)triangle(xy(i),xy(i+1),xy(i+2));
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    mesh.computeVertexNormals();
    addTo(surface,cell(p.getX(0),p.getZ(0),250),paint(mesh,cover[type]||cover.grass));
    flat.dispose();geo.dispose();
  }
  const roads=data.roads.map(([type,name,width,r,walk])=>[type,name,width,r.map(meters),walk]);
  const walkTypes=new Set(['footway','pedestrian','path','steps','cycleway']);
  const asphalt=new T.Color('#454a51'), concrete=new T.Color('#777b7c');
  const streetSegments=new Map();
  for(const [type,name,width,points] of roads){
    const narrow=walkTypes.has(type);
    const roadColor=narrow?concrete:asphalt;
    for(let j=1;j<points.length;j++){
      const [ax,az]=points[j-1], [bx,bz]=points[j];
      const length=Math.hypot(bx-ax,bz-az);
      if(length<.05)continue;
      if(!narrow)for(let k=0;k<=length;k+=15)addTo(streetSegments,cell(ax+(bx-ax)*k/length,az+(bz-az)*k/length,16),[ax,az,bx,bz,width]);
      const n=Math.ceil(length/5), ox=(bz-az)*width/(2*length), oz=-(bx-ax)*width/(2*length);
      const coords=[], tint=[];
      const push=(x,z,c)=>{coords.push(x,ground(x,z)+.29,z);tint.push(c.r,c.g,c.b);};
      for(let i=0;i<n;i++){
        const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,xx=ax+(bx-ax)*(i+1)/n,zz=az+(bz-az)*(i+1)/n;
        push(x-ox,z-oz,roadColor);push(x+ox,z+oz,roadColor);push(xx+ox,zz+oz,roadColor);
        push(x-ox,z-oz,roadColor);push(xx+ox,zz+oz,roadColor);push(xx-ox,zz-oz,roadColor);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
      g.computeVertexNormals();
      addTo(surface,cell(ax,az,250),g);
    }
  }
  batches(scene,surface,groundDetail(materials,T.DoubleSide,snowCover,groundFX));
  const evening={value:.8};
  const buildingMaterial=facadeMaterial(evening,materials,groundFX.wetHorizon);
  const chunks=new Map(), collision=new Map();
  const buildings=[];
  const residenceStyle=residentialDesign(roads,data.places);
  const laboratoryHeights={...chemistryHeights,...chaneyHaleHeights};
  const custom=new Set([parkShelterId,saintTomsId,...Object.keys(laboratoryHeights).map(Number),...academicIds,...chapterIds,...mcdonaldBranches.map(branch=>branch.id),COREC_ID,HICKS_ID,STEWART_ID,WALC_ID,EDGE_ID,VERVE_ID,301837711,128488704,117396592,74144839,195521218,116427236,230052563,-3001]);
  const dinerIds=new Set(mcdonaldBranches.map(branch=>branch.id));
  for(const [id,name,type,height,raw,rawHoles,roofShape] of data.buildings){
    const ring=raw.map(meters), holes=rawHoles.map(h=>h.map(meters));
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
    const x=(box[0]+box[2])/2,z=(box[1]+box[3])/2;
    const levels=ring.map(([px,pz])=>ground(px,pz)).sort((a,b)=>a-b);
    const y=levels[Math.floor(levels.length/2)];
    const top=y+(dinerIds.has(id)?4.25:laboratoryHeights[id]??academicHeights[id]??{[parkShelterId]:parkShelterHeight,[saintTomsId]:saintTomsHeight,[COREC_ID]:COREC_HEIGHT,[HICKS_ID]:HICKS_HEIGHT,[STEWART_ID]:STEWART_HEIGHT,[WALC_ID]:WALC_HEIGHT,[EDGE_ID]:EDGE_HEIGHT,[VERVE_ID]:VERVE_HEIGHT,128488704:22.8,74144839:19.2,195521218:6,117396592:13.65,1558636642:27,116427250:6.3}[id]??height);
    if(!custom.has(id)){
      const style=residenceStyle(id,id===1558636642?'South Hall':name,type,box)??facadeStyle(id,name,type,box);
      const explicitlyPitched=roofShape==='gabled';
      const pitched=explicitlyPitched||!roofShape&&style.type===3&&Math.max(box[2]-box[0],box[3]-box[1])<19;
      const rise=Math.min(style.roofRise??(style.hip?3.8:2.8),Math.min(box[2]-box[0],box[3]-box[1])*.25,height*.35);
      const shape=shapeOf(ring,holes);
      const roof=!holes.length&&roofShape!=='flat'&&(pitched||style.hip)
        ? (pitched?gable(ring,top-rise,top):null)??(style.hip?hippedRoof(shape,ring,top-rise,rise):null)
        : null;
      const wallTop=roof?top-rise:top;
      const bottom=levels[0]-.5;
      const geometry=new T.ExtrudeGeometry(shape,{depth:wallTop-bottom,bevelEnabled:false})
        .rotateX(-Math.PI/2).translate(0,bottom,0);
      const key=cell(x,z,250);
      addTo(chunks,key,facadeAttributes(geometry,style,id,ring[0],y,wallTop));
      if(roof)addTo(chunks,key,facadeAttributes(roof,style,id,ring[0],y,wallTop));
      if(Math.max(box[2]-box[0],box[3]-box[1])>12&&style.type!==4){
        addBuildingTrim(ring,holes,style,id,y,wallTop,roof,inRing,part=>addTo(chunks,key,part));
      }
    }
    const record={id,name,ring,holes,box,x,z,y,top};
    buildings.push(record);
    if(id===parkShelterId)continue;
    for(let i=Math.floor(box[0]/24);i<=Math.floor(box[2]/24);i++)
      for(let j=Math.floor(box[1]/24);j<=Math.floor(box[3]/24);j++)addTo(collision,i+','+j,record);
  }
  batches(scene,chunks,buildingMaterial,true);
  function buildingAt(x,z,y){
    return collision.get(cell(x,z,24))?.find(b=>x>=b.box[0]&&x<=b.box[2]&&z>=b.box[1]&&z<=b.box[3]&&(y===undefined||!belowChemistryBridge(b,x,y,z))&&inRing(x,z,b.ring)&&!b.holes.some(h=>inRing(x,z,h)));
  }
  let seed=92;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const treePoints=data.trees.map(meters).filter(([x,z])=>Math.hypot(x+10,z-22)>7);
  for(const [type,ring] of areas){
    if(!['park','wood','forest','garden'].includes(type))continue;
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs);
    for(let i=0;i<Math.min(450,(r-l)*(b-t)/420);i++){
      const x=l+random()*(r-l),z=t+random()*(b-t);
      const walcPlaza=x>-9&&x<24&&z>105&&z<160;
      if(!walcPlaza&&Math.hypot(x-.8,z+4.7)>22&&Math.hypot(x+10,z-22)>9&&inRing(x,z,ring)&&!buildingAt(x,z)&&!(streetSegments.get(cell(x,z,16))||[]).length)treePoints.push([x,z]);
    }
  }
  const lamps=data.lamps.map(meters);
  for(const [,name,,points] of roads) if(/State Street|Centennial Mall|Northwestern Avenue/.test(name)){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[xx,zz]=points[i],length=Math.hypot(xx-x,zz-z);
      for(let d=22;d<length;d+=32)lamps.push([x+(xx-x)*d/length+(zz-z)*6/length,z+(zz-z)*d/length-(xx-x)*6/length]);
    }
  }
  return {bounds,ground,roads,areas,buildings,buildingAt,evening,snowCover,groundFX,trees:treePoints,lamps,
    prepareGround:()=>groundFX.bake(bounds,roads,areas,buildings,treePoints,ground),
    traffic:(data.traffic||[]).map(([kind,x,z,direction,all])=>({kind,x:x/10,z:z/10,direction,all})),
    entrances:(data.entrances||[]).map(([x,z,main])=>({x:x/10,z:z/10,main})),places:data.places.map(([name,x,z,type,shop])=>({name,x:x/10,z:z/10,type,shop}))};
}
