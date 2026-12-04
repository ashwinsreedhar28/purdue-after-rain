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
import { mcdonaldBranches, standaloneRestaurantIds, standaloneRestaurantHeights } from './landmarks/dining.js';
import { parkShelterId,parkShelterHeight } from './landmarks/johnston-park.js';
import { COREC_ID, COREC_HEIGHT } from './landmarks/corec.js';
import { woodStreetIds, woodStreetHeights } from './landmarks/wood-street.js';
import { skybridgeIds, skybridgeHeights, belowSkybridge } from './landmarks/skybridges.js';
import { MATH_ID, MATH_HEIGHT, belowMathColonnade } from './landmarks/math.js';
import { createEarthworks } from './landmarks/earthworks.js';
import { mseeEmbankmentLift } from './landmarks/msee-embankments.js';
import { isSinningerPondRing } from './landmarks/sinninger-pond.js';
import { centralCoreIds, centralCoreHeights } from './landmarks/central-core.js';
import { engineeringIconIds, engineeringIconHeights } from './landmarks/engineering-icons.js';
import { campusLifeIds, campusLifeHeights } from './landmarks/campus-life-icons.js';
import { athleticsIds, athleticsHeights } from './landmarks/athletics.js';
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
function batches(scene, chunks, material, castShadow=false, registry=null, cellSize=250){
  for(const [key,list] of chunks.entries()){
    const merged=mergeGeometries(list);
    if(merged){
      const mesh=new T.Mesh(merged,material);
      mesh.castShadow=castShadow;mesh.receiveShadow=true;
      mesh.matrixAutoUpdate=false;mesh.updateMatrix();
      scene.add(mesh);
      if(registry){
        const [cx,cz]=key.split(',').map(Number);
        registry.push({mesh,x:(cx+.5)*cellSize,z:(cz+.5)*cellSize,building:castShadow});
      }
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
  function baseGround(x,z) {
    const sx=T.MathUtils.clamp((x-west)/5,0,w-1.001), sz=T.MathUtils.clamp((z-north)/5,0,h-1.001);
    const i=Math.floor(sx),j=Math.floor(sz),u=sx-i,v=sz-j,p=j*w+i;
    return ((samples[p]*(1-u)+samples[p+1]*u)*(1-v)+(samples[p+w]*(1-u)+samples[p+w+1]*u)*v)*.01;
  }
  const areas=data.areas.map(([type,r])=>[type,r.map(meters)]);
  function distToEdge(x,z,ring){
    let best=Infinity;
    for(let i=0;i<ring.length;i++){
      const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length];
      const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1;
      const t=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/l2,0,1);
      const d=Math.hypot(x-(ax+dx*t),z-(az+dz*t));
      if(d<best)best=d;
    }
    return best;
  }
  const mallTerraces=[];
  const terraceRings=new Set();
  for(const [type,ring] of areas){
    if(type!=='grass'||ring.length<4)continue;
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,area=0;
    for(let i=0;i<ring.length;i++){
      const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length];
      if(ax<minX)minX=ax;if(ax>maxX)maxX=ax;if(az<minZ)minZ=az;if(az>maxZ)maxZ=az;
      area+=ax*bz-bx*az;
    }
    if(minX>-48&&maxX<52&&minZ>-62&&maxZ<52&&Math.abs(area)*.5>=50){
      mallTerraces.push({ring,minX,maxX,minZ,maxZ});
      terraceRings.add(ring);
    }
  }
  function terraceLift(x,z){
    if(x<-48||x>52||z<-62||z>52)return 0;
    for(let i=0;i<mallTerraces.length;i++){
      const t=mallTerraces[i];
      if(x<t.minX||x>t.maxX||z<t.minZ||z>t.maxZ||!inRing(x,z,t.ring))continue;
      const d=distToEdge(x,z,t.ring);
      const u=T.MathUtils.clamp((d-.25)/3.4,0,1);
      return .42+.24*(u*u*(3-2*u));
    }
    return 0;
  }
  const earthworks=createEarthworks(areas,baseGround,inRing,terraceRings);
  function ground(x,z){
    const tLift=terraceLift(x,z);
    return baseGround(x,z)+(tLift>0?tLift:earthworks.groundLift(x,z))+mseeEmbankmentLift(x,z);
  }
  const snowCover={value:0};
  const groundFX=groundFeatures();
  const terrainMaterial=groundDetail(materials,T.FrontSide,snowCover,groundFX);
  const terrainChunks=[];
  const surfaceChunks=[];
  const buildingChunks=[];
  const dark=new T.Color('#414a40'), light=new T.Color('#596052'), shade=new T.Color();
  for(let row=0;row<h-1;row+=45)for(let col=0;col<w-1;col+=45){
    const cols=Math.min(45,w-1-col), rows=Math.min(45,h-1-row);
    const tx=west+col*5+cols*2.5, tz=north+row*5+rows*2.5;
    const terrain=new T.PlaneGeometry(cols*5,rows*5,cols,rows).rotateX(-Math.PI/2)
      .translate(tx,0,tz);
    const position=terrain.attributes.position;
    const colors=new Float32Array(position.count*3);
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i);
      position.setY(i,samples[(row+Math.floor(i/(cols+1)))*w+col+i%(cols+1)]*.01);
      const value=.5+.24*Math.sin(x*.019+Math.sin(z*.032))+.12*Math.sin(x*.33-z*.17);
      shade.copy(dark).lerp(light,value).toArray(colors,i*3);
    }
    terrain.setAttribute('color',new T.BufferAttribute(colors,3));
    const tCount=position.count;
    terrain.setAttribute('aSurface',new T.BufferAttribute(new Float32Array(tCount),1));
    terrain.setAttribute('aPathUV',new T.BufferAttribute(new Float32Array(tCount*3),3));
    terrain.computeVertexNormals();
    const tile=new T.Mesh(terrain,terrainMaterial);
    tile.receiveShadow=true;tile.matrixAutoUpdate=false;tile.updateMatrix();
    scene.add(tile);
    terrainChunks.push({mesh:tile,x:tx,z:tz});
  }
  // Seamless outer horizon skirt stitched to the terrain perimeter so the map never drops into empty sky.
  const horizonMaterial=new T.MeshLambertMaterial({vertexColors:true});
  const horizonSkirt=(()=>{
    const stepsX=Math.max(8,Math.round((east-west)/40)), stepsZ=Math.max(8,Math.round((south-north)/40));
    const ring=[];
    for(let i=0;i<stepsX;i++)ring.push([west+(east-west)*i/stepsX,north]);
    for(let i=0;i<stepsZ;i++)ring.push([east,north+(south-north)*i/stepsZ]);
    for(let i=0;i<stepsX;i++)ring.push([east-(east-west)*i/stepsX,south]);
    for(let i=0;i<stepsZ;i++)ring.push([west,south-(south-north)*i/stepsZ]);
    const cx=(west+east)/2, cz=(north+south)/2;
    const midTint=new T.Color('#445044'), farTint=new T.Color('#535f59'), innerTint=new T.Color();
    const pos=[], col=[];
    const pushV=(x,y,z,c)=>{pos.push(x,y,z);col.push(c.r,c.g,c.b);};
    const outPoint=(px,pz,dist)=>{
      let ox=0, oz=0;
      if(Math.abs(px-west)<.1)ox=-1; else if(Math.abs(px-east)<.1)ox=1;
      if(Math.abs(pz-north)<.1)oz=-1; else if(Math.abs(pz-south)<.1)oz=1;
      if(!ox&&!oz){const dx=px-cx,dz=pz-cz,l=Math.hypot(dx,dz)||1;ox=dx/l;oz=dz/l;}
      else if(ox&&oz){ox*=.7071;oz*=.7071;}
      return [px+ox*dist,pz+oz*dist];
    };
    const n=ring.length;
    for(let i=0;i<n;i++){
      const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%n];
      const ay=ground(ax,az)-.06, by=ground(bx,bz)-.06;
      const [amx,amz]=outPoint(ax,az,180), [bmx,bmz]=outPoint(bx,bz,180);
      const [afx,afz]=outPoint(ax,az,1850), [bfx,bfz]=outPoint(bx,bz,1850);
      const amy=ay-.4+Math.sin(amx*.009+amz*.007)*1.4, bmy=by-.4+Math.sin(bmx*.009+bmz*.007)*1.4;
      const afy=ay-4.2, bfy=by-4.2;
      const va=.5+.24*Math.sin(ax*.019+Math.sin(az*.032)), vb=.5+.24*Math.sin(bx*.019+Math.sin(bz*.032));
      const ca=innerTint.copy(dark).lerp(light,va).clone();
      const cb=innerTint.copy(dark).lerp(light,vb).clone();
      // Inner-to-shoulder quad (upward +Y winding)
      pushV(ax,ay,az,ca);pushV(bmx,bmy,bmz,midTint);pushV(amx,amy,amz,midTint);
      pushV(ax,ay,az,ca);pushV(bx,by,bz,cb);pushV(bmx,bmy,bmz,midTint);
      // Shoulder-to-horizon quad
      pushV(amx,amy,amz,midTint);pushV(bfx,bfy,bfz,farTint);pushV(afx,afy,afz,farTint);
      pushV(amx,amy,amz,midTint);pushV(bmx,bmy,bmz,midTint);pushV(bfx,bfy,bfz,farTint);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,horizonMaterial);
    mesh.matrixAutoUpdate=false;mesh.updateMatrix();
    scene.add(mesh);
    return mesh;
  })();
  // Raised Indiana limestone retaining walls & seat caps framing the iconic Engineering Mall grass terraces.
  const terraceCurbMesh=(()=>{
    const parts=[];
    const wallBox=new T.BoxGeometry(1,1,1).toNonIndexed();
    wallBox.deleteAttribute('uv');
    function pushBox(len,h,thick,x,y,z,theta,color){
      const g=wallBox.clone().scale(len,h,thick).rotateY(theta).translate(x,y,z);
      parts.push(paint(g,color));
    }
    for(const {ring} of mallTerraces){
      for(let i=0;i<ring.length;i++){
        const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length];
        const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
        if(len<.35)continue;
        const mx=(ax+bx)/2, mz=(az+bz)/2, theta=Math.atan2(-dz,dx);
        let nx=-dz/len, nz=dx/len;
        if(!inRing(mx+nx*.25,mz+nz*.25,ring)){nx=-nx;nz=-nz;}
        const baseY=Math.min(baseGround(ax,az),baseGround(bx,bz));
        const topY=(baseGround(ax,az)+baseGround(bx,bz))/2+.29+.42;
        const wallH=Math.max(.52,topY-(baseY-.12));
        // Inset limestone retaining wall & overhanging seat coping
        pushBox(len+.22,wallH,.34,mx+nx*.14,topY-wallH/2,mz+nz*.14,theta,'#a69e8f');
        pushBox(len+.30,.11,.44,mx+nx*.13,topY+.02,mz+nz*.13,theta,'#c2b9aa');
      }
    }
    wallBox.dispose();
    const merged=parts.length?mergeGeometries(parts):null;
    parts.forEach(g=>g.dispose());
    if(!merged)return null;
    const mesh=new T.Mesh(merged,horizonMaterial);
    mesh.name='Engineering Mall terraces';
    mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.matrixAutoUpdate=false;mesh.updateMatrix();
    scene.add(mesh);
    return mesh;
  })();
  const disposeEarthworks=earthworks.buildStructures(scene);
  function tagSurface(geo,surfId){
    const count=geo.attributes.position.count;
    const sArr=new Float32Array(count);
    if(surfId)sArr.fill(surfId);
    geo.setAttribute('aSurface',new T.BufferAttribute(sArr,1));
    geo.setAttribute('aPathUV',new T.BufferAttribute(new Float32Array(count*3),3));
    return geo;
  }
  const surface=new Map();
  const cover={water:'#334753',wood:'#414b40',forest:'#414b40',park:'#525d4b',pitch:'#556552',parking:'#555961',garden:'#626951',grass:'#59634c',grassland:'#535f4f',wetland:'#455a50',meadow:'#566251',recreation_ground:'#586055'};
  for(const [type,ring] of areas){
    if(type==='water'&&isSinningerPondRing(ring))continue;
    const isTerrace=terraceRings.has(ring);
    const isSculpted=!isTerrace&&earthworks.isSculptedRing(ring);
    const ewSpec=isSculpted?earthworks.ringSpec(ring):null;
    const geo = new T.ShapeGeometry(shapeOf(ring)).rotateX(-Math.PI/2);
    const p=geo.attributes.position;
    // Large land patches are split to follow the elevation surface; Engineering Mall terraces & sculpted embankments subdivide finer for smooth berms.
    const flat=geo.toNonIndexed();
    const f=flat.attributes.position;
    const coords=[], colors=(isTerrace||isSculpted)?[]:null;
    const edgeGrass=new T.Color('#4d5b44'), crownGrass=new T.Color('#667452'), vGrass=new T.Color();
    const maxEdgeSq=isTerrace?3.8**2:isSculpted?ewSpec.maxEdge**2:30**2;
    function triangle(a,b,c,depth=0){
      const d=(u,v)=>(u[0]-v[0])**2+(u[1]-v[1])**2;
      if(depth<8&&Math.max(d(a,b),d(b,c),d(c,a))>maxEdgeSq){
        const mid=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2];
        const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
        triangle(a,ab,ca,depth+1);triangle(ab,b,bc,depth+1);triangle(ca,bc,c,depth+1);triangle(ab,bc,ca,depth+1);
      }else for(const [x,z] of [a,b,c]){
        if(isTerrace){
          const dEdge=distToEdge(x,z,ring);
          const u=T.MathUtils.clamp((dEdge-.25)/3.4,0,1);
          const lift=.42+.24*(u*u*(3-2*u));
          coords.push(x,baseGround(x,z)+.29+lift,z);
          vGrass.copy(edgeGrass).lerp(crownGrass,u);
          colors.push(vGrass.r,vGrass.g,vGrass.b);
        }else if(isSculpted){
          const lift=earthworks.liftForRing(x,z,ring);
          coords.push(x,baseGround(x,z)+.22+lift,z);
          earthworks.shadeGrass(x,z,lift,ewSpec.maxLift,colors);
        }else coords.push(x,baseGround(x,z)+.22,z);
      }
    }
    const xy=i=>[f.getX(i),f.getZ(i)];
    for(let i=0;i<f.count;i+=3)triangle(xy(i),xy(i+1),xy(i+2));
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    mesh.computeVertexNormals();
    const areaSurf=type==='water'?7:type==='parking'?1:0;
    if(isTerrace||isSculpted){
      mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      addTo(surface,cell(p.getX(0),p.getZ(0),250),tagSurface(mesh,areaSurf));
    }else addTo(surface,cell(p.getX(0),p.getZ(0),250),tagSurface(paint(mesh,cover[type]||cover.grass),areaSurf));
    flat.dispose();geo.dispose();
  }
  const roads=data.roads.map(([type,name,width,r,walk])=>[type,name,width,r.map(meters),walk]);
  const walkTypes=new Set(['footway','pedestrian','path','steps','cycleway']);
  const cAsphalt=new T.Color('#454a51'), cConcrete=new T.Color('#8c908e'), cBrick=new T.Color('#9c6b5c');
  const cBike=new T.Color('#3d4248'), cPaver=new T.Color('#8e8980'), cTrail=new T.Color('#7c7464'), cStep=new T.Color('#b0aba0');
  const surfPalette=[cConcrete,cAsphalt,cConcrete,cBrick,cBike,cPaver,cTrail,cConcrete,cStep];
  const streetSegments=new Map(), walkSegments=new Map();

  function classifySegment(type,name,mx,mz){
    if(type==='steps')return {surf:8,yOff:.289};
    if(type==='path'||type==='track')return {surf:6,yOff:.284};
    if(type==='cycleway'){
      // State Street Redevelopment red-clay paver cycle tracks along Mitch Daniels Blvd / State St & Grant St
      const stateTrack=(mz>=455&&mz<=565&&mx>=-1020&&mx<=760)||(mx>=255&&mx<=320&&mz>=450&&mz<=580);
      return {surf:stateTrack?3:4,yOff:.292};
    }
    if(type==='pedestrian'){
      if(/3rd street/i.test(name))return {surf:2,yOff:.286};
      if(mx>-145&&mx<45&&mz>325&&mz<505)return {surf:3,yOff:.286};
      return {surf:5,yOff:.286};
    }
    if(type==='footway'){
      // Iconic Purdue red-clay brick zones: Bell Tower core, Memorial Mall / Hello Walk, Founders Park / Loeb Fountain
      const bellCore=Math.hypot(mx+22.7,mz-146)<30;
      const memorialMall=/hello walk/i.test(name)||(mx>-142&&mx<42&&mz>325&&mz<495);
      const foundersPark=Math.hypot(mx+173,mz-397.1)<24;
      if(bellCore||memorialMall||foundersPark)return {surf:3,yOff:.286};
      // Architectural unit pavers: Centennial Mall / WALC corridor & Engineering Fountain immediate plaza
      const centennial=mx>-34&&mx<42&&mz>62&&mz<296;
      const fountainCore=Math.hypot(mx-.8,mz+4.7)<18;
      if(centennial||fountainCore)return {surf:5,yOff:.286};
      // Authentic brushed light-gray concrete: Engineering Mall walkways, State St, Third St, Stadium Mall & campus sidewalks
      return {surf:2,yOff:.286};
    }
    return {surf:1,yOff:.302};
  }

  function addFilledPlaza(rawRing,surfId,yOff=.281,maxEdge=10){
    const ring=rawRing.slice();
    while(ring.length>3&&Math.hypot(ring[0][0]-ring[ring.length-1][0],ring[0][1]-ring[ring.length-1][1])<.4)ring.pop();
    if(ring.length<3)return;
    const geo=new T.ShapeGeometry(shapeOf(ring)).rotateX(-Math.PI/2);
    const flat=geo.toNonIndexed();
    const f=flat.attributes.position;
    const coords=[];
    const maxSq=maxEdge*maxEdge;
    function tri(a,b,c,depth=0){
      const d=(u,v)=>(u[0]-v[0])**2+(u[1]-v[1])**2;
      if(depth<4&&Math.max(d(a,b),d(b,c),d(c,a))>maxSq){
        const mid=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2];
        const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
        tri(a,ab,ca,depth+1);tri(ab,b,bc,depth+1);tri(ca,bc,c,depth+1);tri(ab,bc,ca,depth+1);
      }else for(const [x,z] of [a,b,c])coords.push(x,baseGround(x,z)+yOff,z);
    }
    const xy=i=>[f.getX(i),f.getZ(i)];
    for(let i=0;i<f.count;i+=3)tri(xy(i),xy(i+1),xy(i+2));
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    mesh.computeVertexNormals();
    addTo(surface,cell(ring[0][0],ring[0][1],250),tagSurface(paint(mesh,surfPalette[surfId]),surfId));
    flat.dispose();geo.dispose();
  }

  // Verified circular campus plaza rings (eliminates grass moats around fountains, Bell Tower & gravesite)
  const landmarkPlazaCenters=[
    [1.1,-4.7,16,5],      // Engineering Fountain Plaza (architectural unit pavers)
    [-22.6,146.0,10,3],   // Purdue Bell Tower Plaza (red clay brick)
    [-172.8,397.5,14,3],  // Founders Park / Loeb Fountain Plaza (red clay brick)
    [-65.3,367.5,7,3],    // John Purdue Gravesite Plaza (red clay brick)
    [-76.3,367.5,7,3],    // John Purdue Memorial Fountain Plaza (red clay brick)
    [-960.6,339.6,5,5],   // Earhart Courtyard Circle
  ];

  for(const [type,name,rawWidth,points] of roads){
    // Skip elevated indoor skybridge corridors (Honors & Rawls-Daniels) and underground MSEE tunnel
    if(type==='corridor'||/tunnel/i.test(name))continue;
    if(points.length<2)continue;
    const narrow=walkTypes.has(type);
    const closed=points.length>=4&&Math.hypot(points[0][0]-points[points.length-1][0],points[0][1]-points[points.length-1][1])<.8;

    // Fill closed pedestrian area polygons solidly instead of hollow 5m perimeter rings
    if(type==='pedestrian'&&closed){
      let sx=0,sz=0;
      for(const [px,pz] of points){sx+=px;sz+=pz;}
      const cx=sx/points.length, cz=sz/points.length;
      const {surf}=classifySegment(type,name,cx,cz);
      addFilledPlaza(points,surf,.281,14);
      for(let j=1;j<points.length;j++){
        const [ax,az]=points[j-1],[bx,bz]=points[j],len=Math.hypot(bx-ax,bz-az);
        if(len<.05)continue;
        for(let k=0;k<=len;k+=14)addTo(walkSegments,cell(ax+(bx-ax)*k/len,az+(bz-az)*k/len,16),[ax,az,bx,bz,Math.max(rawWidth,6)]);
      }
      continue;
    }

    // Fill verified circular monument/fountain footway plaza loops to eliminate interior grass moats
    if(type==='footway'&&closed){
      let sx=0,sz=0;
      for(const [px,pz] of points){sx+=px;sz+=pz;}
      const cx=sx/points.length, cz=sz/points.length;
      const match=landmarkPlazaCenters.find(([lx,lz,rad])=>Math.hypot(cx-lx,cz-lz)<rad);
      if(match)addFilledPlaza(points,match[3],match[0]===1.1?.287:.281,10);
    }

    // Match real Purdue promenade widths for Centennial Mall spine & 3rd Street Mall
    let width=rawWidth;
    if(type==='pedestrian'){
      const mid=points[points.length>>1];
      if(/3rd street/i.test(name))width=Math.max(width,5.6);
      else if(mid[0]>-20&&mid[0]<28&&mid[1]>50&&mid[1]<305)width=Math.max(width,8.4);
    }

    let along=0;
    const halfW=width*.5;
    for(let j=1;j<points.length;j++){
      let [ax,az]=points[j-1], [bx,bz]=points[j];
      const rawLen=Math.hypot(bx-ax,bz-az);
      if(rawLen<.05)continue;
      const dx=bx-ax, dz=bz-az;
      const segTarget=narrow?walkSegments:streetSegments;
      for(let k=0;k<=rawLen;k+=14)addTo(segTarget,cell(ax+dx*k/rawLen,az+dz*k/rawLen,16),[ax,az,bx,bz,width]);

      // Subtle end-cap overlap at open walkway endpoints so T-junctions never show triangular notches
      let e0=0, e1=0;
      if(narrow&&!closed){
        if(j===1)e0=Math.min(.55,halfW*.35);
        if(j===points.length-1)e1=Math.min(.55,halfW*.35);
      }
      const tx=dx/rawLen, tz=dz/rawLen;
      const sax=ax-tx*e0, saz=az-tz*e0, sbx=bx+tx*e1, sbz=bz+tz*e1;
      const segLen=rawLen+e0+e1;
      const mx=(ax+bx)*.5, mz=(az+bz)*.5;
      const {surf,yOff}=classifySegment(type,name,mx,mz);
      const roadColor=surfPalette[surf];

      const n=Math.ceil(segLen/5), ox=tz*halfW, oz=-tx*halfW;
      const coords=[], tint=[], surfs=[], puvs=[];
      const push=(x,z,c,uAlong,uCross)=>{
        coords.push(x,baseGround(x,z)+yOff,z);
        tint.push(c.r,c.g,c.b);
        surfs.push(surf);
        puvs.push(uAlong,uCross,halfW);
      };
      for(let i=0;i<n;i++){
        const f0=i/n, f1=(i+1)/n;
        const x=sax+(sbx-sax)*f0, z=saz+(sbz-saz)*f0;
        const xx=sax+(sbx-sax)*f1, zz=saz+(sbz-saz)*f1;
        const a0=along-e0+segLen*f0, a1=along-e0+segLen*f1;
        push(x-ox,z-oz,roadColor,a0,-1);push(x+ox,z+oz,roadColor,a0,1);push(xx+ox,zz+oz,roadColor,a1,1);
        push(x-ox,z-oz,roadColor,a0,-1);push(xx+ox,zz+oz,roadColor,a1,1);push(xx-ox,zz-oz,roadColor,a1,-1);
      }
      // Bridge outer corner notches where road/walkway segments bend (including closing corner on loops).
      const nextPt=j+1<points.length?points[j+1]:closed?points[1]:null;
      if(nextPt){
        const [cx,cz]=nextPt;
        const nextLen=Math.hypot(cx-bx,cz-bz);
        if(nextLen>=.05){
          const t1x=(cx-bx)/nextLen, t1z=(cz-bz)/nextLen;
          const cross=tx*t1z-tz*t1x;
          const dot=tx*t1x+tz*t1z;
          if(Math.abs(cross)>.04&&dot>-.85){
            const s=cross>0?1:-1;
            const nx0=s*ox, nz0=s*oz;
            const nx1=s*(cz-bz)*halfW/nextLen, nz1=-s*(cx-bx)*halfW/nextLen;
            const endA=along+rawLen;
            if(dot<.75){
              let mx2=nx0+nx1, mz2=nz0+nz1;
              const ml=Math.hypot(mx2,mz2)||1;
              mx2=mx2/ml*halfW; mz2=mz2/ml*halfW;
              push(bx,bz,roadColor,endA,0);push(bx+nx0,bz+nz0,roadColor,endA,s);push(bx+mx2,bz+mz2,roadColor,endA,s);
              push(bx,bz,roadColor,endA,0);push(bx+mx2,bz+mz2,roadColor,endA,s);push(bx+nx1,bz+nz1,roadColor,endA,s);
            }else{
              push(bx,bz,roadColor,endA,0);push(bx+nx0,bz+nz0,roadColor,endA,s);push(bx+nx1,bz+nz1,roadColor,endA,s);
            }
          }
        }
      }
      along+=rawLen;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
      g.setAttribute('aSurface',new T.Float32BufferAttribute(surfs,1));
      g.setAttribute('aPathUV',new T.Float32BufferAttribute(puvs,3));
      g.computeVertexNormals();
      addTo(surface,cell(ax,az,250),g);
    }
  }

  // Iconic Purdue campus plaza aprons missing from OSM polygon data:
  // 1. Purdue Bell Tower expanded octagonal red-brick plaza apron (radius 8.8m)
  const bellApron=[];
  for(let i=0;i<16;i++){const a=i*Math.PI/8;bellApron.push([-22.7+Math.cos(a)*8.8,146.0+Math.sin(a)*8.8]);}
  addFilledPlaza(bellApron,3,.281,12);
  // 2. WALC West Entry architectural unit-paver plaza apron linking Centennial Mall spine to WALC doors
  addFilledPlaza([[1.5,112],[20.5,112],[20.5,158],[1.5,158]],5,.281,14);
  // 3. Gateway to the Future Arch / Stadium Mall grand paved entry plaza (aligned along Stadium Mall heading)
  {
    const gx=-237.2, gz=-294.2, ux=.640, uz=.768, vx=-.768, vz=.640, hl=8.2, hw=6.6;
    addFilledPlaza([
      [gx-ux*hl-vx*hw,gz-uz*hl-vz*hw],[gx+ux*hl-vx*hw,gz+uz*hl-vz*hw],
      [gx+ux*hl+vx*hw,gz+uz*hl+vz*hw],[gx-ux*hl+vx*hw,gz-uz*hl+vz*hw],
    ],5,.281,12);
  }
  const surfaceMaterial=groundDetail(materials,T.DoubleSide,snowCover,groundFX);
  batches(scene,surface,surfaceMaterial,false,surfaceChunks,250);
  const evening={value:.8};
  const buildingMaterial=facadeMaterial(evening,materials,groundFX.wetHorizon);
  const chunks=new Map(), collision=new Map();
  const buildings=[];
  const residenceStyle=residentialDesign(roads,data.places);
  const laboratoryHeights={...chemistryHeights,...chaneyHaleHeights,...woodStreetHeights,...skybridgeHeights,...centralCoreHeights,...engineeringIconHeights,...campusLifeHeights,...standaloneRestaurantHeights,...athleticsHeights,[MATH_ID]:MATH_HEIGHT};
  const custom=new Set([parkShelterId,saintTomsId,...Object.keys(laboratoryHeights).map(Number),...academicIds,...chapterIds,...woodStreetIds,...skybridgeIds,...centralCoreIds,...engineeringIconIds,...campusLifeIds,...standaloneRestaurantIds,...athleticsIds,MATH_ID,...mcdonaldBranches.map(branch=>branch.id),COREC_ID,HICKS_ID,STEWART_ID,WALC_ID,EDGE_ID,VERVE_ID,301837711,128488704,117396592,74144839,195521218,116427236,230052563,-3001]);
  const dinerIds=new Set(mcdonaldBranches.map(branch=>branch.id));
  for(const [id,name,type,height,raw,rawHoles,roofShape] of data.buildings){
    const ring=raw.map(meters), holes=rawHoles.map(h=>h.map(meters));
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
    const x=(box[0]+box[2])/2,z=(box[1]+box[3])/2;
    const levels=ring.map(([px,pz])=>ground(px,pz)).sort((a,b)=>a-b);
    const y=levels[Math.floor(levels.length/2)];
    const top=y+(dinerIds.has(id)?4.25:laboratoryHeights[id]??academicHeights[id]??{[parkShelterId]:parkShelterHeight,[saintTomsId]:saintTomsHeight,[COREC_ID]:COREC_HEIGHT,[HICKS_ID]:HICKS_HEIGHT,[STEWART_ID]:STEWART_HEIGHT,[WALC_ID]:WALC_HEIGHT,[EDGE_ID]:EDGE_HEIGHT,[VERVE_ID]:VERVE_HEIGHT,128488704:22.8,74144839:19.2,195521218:6,117396592:13.65,1558636642:27,71497486:5.0,116427250:6.3,107141384:3.85,116427257:9.2,71497496:5.0,71497514:11.8,117396621:6.2,117396625:11.4,116427224:13.6,116427226:10.4,116427249:11.0,116427263:5.0,116427239:11.2,71497515:9.8,301838019:17.2,671108497:8.6,860916353:5.2}[id]??height);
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
  batches(scene,chunks,buildingMaterial,true,buildingChunks,250);
  function buildingAt(x,z,y){
    return collision.get(cell(x,z,24))?.find(b=>x>=b.box[0]&&x<=b.box[2]&&z>=b.box[1]&&z<=b.box[3]&&(y===undefined||(!belowChemistryBridge(b,x,y,z)&&!belowSkybridge(b,x,y,z)&&!belowMathColonnade(b,x,y,z)))&&inRing(x,z,b.ring)&&!b.holes.some(h=>inRing(x,z,h)));
  }
  let seed=92;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function nearPath(map,x,z,pad){
    const cx=Math.floor(x/16), cz=Math.floor(z/16);
    for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
      const list=map.get((cx+ox)+','+(cz+oz));
      if(!list)continue;
      for(const [ax,az,bx,bz,w] of list){
        const dx=bx-ax, dz=bz-az, l2=dx*dx+dz*dz||1;
        const t=T.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/l2,0,1);
        const d=Math.hypot(x-(ax+dx*t),z-(az+dz*t));
        if(d<w*.5+pad)return true;
      }
    }
    return false;
  }
  const treePoints=data.trees.map(meters)
    .filter(([x,z])=>Math.hypot(x+10,z-22)>7)
    .map(([x,z])=>Math.hypot(x-401.9,z-505.4)<1.5?[399.8,505.9]:[x,z]);
  const treeOccupied=new Set(treePoints.map(([x,z])=>Math.round(x/6.5)+','+Math.round(z/6.5)));
  function tryPlantTree(x,z,minSpacing=6.5){
    const gx=Math.round(x/minSpacing), gz=Math.round(z/minSpacing);
    const key=gx+','+gz;
    if(treeOccupied.has(key))return false;
    const walcPlaza=x>-9&&x<24&&z>105&&z<160;
    const bellBase=Math.hypot(x+22.7,z-146)<10.5;
    const bellCamera=Math.hypot(x-3,z-174)<7.5;
    if(walcPlaza||bellBase||bellCamera||Math.hypot(x-.8,z+4.7)<18||Math.hypot(x+10,z-22)<9||Math.hypot(x+173,z-397.1)<12||Math.hypot(x+237.2,z+294.2)<9.5)return false;
    if(buildingAt(x,z)||nearPath(streetSegments,x,z,2.3)||nearPath(walkSegments,x,z,1.75))return false;
    treeOccupied.add(key);
    treePoints.push([x,z]);
    return true;
  }
  for(const [type,ring] of areas){
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...zs),b=Math.max(...zs);
    const cx=(l+r)/2, cz=(t+b)/2;
    const nearBellTower=Math.hypot(cx+22.7,cz-146)<175;
    const inCampusCore=cx>-680&&cx<440&&cz>-420&&cz<610;
    const isPark=['park','wood','forest','garden'].includes(type);
    const isCampusLawn=type==='grass'&&(nearBellTower||inCampusCore);
    if(!isPark&&!isCampusLawn)continue;
    const area=(r-l)*(b-t);
    const densityDiv=nearBellTower?105:isPark?360:260;
    const cap=nearBellTower?180:isPark?420:90;
    const tries=Math.min(cap,Math.ceil(area/densityDiv));
    for(let i=0;i<tries;i++){
      const x=l+random()*(r-l),z=t+random()*(b-t);
      if(inRing(x,z,ring))tryPlantTree(x,z,nearBellTower?5.8:6.8);
    }
  }
  // Lush boulevard street trees framing State Street, Northwestern Ave, Grant St, University St & Stadium Ave.
  for(const [type,name,width,points] of roads){
    if(walkTypes.has(type)||!/State Street|Northwestern Avenue|Grant Street|University Street|Stadium Avenue/.test(name))continue;
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i],len=Math.hypot(bx-ax,bz-az);
      if(len<12)continue;
      const nx=(bz-az)/len, nz=-(bx-ax)/len;
      const offset=width*.5+3.4;
      for(let d=10;d<len-8;d+=20){
        const px=ax+(bx-ax)*d/len, pz=az+(bz-az)*d/len;
        for(const side of [-1,1]){
          if(random()<.72)tryPlantTree(px+nx*offset*side,pz+nz*offset*side,8.5);
        }
      }
    }
  }
  const lamps=data.lamps.map(meters);
  for(const [,name,,points] of roads) if(/State Street|Centennial Mall|Northwestern Avenue/.test(name)){
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[xx,zz]=points[i],length=Math.hypot(xx-x,zz-z);
      for(let d=22;d<length;d+=32)lamps.push([x+(xx-x)*d/length+(zz-z)*6/length,z+(zz-z)*d/length-(xx-x)*6/length]);
    }
  }
  let cullX=Infinity, cullZ=Infinity, cullTier=-1;
  function updateCulling(camera,tier=1){
    const {x,z}=camera.position;
    if(tier===cullTier&&Math.abs(x-cullX)+Math.abs(z-cullZ)<16)return;
    cullX=x;cullZ=z;cullTier=tier;
    const surfDistSq=(tier===0?580:tier===1?820:1180)**2;
    const bldgDistSq=(tier===0?520:tier===1?780:1150)**2;
    const terrDistSq=(tier===0?760:tier===1?1050:1450)**2;
    for(const c of surfaceChunks){
      const dx=c.x-x, dz=c.z-z;
      c.mesh.visible=dx*dx+dz*dz<surfDistSq;
    }
    for(const c of buildingChunks){
      const dx=c.x-x, dz=c.z-z;
      c.mesh.visible=dx*dx+dz*dz<bldgDistSq;
    }
    for(const c of terrainChunks){
      const dx=c.x-x, dz=c.z-z;
      c.mesh.visible=dx*dx+dz*dz<terrDistSq;
    }
  }
  function dispose(){
    for(const c of [...terrainChunks,...surfaceChunks,...buildingChunks]){
      c.mesh.geometry.dispose();
    }
    terrainMaterial.dispose();
    horizonSkirt.geometry.dispose();
    if(terraceCurbMesh)terraceCurbMesh.geometry.dispose();
    disposeEarthworks?.();
    horizonMaterial.dispose();
    surfaceMaterial.dispose();
    buildingMaterial.dispose();
    groundFX.dispose?.();
  }
  return {bounds,ground,roads,areas,buildings,buildingAt,evening,snowCover,groundFX,trees:treePoints,lamps,
    updateCulling,dispose,
    prepareGround:maxSize=>groundFX.bake(bounds,roads,areas,buildings,treePoints,ground,maxSize),
    traffic:(data.traffic||[]).map(([kind,x,z,direction,all])=>({kind,x:x/10,z:z/10,direction,all})),
    entrances:(data.entrances||[]).map(([x,z,main])=>({x:x/10,z:z/10,main})),places:data.places.map(([name,x,z,type,shop])=>({name,x:x/10,z:z/10,type,shop}))};
}
