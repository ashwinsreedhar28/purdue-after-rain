import { EDGE_ID, EDGE_HEIGHT } from './landmarks/edge.js';
import { VERVE_ID, VERVE_HEIGHT } from './landmarks/verve.js';
import { WALC_ID, WALC_HEIGHT } from './landmarks/walc.js';
import { HICKS_ID, HICKS_HEIGHT } from './landmarks/hicks.js';
import { STEWART_ID, STEWART_HEIGHT } from './landmarks/stewart.js';
import { saintTomsId, saintTomsHeight } from './landmarks/saint-toms.js';
import { academicHeights, academicIds, isInForneyPit, isForneyPitSurface, forneyPitOffset } from './landmarks/academic.js';
import { belowChemistryBridge, chemistryHeights } from './landmarks/chemistry.js';
import { chaneyHaleHeights } from './landmarks/chaney-hale.js';
import { chapterIds } from './landmarks/chapters.js';
import { mcdonaldBranches, standaloneRestaurantIds, standaloneRestaurantHeights } from './landmarks/dining.js';
import { parkShelterId,parkShelterHeight } from './landmarks/johnston-park.js';
import { COREC_ID, COREC_HEIGHT } from './landmarks/corec.js';
import { woodStreetIds, woodStreetHeights } from './landmarks/wood-street.js';
import { skybridgeIds, skybridgeHeights, belowSkybridge } from './landmarks/skybridges.js';
import { MATH_ID, MATH_HEIGHT, belowMathColonnade } from './landmarks/math.js';
import { HAAS_ID, HAAS_HEIGHT, HAAS_DIAGONAL_ROAD, isHaasPlazaTreeExclusion } from './landmarks/haas.js';
import { createEarthworks } from './landmarks/earthworks.js';
import { CLAPPING_CIRCLE_GROVE_TREES } from './hammocks.js';
import { createEngineeringMallTerraces } from './landmarks/eng-mall-terraces.js';
import { createCampusLawnCurbs } from './landmarks/campus-lawn-curbs.js';
import { isCentennialPlanter } from './landmarks/centennial-mall.js';
import { mseeEmbankmentLift } from './landmarks/msee-embankments.js';
import { potterPlazaLift } from './landmarks/potter-plaza.js';
import { GATEWAY_ID, GATEWAY_HEIGHT, KNOY_ID, KNOY_HEIGHT } from './landmarks/grissom-potter-plaza.js';
import { isUnionTerracePit, isUnionTerraceSurface, unionTerraceOffset } from './landmarks/union-terraces.js';
import { pmuDrivewayLift, belowPmuPorteCochere, isPmuGrantIslandCycleway } from './landmarks/pmu-east-portecochere.js';
import { isInHicksPit, isHicksPitSurface, hicksPitOffset, hicksRampLift, isHicksPitTreeExclusion } from './landmarks/hicks-pit.js';
import { WLPL_ID, isInWlplPit, isWlplPitSurface, wlplPitOffset, isWlplTreeExclusion } from './landmarks/wl-public-library.js';
import { krachLawnOffset, isKrachLawnRing, isKrachLawnPolygon, isKrachStairOrRampSurface, isKrachStructureTreeExclusion } from './landmarks/krach-lawn.js';
import { stewartPmuHillLift } from './landmarks/stewart-pmu-hill.js';
import { isStewartPmuCourtyardSurface, isStewartPmuHardscape, stewartPmuCourtyardLift } from './landmarks/stewart-pmu-courtyard.js';
import { isPmuEntranceSurface, pmuEntranceLift } from './landmarks/pmu-entrance.js';
import { UNIVERSITY_CHURCH_ID, UNIVERSITY_CHURCH_HEIGHT } from './landmarks/university-church.js';
import { NW_CHAPTER_IDS, NW_CHAPTER_HEIGHTS, DEMOLISHED_NW_IDS, dsigPatioOffset, isInDsigPatio, isNwChapterTreeExclusion } from './landmarks/nw-chapters.js';
import { isSinningerPondRing } from './landmarks/sinninger-pond.js';
import { BELL_TOWER_ID, belowBellTowerArch } from './landmarks/mall.js';
import { centralCoreIds, centralCoreHeights } from './landmarks/central-core.js';
import { engineeringIconIds, engineeringIconHeights, belowArmstrongAwning, lawsonEmbankmentLift } from './landmarks/engineering-icons.js';
import { northwesternStadiumIds, northwesternStadiumHeights, isCircleKForecourt } from './landmarks/northwestern-stadium.js';
import { campusLifeIds, campusLifeHeights, caryQuadLift } from './landmarks/campus-life-icons.js';
import { shreveEntranceLift } from './landmarks/campus.js';
import { athleticsIds, athleticsHeights, TYLER_TRENT_GATE_ID, tylerTrentGroundY, isTylerTrentStairWay } from './landmarks/athletics.js';
import { rossAdeGroundY, isRossAdeWalkableExempt, isRossAdeConcourseWay } from './landmarks/ross-ade-concourse.js';
import { riverfrontIds, riverfrontHeights } from './landmarks/riverfront.js';
import { eastBridgeDeckY, carveEastRailroadTrenchY, clampTerrainBelowEastBridges, blendEastBridgeApproachY, isSuppressedEastBridgeWay, isSuppressedEastBridgeSegment, overlapsEastBridgeAABB, isInsideEastBridgeFootprint, ALL_EAST_BRIDGE_SPANS, projectOntoSpan, lafayetteRailX } from './landmarks/east-bridges.js';
import { wabashLandingIds, wabashLandingHeights } from './landmarks/wabash-landing.js';
import { lafayetteIds, lafayetteHeights } from './landmarks/lafayette.js';
import { RIVER_MARKET_ID, RIVER_MARKET_HEIGHT } from './landmarks/river-market.js';
import { stateStreetTowersGroundY, isInStateStreetGarage } from './landmarks/state-street-towers.js';
import { diningCourtIds, diningCourtHeights } from './landmarks/dining-courts.js';
import { residenceHallIds, residenceHallHeights, belowFriedaParkerBridge, belowHawkinsCanopy } from './landmarks/residence-halls.js';
import { lillyHallIds, lillyHallHeights } from './landmarks/lilly-hall.js';
import { meExteriorIds, meExteriorHeights } from './landmarks/me-exterior.js';
import { honorsThirdWestIds, honorsThirdWestHeights } from './landmarks/honors-third-west.js';
import { fireStationAquaticIds, fireStationAquaticHeights } from './landmarks/fire-station-aquatic.js';
import { chaunceyNorthwesternIds, chaunceyNorthwesternHeights } from './landmarks/chauncey-northwestern.js';
import { northChaunceyIds, northChaunceyHeights, isNorthChaunceyTreeExclusion } from './landmarks/north-chauncey.js';
import { STATE_STREET_COMMONS_ID, STATE_STREET_COMMONS_HEIGHT } from './landmarks/state-street-commons.js';
import { BECHTEL_ID, BECHTEL_HEIGHT } from './landmarks/bechtel.js';
import { WINIFRED_PARKER_ID, WINIFRED_PARKER_HEIGHT, isWinifredParkerPrunedTree, isWinifredParkerPlazaExclusion } from './landmarks/winifred-parker.js';
import { WANG_ID, WANG_HEIGHT } from './landmarks/wang-hall.js';
import { discoveryParkIds, discoveryParkHeights } from './landmarks/discovery-park.js';
import { EVER_ID, EVER_HEIGHT, isDemolishedEverWay } from './landmarks/ever.js';
import { isChaunceyPodiumZone } from './landmarks/chauncey-podiums.js';
import { HI_VINE_ID, HI_VINE_HEIGHT } from './landmarks/hivine.js';
import { golfCourseHeights, golfCourseIds, classifyGolfArea, isGolfCartPath, shadeGolfVertex, WATER_TOWER_POS } from './landmarks/golf-course.js';
import { towerAcresHeights } from './landmarks/greek-coop.js';
import { SLAYTER_ID, SLAYTER_HEIGHT, isSlayterBowlTreeExclusion, belowSlayterCanopy, slayterStageLift } from './landmarks/slayter-hill.js';
import { AIRPORT_Y, airportGround, isInAirportZone } from './landmarks/airport.js';
import { airportBuildingIds, airportBuildingHeights, airportCollisionBoxes } from './landmarks/airport-buildings.js';
import { residentialDesign, hippedRoof } from './residences.js';
import { facadeAttributes, facadeMaterial, facadeStyle, gable } from './facades.js';
import * as T from 'three';
import { groundDetail, groundFeatures } from './ground-detail.js';
import { addBuildingTrim } from './building-trim.js';
import { addBuildingEntrances } from './building-entrances.js';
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
      merged.computeBoundingSphere();
      const mesh=new T.Mesh(merged,material);
      mesh.castShadow=castShadow;mesh.receiveShadow=true;
      mesh.matrixAutoUpdate=false;mesh.updateMatrix();
      scene.add(mesh);
      if(registry){
        const [cx,cz]=key.split(',').map(Number);
        registry.push({mesh,x:(cx+.5)*cellSize,z:(cz+.5)*cellSize,r:merged.boundingSphere?.radius||180,building:castShadow});
      }
    }
    list.forEach(g=>g.dispose());
  }
}
function addTo(map,key,value){
  if(!map.has(key))map.set(key,[]);
  map.get(key).push(value);
}
export function buildWorld(scene, data, rawHeight, materials, landcover=null) {
  const bounds=meters(data.bounds);
  const [west,north,east,south]=bounds;
  let lcW=0, lcH=0, lcBytes=null;
  if(landcover&&landcover.byteLength>4){
    const dv=new DataView(landcover);
    lcW=dv.getUint16(0,true); lcH=dv.getUint16(2,true);
    if(lcW*lcH<=landcover.byteLength-4)lcBytes=new Uint8Array(landcover,4,lcW*lcH);
  }
  function isPavedLandcover(x,z){
    if(!lcBytes)return false;
    const u=(x-west)/(east-west), v=(z-north)/(south-north);
    if(u<0||u>=1||v<0||v>=1)return false;
    return lcBytes[Math.floor(v*lcH)*lcW+Math.floor(u*lcW)]>0;
  }
  const w=Math.ceil((east-west)/5)+1, h=Math.ceil((south-north)/5)+1;
  const samples=new Int16Array(rawHeight);
  if(samples.length!==w*h)throw Error('Elevation grid dimensions do not match the campus map.');
  function baseGround(x,z) {
    const sx=T.MathUtils.clamp((x-west)/5,0,w-1.001), sz=T.MathUtils.clamp((z-north)/5,0,h-1.001);
    const i=Math.floor(sx),j=Math.floor(sz),u=sx-i,v=sz-j,p=j*w+i;
    return ((samples[p]*(1-u)+samples[p+1]*u)*(1-v)+(samples[p+w]*(1-u)+samples[p+w+1]*u)*v)*.01;
  }
  const worldBaseGround=(x,z)=>blendEastBridgeApproachY(x,z,carveEastRailroadTrenchY(x,z,airportGround(x,z,baseGround(x,z)+krachLawnOffset(x,z))),baseGround);
  const roadGround=(x,z)=>{
    const bridgeY=eastBridgeDeckY(x,z);
    if(bridgeY!==null)return bridgeY-0.282;
    return blendEastBridgeApproachY(x,z,carveEastRailroadTrenchY(x,z,airportGround(x,z,baseGround(x,z)+pmuDrivewayLift(x,z)+hicksRampLift(x,z)+krachLawnOffset(x,z))),baseGround);
  };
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
  const wabashRiverRing=areas.find(([type,r])=>type==='water'&&r.length>=40&&r.some(p=>p[0]>=1140))?.[1]||null;
  const wabashWaterY=z=>-33.62-T.MathUtils.clamp((z+1040)/2380,0,1)*0.48;
  const engMall=createEngineeringMallTerraces(areas,baseGround,inRing);
  const {terraceRings,terraceByRing,evalTerrace,terraceLift}=engMall;
  const earthworks=createEarthworks(areas,baseGround,inRing,terraceRings);
  function ground(x,z){
    const bridgeY=eastBridgeDeckY(x,z);
    if(bridgeY!==null)return bridgeY;
    const tLift=terraceLift(x,z);
    const y0=baseGround(x,z)+(tLift>0?tLift:earthworks.groundLift(x,z))+mseeEmbankmentLift(x,z)+lawsonEmbankmentLift(x,z)+potterPlazaLift(x,z)+caryQuadLift(x,z)+unionTerraceOffset(x,z)+pmuDrivewayLift(x,z)+hicksPitOffset(x,z)+wlplPitOffset(x,z)+forneyPitOffset(x,z)+krachLawnOffset(x,z)+stewartPmuHillLift(x,z)+stewartPmuCourtyardLift(x,z)+pmuEntranceLift(x,z)+dsigPatioOffset(x,z)+slayterStageLift(x,z);
    const y=rossAdeGroundY(x,z,tylerTrentGroundY(x,z,y0+shreveEntranceLift(x,z,y0)));
    return stateStreetTowersGroundY(x,z,blendEastBridgeApproachY(x,z,carveEastRailroadTrenchY(x,z,airportGround(x,z,y)),baseGround));
  }
  const snowCover={value:0};
  const evening={value:.8,clock:{value:new T.Vector3(12.5,0,.8)}};
  const groundFX=groundFeatures();
  const terrainMaterial=groundDetail(materials,T.FrontSide,snowCover,groundFX,evening);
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
      const kOff=krachLawnOffset(x,z);
      const kSink=kOff<-0.04&&x>-656&&x<-564&&z>42.5&&z<87.5?-0.14:0;
      let ty=blendEastBridgeApproachY(x,z,carveEastRailroadTrenchY(x,z,airportGround(x,z,samples[(row+Math.floor(i/(cols+1)))*w+col+i%(cols+1)]*.01+dsigPatioOffset(x,z)+hicksRampLift(x,z)+kOff+kSink)),baseGround);
      if(wabashRiverRing&&x>=1135&&inRing(x,z,wabashRiverRing)){
        const dBank=distToEdge(x,z,wabashRiverRing);
        ty=T.MathUtils.lerp(ty,wabashWaterY(z)-2.45,T.MathUtils.smoothstep(dBank,0,11));
      }
      ty=clampTerrainBelowEastBridges(x,z,ty);
      position.setY(i,ty);
      const value=.5+.24*Math.sin(x*.019+Math.sin(z*.032))+.12*Math.sin(x*.33-z*.17);
      shade.copy(dark).lerp(light,value).toArray(colors,i*3);
    }
    terrain.setAttribute('color',new T.BufferAttribute(colors,3));
    const tCount=position.count;
    terrain.setAttribute('aSurface',new T.BufferAttribute(new Float32Array(tCount),1));
    terrain.setAttribute('aPathUV',new T.BufferAttribute(new Float32Array(tCount*3),3));
    const overPmuPit=tx+cols*2.5>=172&&tx-cols*2.5<=258&&tz+rows*2.5>=440&&tz-rows*2.5<=461;
    const overHicksPit=tx+cols*2.5>=22&&tx-cols*2.5<=123&&tz+rows*2.5>=465&&tz-rows*2.5<=491;
    const overWlplPit=tx+cols*2.5>=521&&tx-cols*2.5<=548&&tz+rows*2.5>=400&&tz-rows*2.5<=412;
    const overDsigPit=tx+cols*2.5>=360&&tx-cols*2.5<=384&&tz+rows*2.5>=184&&tz-rows*2.5<=206;
    const overForneyPit=tx+cols*2.5>=1.5&&tx-cols*2.5<=22.5&&tz+rows*2.5>=-129.5&&tz-rows*2.5<=-104.0;
    if(overPmuPit||overHicksPit||overWlplPit||overDsigPit||overForneyPit){
      const idx=terrain.index.array, keep=[];
      for(let t=0;t<idx.length;t+=3){
        const a=idx[t],b=idx[t+1],c=idx[t+2];
        const cx=(position.getX(a)+position.getX(b)+position.getX(c))/3;
        const cz=(position.getZ(a)+position.getZ(b)+position.getZ(c))/3;
        if((!overPmuPit||!isUnionTerracePit(cx,cz))&&(!overHicksPit||!isInHicksPit(cx,cz))&&(!overWlplPit||!isInWlplPit(cx,cz))&&(!overDsigPit||!isInDsigPatio(cx,cz))&&(!overForneyPit||!isInForneyPit(cx,cz)))keep.push(a,b,c);
      }
      terrain.setIndex(keep);
    }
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
      let amy=ay-.4+Math.sin(amx*.009+amz*.007)*1.4, bmy=by-.4+Math.sin(bmx*.009+bmz*.007)*1.4;
      if(amx<-1020&&amz>1160)amy=Math.min(amy,AIRPORT_Y-.8);
      if(bmx<-1020&&bmz>1160)bmy=Math.min(bmy,AIRPORT_Y-.8);
      const afy=Math.min(ay-4.2,AIRPORT_Y-4.2), bfy=Math.min(by-4.2,AIRPORT_Y-4.2);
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
  // Raised Indiana limestone retaining walls, illuminated pineapple-finial lantern piers & seat caps on Engineering Mall.
  const engMallBuilt=engMall.buildStructures(scene,evening);
  const disposeTerraces=engMallBuilt.dispose;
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
  const roads=data.roads.map(([type,name,width,r,walk,oneway,lanes])=>[type,name,(name==='North Grant Street'&&width<8.5)?8.9:width,r.map(meters),walk,oneway||0,lanes||0]);
  // Lightweight pre-pass building index so contained grass/garden polygons can be detected before area mesh emission
  const preBldgGrid=new Map();
  for(const [id,,,,rawRing,rawHoles] of data.buildings){
    if(DEMOLISHED_NW_IDS.includes(id)||id===parkShelterId)continue;
    const r=meters(rawRing), xs=r.map(p=>p[0]), zs=r.map(p=>p[1]);
    const bx0=Math.min(...xs), bz0=Math.min(...zs), bx1=Math.max(...xs), bz1=Math.max(...zs);
    const rec={ring:r, holes:(rawHoles||[]).map(meters), box:[bx0,bz0,bx1,bz1]};
    for(let gx=Math.floor(bx0/24);gx<=Math.floor(bx1/24);gx++)
      for(let gz=Math.floor(bz0/24);gz<=Math.floor(bz1/24);gz++)addTo(preBldgGrid,gx+','+gz,rec);
  }
  const preBuildingAt=(x,z)=>preBldgGrid.get(cell(x,z,24))?.find(b=>x>=b.box[0]&&x<=b.box[2]&&z>=b.box[1]&&z<=b.box[3]&&inRing(x,z,b.ring)&&!b.holes.some(h=>inRing(x,z,h)));
  const lawnCurbs=createCampusLawnCurbs(areas,roads,worldBaseGround,inRing,{
    terraceRings,
    isSculptedRing:r=>earthworks.isSculptedRing(r)||isKrachLawnPolygon(r),
    isGolfArea:(type,ring)=>!!classifyGolfArea(type,ring),
    isCentennialPlanter,
    isPavedLandcover,
    isExcludedHardscape:(x,z)=>isStewartPmuHardscape(x,z)||isUnionTerraceSurface(x,z)||isHicksPitSurface(x,z)||isWlplPitSurface(x,z)||isForneyPitSurface(x,z)||isKrachStairOrRampSurface('footway',x,z)||isChaunceyPodiumZone(x,z)||isCircleKForecourt(x,z)||isPmuEntranceSurface(x,z),
    buildingAt:preBuildingAt,
  });
  // Deduplicate overlapping parking polygons (skip smaller lot whose centroid & >=60% vertices lie inside a larger lot)
  const duplicateParkingRings=new Set();
  {
    const parkList=[];
    for(const [type,ring] of areas){
      if(type!=='parking'||ring.length<3)continue;
      let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity,sx=0,sz=0,a2=0;
      for(let i=0,j=ring.length-1;i<ring.length;j=i++){
        const [x,z]=ring[i];
        if(x<minX)minX=x;if(x>maxX)maxX=x;if(z<minZ)minZ=z;if(z>maxZ)maxZ=z;
        sx+=x;sz+=z;a2+=ring[j][0]*z-x*ring[j][1];
      }
      parkList.push({ring,box:[minX,minZ,maxX,maxZ],area:Math.abs(a2)*.5,cx:sx/ring.length,cz:sz/ring.length});
    }
    for(const p of parkList){
      for(const q of parkList){
        if(q.area<=p.area*1.01)continue;
        if(p.cx<q.box[0]||p.cx>q.box[2]||p.cz<q.box[1]||p.cz>q.box[3])continue;
        if(!inRing(p.cx,p.cz,q.ring))continue;
        let inside=0;
        for(let i=0;i<p.ring.length;i++)if(inRing(p.ring[i][0],p.ring[i][1],q.ring))inside++;
        if(inside>=p.ring.length*.6){duplicateParkingRings.add(p.ring);break;}
      }
    }
  }
  const cover={water:'#334753',wood:'#414b40',forest:'#414b40',park:'#525d4b',pitch:'#556552',parking:'#555961',garden:'#626951',grass:'#59634c',grassland:'#535f4f',wetland:'#455a50',meadow:'#566251',recreation_ground:'#586055'};
  const greenProtectedTypes=new Set(['pitch','wood','forest','meadow','wetland','garden','recreation_ground']);
  // Areas with flush decals/props at +0.22 (parking-lots.js LOT_Y, sports-fields.js, ponds); plain turf/park overlays sit lower at +0.12 for clean walkway clearance.
  const highAreaTypes=new Set(['parking','water','pitch','recreation_ground']);
  const golfExcludedRings=[];
  for(const [type,ring] of areas){
    if(type==='water'&&isSinningerPondRing(ring))continue;
    if(type==='parking'&&duplicateParkingRings.has(ring))continue;
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(let i=0;i<ring.length;i++){
      const [rx,rz]=ring[i];
      if(rx<minX)minX=rx;if(rx>maxX)maxX=rx;if(rz<minZ)minZ=rz;if(rz>maxZ)maxZ=rz;
    }
    const areaCx=(minX+maxX)*.5, areaCz=(minZ+maxZ)*.5;
    const largePoly=Math.max(maxX-minX,maxZ-minZ)>180;
    const overPmuPit=maxX>=172&&minX<=258&&maxZ>=440&&minZ<=461;
    const overHicksPit=maxX>=22&&minX<=123&&maxZ>=465&&minZ<=491;
    const overWlplPit=maxX>=521&&minX<=548&&maxZ>=400&&minZ<=412;
    const overDsigPit=maxX>=360&&minX<=384&&maxZ>=184&&minZ<=206;
    const overForneyPit=maxX>=1.5&&minX<=22.5&&maxZ>=-129.5&&minZ<=-104.0;
    // Skip redundant east-riverbank landuse=grass overlay (areas[1231]) spanning Columbia & South bridge bluffs:
    // terrainChunks already renders smooth 5m green grass here without coarse ear-clipped slivers stabbing bridge barriers!
    if(type==='grass'&&minX>=1310&&maxX<=1455&&minZ>=1055&&maxZ>=1400)continue;
    // Skip redundant off-campus northern Happy Hollow ravine park overlay (areas[1288]) extending far beyond map north bound:
    // eliminates Trolley Line Trail spill & ravine slivers while freeing geometry memory.
    if(type==='park'&&minZ<-1500&&maxX>1100)continue;
    const overEastBridge=type!=='water'&&maxX>=1185&&minX<=1565&&maxZ>=340&&minZ<=1265;
    const checkPits=overPmuPit||overHicksPit||overWlplPit||overDsigPit||overForneyPit;
    const terraceSpec=terraceByRing.get(ring)||null;
    const isTerrace=!!terraceSpec;
    const isSculpted=!isTerrace&&earthworks.isSculptedRing(ring);
    const ewSpec=isSculpted?earthworks.ringSpec(ring):null;
    const golfKind=(!isTerrace&&!isSculpted)?classifyGolfArea(type,ring):null;
    const isContainedLawn=!isTerrace&&!isSculpted&&!golfKind&&lawnCurbs.containedRings.has(ring);
    if(golfKind==='fairway'||golfKind==='green'||golfKind==='tee')golfExcludedRings.push(ring);
    const geo = new T.ShapeGeometry(shapeOf(ring)).rotateX(-Math.PI/2);
    const p=geo.attributes.position;
    // Large land patches follow the elevation surface via adaptive terrain-curvature bisection; terraces, sculpted embankments & golf features subdivide uniformly.
    const flat=geo.toNonIndexed();
    const f=flat.attributes.position;
    const hasVertColors=isTerrace||isSculpted||!!golfKind;
    const triBuckets=largePoly?new Map():null;
    const singleBucket={coords:[],colors:hasVertColors?[]:null};
    const edgeGrass=new T.Color('#4d5b44'), crownGrass=new T.Color('#667452'), vGrass=new T.Color();
    const isKrachLawn=!isTerrace&&!isSculpted&&isKrachLawnRing(type,[minX,minZ,maxX,maxZ]);
    const isDetailed=isTerrace||isSculpted||!!golfKind||isKrachLawn;
    const isHighArea=highAreaTypes.has(type);
    const flatYOff=isHighArea?.22:isContainedLawn?.225:type==='garden'?.145:type==='park'?.095:.125;
    const curvUp=isHighArea?.035:isContainedLawn?.045:.06;
    const curvDown=type==='parking'?.03:.08;
    let maxEdgeSq=isTerrace?terraceSpec.maxEdge**2:isSculpted?ewSpec.maxEdge**2:isKrachLawn?4.2**2:golfKind?(golfKind==='fairway'?14**2:10**2):type==='parking'?24**2:isContainedLawn?14**2:30**2;
    if(checkPits)maxEdgeSq=Math.min(maxEdgeSq,6**2);
    function triangle(a,b,c,depth=0){
      const d=(u,v)=>(u[0]-v[0])**2+(u[1]-v[1])**2;
      const dab=d(a,b), dbc=d(b,c), dca=d(c,a), maxD=Math.max(dab,dbc,dca);
      if(isDetailed){
        if(depth<8&&maxD>maxEdgeSq){
          const mid=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2];
          const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
          triangle(a,ab,ca,depth+1);triangle(ab,b,bc,depth+1);triangle(ca,bc,c,depth+1);triangle(ab,bc,ca,depth+1);
          return;
        }
      }else{
        const inEastBridgePatch=overEastBridge&&overlapsEastBridgeAABB(
          Math.min(a[0],b[0],c[0]),Math.min(a[1],b[1],c[1]),
          Math.max(a[0],b[0],c[0]),Math.max(a[1],b[1],c[1])
        );
        let split=depth<16&&maxD>(inEastBridgePatch?36:maxEdgeSq);
        if(!split&&depth<16&&maxD>25){
          const ya=worldBaseGround(a[0],a[1]), yb=worldBaseGround(b[0],b[1]), yc=worldBaseGround(c[0],c[1]);
          const d1=(ya+yb)*.5-worldBaseGround((a[0]+b[0])*.5,(a[1]+b[1])*.5);
          const d2=(yb+yc)*.5-worldBaseGround((b[0]+c[0])*.5,(b[1]+c[1])*.5);
          const d3=(yc+ya)*.5-worldBaseGround((c[0]+a[0])*.5,(c[1]+a[1])*.5);
          const d4=(ya+yb+yc)/3-worldBaseGround((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3);
          if(Math.max(d1,d2,d3,d4)>curvUp||Math.min(d1,d2,d3,d4)<-curvDown)split=true;
        }
        if(split){
          if(dab>=dbc&&dab>=dca){
            const m=[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
            triangle(a,m,c,depth+1);triangle(m,b,c,depth+1);
          }else if(dbc>=dab&&dbc>=dca){
            const m=[(b[0]+c[0])*.5,(b[1]+c[1])*.5];
            triangle(b,m,a,depth+1);triangle(m,c,a,depth+1);
          }else{
            const m=[(c[0]+a[0])*.5,(c[1]+a[1])*.5];
            triangle(c,m,b,depth+1);triangle(m,a,b,depth+1);
          }
          return;
        }
      }
      if(checkPits||overEastBridge){
        const tcx=(a[0]+b[0]+c[0])/3, tcz=(a[1]+b[1]+c[1])/3;
        if(checkPits&&((overPmuPit&&isUnionTerracePit(tcx,tcz))||(overHicksPit&&isInHicksPit(tcx,tcz))||(overWlplPit&&isInWlplPit(tcx,tcz))||(overDsigPit&&isInDsigPatio(tcx,tcz))||(overForneyPit&&isInForneyPit(tcx,tcz))))return;
        if(overEastBridge&&(isInsideEastBridgeFootprint(tcx,tcz,2.8)||isInsideEastBridgeFootprint(a[0],a[1],1.2)||isInsideEastBridgeFootprint(b[0],b[1],1.2)||isInsideEastBridgeFootprint(c[0],c[1],1.2)))return;
      }
      let bucket=singleBucket;
      if(largePoly){
        const bKey=cell((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,250);
        bucket=triBuckets.get(bKey);
        if(!bucket){bucket={coords:[],colors:hasVertColors?[]:null};triBuckets.set(bKey,bucket);}
      }
      const {coords,colors}=bucket;
      for(const [x,z] of [a,b,c]){
        if(type==='water'&&ring===wabashRiverRing){
          coords.push(x,wabashWaterY(z)-0.16,z);
        }else if(isTerrace){
          const lift=evalTerrace(terraceSpec,x,z);
          const u=T.MathUtils.clamp((lift-terraceSpec.edgeH)/(terraceSpec.crownH||.01),0,1);
          coords.push(x,worldBaseGround(x,z)+.29+lift,z);
          vGrass.copy(edgeGrass).lerp(crownGrass,u);
          colors.push(vGrass.r,vGrass.g,vGrass.b);
        }else if(isSculpted){
          const lift=earthworks.liftForRing(x,z,ring);
          coords.push(x,airportGround(x,z,baseGround(x,z)+lift)+.22,z);
          earthworks.shadeGrass(x,z,lift,ewSpec.maxLift,colors);
        }else if(golfKind){
          const yLift=golfKind==='green'?.255:golfKind==='tee'?.252:.225;
          coords.push(x,worldBaseGround(x,z)+yLift,z);
          const dEdge=(golfKind==='fairway'||golfKind==='green')?distToEdge(x,z,ring):4;
          shadeGolfVertex(golfKind,x,z,dEdge,colors);
        }else{
          const rawAreaY=worldBaseGround(x,z);
          const areaY=overEastBridge?clampTerrainBelowEastBridges(x,z,rawAreaY):rawAreaY;
          coords.push(x,areaY+flatYOff,z);
        }
      }
    }
    const xy=i=>[f.getX(i),f.getZ(i)];
    for(let i=0;i<f.count;i+=3)triangle(xy(i),xy(i+1),xy(i+2));
    const isCoreCampusPark=type==='park'&&areaCx>-1100&&areaCx<700&&areaCz>-600&&areaCz<850;
    const isEastMuddyWater=type==='water'&&maxX>=900;
    const areaSurf=(type==='water'&&!isEastMuddyWater||golfKind==='creek')?7:type==='parking'?1:(isTerrace||isSculpted||isContainedLawn||isKrachLawn||golfKind||isCoreCampusPark||greenProtectedTypes.has(type))?-1:0;
    const emitAreaBucket=(bKey,bucket)=>{
      if(!bucket.coords.length)return;
      const mesh=new T.BufferGeometry();
      mesh.setAttribute('position',new T.Float32BufferAttribute(bucket.coords,3));
      mesh.computeVertexNormals();
      if(hasVertColors){
        mesh.setAttribute('color',new T.Float32BufferAttribute(bucket.colors,3));
        addTo(surface,bKey,tagSurface(mesh,areaSurf));
      }else{
        addTo(surface,bKey,tagSurface(paint(mesh,isEastMuddyWater?'#473623':(cover[type]||cover.grass)),areaSurf));
      }
    };
    if(largePoly){
      for(const [bKey,bucket] of triBuckets.entries())emitAreaBucket(bKey,bucket);
    }else emitAreaBucket(cell(p.getX(0),p.getZ(0),250),singleBucket);
    flat.dispose();geo.dispose();
  }
  const lawnCurbsBuilt=lawnCurbs.buildCurbs(scene,ground);
  // Stadium Mall split promenade (Gateway Arch -> outer Engineering Fountain sidewalk at -27.6,-39.8; stops outside Fountain):
  // Left (SW facing NW) = dedicated 2-way bike path (w=2.45m, dashed yellow centerline); Right (NE) = concrete pedestrian walk (w=2.50m).
  {
    const smBikeIdx=roads.findIndex(([t,n])=>t==='cycleway'&&n==='Stadium Mall');
    const smFootIdx=roads.findIndex(([t,n])=>t==='footway'&&n==='Stadium Mall');
    if(smBikeIdx>=0&&smFootIdx>=0){
      const swx=-.7700, swz=.6380, r2=v=>Math.round(v*100)/100;
      const shift=(p,d)=>[r2(p[0]+swx*d),r2(p[1]+swz*d)];
      const spine=[
        [-237.2,-294.2],[-231.6,-288.4],[-202.9,-253.3],[-158.2,-198.9],
        [-155.1,-195.1],[-117.1,-148.8],[-73.0,-95.4],[-27.6,-39.8],
      ];
      const bikePts=spine.map(p=>shift(p,1.26));
      const footPts=spine.map(p=>shift(p,-1.22));
      roads[smBikeIdx]=['cycleway','Stadium Mall',2.45,bikePts,roads[smBikeIdx][4]];
      roads[smFootIdx]=['footway','Stadium Mall',2.50,footPts,roads[smFootIdx][4]];
      // Flush junction connectors so routing stays 100% connected across Arch, cross-paths & outer Fountain sidewalk
      for(const [jPt,idx,bikeConn] of [
        [[-238.0,-293.7],0,true],[[-202.9,-253.3],2,false],[[-158.2,-198.9],3,true],
        [[-117.1,-148.8],5,false],[[-73.0,-95.4],6,true],[[-27.6,-39.8],7,false],
      ]){
        roads.push(['footway','',1.8,[jPt,footPts[idx]]]);
        roads.push([bikeConn?'cycleway':'footway','',bikeConn?2.1:1.8,[jPt,bikePts[idx]]]);
      }
    }
  }
  roads.push(HAAS_DIAGONAL_ROAD);
  const walkTypes=new Set(['footway','pedestrian','path','steps','cycleway']);
  const cAsphalt=new T.Color('#454a51'), cConcrete=new T.Color('#8c908e'), cBrick=new T.Color('#9c6b5c');
  const cBike=new T.Color('#3d4248'), cPaver=new T.Color('#8e8980'), cTrail=new T.Color('#7c7464'), cStep=new T.Color('#b0aba0');
  const surfPalette=[cConcrete,cAsphalt,cConcrete,cBrick,cBike,cPaver,cTrail,cConcrete,cStep];
  const streetSegments=new Map(), walkSegments=new Map(), cycleSegments=new Map();

  // Pre-register building footprints & collision index before road/walkway surface emission so pathways never leak through solid walls
  const buildingMaterial=facadeMaterial(evening,materials,groundFX.wetHorizon);
  const chunks=new Map(), collision=new Map();
  const buildings=[];
  const residenceStyle=residentialDesign(roads,data.places);
  const laboratoryHeights={...chemistryHeights,...chaneyHaleHeights,...woodStreetHeights,...skybridgeHeights,...centralCoreHeights,...engineeringIconHeights,...northwesternStadiumHeights,...campusLifeHeights,...standaloneRestaurantHeights,...athleticsHeights,...riverfrontHeights,...wabashLandingHeights,...lafayetteHeights,...diningCourtHeights,...discoveryParkHeights,...golfCourseHeights,...NW_CHAPTER_HEIGHTS,...lillyHallHeights,...meExteriorHeights,...honorsThirdWestHeights,...fireStationAquaticHeights,...chaunceyNorthwesternHeights,...northChaunceyHeights,[MATH_ID]:MATH_HEIGHT,[HAAS_ID]:HAAS_HEIGHT,[EVER_ID]:EVER_HEIGHT,[UNIVERSITY_CHURCH_ID]:UNIVERSITY_CHURCH_HEIGHT,[WINIFRED_PARKER_ID]:WINIFRED_PARKER_HEIGHT,[WANG_ID]:WANG_HEIGHT,[RIVER_MARKET_ID]:RIVER_MARKET_HEIGHT,[STATE_STREET_COMMONS_ID]:STATE_STREET_COMMONS_HEIGHT};
  const campusCalibratedHeights={
    [parkShelterId]:parkShelterHeight,[saintTomsId]:saintTomsHeight,[COREC_ID]:COREC_HEIGHT,[HICKS_ID]:HICKS_HEIGHT,[STEWART_ID]:STEWART_HEIGHT,[WALC_ID]:WALC_HEIGHT,[EDGE_ID]:EDGE_HEIGHT,[VERVE_ID]:VERVE_HEIGHT,[HI_VINE_ID]:HI_VINE_HEIGHT,
    128488704:22.8,74144839:19.2,195521218:6,117396592:13.65,1558636642:27,[GATEWAY_ID]:GATEWAY_HEIGHT,[KNOY_ID]:KNOY_HEIGHT,
    71497486:4.5,116427250:6.3,107141384:3.85,116427257:9.2,71497496:4.5,71497514:11.8,117396621:6.2,117396625:11.4,
    116427224:13.6,116427226:8.5,116427249:8.0,116427263:5.0,116427239:11.2,71497515:9.8,301838019:17.2,
    860916353:5.2,1040689753:3.9,1040689754:7.4,1040689752:7.2,1040689751:8.3,1040689750:8.2,
    // Calibrated real-world Purdue campus academic, athletic, residential, vet-med & parking garage heights
    128488697:13.5,283275002:11.0,3759822:15.8,117146492:16.5,301932787:19.5,256639574:18.5,12037689:14.5,12037636:14.5,
    117396614:15.8,117396586:15.2,117396619:14.8,117146482:23.5,117147178:14.5,159752224:10.5,12710221:13.0,
    14483073:13.5,283275025:19.5,75498205:16.5,158307997:16.5,520127810:16.5,111471105:16.5,
    309492283:9.8,117396615:6.2,117396626:10.5,283275001:10.2,117396594:8.5,1106726514:9.5,
    301832273:9.0,301832276:7.5,283274993:8.0,159752235:8.2,117146486:10.8,[SLAYTER_ID]:SLAYTER_HEIGHT,13928949:11.5,...airportBuildingHeights,
    // Wave 2 — Central Academic Core & Grant St / Northwestern residential
    117147173:12.4,117147167:13.5,117146488:8.8,332361174:8.6,309492284:11.8,
    301932788:9.6,301932789:9.2,301932790:8.6,301932792:8.4,301932785:7.8,301932786:7.6,
    // Wave 3 — Purdue West, West Res, Mitch Daniels Blvd & Discovery Park / Ag Campus
    283526729:5.0,283526730:5.2,283526731:4.8,256639576:5.0,
    14669620:18.0,327303064:15.8,158620074:9.2,283275000:10.5,158619961:5.4,283275006:9.8,
    1558638276:13.6,886346925:13.8,886348186:14.2,117396587:13.5,117396598:13.2,117396629:16.8,
    117396622:13.8,550881239:13.2,117396601:8.2,12701379:16.2,117396603:13.4,117396624:13.4,1106726513:8.8,
    // Wave 4 — Athletics & North Campus
    860918857:8.2,1089874449:5.4,1089875810:10.2,869993662:4.8,
    1121116085:6.8,1121116087:7.4,1121116091:7.2,1121116098:6.8,
    // Wave 5 — The Island, Chauncey Village, Littleton/Salisbury & Wabash Landing
    117147172:13.2,[BECHTEL_ID]:BECHTEL_HEIGHT,960201468:12.6,301838026:5.4,301838025:5.6,159752232:9.0,
    301840871:10.8,301840870:10.4,301836568:9.2,301838781:8.2,301838782:10.6,
    116427240:10.2,302408405:13.4,71497499:7.8,116427245:21.5,283273591:10.4,
    // North Chauncey Village Street View calibrated heights (Andrew Pl, North St, N Chauncey, Fowler/Wiggins, South St)
    301838017:9.5,301838018:10.0,860910541:10.2,860910544:7.2,860910545:10.0,860910546:10.5,
    860910542:10.4,860910543:9.6,860910547:8.4,860910548:7.8,860910549:7.8,860910550:9.6,860910551:7.4,860910552:7.4,
    860903225:8.2,860903226:9.6,860903228:8.6,
    1093265930:7.5,1093265931:3.8,1093265932:7.5,
    1203330946:6.8,1203330947:6.2,
    581739532:10.8,581739533:10.4,581739534:10.2,581700404:10.6,283273602:11.2,
    283273606:10.2,283273607:10.0,283273608:10.0,764679346:10.0,955889857:9.8,
  };
  const custom=new Set([parkShelterId,saintTomsId,UNIVERSITY_CHURCH_ID,...NW_CHAPTER_IDS,...Object.keys(laboratoryHeights).map(Number),...academicIds,...chapterIds,...woodStreetIds,...skybridgeIds,...centralCoreIds,...engineeringIconIds,...northwesternStadiumIds,...campusLifeIds,...standaloneRestaurantIds,...athleticsIds,...riverfrontIds,...wabashLandingIds,...lafayetteIds,...diningCourtIds,...residenceHallIds,...lillyHallIds,...meExteriorIds,...honorsThirdWestIds,...fireStationAquaticIds,...chaunceyNorthwesternIds,...northChaunceyIds,STATE_STREET_COMMONS_ID,BECHTEL_ID,...discoveryParkIds,...golfCourseIds,...airportBuildingIds,MATH_ID,EVER_ID,...mcdonaldBranches.map(branch=>branch.id),COREC_ID,HICKS_ID,STEWART_ID,WALC_ID,EDGE_ID,VERVE_ID,HI_VINE_ID,GATEWAY_ID,KNOY_ID,SLAYTER_ID,301837711,128488704,117396592,74144839,195521218,116427236,230052563,-3001]);
  const bespokeCanopySkipIds=new Set([117146490,74340895,158307862,158307860,117147170,158307858,604071163,843163261,116427239,71497514,116427224,116427226,116427249,302408404,301838019,860916350,1040689750,WLPL_ID]);
  const shopPlacePts=data.places.filter(([, , ,t,shop])=>shop||t==='restaurant'||t==='cafe'||t==='fast_food'||t==='bar'||t==='pub'||t==='convenience'||t==='supermarket').map(([,x,z])=>[x/10,z/10]);
  const demolishedNwSet=new Set(DEMOLISHED_NW_IDS);
  const dinerIds=new Set(mcdonaldBranches.map(branch=>branch.id));
  const rooftopBox=(()=>{
    const raw=new T.BoxGeometry(1,1,1).toNonIndexed();
    const pos=raw.attributes.position, norm=raw.attributes.normal, uv=raw.attributes.uv;
    const p=[], n=[], u=[];
    for(let i=0;i<pos.count;i+=3){
      if(norm.getY(i)<-.5&&norm.getY(i+1)<-.5&&norm.getY(i+2)<-.5)continue;
      for(let k=0;k<3;k++){
        p.push(pos.getX(i+k),pos.getY(i+k),pos.getZ(i+k));
        n.push(norm.getX(i+k),norm.getY(i+k),norm.getZ(i+k));
        u.push(uv.getX(i+k),uv.getY(i+k));
      }
    }
    raw.dispose();
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
    return g;
  })();
  const proceduralMeta=[];
  for(const [id,name,type,height,raw,rawHoles,roofShape] of data.buildings){
    if(demolishedNwSet.has(id))continue;
    const ring=raw.map(meters), holes=rawHoles.map(h=>h.map(meters));
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
    const x=(box[0]+box[2])/2,z=(box[1]+box[3])/2;
    const levels=ring.map(([px,pz])=>ground(px,pz)).sort((a,b)=>a-b);
    const y=levels[Math.floor(levels.length/2)];
    const top=y+(dinerIds.has(id)?4.25:laboratoryHeights[id]??towerAcresHeights[id]??residenceHallHeights[id]??academicHeights[id]??campusCalibratedHeights[id]??height);
    let procInfo=null;
    if(!custom.has(id)){
      const calHeight=top-y;
      const spanW=box[2]-box[0], spanD=box[3]-box[1];
      const style=residenceStyle(id,id===1558636642?'South Hall':name,type,box)??facadeStyle(id,name,type,box);
      const explicitlyPitched=roofShape==='gabled';
      const pitched=explicitlyPitched||!roofShape&&style.type===3&&Math.max(spanW,spanD)<19;
      const rise=Math.min(style.roofRise??(style.hip?3.8:2.8),Math.min(spanW,spanD)*.25,calHeight*.35);
      const shape=shapeOf(ring,holes);
      const roof=!holes.length&&roofShape!=='flat'&&(pitched||style.hip)
        ? (pitched?gable(ring,top-rise,top):null)??(style.hip?hippedRoof(shape,ring,top-rise,rise):null)
        : null;
      const wallTop=roof?top-rise:top;
      const bottom=id===117146490?levels[0]-2.3:id===WLPL_ID?levels[0]-3.2:levels[0]-.5;
      const geometry=new T.ExtrudeGeometry(shape,{depth:wallTop-bottom,bevelEnabled:false})
        .rotateX(-Math.PI/2).translate(0,bottom,0);
      const key=cell(x,z,250);
      addTo(chunks,key,facadeAttributes(geometry,style,id,ring[0],y,wallTop));
      if(roof)addTo(chunks,key,facadeAttributes(roof,style,id,ring[0],y,wallTop));
      if(Math.max(spanW,spanD)>12&&style.type!==4){
        addBuildingTrim(ring,holes,style,id,y,wallTop,roof,inRing,part=>addTo(chunks,key,part),true);
      }
      if(!roof&&!pitched&&calHeight>=9.5&&spanW>=18&&spanD>=18&&style.type!==13){
        const hId=Math.abs(id);
        const minSpan=Math.min(spanW,spanD), maxSpan=Math.max(spanW,spanD);
        const rcx=ring.reduce((s,[px])=>s+px,0)/ring.length;
        const rcz=ring.reduce((s,[,pz])=>s+pz,0)/ring.length;
        const trimModern=style.type===2||style.type===6||style.type===12;
        const trimHasPent=style.type!==4&&((trimModern&&calHeight>=8.5)||(calHeight>=14&&maxSpan>=18)||(calHeight>=11&&maxSpan>=18&&(hId%3)!==0));
        const trimOx=((hId%5)-2)*Math.min(2.2,minSpan*.10), trimOz=(((hId>>2)%5)-2)*Math.min(2.2,minSpan*.10);
        const trimDir=(hId%2)?1:-1, trimShift=Math.min(8.5,minSpan*.24);
        const placed=[];
        if(trimHasPent)placed.push({x:rcx+trimOx,z:rcz+trimOz,hw:2.8,hd:2.0},{x:rcx,z:rcz,hw:2.8,hd:2.0});
        if(style.type!==4&&minSpan>=22){
          const px0=trimHasPent?rcx+trimOx:rcx, pz0=trimHasPent?rcz+trimOz:rcz;
          placed.push({x:px0+trimDir*trimShift,z:pz0,hw:3.0,hd:2.0},{x:px0,z:pz0+trimDir*trimShift,hw:3.0,hd:2.0});
        }
        const roofOk=(px,pz,hw,hd)=>{
          const mx=hw+1.15, mz=hd+1.15;
          const pts=[[0,0],[-mx,-mz],[mx,-mz],[-mx,mz],[mx,mz],[0,-mz],[0,mz],[-mx,0],[mx,0]];
          if(!pts.every(([ox,oz])=>inRing(px+ox,pz+oz,ring)&&!holes.some(h=>inRing(px+ox,pz+oz,h))))return false;
          return placed.every(b=>Math.abs(px-b.x)>(hw+b.hw+1.2)||Math.abs(pz-b.z)>(hd+b.hd+1.2));
        };
        const addRoofUnit=(w,h,d,px,pz,wallCol,topCol)=>{
          const g=rooftopBox.clone().scale(w,h,d).translate(px,wallTop+h*.5,pz);
          addTo(chunks,key,facadeAttributes(g,{...style,type:9,walls:[wallCol],roof:topCol},id,ring[0],y,wallTop));
          placed.push({x:px,z:pz,hw:w*.5,hd:d*.5});
        };
        const qx=spanW*.24, qz=spanD*.24;
        const sx=(hId%2)?-1:1, sz=((hId>>1)%2)?1:-1;
        const cands=[
          [x+sx*qx,z+sz*qz],[x-sx*qx,z+sz*qz],[x+sx*qx,z-sz*qz],[x-sx*qx,z-sz*qz],
          [rcx-trimDir*Math.min(7.5,minSpan*.22),rcz+sz*Math.min(5.5,minSpan*.18)],
          [rcx+sx*Math.min(5.5,minSpan*.18),rcz-trimDir*Math.min(7.5,minSpan*.22)],
          [x,z],[rcx,rcz],
        ];
        const edgeStep=Math.max(1,Math.floor(ring.length/6));
        for(let i=0;i<ring.length;i+=edgeStep){
          const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length];
          const ex=bx-ax,ez=bz-az,el=Math.hypot(ex,ez);
          if(el<8)continue;
          const mx=(ax+bx)*.5,mz=(az+bz)*.5;
          let nx=-ez/el,nz=ex/el;
          if(!inRing(mx+nx*2,mz+nz*2,ring)){nx=-nx;nz=-nz;}
          cands.push([mx+nx*4.2,mz+nz*4.2]);
        }
        if(!trimHasPent||maxSpan>=34){
          const pw=3.2+(hId%3)*.5, pd=2.5+((hId>>2)%2)*.5, ph=1.65+((hId>>3)%4)*.25;
          const pentWall=(style.type===2||style.type===4||style.type===12)?'#6b7278':style.walls[hId%style.walls.length];
          for(const [px,pz] of cands){
            if(roofOk(px,pz,pw*.5,pd*.5)){
              addRoofUnit(pw,ph,pd,px,pz,pentWall,'#4a4f55');
              break;
            }
          }
        }
        for(const [px,pz] of cands){
          if(roofOk(px,pz,1.9,1.0)){
            addRoofUnit(2.35,1.02,1.55,px-.45,pz,'#737980','#585e64');
            addRoofUnit(.78,1.55,.78,px+1.25,pz,'#5f666d','#43484e');
            break;
          }
        }
        if(spanW>=36&&spanD>=36){
          for(const [px,pz] of cands){
            if(roofOk(px,pz,1.25,.95)){
              addRoofUnit(2.1,.94,1.45,px,pz,'#697077','#4f555b');
              break;
            }
          }
        }
      }
      procInfo={style,wallTop,chunkKey:key,type};
    }
    const record={id,name:id===GATEWAY_ID?'Dudley & Lambertus Hall':name,ring,holes,box,x,z,y,top};
    if(procInfo)proceduralMeta.push({b:record,...procInfo});
    buildings.push(record);
    if(id===parkShelterId||id===TYLER_TRENT_GATE_ID)continue;
    for(let i=Math.floor(box[0]/24);i<=Math.floor(box[2]/24);i++)
      for(let j=Math.floor(box[1]/24);j<=Math.floor(box[3]/24);j++)addTo(collision,i+','+j,record);
  }
  rooftopBox.dispose();
  const osmEntrances=(data.entrances||[]).map(([x,z,main])=>({x:x/10,z:z/10,main}));
  addBuildingEntrances({
    proceduralMeta,
    entrances:osmEntrances,
    roads,
    ground,
    inRing,
    buildingAt,
    shopPlacePts,
    bespokeCanopySkipIds,
    appendChunk:(key,part)=>addTo(chunks,key,part),
  });
  batches(scene,chunks,buildingMaterial,true,buildingChunks,250);
  function buildingAt(x,z,y){
    const hit=collision.get(cell(x,z,24))?.find(b=>x>=b.box[0]&&x<=b.box[2]&&z>=b.box[1]&&z<=b.box[3]&&(y===undefined||(!belowChemistryBridge(b,x,y,z)&&!belowSkybridge(b,x,y,z)&&!belowMathColonnade(b,x,y,z)&&!belowFriedaParkerBridge(b,x,y,z)&&!belowPmuPorteCochere(b,x,y,z)&&!belowArmstrongAwning(b,x,y,z)&&!belowHawkinsCanopy(b,x,y,z)&&!belowBellTowerArch(b,x,y,z)&&!belowSlayterCanopy(b,x,y,z)&&!isRossAdeWalkableExempt(b.id,x,z,y)))&&inRing(x,z,b.ring)&&!b.holes.some(h=>inRing(x,z,h)));
    if(hit)return hit;
    if(isInStateStreetGarage(x,z,0.25)&&(y===undefined||y<-12.8))return {box:[695,718,756,810],y:-21.5,top:-12.8};
    if(isInAirportZone(x,z)){
      for(let i=0;i<airportCollisionBoxes.length;i++){
        const ab=airportCollisionBoxes[i];
        if(x>=ab.minX&&x<=ab.maxX&&z>=ab.minZ&&z<=ab.maxZ){
          const top=AIRPORT_Y+ab.h;
          if(y===undefined||y<top)return {box:[ab.minX,ab.minZ,ab.maxX,ab.maxZ],y:AIRPORT_Y,top};
        }
      }
    }
    return undefined;
  }

  function classifySegment(type,name,mx,mz){
    if(type==='steps')return {surf:8,yOff:.289};
    if(type==='path'||type==='track'){
      if(isGolfCartPath(type,name,mx,mz))return {surf:2,yOff:.286};
      return {surf:6,yOff:.284};
    }
    if(type==='cycleway'){
      // State Street Redevelopment red-clay paver cycle tracks along Mitch Daniels Blvd / State St & Grant St
      const stateTrack=(mz>=488&&mz<=565&&mx>=-660&&mx<=760)||(mz>=495&&mz<=588&&mx>=-1020&&mx<-660)||(mx>=255&&mx<=320&&mz>=450&&mz<=580);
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
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(let i=0;i<ring.length;i++){
      const [rx,rz]=ring[i];
      if(rx<minX)minX=rx;if(rx>maxX)maxX=rx;if(rz<minZ)minZ=rz;if(rz>maxZ)maxZ=rz;
    }
    const largePoly=Math.max(maxX-minX,maxZ-minZ)>180;
    const geo=new T.ShapeGeometry(shapeOf(ring)).rotateX(-Math.PI/2);
    const flat=geo.toNonIndexed();
    const f=flat.attributes.position;
    const triBuckets=largePoly?new Map():null;
    const singleCoords=[];
    const effMaxEdge=Math.min(maxEdge,7);
    const maxSq=effMaxEdge*effMaxEdge;
    function tri(a,b,c,depth=0){
      const d=(u,v)=>(u[0]-v[0])**2+(u[1]-v[1])**2;
      const dab=d(a,b), dbc=d(b,c), dca=d(c,a), maxD=Math.max(dab,dbc,dca);
      let split=depth<10&&maxD>maxSq;
      if(!split&&depth<10&&maxD>9){
        const ya=worldBaseGround(a[0],a[1]), yb=worldBaseGround(b[0],b[1]), yc=worldBaseGround(c[0],c[1]);
        const d1=Math.abs((ya+yb)*.5-worldBaseGround((a[0]+b[0])*.5,(a[1]+b[1])*.5));
        const d2=Math.abs((yb+yc)*.5-worldBaseGround((b[0]+c[0])*.5,(b[1]+c[1])*.5));
        const d3=Math.abs((yc+ya)*.5-worldBaseGround((c[0]+a[0])*.5,(c[1]+a[1])*.5));
        const d4=Math.abs((ya+yb+yc)/3-worldBaseGround((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3));
        if(Math.max(d1,d2,d3,d4)>.015)split=true;
      }
      if(split){
        if(dab>=dbc&&dab>=dca){
          const m=[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
          tri(a,m,c,depth+1);tri(m,b,c,depth+1);
        }else if(dbc>=dab&&dbc>=dca){
          const m=[(b[0]+c[0])*.5,(b[1]+c[1])*.5];
          tri(b,m,a,depth+1);tri(m,c,a,depth+1);
        }else{
          const m=[(c[0]+a[0])*.5,(c[1]+a[1])*.5];
          tri(c,m,b,depth+1);tri(m,a,b,depth+1);
        }
      }else{
        let coords=singleCoords;
        if(largePoly){
          const bKey=cell((a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,250);
          coords=triBuckets.get(bKey);
          if(!coords){coords=[];triBuckets.set(bKey,coords);}
        }
        for(const [x,z] of [a,b,c])coords.push(x,worldBaseGround(x,z)+yOff,z);
      }
    }
    const xy=i=>[f.getX(i),f.getZ(i)];
    for(let i=0;i<f.count;i+=3)tri(xy(i),xy(i+1),xy(i+2));
    const emitPlaza=(bKey,coords)=>{
      if(!coords.length)return;
      const mesh=new T.BufferGeometry();
      mesh.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      mesh.computeVertexNormals();
      addTo(surface,bKey,tagSurface(paint(mesh,surfPalette[surfId]),surfId));
    };
    if(largePoly){
      for(const [bKey,coords] of triBuckets.entries())emitPlaza(bKey,coords);
    }else emitPlaza(cell(ring[0][0],ring[0][1],250),singleCoords);
    flat.dispose();geo.dispose();
  }

  // Verified circular campus plaza rings (eliminates grass moats around fountains & gravesite; Bell Tower uses bellApron below)
  const landmarkPlazaCenters=[
    [1.1,-4.7,16,5],      // Engineering Fountain Plaza (architectural unit pavers)
    [-172.8,397.5,14,3],  // Founders Park / Loeb Fountain Plaza (red clay brick)
    [-65.3,367.5,7,3],    // John Purdue Gravesite Plaza (red clay brick)
    [-76.3,367.5,7,3],    // John Purdue Memorial Fountain Plaza (red clay brick)
    [-960.6,339.6,5,5],   // Earhart Courtyard Circle
  ];
  const filledLandmarkPlazas=new Set();

  // Pre-pass: cycleway segment spatial index, mid-segment crossing detector, and 1.5m-snapped deg>=3 junction graph
  const preCycleSegs=[];
  const preCycleGrid=new Map();
  const cycleCrossSplits=new Map(); // `${ri}:${j}` -> array of {t, x, z}
  const cycleJuncGrid=new Map();
  const cycleJunctions=[];
  {
    const rawNodeGrid=new Map();
    const rawNodes=[];
    const clusterEndpoint=(x,z,halfW,surf)=>{
      const gx=Math.round(x/1.5), gz=Math.round(z/1.5);
      let best=null, bestD=1.5;
      for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
        const list=rawNodeGrid.get((gx+ox)+','+(gz+oz));
        if(!list)continue;
        for(const nd of list){
          const d=Math.hypot(x-nd.sumX/nd.count,z-nd.sumZ/nd.count);
          if(d<=bestD){bestD=d;best=nd;}
        }
      }
      if(best){
        best.sumX+=x;best.sumZ+=z;best.count++;
        if(halfW>best.maxHalfW)best.maxHalfW=halfW;
        if(surf!==3)best.allSurf3=false;
      }else{
        const nd={sumX:x,sumZ:z,count:1,maxHalfW:halfW,allSurf3:surf===3};
        rawNodes.push(nd);
        addTo(rawNodeGrid,gx+','+gz,nd);
      }
    };
    for(let ri=0;ri<roads.length;ri++){
      const [type,name,width,pts]=roads[ri];
      if(type!=='cycleway'||/tunnel/i.test(name)||isDemolishedEverWay(type,pts)||isSuppressedEastBridgeWay(type,name,pts)||pts.length<2)continue;
      const hw=width*.5;
      for(let j=1;j<pts.length;j++){
        const [ax,az]=pts[j-1],[bx,bz]=pts[j];
        const len=Math.hypot(bx-ax,bz-az);
        if(len<.05)continue;
        const mx=(ax+bx)*.5, mz=(az+bz)*.5;
        if(isPmuGrantIslandCycleway(mx,mz))continue;
        const {surf}=classifySegment(type,name,mx,mz);
        const seg={ax,az,bx,bz,tx:(bx-ax)/len,tz:(bz-az)/len,len,halfW:hw,surf,ri,j,
          minX:Math.min(ax,bx),maxX:Math.max(ax,bx),minZ:Math.min(az,bz),maxZ:Math.max(az,bz)};
        preCycleSegs.push(seg);
        const x0=Math.floor(seg.minX/16),x1=Math.floor(seg.maxX/16),z0=Math.floor(seg.minZ/16),z1=Math.floor(seg.maxZ/16);
        for(let gx=x0;gx<=x1;gx++)for(let gz=z0;gz<=z1;gz++)addTo(preCycleGrid,gx+','+gz,seg);
        clusterEndpoint(ax,az,hw,surf);
        clusterEndpoint(bx,bz,hw,surf);
      }
    }
    // Detect mid-segment cycleway crossings (adds deg>=4 junction and splits both crossing segments cleanly)
    const checkedPairs=new Set();
    for(const list of preCycleGrid.values()){
      for(let a=0;a<list.length;a++){
        const s1=list[a];
        for(let b=a+1;b<list.length;b++){
          const s2=list[b];
          if(s1.ri===s2.ri&&Math.abs(s1.j-s2.j)<=1)continue;
          const pKey=s1.ri<s2.ri||s1.ri===s2.ri&&s1.j<s2.j?`${s1.ri}:${s1.j}|${s2.ri}:${s2.j}`:`${s2.ri}:${s2.j}|${s1.ri}:${s1.j}`;
          if(checkedPairs.has(pKey))continue;
          checkedPairs.add(pKey);
          if(s1.maxX<s2.minX||s2.maxX<s1.minX||s1.maxZ<s2.minZ||s2.maxZ<s1.minZ)continue;
          const d1x=s1.bx-s1.ax,d1z=s1.bz-s1.az,d2x=s2.bx-s2.ax,d2z=s2.bz-s2.az;
          const den=d1x*d2z-d1z*d2x;
          if(Math.abs(den)<1e-4)continue;
          const rx=s2.ax-s1.ax,rz=s2.az-s1.az;
          const t=(rx*d2z-rz*d2x)/den, u=(rx*d1z-rz*d1x)/den;
          if(t<=.02||t>=.98||u<=.02||u>=.98)continue;
          const ix=s1.ax+d1x*t, iz=s1.az+d1z*t;
          if(Math.hypot(ix-s1.ax,iz-s1.az)<=1.2||Math.hypot(ix-s1.bx,iz-s1.bz)<=1.2)continue;
          if(Math.hypot(ix-s2.ax,iz-s2.az)<=1.2||Math.hypot(ix-s2.bx,iz-s2.bz)<=1.2)continue;
          addTo(cycleCrossSplits,`${s1.ri}:${s1.j}`,{t,x:ix,z:iz});
          addTo(cycleCrossSplits,`${s2.ri}:${s2.j}`,{t:u,x:ix,z:iz});
          const nd={sumX:ix*4,sumZ:iz*4,count:4,maxHalfW:Math.max(s1.halfW,s2.halfW),allSurf3:s1.surf===3&&s2.surf===3};
          rawNodes.push(nd);
        }
      }
    }
    for(const nd of rawNodes){
      if(nd.count<3)continue;
      const x=nd.sumX/nd.count, z=nd.sumZ/nd.count;
      const junc={x,z,maxHalfW:nd.maxHalfW,surf:nd.allSurf3?3:4};
      cycleJunctions.push(junc);
      const gx=Math.floor(x/4), gz=Math.floor(z/4);
      for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++)addTo(cycleJuncGrid,(gx+ox)+','+(gz+oz),junc);
    }
    // Emit ONE clean unstriped octagonal/12-gon junction pad per deg>=3 cycleway junction (+1.5mm above 0.292 arms)
    const PAD_SIDES=12, PAD_YOFF=.2935;
    for(const junc of cycleJunctions){
      if(buildingAt(junc.x,junc.z,ground(junc.x,junc.z)+1.5))continue;
      const padR=junc.maxHalfW*1.42+.30;
      const col=surfPalette[junc.surf];
      const coords=[], tint=[], surfs=[], puvs=[];
      const cy=roadGround(junc.x,junc.z)+PAD_YOFF;
      const ringPts=[];
      for(let k=0;k<PAD_SIDES;k++){
        const ang=k*(Math.PI*2/PAD_SIDES);
        const px=junc.x+Math.cos(ang)*padR, pz=junc.z+Math.sin(ang)*padR;
        ringPts.push([px,roadGround(px,pz)+PAD_YOFF,pz]);
      }
      const pushPadV=(px,py,pz)=>{
        coords.push(px,py,pz);
        tint.push(col.r,col.g,col.b);
        surfs.push(junc.surf);
        puvs.push(0,0,0);
      };
      for(let k=0;k<PAD_SIDES;k++){
        const p0=ringPts[k], p1=ringPts[(k+1)%PAD_SIDES];
        // Upward +Y winding: (C, P_{k+1}, P_k)
        pushPadV(junc.x,cy,junc.z);pushPadV(p1[0],p1[1],p1[2]);pushPadV(p0[0],p0[1],p0[2]);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
      g.setAttribute('aSurface',new T.Float32BufferAttribute(surfs,1));
      g.setAttribute('aPathUV',new T.Float32BufferAttribute(puvs,3));
      g.computeVertexNormals();
      addTo(surface,cell(junc.x,junc.z,250),g);
    }
  }
  function findCycleJunc(x,z){
    const list=cycleJuncGrid.get(Math.floor(x/4)+','+Math.floor(z/4));
    if(!list)return null;
    let best=null, bestD=1.55;
    for(let i=0;i<list.length;i++){
      const d=Math.hypot(x-list[i].x,z-list[i].z);
      if(d<=bestD){bestD=d;best=list[i];}
    }
    return best;
  }
  function distPtSeg(x,z,s){
    const dx=s.bx-s.ax, dz=s.bz-s.az, l2=dx*dx+dz*dz||1;
    const t=T.MathUtils.clamp(((x-s.ax)*dx+(z-s.az)*dz)/l2,0,1);
    return Math.hypot(x-(s.ax+dx*t),z-(s.az+dz*t));
  }
  function isDuplicateCycleFootway(ax,az,bx,bz){
    const len=Math.hypot(bx-ax,bz-az);
    if(len<.05)return false;
    const fx=(bx-ax)/len, fz=(bz-az)/len, mx=(ax+bx)*.5, mz=(az+bz)*.5;
    const cx=Math.floor(mx/16), cz=Math.floor(mz/16);
    for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
      const list=preCycleGrid.get((cx+ox)+','+(cz+oz));
      if(!list)continue;
      for(let i=0;i<list.length;i++){
        const c=list[i];
        if(Math.abs(fx*c.tx+fz*c.tz)<=.80)continue;
        if(distPtSeg(mx,mz,c)<=.6&&distPtSeg(ax,az,c)<=.6&&distPtSeg(bx,bz,c)<=.6)return true;
      }
    }
    return false;
  }

  for(let ri=0;ri<roads.length;ri++){
    let [type,name,rawWidth,points]=roads[ri];
    // Skip elevated indoor skybridge corridors (Honors & Rawls-Daniels), underground MSEE tunnel, demolished EVER stubs,
    // and the stray dirt path crossing concrete Chauncey Plaza (509..536, 514..520)
    if(type==='corridor'||/tunnel/i.test(name)||isDemolishedEverWay(type,points)||isSuppressedEastBridgeWay(type,name,points)||isTylerTrentStairWay(type,points)||isRossAdeConcourseWay(type,points))continue;
    if(type==='path'&&points.length>=2&&points[0][0]>505&&points[0][0]<540&&points[0][1]>512&&points[0][1]<522)continue;
    // Trim South Street's raw west dead-end stub (535.4 -> 540.4) so it meets the AM:PM parking curb / alley cleanly instead of poking into Chauncey Plaza
    if(name==='South Street'&&points.length>=2&&points[0][0]<538&&points[0][0]>533&&points[0][1]>515&&points[0][1]<521){
      points=[[540.4,518.0],...points.slice(1)];
    }
    if(points.length<2)continue;
    const narrow=walkTypes.has(type);
    const closed=points.length>=4&&Math.hypot(points[0][0]-points[points.length-1][0],points[0][1]-points[points.length-1][1])<.8;

    // Fill closed pedestrian area polygons solidly instead of hollow 5m perimeter rings
    if(type==='pedestrian'&&closed){
      let sx=0,sz=0;
      for(const [px,pz] of points){sx+=px;sz+=pz;}
      const cx=sx/points.length, cz=sz/points.length;
      const {surf}=classifySegment(type,name,cx,cz);
      addFilledPlaza(points,surf,.281,10);
      for(let j=1;j<points.length;j++){
        const [ax,az]=points[j-1],[bx,bz]=points[j],len=Math.hypot(bx-ax,bz-az);
        if(len<.05)continue;
        for(let k=0;k<=len;k+=14)addTo(walkSegments,cell(ax+(bx-ax)*k/len,az+(bz-az)*k/len,16),[ax,az,bx,bz,Math.max(rawWidth,6)]);
      }
      continue;
    }

    // Fill verified circular monument/fountain footway plaza loops to eliminate interior grass moats (once per landmark)
    if(type==='footway'&&closed){
      let sx=0,sz=0;
      for(const [px,pz] of points){sx+=px;sz+=pz;}
      const cx=sx/points.length, cz=sz/points.length;
      const matchIdx=landmarkPlazaCenters.findIndex(([lx,lz,rad])=>Math.hypot(cx-lx,cz-lz)<rad);
      if(matchIdx>=0&&!filledLandmarkPlazas.has(matchIdx)){
        filledLandmarkPlazas.add(matchIdx);
        const match=landmarkPlazaCenters[matchIdx];
        addFilledPlaza(points,match[3],match[0]===1.1?.283:.281,10);
      }
    }

    // Match real Purdue promenade & heavy-traffic urban sidewalk widths
    let width=rawWidth;
    const midPt=points[points.length>>1];
    if(type==='pedestrian'){
      if(/3rd street/i.test(name))width=Math.max(width,5.6);
      else if(midPt[0]>-20&&midPt[0]<28&&midPt[1]>50&&midPt[1]<305)width=Math.max(width,8.4);
    }else if(type==='footway'&&!closed&&name!=='Stadium Mall'){
      const spanEst=Math.hypot(points[points.length-1][0]-points[0][0],points[points.length-1][1]-points[0][1]);
      if(spanEst>=4){
        if(midPt[0]>280&&midPt[0]<595&&midPt[1]>355&&midPt[1]<565)width=Math.max(width,3.6);
        else if(midPt[0]>270&&midPt[0]<315&&midPt[1]>-260&&midPt[1]<760)width=Math.max(width,3.3);
        else if((midPt[0]>-10&&midPt[0]<280&&midPt[1]>455&&midPt[1]<535)||(midPt[0]>-690&&midPt[0]<-150&&midPt[1]>85&&midPt[1]<185)||(midPt[0]>-60&&midPt[0]<190&&midPt[1]>-135&&midPt[1]<140))width=Math.max(width,3.1);
      }
    }

    // Expand cycleway mid-segment crossing splits if any exist on this polyline
    let segPts=points;
    if(type==='cycleway'){
      let hasSplits=false;
      for(let j=1;j<points.length;j++){if(cycleCrossSplits.has(`${ri}:${j}`)){hasSplits=true;break;}}
      if(hasSplits){
        segPts=[points[0]];
        for(let j=1;j<points.length;j++){
          const sp=cycleCrossSplits.get(`${ri}:${j}`);
          if(sp){
            sp.sort((u,v)=>u.t-v.t);
            for(const pt of sp)segPts.push([pt.x,pt.z]);
          }
          segPts.push(points[j]);
        }
      }
    }

    const halfW=width*.5;
    const isWide=width>6.5;
    const segs=[];
    let alongAcc=0;
    for(let j=1;j<segPts.length;j++){
      const [ax,az]=segPts[j-1], [bx,bz]=segPts[j];
      const rawLen=Math.hypot(bx-ax,bz-az);
      if(rawLen<.05)continue;
      const dx=bx-ax, dz=bz-az;
      const segTarget=narrow?walkSegments:streetSegments;
      for(let k=0;k<=rawLen;k+=14){
        const segKey=cell(ax+dx*k/rawLen,az+dz*k/rawLen,16);
        addTo(segTarget,segKey,[ax,az,bx,bz,width]);
        if(type==='cycleway')addTo(cycleSegments,segKey,[ax,az,bx,bz,width]);
      }
      const tx=dx/rawLen, tz=dz/rawLen, nx=tz, nz=-tx;
      const mx=(ax+bx)*.5, mz=(az+bz)*.5;
      const inGumballAlley=mx>440.0&&mx<444.2&&mz>461.5&&mz<502.5;
      const skipVis=(narrow&&(inGumballAlley||isUnionTerraceSurface(mx,mz)||isHicksPitSurface(mx,mz)||isWlplPitSurface(mx,mz)||isForneyPitSurface(mx,mz)||isKrachStairOrRampSurface(type,mx,mz)||isStewartPmuCourtyardSurface(type,mx,mz)||isPmuEntranceSurface(type,mx,mz)))||
        (type==='cycleway'&&isPmuGrantIslandCycleway(mx,mz))||
        (type==='footway'&&isDuplicateCycleFootway(ax,az,bx,bz))||
        isSuppressedEastBridgeSegment(type,name,ax,az,bx,bz);
      const {surf,yOff}=classifySegment(type,name,mx,mz);
      const j0=type==='cycleway'?findCycleJunc(ax,az):null;
      const j1=type==='cycleway'?findCycleJunc(bx,bz):null;
      const trim0=j0?Math.min(rawLen*.42,j0.maxHalfW+.25):0;
      const trim1=j1?Math.min(rawLen*.42,j1.maxHalfW+.25):0;
      const isShortConn=narrow&&segPts.length===2&&rawLen<2.5;
      segs.push({ax,az,bx,bz,rawLen,tx,tz,nx,nz,mx,mz,along:alongAcc,skipVis,surf,yOff,roadColor:surfPalette[surf],
        j0,j1,trim0,trim1,e0:0,e1:0,isShortConn,startL:null,startR:null,endL:null,endR:null,bevel:null});
      alongAcc+=rawLen;
    }
    if(!segs.length)continue;
    for(let sIdx=0;sIdx<segs.length;sIdx++){
      const s=segs[sIdx];
      if(narrow&&!closed&&!s.isShortConn){
        if(sIdx===0&&!s.j0)s.e0=Math.min(.55,halfW*.35);
        if(sIdx===segs.length-1&&!s.j1)s.e1=Math.min(.55,halfW*.35);
      }
      const sax=s.ax+s.tx*(s.trim0-s.e0), saz=s.az+s.tz*(s.trim0-s.e0);
      const sbx=s.bx-s.tx*(s.trim1-s.e1), sbz=s.bz-s.tz*(s.trim1-s.e1);
      s.sax=sax;s.saz=saz;s.sbx=sbx;s.sbz=sbz;
      s.effLen=Math.max(.02,s.rawLen-s.trim0-s.trim1+s.e0+s.e1);
      const ox=s.nx*halfW, oz=s.nz*halfW;
      s.startL=[sax-ox,saz-oz];s.startR=[sax+ox,saz+oz];
      s.endL=[sbx-ox,sbz-oz];s.endR=[sbx+ox,sbz+oz];
    }
    // Continuous mitered joins between consecutive segments (clamped at miterLimit=1.6; clean bevel caps on sharp turns)
    const joinCount=closed?segs.length:segs.length-1;
    for(let sIdx=0;sIdx<joinCount;sIdx++){
      const s0=segs[sIdx], s1=segs[(sIdx+1)%segs.length];
      if(s0.skipVis||s1.skipVis||s0.trim1>0||s1.trim0>0||s0.e1>0||s1.e0>0)continue;
      if(Math.hypot(s0.bx-s1.ax,s0.bz-s1.az)>.05)continue;
      const dot=s0.tx*s1.tx+s0.tz*s1.tz;
      const cross=s0.tx*s1.tz-s0.tz*s1.tx;
      if(Math.abs(cross)<.002&&dot>.99)continue;
      if(dot<=-.85)continue;
      const vx=s0.bx, vz=s0.bz;
      const inv=1/(1+dot);
      const mx=(s0.nx+s1.nx)*inv, mz=(s0.nz+s1.nz)*inv;
      const miterScale=Math.hypot(mx,mz);
      const shift0=Math.abs((mx*s0.tx+mz*s0.tz)*halfW);
      const shift1=Math.abs((mx*s1.tx+mz*s1.tz)*halfW);
      const maxShift=Math.min(s0.effLen,s1.effLen)*.40;
      if(miterScale<=1.6&&shift0<=maxShift&&shift1<=maxShift){
        const vL=[vx-mx*halfW,vz-mz*halfW];
        const vR=[vx+mx*halfW,vz+mz*halfW];
        s0.endL=vL;s0.endR=vR;
        s1.startL=vL;s1.startR=vR;
      }else{
        const outerSign=cross>0?1:-1;
        const clampS=Math.min(1,1.6/(miterScale||1),maxShift/Math.max(shift0,shift1,1e-6));
        const vIn=[vx-outerSign*mx*clampS*halfW,vz-outerSign*mz*clampS*halfW];
        const o0=[vx+outerSign*s0.nx*halfW,vz+outerSign*s0.nz*halfW];
        const o1=[vx+outerSign*s1.nx*halfW,vz+outerSign*s1.nz*halfW];
        if(outerSign>0){s0.endL=vIn;s1.startL=vIn;}
        else{s0.endR=vIn;s1.startR=vIn;}
        let oMid=null;
        if(dot<.75){
          let bxM=s0.nx+s1.nx, bzM=s0.nz+s1.nz;
          const bl=Math.hypot(bxM,bzM)||1;
          oMid=[vx+outerSign*(bxM/bl)*halfW,vz+outerSign*(bzM/bl)*halfW];
        }
        s0.bevel={vx,vz,pivot:vIn,o0,o1,oMid};
      }
    }
    for(let sIdx=0;sIdx<segs.length;sIdx++){
      const s=segs[sIdx];
      if(s.skipVis)continue;
      const nearPmuDrive=Math.max(s.ax,s.bx)>=272&&Math.min(s.ax,s.bx)<=286&&Math.max(s.az,s.bz)>=374&&Math.min(s.az,s.bz)<=445;
      const n=Math.max(1,Math.ceil(s.effLen/(nearPmuDrive?2:5)));
      const uvHalfW=s.isShortConn?0:halfW;
      const coords=[], tint=[], surfs=[], puvs=[];
      const {surf,yOff,roadColor}=s;
      const push=(x,z,c,uAlong,uCross,hw=uvHalfW)=>{
        coords.push(x,roadGround(x,z)+yOff,z);
        tint.push(c.r,c.g,c.b);
        surfs.push(surf);
        puvs.push(uAlong,uCross,hw);
      };
      const pushUpTri=(pA,pB,pC,hw=0)=>{
        // Ensure strictly +Y normal: ((B-A) x (C-A)).y = (Bz-Az)*(Cx-Ax) - (Bx-Ax)*(Cz-Az) > 0
        const cr=(pB[1]-pA[1])*(pC[0]-pA[0])-(pB[0]-pA[0])*(pC[1]-pA[1]);
        if(cr>=0){push(pA[0],pA[1],roadColor,0,0,hw);push(pB[0],pB[1],roadColor,0,0,hw);push(pC[0],pC[1],roadColor,0,0,hw);}
        else{push(pA[0],pA[1],roadColor,0,0,hw);push(pC[0],pC[1],roadColor,0,0,hw);push(pB[0],pB[1],roadColor,0,0,hw);}
      };
      const pushUpTriUV=(ax,az,aA,aC,bx,bz,bA,bC,cx,cz,cA,cC,hw=uvHalfW)=>{
        const cr=(bz-az)*(cx-ax)-(bx-ax)*(cz-az);
        if(cr>=0){push(ax,az,roadColor,aA,aC,hw);push(bx,bz,roadColor,bA,bC,hw);push(cx,cz,roadColor,cA,cC,hw);}
        else{push(ax,az,roadColor,aA,aC,hw);push(cx,cz,roadColor,cA,cC,hw);push(bx,bz,roadColor,bA,bC,hw);}
      };
      for(let i=0;i<n;i++){
        const f0=i/n, f1=(i+1)/n;
        const l0x=s.startL[0]+(s.endL[0]-s.startL[0])*f0, l0z=s.startL[1]+(s.endL[1]-s.startL[1])*f0;
        const r0x=s.startR[0]+(s.endR[0]-s.startR[0])*f0, r0z=s.startR[1]+(s.endR[1]-s.startR[1])*f0;
        const l1x=s.startL[0]+(s.endL[0]-s.startL[0])*f1, l1z=s.startL[1]+(s.endL[1]-s.startL[1])*f1;
        const r1x=s.startR[0]+(s.endR[0]-s.startR[0])*f1, r1z=s.startR[1]+(s.endR[1]-s.startR[1])*f1;
        const c0x=(l0x+r0x)*.5, c0z=(l0z+r0z)*.5;
        const c1x=(l1x+r1x)*.5, c1z=(l1z+r1z)*.5;
        const qmx=(c0x+c1x)*.5, qmz=(c0z+c1z)*.5;
        if(buildingAt(qmx,qmz,ground(qmx,qmz)+1.5))continue;
        const a0=s.along+s.trim0-s.e0+s.effLen*f0, a1=s.along+s.trim0-s.e0+s.effLen*f1;
        if(isWide){
          // Wide roads (>6.5m): 2 quads across width with center seam sampled at roadGround so convex terrain ridges never poke through
          pushUpTriUV(l0x,l0z,a0,-1,c1x,c1z,a1,0,c0x,c0z,a0,0);
          pushUpTriUV(l0x,l0z,a0,-1,l1x,l1z,a1,-1,c1x,c1z,a1,0);
          pushUpTriUV(c0x,c0z,a0,0,r1x,r1z,a1,1,r0x,r0z,a0,1);
          pushUpTriUV(c0x,c0z,a0,0,c1x,c1z,a1,0,r1x,r1z,a1,1);
        }else{
          // Upward +Y winding: (L0, R1, R0) & (L0, L1, R1)
          pushUpTriUV(l0x,l0z,a0,-1,r1x,r1z,a1,1,r0x,r0z,a0,1);
          pushUpTriUV(l0x,l0z,a0,-1,l1x,l1z,a1,-1,r1x,r1z,a1,1);
        }
      }
      if(s.bevel&&!buildingAt(s.bevel.vx,s.bevel.vz,ground(s.bevel.vx,s.bevel.vz)+1.5)){
        const {pivot,o0,o1,oMid}=s.bevel;
        if(oMid){
          pushUpTri(pivot,o0,oMid,0);
          pushUpTri(pivot,oMid,o1,0);
        }else{
          pushUpTri(pivot,o0,o1,0);
        }
      }
      if(!coords.length)continue;
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
      g.setAttribute('aSurface',new T.Float32BufferAttribute(surfs,1));
      g.setAttribute('aPathUV',new T.Float32BufferAttribute(puvs,3));
      g.computeVertexNormals();
      addTo(surface,cell(s.ax,s.az,250),g);
    }
  }

  // Iconic Purdue campus plaza aprons missing from OSM polygon data:
  // 1. Purdue Bell Tower expanded octagonal red-brick plaza apron (radius 8.8m)
  const bellApron=[];
  for(let i=0;i<16;i++){const a=i*Math.PI/8;bellApron.push([-22.7+Math.cos(a)*8.8,146.0+Math.sin(a)*8.8]);}
  addFilledPlaza(bellApron,3,.281,12);
  // 2. WALC West Entry architectural unit-paver plaza apron linking Centennial Mall spine to WALC doors
  addFilledPlaza([[1.5,112],[20.5,112],[20.5,158],[1.5,158]],5,.281,14);
  // 2b. Lion Head Fountain square architectural unit-paver plaza (SE of Stanley Coulter Hall / Centennial Mall)
  addFilledPlaza([[-18.4,267.0],[-3.1,267.0],[-3.1,281.1],[-18.4,281.1]],5,.281,10);
  // 3. Gateway to the Future Arch / Stadium Mall grand paved entry plaza (aligned along Stadium Mall heading)
  {
    const gx=-237.2, gz=-294.2, ux=.640, uz=.768, vx=-.768, vz=.640, hl=8.2, hw=6.6;
    addFilledPlaza([
      [gx-ux*hl-vx*hw,gz-uz*hl-vz*hw],[gx+ux*hl-vx*hw,gz+uz*hl-vz*hw],
      [gx+ux*hl+vx*hw,gz+uz*hl+vz*hw],[gx-ux*hl+vx*hw,gz-uz*hl+vz*hw],
    ],5,.281,12);
  }
  // 3b. Stadium Mall's 4 red-clay brick paver cross-intersections (Arch-south, Armstrong, Mid-Mall, Forney)
  {
    const ux=.638, uz=.770, vx=-.770, vz=.638, hl=2.8, hw=10.4;
    for(const [cx,cz] of [[-202.9,-253.3],[-158.2,-198.9],[-117.1,-148.8],[-73.0,-95.4]]){
      addFilledPlaza([
        [cx-ux*hl-vx*hw,cz-uz*hl-vz*hw],[cx+ux*hl-vx*hw,cz+uz*hl-vz*hw],
        [cx+ux*hl+vx*hw,cz+uz*hl+vz*hw],[cx-ux*hl+vx*hw,cz-uz*hl+vz*hw],
      ],3,.288,7);
    }
  }
  // 4. Hovde Hall <-> Elliott Hall of Music wall-to-wall paved pedestrian breezeway & courtyard plaza
  {
    const hx=-54.30, hz=40.05, c=Math.cos(-.8701), s=Math.sin(-.8701);
    const toW=(u,v)=>[hx+u*c+v*s,hz-u*s+v*c];
    addFilledPlaza([
      toW(-35.2,9.8),toW(34.5,9.8),toW(34.5,24.2),toW(24.5,24.2),
      toW(16.0,22.4),toW(-16.0,21.8),toW(-26.5,23.6),toW(-35.2,23.6),
    ],5,.281,12);
  }
  // 4b. Renovated 2025 Stewart Center <-> Purdue Memorial Union wide architectural concrete courtyard apron
  //     (wall-to-wall between Stewart's raised NE/SE lawns + East steps/ADA ramp and PMU's west entrances;
  //      stops cleanly at z=445.0 north of PMU West Sunken Terrace and meets the south walk at z=449.2)
  addFilledPlaza([
    [163.2,341.0],[178.4,341.0],[178.4,378.5],[177.2,378.5],[177.2,390.0],[179.0,390.0],
    [179.0,445.0],[172.1,445.0],[172.1,449.2],[164.4,449.2],[164.4,421.1],
    [159.1,421.1],[159.1,394.4],[163.2,394.4],
  ],2,.281,14);
  // 5. Chauncey Village, Target, Northwestern Ave & Grant St wall-to-curb concrete urban sidewalk aprons
  //    (eliminating green grass triangles between storefronts, sidewalks, cycle tracks & curbs; y=0.281 sits cleanly below footways/cycleways/streets)
  for(const poly of [
    [[442,500],[483,500],[483,460],[490,460],[490,510],[483,520],[442,512]], // Target / Muinzer & Brothers State+NW Ave corner
    [[481,368],[490,368],[490,460],[481,460]], // Northwestern Ave west (Potbelly -> Henni's -> Einstein -> Granite)
    [[495,366],[505,366],[505,506],[495,506]], // Northwestern Ave east (Greyhouse -> Rolling Bowl -> Panda -> Library)
    [[494,466],[539,466],[539,542],[536,542],[494,522]], // Chauncey Plaza (Greyhouse / Vienna / Chase west-north apron)
    [[538,466],[574,466],[574,510.2],[538,510.2]], // Chauncey Hill Mall & AM:PM north sidewalk (stops at South St angled parking curb)
    [[564.8,510.0],[574.5,510.0],[574.5,515.4],[564.8,515.4]], // AM:PM east corner sidewalk bulb-out (South St & Chauncey Ave)
    [[545.2,521.0],[574.5,521.0],[574.5,525.0],[545.2,525.0]], // South St south sidewalk separating roadway from Chase/Chipotle parking lot
    [[444,515],[482,520],[510,536],[505,546],[444,526]], // Target/Rise/Jimmy John's south State St apron
    [[392,514],[443,515],[443,525],[392,525]], // Harry's / Pierce & State south apron
    [[393,499],[443,500],[443,510],[393,510]], // Mad Mushroom / Pierce & State north apron
    [[295,462],[303,462],[303,498],[387,498],[387,509],[295,509]], // University Book Store NE Grant & State apron
    [[295,513],[386,513],[386,523],[303,523],[303,565],[295,565]], // Rawls Hall SE Grant & State apron
    [[255,513],[288,513],[288,548],[255,548]], // Krannert SW Grant & State apron
    [[297,310],[304,310],[304,505],[297,505]], // Grant St east sidewalk closing Grant St Parking Garage gap (z=430..457)
    [[284,538],[290,538],[290,670],[284,670]], // South Grant St west sidewalk closing Krannert/Young breaks
  ]){
    addFilledPlaza(poly,2,.281,14);
  }
  const surfaceMaterial=groundDetail(materials,T.DoubleSide,snowCover,groundFX,evening);
  batches(scene,surface,surfaceMaterial,false,surfaceChunks,250);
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
    .filter(([x,z])=>Math.hypot(x+10,z-22)>7&&Math.hypot(x-585.9,z-779.8)>1.5&&Math.hypot(x-519.9,z-503.1)>2.0&&Math.hypot(x-620.5,z-623.1)>1.5&&Math.hypot(x-610.9,z-616.3)>1.5&&Math.hypot(x+155.1,z+195.1)>2&&Math.hypot(x+190.4,z+276.8)>2.5&&Math.hypot(x+195.9,z+268.3)>2.5&&Math.hypot(x+764,z-761.5)>18&&Math.hypot(x-67.8,z-717.6)>2.5&&!isWinifredParkerPrunedTree(x,z)&&!isStewartPmuHardscape(x,z)&&!isKrachStructureTreeExclusion(x,z)&&!isWlplTreeExclusion(x,z)&&!isNorthChaunceyTreeExclusion(x,z)&&!isHicksPitTreeExclusion(x,z)&&!buildingAt(x,z)&&!nearPath(streetSegments,x,z,0)&&!nearPath(cycleSegments,x,z,0))
    .map(([x,z])=>{
      if(Math.hypot(x-401.9,z-505.4)<1.5)return [399.8,505.9];
      if(Math.hypot(x+20.9,z-159.3)<1.2)return [-30.2,155.8];
      if(Math.hypot(x+12.2,z-153.3)<1.2)return [-8.6,153.5];
      return [x,z];
    });
  const treeCells=new Map();
  function indexTree(x,z){
    const key=Math.floor(x/12)+','+Math.floor(z/12);
    if(!treeCells.has(key))treeCells.set(key,[]);
    treeCells.get(key).push([x,z]);
  }
  for(const [x,z] of treePoints)indexTree(x,z);
  function hasTreeWithin(x,z,minDist){
    const cx=Math.floor(x/12), cz=Math.floor(z/12);
    for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
      const list=treeCells.get((cx+ox)+','+(cz+oz));
      if(!list)continue;
      for(const [tx,tz] of list)if(Math.hypot(tx-x,tz-z)<minDist)return true;
    }
    return false;
  }
  const excludedAreas=new Map();
  const addExcludedRing=ring=>{
    const xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]);
    const box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
    for(let gx=Math.floor(box[0]/80);gx<=Math.floor(box[2]/80);gx++)
      for(let gz=Math.floor(box[1]/80);gz<=Math.floor(box[3]/80);gz++){
        const key=gx+','+gz;
        if(!excludedAreas.has(key))excludedAreas.set(key,[]);
        excludedAreas.get(key).push({box,ring});
      }
  };
  for(const [type,ring] of areas){
    if(type!=='parking'&&type!=='pitch'&&type!=='water')continue;
    addExcludedRing(ring);
  }
  for(const ring of golfExcludedRings)addExcludedRing(ring);
  function inExcludedArea(x,z){
    const list=excludedAreas.get(Math.floor(x/80)+','+Math.floor(z/80));
    if(!list)return false;
    for(const a of list){
      if(x<a.box[0]||x>a.box[2]||z<a.box[1]||z>a.box[3])continue;
      if(inRing(x,z,a.ring))return true;
    }
    return false;
  }
  function nearBuilding(x,z,pad=2.2){
    return !!(buildingAt(x,z)||buildingAt(x+pad,z)||buildingAt(x-pad,z)||buildingAt(x,z+pad)||buildingAt(x,z-pad));
  }
  function inSpecialTreeExclusion(x,z){
    if(x<bounds[0]+8||x>bounds[2]-8||z<bounds[1]+8||z>bounds[3]-8)return true;
    if(x>2&&x<24&&z>108&&z<160)return true; // WALC west entry hardscape plaza
    if(Math.hypot(x+22.7,z-146)<15.0||Math.hypot(x-3,z-174)<7.5)return true; // Bell Tower plaza & camera
    if(Math.hypot(x+64.6,z-117.8)<7.5)return true; // Hail Purdue Wall plaza & sightline
    {
      const ox=x+54.30, oz=z-40.05, c=.64475, s=-.76439;
      const hu=ox*c-oz*s, hv=ox*s+oz*c;
      if(hu>-36&&hu<35&&hv>9&&hv<24.5)return true; // Hovde-Elliott paved breezeway courtyard
    }
    if(Math.hypot(x+31.15,z-168.85)<14.5)return true; // Sinninger Reflecting Pool ring
    if(Math.hypot(x-.8,z+4.7)<18.5||Math.hypot(x+10,z-22)<9)return true; // Engineering Fountain
    if(Math.hypot(x+173,z-397.1)<13||Math.hypot(x+76.3,z-367.5)<8||Math.hypot(x+65.3,z-367.5)<7)return true; // Loeb & John Purdue fountains
    if(Math.hypot(x+10.75,z-274.40)<6.0)return true; // Lion Head Fountain plaza (SE of Stanley Coulter Hall)
    if(Math.hypot(x+237.2,z+294.2)<11||Math.hypot(x-56.9,z-321.6)<9||Math.hypot(x-162.8,z-310.7)<26.5)return true; // Gateway, Block P, Clapping Circle & curated hammock mounds
    if(x>-198&&x<-163&&z>-291&&z<-260)return true; // Neil Armstrong Hall Kirk Plaza, Statue & Apollo 11 Moon Footprints walk
    if(isCircleKForecourt(x,z))return true; // Circle K Northwestern & Stadium gas station forecourt
    if(isHaasPlazaTreeExclusion(x,z))return true; // Felix Haas Hall east plaza, Memorial Steps & banked planter
    if(x>-1236&&x<-1060&&z>-116&&z<34)return true; // Purdue IM Fields open soccer & flag football pitches
    if(Math.hypot(x+274,z+660)<10||Math.hypot(x+268,z+562)<10||Math.hypot(x+933.5,z-351.5)<9)return true; // Athletic & Earhart monuments
    if(Math.hypot(x-404.6,z-499)<8.5)return true; // Mad Mushroom storefront sign clearance
    if(x>-812&&x<-692&&z>-306&&z<-104)return true; // Dave Rankin Track & Field Complex
    if(x>110&&x<275&&z>-875&&z<-740)return true; // WLHS Gordon Straley Track & Field
    if(isSlayterBowlTreeExclusion(x,z))return true; // Slayter Hill amphitheater sledding bowl & stage plaza
    if(x>-661&&x<-561&&z>38&&z<91)return true; // Krach Lawn open central grass (preserve real OSM perimeter trees)
    if(x>172&&x<290&&z>430&&z<472)return true; // PMU Union Terraces & PURDUE topiary hedge
    if(isHicksPitTreeExclusion(x,z))return true; // Hicks Undergraduate Library sunken pit, overlook, guardrails & widened east ramp
    if(isStewartPmuHardscape(x,z))return true; // 2025 Stewart-PMU Courtyard concrete & brick bike lane
    if(x>273&&x<292&&z>372&&z<450)return true; // PMU East driveway, porte-cochere & flush Grant St bike-path island
    if(x>264&&x<284&&z>480&&z<502)return true; // Purdue University Gateway Arch (State & Grant)
    if(x>301&&x<357&&z>250&&z<297)return true; // University Church (320 North St) courtyard & portico
    if(isNwChapterTreeExclusion(x,z))return true; // Kappa Delta (358 NW Ave) & Delta Sigma Phi (341 NW Ave) grounds & sunken patio
    if((x>517&&x<535&&z>497.5&&z<510.8)||(x>595.2&&x<607&&z>507.5&&z<512.2))return true; // Vienna courtyard + front & Noodles outdoor patios
    if(isChaunceyPodiumZone(x,z))return true; // Rise on Chauncey & Hub on Campus retail terraces/colonnade
    if(isNorthChaunceyTreeExclusion(x,z))return true; // North Chauncey aprons, driveways, bare sidewalks & City Hall portal sightline
    if(isWinifredParkerPlazaExclusion(x,z))return true; // Winifred Parker Hall Starbucks & 3rd St Market outdoor seating plaza
    if(x>-355&&x<-312&&z>-375&&z<-320)return true; // Phi Delta Theta grounds
    if(Math.hypot(x-1255.2,z-883.5)<23||Math.hypot(x-1220,z-932.2)<13.5||Math.hypot(x-1290,z-862)<9.5)return true; // Riverside Skating Oval, Tapawingo Fountain Plaza & Picnic Pavilion
    if(x>=1180&&x<=1560&&z>=340&&z<=1255){
      for(let bi=0;bi<ALL_EAST_BRIDGE_SPANS.length;bi++){
        if(projectOntoSpan(ALL_EAST_BRIDGE_SPANS[bi],x,z,5.2))return true; // Clear all 5 Wabash bridges + Myers Overpass railings & sightlines
      }
    }
    if(x>=1188&&x<=1238&&z>=1070&&z<=1096)return true; // Columbia/South St west Y-fork asphalt island
    if(z>=800&&z<=1335&&Math.abs(x-lafayetteRailX(z))<8.5)return true; // Active Lafayette Amtrak/CSX railroad corridor
    if(x>=1432&&x<=1498&&z>=1026&&z<=1096)return true; // Myers Lafayette bridgehead switchback ramps & stairs
    if(x>=1482&&x<=1550&&z>=992&&z<=1066)return true; // Riehle Plaza & Big Four Depot promenade
    if(x>1310&&x<1384&&z>570&&z<638)return true; // Purdue Crew Boathouse launch yard & apron
    if(Math.hypot(x-865,z-404)<8.5)return true; // Sigma Chi front portico sightline
    if(x>830&&x<886&&z>292&&z<324)return true; // Littleton cul-de-sac / north chapter parking loop
    if(Math.hypot(x+764,z-761.5)<18.5||Math.hypot(x+760,z-785.8)<4.5||Math.hypot(x+728.5,z-784.6)<4.5||Math.hypot(x+693.3,z-763.8)<6.5||(x>-798&&x<-777&&z>555&&z<588))return true; // Discovery Park VOSS Sun, planet pads & McGinley plaza
    if(x>303&&x<319.4&&z>31.8&&z<46.2)return true; // Delta Tau Delta purple/gold basketball court
    if(Math.hypot(x-WATER_TOWER_POS.x,z-WATER_TOWER_POS.z)<22)return true; // Purdue Water Tower
    if(Math.hypot(x+11.8,z-706.8)<10.5||Math.hypot(x-67.2,z-714.5)<8.5)return true; // Pao Hall Sylvan medallion & Transformation monolith clearing
    if(x<-1000&&z>1050)return true; // Purdue Airport open approach
    return false;
  }
  function tryPlantTree(x,z,minSpacing=7.0,streetPad=2.1,walkPad=1.55){
    if(inSpecialTreeExclusion(x,z)||hasTreeWithin(x,z,minSpacing))return false;
    if(nearBuilding(x,z,2.1)||inExcludedArea(x,z)||nearPath(streetSegments,x,z,streetPad)||nearPath(walkSegments,x,z,walkPad))return false;
    indexTree(x,z);
    treePoints.push([x,z]);
    return true;
  }
  // 1) Parks, natural woodlands/bluffs, gardens & campus lawns (clamped to world.bounds so outer forests fill accurately)
  for(const [type,ring] of areas){
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    const l=Math.max(bounds[0]+10,Math.min(...xs)), r=Math.min(bounds[2]-10,Math.max(...xs));
    const t=Math.max(bounds[1]+10,Math.min(...zs)), b=Math.min(bounds[3]-10,Math.max(...zs));
    if(r<=l+4||b<=t+4)continue;
    const cx=(l+r)/2, cz=(t+b)/2;
    const nearBellTower=Math.hypot(cx+22.7,cz-146)<115;
    const inCampusLawnZone=cx>-1240&&cx<640&&cz>-840&&cz<1060;
    const isWood=type==='wood'||type==='forest';
    const isPark=type==='park'||type==='garden';
    const isCampusLawn=type==='grass'&&(nearBellTower||inCampusLawnZone);
    if(!isWood&&!isPark&&!isCampusLawn)continue;
    const area=(r-l)*(b-t);
    const isTapawingo=cx>1150&&cx<1410&&cz>720&&cz<1090;
    if(isWood&&r>1050){
      // Deterministic jittered grid fill for east-side Wabash riparian woodlands (avoids sparse AABB waste on narrow curved river forests)
      const step=7.4;
      for(let gx=l+3;gx<r-2;gx+=step){
        for(let gz=t+3;gz<b-2;gz+=step){
          const px=gx+(random()-.5)*5.6, pz=gz+(random()-.5)*5.6;
          if(px>bounds[0]+10&&px<bounds[2]-10&&pz>bounds[1]+10&&pz<bounds[3]-10&&inRing(px,pz,ring)){
            tryPlantTree(px,pz,6.2,2.1,1.55);
          }
        }
      }
      continue;
    }
    const densityDiv=nearBellTower?155:isWood?295:isTapawingo?420:isPark?380:320;
    const cap=nearBellTower?115:isWood?640:isTapawingo?220:isPark?620:90;
    const tries=Math.min(cap,Math.ceil(area/densityDiv));
    const spacing=nearBellTower?8.6:isWood?9.4:isTapawingo?7.8:8.8;
    for(let i=0;i<tries;i++){
      const x=l+random()*(r-l),z=t+random()*(b-t);
      if(inRing(x,z,ring))tryPlantTree(x,z,spacing);
    }
  }
  // 2) Street-View-calibrated boulevard & neighborhood street trees across Purdue & West Lafayette
  for(const [type,name,width,points] of roads){
    if(walkTypes.has(type)||type==='service'||type==='corridor'||!points.length)continue;
    const n=name||'';
    const mid=points[points.length>>1];
    const inNewChauncey=mid[0]>105&&mid[0]<1260&&mid[1]>-1030&&mid[1]<210;
    const inChaunceyVillage=mid[0]>275&&mid[0]<635&&mid[1]>=210&&mid[1]<565;
    const inEastLittleton=mid[0]>=630&&mid[0]<980&&mid[1]>=205&&mid[1]<545;
    const inSouthChauncey=mid[0]>150&&mid[0]<960&&mid[1]>=545&&mid[1]<1180;
    const inNWResidential=mid[0]>-1260&&mid[0]<140&&mid[1]>-1030&&mid[1]<-440;
    let step=0, prob=0, minSp=9.2;
    if(/Mitch Daniels Boulevard|State Street|Northwestern Avenue|Grant Street|University Street|Stadium Avenue|Harrison Street|Martin Jischke Drive|Russell Street|Waldron Street|MacArthur Drive|David Ross Road|Tower Drive|Hilltop Drive|South Street|Chauncey Avenue|Tapawingo Drive|North River Road|Littleton Street|Salisbury Street|Wiggins Street|Fowler Avenue|Columbia Street|North Street|Quincy Street|Howard Avenue/.test(n)){
      if(inChaunceyVillage){ step=20; prob=.72; minSp=10.2; }
      else if(/Littleton Street/.test(n)){ step=16; prob=.80; minSp=8.8; }
      else { step=19; prob=.76; minSp=8.8; }
    }else if(inNewChauncey&&(type==='residential'||type==='tertiary'||type==='unclassified'||type==='secondary')){
      step=15; prob=.84; minSp=8.8;
    }else if(inEastLittleton&&(type==='residential'||type==='tertiary'||type==='unclassified')){
      step=18; prob=.74; minSp=9.2;
    }else if(inSouthChauncey&&(type==='residential'||type==='tertiary'||type==='unclassified')){
      step=21; prob=.68; minSp=10.0;
    }else if(inNWResidential&&(type==='residential'||type==='tertiary'||type==='unclassified')){
      step=18; prob=.76; minSp=9.0;
    }else if(type==='residential'&&mid[0]>900){
      step=22; prob=.66; minSp=9.8;
    }
    if(!step)continue;
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i],len=Math.hypot(bx-ax,bz-az);
      if(len<11)continue;
      const nx=(bz-az)/len, nz=-(bx-ax)/len;
      for(let d=9;d<len-6;d+=step){
        const px=ax+(bx-ax)*d/len, pz=az+(bz-az)*d/len;
        for(const side of [-1,1]){
          if(random()<prob){
            // Try grass tree-lawn between curb & sidewalk first, then outer setback past sidewalk/cycleway
            if(!tryPlantTree(px+nx*(width*.5+1.85)*side,pz+nz*(width*.5+1.85)*side,minSp,1.2,0.95)){
              if(!tryPlantTree(px+nx*(width*.5+3.3)*side,pz+nz*(width*.5+3.3)*side,minSp,1.4,1.15)){
                tryPlantTree(px+nx*(width*.5+5.8)*side,pz+nz*(width*.5+5.8)*side,minSp,1.6,1.3);
              }
            }
          }
        }
      }
    }
  }
  // 3) Mature residential yard canopy (New Chauncey & Hills and Dales dense Midwest urban forest; East Littleton & South Chauncey)
  for(const b of buildings){
    const w=b.box[2]-b.box[0], h=b.box[3]-b.box[1];
    if(w>48||h>48||w<4||h<4)continue;
    const inNewChauncey=b.x>120&&b.x<1240&&b.z>-1025&&b.z<195;
    const inHillsNorth=b.x>-180&&b.x<=120&&b.z>-1025&&b.z<-575;
    const inEastLittleton=b.x>=635&&b.x<=1040&&b.z>=195&&b.z<=545;
    const inSouthChauncey=b.x>180&&b.x<920&&b.z>545&&b.z<1160;
    if(!inNewChauncey&&!inHillsNorth&&!inEastLittleton&&!inSouthChauncey)continue;
    if(!inEastLittleton&&(w>32||h>32))continue;
    if(b.x>275&&b.x<635&&b.z>195&&b.z<545)continue; // keep tight Chauncey Village urban blocks realistic
    const attempts=inSouthChauncey?1:inEastLittleton?2:3;
    const prob=inSouthChauncey?.56:inEastLittleton?.78:.86;
    const minSp=inSouthChauncey?11.2:9.2;
    for(let k=0;k<attempts;k++){
      if(random()>prob)continue;
      const ang=random()*Math.PI*2;
      const rad=Math.max(w,h)*.55+4.4+random()*7.8;
      tryPlantTree(b.x+Math.cos(ang)*rad,b.z+Math.sin(ang)*rad,minSp);
    }
  }
  // 4) Wooded ridges & groves around Slayter Hill, Tower Acres, Littleton/Sigma Chi Wabash bluffs & Tapawingo Park
  for(const [rx,rz,rad,count,minSp] of [
    [-810,-630,95,42,8.8],  // Slayter Hill west/north wooded ridge (amphitheater bowl excluded)
    [-895,-505,85,32,9.2],  // Hilltop Drive / Tower Acres wooded ravine
    [-645,-720,90,34,9.2],  // Tower Acres / David Ross Rd Greek woodlots
    [920,344,46,34,8.2],    // Steep wooded bluff directly east/SE behind Sigma Chi & Phi Kappa Sigma down to River Rd
    [896,426,54,26,8.6],    // Sigma Chi south lawn & historic Littleton hillside bluff overlooking River Rd
    [862,488,44,16,9.4],    // Beta Theta Pi / Devonshire east hillside park-like lawn
    [820,232,46,18,9.2],    // Wiggins St / Fowler Ave wooded embankment above Littleton row
    [1005,32,54,26,8.8],    // Sigma Alpha Epsilon (406 Littleton) wooded bluff overlooking Quincy St & River Rd
    [1308,882,52,26,8.4],   // Tapawingo Park riparian woodland north of Myers Pedestrian Bridge
    [1225,992,48,28,8.2],   // Tapawingo Park south riparian woodland between Myers & Columbia Bridges
  ]){
    for(let i=0;i<count;i++){
      const ang=random()*Math.PI*2, dist=Math.sqrt(random())*rad;
      tryPlantTree(rx+Math.cos(ang)*dist,rz+Math.sin(ang)*dist,minSp);
    }
  }
  // 4b) Curated PMU West Terrace -> Hicks wooded hillside deciduous canopy (Spring 2025 aerial calibrated)
  for(const [tx,tz] of [
    [147.8,470.8], // Showpiece crimson/amber maple above diagonal promenade
    [135.8,478.8], // Spring ornamental redbud/crabapple near SW promenade
    [159.4,463.4], // Shade canopy framing south edge of stepped limestone alcove
    [131.2,456.2], // West hillside deciduous canopy facing Hicks courtyard
    [131.5,470.5], // Lower SW shade tree above Hicks east bridge
    [166.2,477.8], // SE lawn shade tree between diagonal walk & State St
  ]){
    tryPlantTree(tx,tz,4.6,1.8,1.35);
  }
  // 4c) Curated Clapping Circle / Academy Park 6-mound shade tree grove (18 mature deciduous trees arranged in hammock-ready trunk pairs)
  for(const [tx,tz] of CLAPPING_CIRCLE_GROVE_TREES){
    indexTree(tx,tz);
    treePoints.push([tx,tz]);
  }
  // 5) Lush multi-tier Wabash River riparian forest belt (both banks + North & South Ponds) & riverfront trail shade trees
  for(const [type,ring] of areas){
    if(type!=='water'||ring.length<12)continue;
    let maxX=-Infinity;
    for(const p of ring)if(p[0]>maxX)maxX=p[0];
    if(maxX<980)continue; // eastern Wabash River & levee ponds only
    const isMainRiver=ring.length>=40;
    const edgeStep=isMainRiver?7.5:9.5;
    const tiers=isMainRiver
      ?[[4.0,6.5,5.8,0.90],[12.0,11.0,6.6,0.80],[24.0,14.0,7.6,0.62]]
      :[[4.5,5.0,6.8,0.82],[10.5,6.0,7.4,0.60]];
    for(let i=0;i<ring.length;i++){
      const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length];
      const len=Math.hypot(bx-ax,bz-az);
      if(len<5)continue;
      const nx=(bz-az)/len, nz=-(bx-ax)/len;
      for(let d=3;d<len;d+=edgeStep){
        const px=ax+(bx-ax)*d/len, pz=az+(bz-az)*d/len;
        if(px<bounds[0]+14||px>bounds[2]-14||pz<bounds[1]+14||pz>bounds[3]-14)continue;
        // Probe which side is land (outside the water ring)
        const side=inRing(px+nx*5,pz+nz*5,ring)?-1:1;
        for(const [baseOff,randOff,minSp,prob] of tiers){
          if(random()>prob)continue;
          const off=baseOff+random()*randOff;
          const tx=px+nx*off*side, tz=pz+nz*off*side;
          if(tx>bounds[0]+12&&tx<bounds[2]-12&&tz>bounds[1]+12&&tz<bounds[3]-12&&!inRing(tx,tz,ring)){
            tryPlantTree(tx,tz,minSp,2.2,1.6);
          }
        }
      }
    }
  }
  for(const [type,name,,points] of roads){
    if(!name||!/Wabash Heritage Trail|Happy Hollow Tail/.test(name)||points.length<2)continue;
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i],len=Math.hypot(bx-ax,bz-az);
      if(len<10)continue;
      const nx=(bz-az)/len, nz=-(bx-ax)/len;
      for(let d=8;d<len-4;d+=22){
        const px=ax+(bx-ax)*d/len, pz=az+(bz-az)*d/len;
        for(const side of [-1,1]){
          if(random()<.68)tryPlantTree(px+nx*(4.2+random()*4.5)*side,pz+nz*(4.2+random()*4.5)*side,9.4,2.0,1.45);
        }
      }
    }
  }
  // Street-View-verified micro-spots: MSEE/Northwestern skybridge alcoves, Northwestern 121-240 block, Mitch Daniels frontage
  for(const [tx,tz,sp,wp] of [
    [90,-136,8.0,1.0],[99,-124,8.0,1.0],[145,-62,8.0,1.0],[156,-48,8.0,1.0],[164,-34,8.0,1.0], // MSEE skybridge alcoves along Northwestern Ave
    [483.5,442,7.5,0.8],[498.2,434,7.5,0.8],[483.2,414,7.5,0.8],[498.5,396,7.5,0.8],[483.5,376,7.5,0.8],[498.5,368,7.5,0.8],[482.5,342,7.5,0.8],[498.2,336,7.5,0.8],[474,296,8.0,0.85],[494,292,8.0,0.85], // Northwestern Ave 121-240 block parkway strips
    [25,492,9.0,0.9],[54,492.5,9.0,0.9],[84,493,9.0,0.9],[112,493.5,9.0,0.9],[204,496.5,9.0,0.9],[232,497,9.0,0.9],[258,497.5,9.0,0.9], // Mitch Daniels Blvd landscaped north strip west of Grant St
    [542,511,9.0,0.9],[566,511,9.0,0.9],[594.4,510.7,9.0,0.9],[626,511,9.0,0.9],[575,546,9.0,0.9],[590,492,9.0,0.9],[590,462,9.0,0.9], // Chauncey Hill / South St / Chauncey Ave
    [-2.4,82,10.5,0.85],[-2.4,98,10.5,0.85],[-2.4,114,10.5,0.85],[-2.4,130,10.5,0.85],[-2.4,146,10.5,0.85],[-2.4,162,10.5,0.85],[-2.4,178,10.5,0.85],[-2.4,194,10.5,0.85],[-2.4,210,10.5,0.85], // Centennial Mall planter-bed tree spine east of Bell Tower
  ]){
    tryPlantTree(tx,tz,sp,1.15,wp);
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
    const surfDist=tier===0?580:tier===1?720:1020;
    const bldgDistSq=(tier===0?520:tier===1?680:980)**2;
    const terrDistSq=(tier===0?760:tier===1?980:1320)**2;
    for(const c of surfaceChunks){
      const dx=c.x-x, dz=c.z-z;
      const d=surfDist+Math.min(c.r||0,140);
      c.mesh.visible=dx*dx+dz*dz<d*d;
    }
    for(const c of buildingChunks){
      const dx=c.x-x, dz=c.z-z;
      c.mesh.visible=dx*dx+dz*dz<bldgDistSq;
    }
    for(const c of terrainChunks){
      const dx=c.x-x, dz=c.z-z;
      c.mesh.visible=dx*dx+dz*dz<terrDistSq;
    }
    lawnCurbsBuilt.update(camera,tier);
  }
  function dispose(){
    for(const c of [...terrainChunks,...surfaceChunks,...buildingChunks]){
      c.mesh.geometry.dispose();
    }
    terrainMaterial.dispose();
    horizonSkirt.geometry.dispose();
    disposeTerraces?.();
    disposeEarthworks?.();
    lawnCurbsBuilt.dispose?.();
    horizonMaterial.dispose();
    surfaceMaterial.dispose();
    buildingMaterial.dispose();
    groundFX.dispose?.();
  }
  const bellTower=buildings.find(b=>b.id===BELL_TOWER_ID)||null;
  const worldApi={bounds,ground,baseGround:worldBaseGround,roadGround,roads,areas,buildings,bellTower,buildingAt,evening,snowCover,groundFX,trees:treePoints,lamps,lampLights:[],extraLights:engMallBuilt.pierLights||[],isPavedLandcover,
    updateCulling,dispose,
    prepareGround:maxSize=>groundFX.bake(bounds,roads,areas,buildings,treePoints,ground,maxSize,worldApi.lampLights?.length?worldApi.lampLights:lamps,landcover,worldBaseGround),
    traffic:(data.traffic||[]).map(([kind,x,z,direction,all])=>({kind,x:x/10,z:z/10,direction,all})),
    entrances:(data.entrances||[]).map(([x,z,main])=>({x:x/10,z:z/10,main})),places:data.places.map(([name,x,z,type,shop])=>({name,x:x/10,z:z/10,type,shop}))};
  return worldApi;
}
