import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inRing } from './world.js';
import { isChaunceyPodiumZone } from './landmarks/chauncey-podiums.js';
import { isStewartPmuHardscape } from './landmarks/stewart-pmu-courtyard.js';
import { isUnionTerracePit, isUnionTerraceSurface } from './landmarks/union-terraces.js';
import { isInHicksPit, isHicksPitSurface } from './landmarks/hicks-pit.js';
import { isInWlplPit, isWlplPitSurface, isWlplTreeExclusion } from './landmarks/wl-public-library.js';
import { isKrachStructureTreeExclusion } from './landmarks/krach-lawn.js';
import { isInDsigPatio, isNwChapterTreeExclusion, KD_ID, DSIG_ID } from './landmarks/nw-chapters.js';
import { isPmuEntranceSurface } from './landmarks/pmu-entrance.js';
import { isCircleKForecourt } from './landmarks/northwestern-stadium.js';
import { HAAS_ID, isHaasPlazaTreeExclusion } from './landmarks/haas.js';
import { SLAYTER_ID, isSlayterBowlTreeExclusion } from './landmarks/slayter-hill.js';
import { WINIFRED_PARKER_ID, isWinifredParkerPlazaExclusion } from './landmarks/winifred-parker.js';
import { classifyGolfArea } from './landmarks/golf-course.js';
import { PROCEDURAL_DORM_PORTALS } from './landmarks/residence-halls.js';
import { greekCoopPorticoClearZones } from './landmarks/greek-coop.js';
import { LILLY_HALL_ID, LILLY_RANGES_ID, LILLY_GREENHOUSE_ID } from './landmarks/lilly-hall.js';
import { ME_BUILDING_ID } from './landmarks/me-exterior.js';
import { HONORS_NORTH_ID, HONORS_SOUTH_ID, THIRD_AND_WEST_ID } from './landmarks/honors-third-west.js';
import { FIRE_STATION_ID, AQUATIC_CENTER_ID, AQUATIC_ANNEX_ID, SMALLEY_CENTER_ID } from './landmarks/fire-station-aquatic.js';

// Major Purdue residence hall entrance canopies/doors kept clear of overlapping trees & bushes
const DORM_ENTRANCE_CLEAR_ZONES=[
  [-960.4,338.2],  // Earhart Dining Court South canopy (removes pine tree inside canopy!)
  [-945.65,273.0], // Earhart Hall North main entrance
  [-970.9,171.2],  // Shreve Hall North-West main entrance & steps
  [-921.0,171.2],  // Shreve Hall North-East main entrance & steps
  [-932.1,171.0],  // Shreve Hall North Center-East accessible entrance
  [-991.0,173.6],  // Shreve Hall West Tower NW side entrance
  [-991.0,228.1],  // Shreve Hall West Tower SW side entrance
  [-901.0,172.8],  // Shreve Hall East Tower NE side entrance
  [-901.0,227.6],  // Shreve Hall East Tower SE side entrance
  [-945.9,231.5],  // Shreve Hall South courtyard entrance
  [-585.8,-68.5],  // Wiley Hall South main entrance
  [-578.5,-124.5], // Wiley Hall North link entrance
  [-585.4,-249.8], // Tarkington Hall North main entrance
  [-578.1,-193.8], // Tarkington Hall South link entrance
  [-585.4,-378.4], // Owen Hall South main entrance
  [-585.1,-432.6], // Owen Hall North link entrance
  [-1132.5,393.5], // Harrison Hall West main entrance
  [-1175.0,393.7], // McCutcheon Hall East main entrance
  [-1074.8,173.0], // Hillenbrand Hall NE Data Mine North entrance
  [-1055.2,191.7], // Hillenbrand Hall NE Data Mine East entrance
  [-1133.0,221.2], // Hillenbrand Dining Court SW main entrance
  [-1139.6,257.2], // Hillenbrand Dining Court SW secondary entrance
  [-830.2,252.2],  // Meredith Hall West main entrance (removes doorway bush!)
  [-807.3,230.0],  // Meredith Hall North courtyard entrance
  [-806.9,277.4],  // Meredith Hall South courtyard entrance
  [-781.0,252.1],  // Meredith Hall East courtyard entrance
  [-585.75,352.4], // Duhme Hall South street portico
  [-586.0,335.8],  // Duhme Hall North courtyard portico
  [-586.35,263.8], // Shealy Hall North street portico
  [-586.3,281.0],  // Shealy Hall South courtyard portico
  [-586.7,155.8],  // Windsor Halls 3rd St North main portico
  [-586.6,244.2],  // Windsor Halls South portico
  [-665.4,252.9],  // Windsor Halls West Wood Hall portico
  ...PROCEDURAL_DORM_PORTALS.map(p=>[p.x+p.nx*1.8,p.z+p.nz*1.8]),
];
function nearDormEntrance(x,z,r){
  const r2=r*r;
  for(let i=0;i<DORM_ENTRANCE_CLEAR_ZONES.length;i++){
    const dx=x-DORM_ENTRANCE_CLEAR_ZONES[i][0], dz=z-DORM_ENTRANCE_CLEAR_ZONES[i][1];
    if(dx*dx+dz*dz<r2)return true;
  }
  return false;
}

// Calibrated campus landmark entrance, portal & courtyard clear zones: [x, z, treeR, bushR]
const CAMPUS_PORTAL_CLEAR_ZONES=[
  [-348.8,535.5,7.5,6.5],  // Lilly Hall north 8-step entrance & plaza
  [64.5,7.5,6.5,6.5],      // ME Historic Engineering Mall arched portal
  [25.0,45.5,6.5,6.5],     // ME Gatewood NW arched portal & curved seatwall plaza
  [43.5,77.5,6.5,6.5],     // ME Gatewood South WALC-facing entrance
  [-472.0,203.0,5.5,5.5],  // Honors College North Russell St portal
  [-512.7,163.5,5.5,5.5],  // Honors College North 2nd St portal
  [-483.5,246.5,5.5,5.5],  // Honors College North south portal
  [-483.5,264.0,5.5,5.5],  // Honors College South north portal
  [-467.5,314.0,5.5,5.5],  // Honors College South Russell St portal
  [-508.5,200.0,9.0,9.0],  // Honors North inner fire-pit courtyard patio
  [-1357.7,144.5,7.5,7.5], // 3rd and West Third St entrance
  [-1328.0,173.0,7.5,7.5], // 3rd and West north courtyard
  [-1328.0,214.0,7.5,7.5], // 3rd and West south courtyard
  [-352.0,-330.0,6.5,6.5], // Cary Quadrangle recessed central entry plaza wall
  [-490.0,-322.0,5.5,5.5], // Ford Dining Court south sidewalk fence / plaza corner
  [-843.0,96.0,10.5,10.5], // DeMent Fire Station east apparatus apron & Engine 1501 bay exit
  [-840.0,120.0,8.5,8.5],  // DeMent Fire Station apron driveway to Third St
];
function nearPortalClearZone(x,z,forBush=false){
  for(let i=0;i<CAMPUS_PORTAL_CLEAR_ZONES.length;i++){
    const zone=CAMPUS_PORTAL_CLEAR_ZONES[i];
    const r=forBush?zone[3]:zone[2];
    const dx=x-zone[0], dz=z-zone[1];
    if(dx*dx+dz*dz<r*r)return true;
  }
  return false;
}

const WALL_PROBE_DIRS=[
  [1,0],[Math.SQRT1_2,Math.SQRT1_2],[0,1],[-Math.SQRT1_2,Math.SQRT1_2],
  [-1,0],[-Math.SQRT1_2,-Math.SQRT1_2],[0,-1],[Math.SQRT1_2,-Math.SQRT1_2],
];
const WALL_PROBE_RINGS=[1.85,2.2,3.6,5.2,7.0,8.8];

const tau=Math.PI*2;
// Rich Purdue Indiana campus palette: lush summer/early-autumn greens, golden honey-locust, amber-gold maples, russet oak accents.
const deciduousColors=[
  '#3f5e35','#4c6c3d','#5b7a44','#365331','#456438','#4e6f3f',
  '#3b5933','#557441','#426036','#4a6a3c','#395632',
  '#b89b48','#ae9244','#c48e3c','#bc8738','#8d5336',
];
// Authentic Wabash River Indiana riverbottom hardwood palette (cottonwood, sycamore, silver maple, river birch)
const riparianColors=[
  '#34522d','#3d5d34','#46683a','#2e4b28','#4f7040',
  '#395831','#426237','#547443','#36542e','#496a3c',
  '#5c7945','#6d7d44','#8d8746',
];
const ornamentalColors=['#b89b48','#c48e3c','#5b7a44','#9c5d3a'];
const coniferColors=['#2e4b3a','#355441','#294434'];
// Authentic Purdue Indiana botanical shrub palettes (broadleaf boxwood/spirea/barberry/hydrangea & evergreen yew/juniper)
const BUSH_PALETTES={
  boxwood:['#385a32','#426639','#32522d','#4b7040'],
  evergreen:['#2a4a35','#32553d','#254330','#395e43'],
  spirea:['#6c7438','#7a7d3c','#5d6d37','#827d3e'],
  barberry:['#6c3531','#7a3e36','#5e2f2d'],
  hydrangea:['#4b6e3e','#567946','#687c5d','#5c7b4e'],
};
const grassColors=['#466437','#52723f','#3d5a32'];

// Buildings with bespoke custom foundation landscaping, aprons, or non-landscaped industrial/airport footprints
const SKIP_BUSH_BUILDING_IDS=new Set([
  HAAS_ID,
  WINIFRED_PARKER_ID,
  SLAYTER_ID,
  KD_ID,
  DSIG_ID,
  LILLY_HALL_ID,
  LILLY_RANGES_ID,
  LILLY_GREENHOUSE_ID,
  HONORS_NORTH_ID,
  HONORS_SOUTH_ID,
  THIRD_AND_WEST_ID,
  ME_BUILDING_ID,
  FIRE_STATION_ID,
  AQUATIC_CENTER_ID,
  AQUATIC_ANNEX_ID,
  SMALLEY_CENTER_ID,
  159752222,  // Lawson Hall (bespoke embankment & retaining walls)
  128488703,  // CoRec (concrete plaza)
  256667242,  // KLAF Niswonger
  301915052,  // KLAF Hangar 1
]);
const SKIP_BUSH_NAME_RE=/garage|parking|stadium|arena|fieldhouse|track|aquatic|boathouse|shelter|pavilion|hangar|airport|terminal|fire station|substation|chiller|power plant|heating|utility|shed|greenhouse|target|circle k|mcdonald|von.?s|harry|cactus|ampm|am:pm|verve|rise on|hub on|campus edge|hi vine|chauncey/i;
// Priority iconic Purdue campus halls that receive richer formal foundation hedges
const FORMAL_HEDGE_IDS=new Set([
  75498146,   // Hovde Hall
  117146484,  // Stewart Center
  117146490,  // Purdue Memorial Union
  117146481,  // Neil Armstrong Hall
  508846031,  // WALC
  158307900,  // Hicks Undergraduate Library
  158307862,  // Mechanical Engineering
  158307860,  // BHEE
  117146489,  // Wetherill Chemistry
  117146480,  // Brown Chemistry
  117146497,  // Forney Hall
  3759822,    // Stanley Coulter Hall
  158307901,  // University Hall
  117147176,  // Beering Hall
  117146483,  // Union Club Hotel
  117146482,  // Elliott Hall of Music
  117147177,  // Mathematical Sciences
  117147172,  // Matthews Hall
  117396614,  // Lilly Hall
  117396622,  // Jischke Hall
  117396598,  // Smith Hall
  128488698,  // Windsor Halls
  128488704,  // Shreve Hall
  128488694,  // Earhart Hall
  128488696,  // Meredith Hall
  470285119,  // Honors College North
  518434567,  // Honors College South
  309492283,  // Class of 1950 Lecture Hall
]);

// Satellite-verified towering old-growth oaks, maples & FarmHouse-side evergreen pine screen
// for the Windsor South / Fowler Memorial House / Mitch Daniels Blvd wooded grove (+0 draw calls).
const WINDSOR_FOWLER_GROVE_TREES=[
  [-527.2,384,1], [-527.2,391,1], [-527.2,398,1], [-527.2,405,1], [-527.2,412,1], [-527.2,419,1],
  [-527.2,426,1], [-527.2,433,1], [-527.2,440,1], [-527.2,447,1], [-527.2,461,1], [-614.3,405.9,0],
  [-613.2,427.4,1], [-611.7,452.8,0], [-605.8,383.8,0], [-600.9,392.2,0], [-602.8,427.5,0], [-604.1,446.7,0],
  [-600.7,453.6,0], [-596.5,381.2,0], [-594.2,424.3,0], [-591.7,437.0,0], [-594.9,444.0,0], [-592.5,456.6,0],
  [-585.7,381.8,0], [-581.1,396.7,0], [-584.2,403.7,0], [-582.0,416.1,1], [-580.9,437.6,0], [-583.8,444.8,0],
  [-581.6,457.3,0], [-572.5,396.7,0], [-575.1,404.3,1], [-572.6,417.0,0], [-574.4,425.3,0], [-574.7,445.5,0],
  [-572.3,458.1,0], [-565.9,382.8,1], [-561.8,397.1,1], [-563.7,425.9,0], [-564.0,446.0,1], [-561.8,458.4,0],
  [-551.8,466.7,0], [-692.7,405.4,1], [-661.5,381.0,0], [-662.6,391.4,0], [-659.5,405.9,1], [-648.0,449.4,0],
  [-640.8,426.3,0], [-676.6,282.1,1], [-674.9,342.8,0], [-659.4,303.6,0], [-662.6,331.7,0], [-648.1,320.9,0],
  [-641.6,354.2,0], [-625.8,356.5,1], [-618.6,304.9,0], [-601.3,354.1,0], [-566.4,268.5,0], [-559.8,275.1,0],
  [-544.5,306.5,1], [-543.7,330.9,0], [-545.5,352.7,0], [-537.0,271.9,0], [-535.3,285.4,0], [-532.0,304.6,0],
  [-532.6,315.9,0], [-518.6,286.7,0], [-518.2,298.9,0], [-523.0,305.8,1], [-523.6,340.7,0], [-512.3,281.4,0],
  [-511.7,293.8,1], [-508.7,320.4,0], [-508.1,332.8,1], [-730.7,565.0,0], [-706.9,506.3,0], [-647.8,532.4,0],
  [-642.4,499.3,0], [-634.8,511.5,0], [-639.4,519.9,0], [-623.9,496.4,0], [-622.1,537.2,1], [-630.2,563.5,0],
  [-615.8,499.7,0], [-611.4,508.6,1], [-614.6,531.4,0], [-613.3,545.7,0], [-610.1,562.0,0], [-597.8,496.2,0],
  [-601.1,505.9,0], [-595.9,537.2,0], [-603.0,551.4,0], [-583.5,499.4,0], [-571.8,500.2,1], [-575.3,509.7,0],
  [-573.5,524.4,0], [-576.0,548.0,0], [-562.3,498.5,0], [-558.3,533.2,0], [-564.7,561.1,1], [-547.5,550.2,0],
  [-536.8,498.8,1], [-525.2,499.6,1], [-518.2,511.1,1], [-508.2,509.9,0], [-508.9,522.2,0], [-496.6,545.4,0],
];

// Satellite-verified street trees along North Grant Street (Union Club Hotel east lawn,
// Grant Street Parking Garage west lawn north gap, University Church, Pi Kappa Phi & Bailey Hall; +0 draw calls).
const GRANT_ST_AVENUE_TREES=[
  // West side: Union Club Hotel east lawn (planted cleanly in lawn clear of wall, bench & sidewalk)
  [278.5,315.5,0], [277.2,326.0,0], [276.8,336.5,0], [276.8,347.0,0], [276.8,357.5,0], [277.0,366.5,0],
  // West side: Grissom Hall SE lawn toward Union Club north drive
  [278.2,258.5,0], [276.8,268.5,0],
  // East side: Grant Street Parking Garage NW lawn gap (continuing OSM row z=351.8..405.5 northward)
  [303.6,336.5,0], [303.6,344.2,0],
  // East side: University Church west lawn along N Grant St (clear of SW monument sign & nave wall)
  [301.8,258.0,0], [301.8,270.0,0], [301.8,282.5,0],
  // East side: Pi Kappa Phi / north Grant St lawn
  [303.4,203.0,0], [303.4,214.0,0], [303.4,225.5,0], [303.4,236.5,0], [303.4,246.5,0],
  // East side: Bailey Hall west curb
  [301.9,152.0,0], [302.1,165.0,0],
];

// Satellite-verified mature trees & central evergreen pine in Tommy Johnston Neighborhood Park
// (area#1130 had 0 OSM trees; every tree cleared >=2m from court, shelter, mulch pad, swings, walks & fences; +0 draw calls).
const TOMMY_JOHNSTON_PARK_TREES=[
  [493.5,746.6,1], // Prominent evergreen pine ENE of hexagonal picnic shelter
  [475.2,745.8,0], // Mature deciduous shade tree west of shelter
  [460.2,744.8,0], // NW lawn along west cedar fence
  [462.8,734.8,0], // NW corner along W Wood St
  [471.5,734.6,0], // North W Wood St lawn (west of shelter walk)
  [488.5,733.8,0], // North lawn between shelter & W Wood St
  [510.2,736.2,0], // NE corner lawn (east of NE diagonal walk)
  [511.2,744.2,0], // East S Chauncey Ave edge
  [506.4,761.8,0], // SE lawn between basketball court & S Chauncey Ave
  [502.8,767.8,0], // SE corner inside park fence
  [459.4,751.8,0], // West lawn north of mulch fitness/playground pad
];

// Mar 2026 Google Street View & 3D satellite verified North Chauncey trees (+0 draw calls via instanced foliage)
const NORTH_CHAUNCEY_TREES=[
  [535.2,307.2,1], // Single real medium evergreen spruce at SE corner of Hi-Vine on North St
  [421.2,305.8,0], // Small young deciduous sapling at WL Fire Station #1 SW curb (clear of bays)
  [499.6,353.2,0], // Medium deciduous tree near SW alley corner of 222 Northwestern Ave
  [548.5,321.8,0], // Small ornamental deciduous curb tree at 210 North St (Lucky Store)
  [577.8,349.0,0], // Small young deciduous grate tree at 207 N Chauncey (New Breed east plaza)
  [591.2,343.5,0], // Small-medium deciduous ornamental on Margerum City Hall NW lawn
  [592.4,352.5,0], // Small-medium deciduous ornamental on Margerum City Hall NW lawn (north of steps)
  [590.8,396.2,0], // Medium deciduous tree at Margerum City Hall SW corner
  [608.5,324.8,0], // Medium ornamental deciduous tree on Margerum City Hall North St lawn
  [619.2,325.8,0], // Medium ornamental deciduous tree on Margerum City Hall NE lawn
  [608.2,405.8,0], // Slender young deciduous tree on Margerum City Hall W Columbia St south lawn
];

const hash=(x,z,s)=>((Math.imul(Math.round(x*131)^(Math.round(z*73)<<7)^s,1597334677)>>>0)%8191)/8190;
const up=new T.Vector3(0,1,0);
const pose=new T.Object3D(), tint=new T.Color(), dirTmp=new T.Vector3();
const colA=new T.Color(), colB=new T.Color(), colMix=new T.Color();

function paintVertical(geo,bottomHex,topHex,minY,maxY){
  const pos=geo.attributes.position;
  const cols=new Float32Array(pos.count*3);
  colA.set(bottomHex);colB.set(topHex);
  const span=Math.max(.001,maxY-minY);
  for(let i=0;i<pos.count;i++){
    const t=T.MathUtils.clamp((pos.getY(i)-minY)/span,0,1);
    colMix.copy(colA).lerp(colB,t).toArray(cols,i*3);
  }
  geo.setAttribute('color',new T.BufferAttribute(cols,3));
  return geo;
}

function cylinder(from,to,base,tip,segs=5,bottomHex='#665549',topHex='#756355',openEnded=true){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),d=b.clone().sub(a);
  const len=d.length();
  const geo=new T.CylinderGeometry(tip,base,len,segs,1,openEnded).toNonIndexed();
  paintVertical(geo,bottomHex,topHex,-len*.5,len*.5);
  return geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize())).translate(...a.lerp(b,.5).toArray());
}

function woodGeometry(){
  const parts=[];
  // Grounded dark soil/mulch mound disc (y = -0.12..0.04, r ~0.85m) so every tree sits planted even on gentle slopes.
  const mulch=new T.CylinderGeometry(.66,.90,.16,6,1,false).toNonIndexed();
  paintVertical(mulch,'#281e17','#3a2c21',-.08,.08);
  mulch.translate(0,-.04,0);
  parts.push(mulch);

  // Flared root collar sunk cleanly into soil/mulch (y = -0.34..0.52)
  parts.push(cylinder([0,-.34,0],[0,.52,0],.42,.255,5,'#44372f','#68574a',true));
  // Lower & upper trunk with organic taper (strictly capped below crown apex)
  parts.push(cylinder([0,.48,0],[.06,2.28,-.03],.255,.185,5,'#68574a','#766456',true));
  parts.push(cylinder([.06,2.28,-.03],[.10,3.68,-.05],.185,.102,4,'#766456','#5e4f44',true));

  // 5 primary forked limbs + secondary forks tucked cleanly inside lower/mid canopy (all y <= 4.24m)
  for(let i=0;i<5;i++){
    const angle=i*2.399963+.25;
    const ca=Math.cos(angle),sa=Math.sin(angle);
    const startY=2.05+i*.28;
    const reach=1.28-i*.09;
    const endY=Math.min(4.12,3.40+i*.17);
    const a=[.04,startY,-.02], b=[ca*reach,endY,sa*reach];
    parts.push(cylinder(a,b,.115-i*.012,.040,4,'#6a594c','#55483d',true));
    const subA=angle+(i%2?.42:-.42);
    const c=[b[0]+Math.cos(subA)*.34,Math.min(4.24,b[1]+.15),b[2]+Math.sin(subA)*.34];
    parts.push(cylinder(b,c,.042,.018,3,'#55483d','#493e35',true));
  }
  const result=mergeGeometries(parts);
  parts.forEach(item=>item.dispose());
  return result;
}

// 8-card volumetric leafy bush geometry (16 triangles total vs 90 previously — 5.6x lighter!):
// 2 crossed inner core cards + 4 outer radial dome-tilted skirt cards + 2 domed crown cap cards.
// Cards are sized generously to compensate for leaf-spray alpha border so every bush reads plush and full.
// Grounded to y = -0.08m so slopes never reveal gaps; bakes spherical leafDir & leafLift for seamless dome lighting.
function bushCardGeometry(){
  const parts=[];
  const qMat=new T.Matrix4(), qPos=new T.Vector3(), qQuat=new T.Quaternion(), qEuler=new T.Euler(), qScale=new T.Vector3(), vDir=new T.Vector3();
  const addCard=(cx,cy,cz,rx,ry,rz,w,h,liftLo,liftHi)=>{
    const g=new T.PlaneGeometry(w,h).toNonIndexed();
    qEuler.set(rx,ry,rz,'YXZ');
    qQuat.setFromEuler(qEuler);
    qPos.set(cx,cy,cz);
    qScale.set(1,1,1);
    qMat.compose(qPos,qQuat,qScale);
    g.applyMatrix4(qMat);
    const pos=g.attributes.position, uv=g.attributes.uv;
    const lifts=new Float32Array(pos.count);
    const dirs=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      const px=pos.getX(i), py=pos.getY(i), pz=pos.getZ(i);
      const vy=uv.getY(i);
      lifts[i]=T.MathUtils.clamp(liftLo+(liftHi-liftLo)*vy,0.06,1.0);
      vDir.set(px,Math.max(0.05,py-0.20)*1.15+0.28,pz).normalize();
      dirs[i*3]=vDir.x; dirs[i*3+1]=vDir.y; dirs[i*3+2]=vDir.z;
    }
    g.setAttribute('leafLift',new T.BufferAttribute(lifts,1));
    g.setAttribute('leafDir',new T.BufferAttribute(dirs,3));
    parts.push(g);
  };
  // 2 crossed inner shadow-core vertical cards (solid interior volume from any angle)
  addCard(0,0.42,0, 0.08,0.0,0.05, 1.28,1.04, 0.12,0.52);
  addCard(0,0.42,0, -0.08,Math.PI*.5,-0.05, 1.28,1.04, 0.12,0.52);
  // 4 outer radial dome-tilted skirt cards (lush organic perimeter silhouette)
  for(let k=0;k<4;k++){
    const a=k*(tau/4)+0.38;
    const rad=0.34+(k%2)*0.05;
    addCard(
      Math.cos(a)*rad, 0.44+(k%2)*0.04, Math.sin(a)*rad,
      0.38+(k%2)*0.08, a+Math.PI*.5, (k%2?0.12:-0.12),
      1.18+(k%2)*0.08, 0.94+(k%2)*0.06,
      0.32, 0.78
    );
  }
  // 2 upper crown dome cap cards (seals top-down views cleanly)
  for(let k=0;k<2;k++){
    const a=0.65+k*(tau/2);
    const rad=0.14;
    addCard(
      Math.cos(a)*rad, 0.74+k*0.03, Math.sin(a)*rad,
      1.04+k*0.08, a+Math.PI*.5, (k?0.08:-0.08),
      1.16, 0.92,
      0.68, 0.98
    );
  }
  const result=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());
  return result;
}

function bushMaterial(materials,windTime,snowCover){
  const material=new T.MeshLambertMaterial({color:'#ffffff',side:T.DoubleSide,alphaTest:.44});
  material.onBeforeCompile=shader=>{
    shader.uniforms.deciduousTile=materials.foliage[0];
    shader.uniforms.needleTile=materials.foliage[1];
    shader.uniforms.uTime=windTime;
    shader.uniforms.uSnow=snowCover;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        uniform float uTime;
        attribute float bushKind;
        attribute float leafLift;
        attribute vec3 leafDir;
        varying vec2 leafUV;
        varying float vBushKind;
        varying float vCrown;
        varying vec3 vCrownNormal;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        leafUV=uv; vBushKind=bushKind; vCrown=leafLift;
        #ifdef USE_INSTANCING
          vec3 instPos=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);
          mat3 instRot=mat3(instanceMatrix);
          vec3 domeWorld=normalize(instRot*leafDir+vec3(0.0,0.06,0.0));
        #else
          vec3 instPos=vec3(0.0);
          vec3 domeWorld=normalize(leafDir+vec3(0.0,0.06,0.0));
        #endif
        float gust=sin(uTime*1.55+instPos.x*.16+instPos.z*.13)+.38*cos(uTime*2.45+instPos.x*.28-instPos.z*.22);
        float swayAmp=mix(.010,.034,leafLift)*smoothstep(.08,1.0,uv.y);
        transformed.x+=gust*swayAmp;
        transformed.z+=cos(uTime*1.25+instPos.z*.19)*swayAmp*.58;
        vCrownNormal=(viewMatrix*vec4(domeWorld,0.0)).xyz;
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform sampler2D deciduousTile,needleTile;
        uniform float uSnow;
        varying vec2 leafUV;
        varying float vBushKind;
        varying float vCrown;
        varying vec3 vCrownNormal;`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        float isConifer=step(.5,vBushKind);
        vec4 sampleLeaf=isConifer>.5?texture2D(needleTile,leafUV):texture2D(deciduousTile,leafUV);
        float crown=clamp(vCrown*.76+leafUV.y*.26,0.0,1.0);
        vec3 innerAO=mix(vec3(.38,.46,.42),vec3(.44,.50,.46),isConifer);
        vec3 outerSun=mix(vec3(1.16,1.13,.96),vec3(1.06,1.09,.98),isConifer);
        vec3 canopyGrad=mix(innerAO,outerSun,smoothstep(.06,.96,crown));
        float leafTone=clamp(sampleLeaf.r*1.92,.56,1.24);
        diffuseColor.rgb*=leafTone*canopyGrad;
        diffuseColor.rgb+=vec3(.018,.032,.038)*crown;
        // Soft winter snow dusting on upper bush foliage when snowCover > 0
        float snowCap=uSnow*smoothstep(.52,.94,vCrown)*(.58+.42*leafUV.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.93),clamp(snowCap*.72,0.0,0.72));
        diffuseColor.a*=sampleLeaf.a;
      `)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        normal=normalize(vCrownNormal+vec3(0.0,.001,0.0));
      `)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          vec3 leafSunDir=directionalLights[0].direction;
          vec3 leafSunCol=directionalLights[0].color;
          float ndlWrap=clamp(dot(geometryNormal,leafSunDir)*.55+.45,0.0,1.0);
          float sunRim=pow(1.0-max(dot(geometryNormal,geometryViewDir),0.0),2.4)*max(dot(geometryNormal,leafSunDir)*.6+.4,0.0);
          reflectedLight.directDiffuse+=diffuseColor.rgb*leafSunCol*(
            ndlWrap*.14*vCrown+
            sunRim*.12*(.25+.75*vCrown)
          );
        #endif
      `);
  };
  return material;
}

function foliageMaterial(materials,windTime){
  const material=new T.MeshLambertMaterial({color:'#ffffff',side:T.DoubleSide,alphaTest:.46});
  material.onBeforeCompile=shader=>{
    shader.uniforms.deciduousTile=materials.foliage[0];
    shader.uniforms.needleTile=materials.foliage[1];
    shader.uniforms.uTime=windTime;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        uniform float uTime;
        attribute float leafKind;
        attribute float leafLift;
        attribute vec3 leafDir;
        varying vec2 leafUV;
        varying float variety;
        varying float vCrown;
        varying vec3 vCrownNormal;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        leafUV=uv; variety=leafKind; vCrown=leafLift;
        #ifdef USE_INSTANCING
          vec3 instPos=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);
          vec3 instRight=normalize(vec3(instanceMatrix[0][0],instanceMatrix[0][1],instanceMatrix[0][2])+vec3(1e-5,0.0,0.0));
          vec3 instUp=normalize(vec3(instanceMatrix[1][0],instanceMatrix[1][1],instanceMatrix[1][2])+vec3(0.0,1e-5,0.0));
        #else
          vec3 instPos=vec3(0.0);
          vec3 instRight=vec3(1.0,0.0,0.0);
          vec3 instUp=vec3(0.0,1.0,0.0);
        #endif
        float gust=sin(uTime*1.32+instPos.x*.085+instPos.z*.068)+.42*cos(uTime*2.25+instPos.x*.18-instPos.z*.14);
        float swayAmp=mix(.05,.15,leafLift)*smoothstep(.10,1.0,uv.y)*(step(leafKind,1.5)*.68+.32);
        transformed.x+=gust*swayAmp;
        transformed.z+=cos(uTime*1.08+instPos.z*.105)*swayAmp*.62;
        // Spherical tree-crown normal with subtle per-card dome pillowing (eliminates flat-card lighting seams)
        vec3 domeWorld=normalize(leafDir+instRight*(uv.x-.5)*.38+instUp*(uv.y-.42)*.42+vec3(0.0,.08,0.0));
        vCrownNormal=(viewMatrix*vec4(domeWorld,0.0)).xyz;
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform sampler2D deciduousTile,needleTile;
        varying vec2 leafUV;
        varying float variety;
        varying float vCrown;
        varying vec3 vCrownNormal;`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        float isFar=step(1.5,variety);
        float isConifer=step(.5,mod(variety,2.));
        vec2 sampleUV=leafUV;
        if(isFar>.5&&isConifer<.5){
          // Lift far deciduous crown silhouette cleanly above the visible trunk stem
          sampleUV.y=clamp((leafUV.y-.20)/.80,0.0,1.0);
        }
        vec4 sampleLeaf=isConifer>.5?texture2D(needleTile,sampleUV):texture2D(deciduousTile,sampleUV);
        if(isFar>.5&&isConifer<.5&&leafUV.y<.20)sampleLeaf.a=0.0;
        float stemHalf=mix(.030,.013,clamp(leafUV.y*2.1,0.0,1.0));
        float stem=isFar*(1.-smoothstep(stemHalf*.7,stemHalf*1.2,abs(leafUV.x-.5)))*step(leafUV.y,isConifer>.5?.34:.48);
        float isStem=0.0;
        if(stem>.48&&sampleLeaf.a<.50){
          sampleLeaf=vec4(.28,.23,.18,stem);
          isStem=1.0;
        }
        // Multi-toned painterly crown shading: deep cool-olive inner core AO -> sunlit warm crown tips
        float crown=clamp(vCrown*.70+leafUV.y*.34,0.0,1.0);
        vec3 innerAO=mix(vec3(.44,.52,.50),vec3(.52,.58,.54),isConifer);
        vec3 outerSun=mix(vec3(1.18,1.14,.95),vec3(1.06,1.10,.98),isConifer);
        vec3 canopyGrad=mix(innerAO,outerSun,smoothstep(.04,.96,crown));
        float leafTone=mix(clamp(sampleLeaf.r*1.95,.54,1.26),1.0,isStem);
        diffuseColor.rgb=mix(diffuseColor.rgb*leafTone*canopyGrad,sampleLeaf.rgb,isStem);
        // Cool Indiana sky bounce on upper outer foliage
        diffuseColor.rgb+=vec3(.022,.038,.046)*crown*(1.-isStem)*(1.-isFar*.35);
        diffuseColor.a*=sampleLeaf.a;
      `)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        normal=normalize(vCrownNormal+vec3(0.0,.001,0.0));
      `)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          vec3 leafSunDir=directionalLights[0].direction;
          vec3 leafSunCol=directionalLights[0].color;
          float ndlWrap=clamp(dot(geometryNormal,leafSunDir)*.55+.45,0.0,1.0);
          float sunRim=pow(1.0-max(dot(geometryNormal,geometryViewDir),0.0),2.2)*max(dot(geometryNormal,leafSunDir)*.62+.38,0.0);
          // Translucent sunlit leaf-edge glow when looking toward the sun through the crown
          float backGlow=pow(max(dot(-geometryViewDir,leafSunDir),0.0),3.2)*(.32+.68*vCrown);
          vec3 transWarm=mix(vec3(.82,.94,.44),vec3(1.0,.86,.46),vCrown);
          float crownBoost=(1.0-isStem)*(1.0-isFar*.35);
          reflectedLight.directDiffuse+=diffuseColor.rgb*leafSunCol*crownBoost*(
            ndlWrap*.13*vCrown+
            sunRim*.15*(.28+.72*vCrown)+
            backGlow*.26*transWarm
          );
        #endif
      `);
  };
  return material;
}

function textured(material,library,name){
  material.onBeforeCompile=shader=>{
    const detail=library.bind(shader,[name]);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 plantUV;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nplantUV=uv;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec2 plantUV;\n'+detail)
      .replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb*=mix(1.,surfaceDetail(${name}Tile,plantUV*vec2(1.5,3.)),.74);
      `);
  };
  return material;
}

export function vegetation(scene,world,library){
  const trees=new Map(), cameraChunks=[];
  const windTime={value:0};
  const trunk=textured(new T.MeshLambertMaterial({color:'#ffffff',vertexColors:true}),library,'bark');
  const branch=woodGeometry();
  const foliage={foliage:['leaf-spray','conifer-needles'].map(name=>{
    const uniform={value:null};
    uniform.value=library.map(name,value=>uniform.value=value);
    return uniform;
  })};
  const leaf=foliageMaterial(foliage,windTime);
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,alphaTest:.46,side:T.DoubleSide});
  depth.map=library.map('leaf-spray',texture=>{depth.map=texture;depth.needsUpdate=true;});

  function collect(map,x,z,size,item){
    const a=Math.floor(x/size),b=Math.floor(z/size),key=a+','+b;
    if(!map.has(key))map.set(key,{x:(a+.5)*size,z:(b+.5)*size,list:[]});
    map.get(key).list.push(item);
  }

  function minBuildingClearance(x,z){
    if(world.buildingAt(x,z))return 0;
    for(let ri=0;ri<WALL_PROBE_RINGS.length;ri++){
      const dist=WALL_PROBE_RINGS[ri];
      for(let di=0;di<WALL_PROBE_DIRS.length;di++){
        const [dx,dz]=WALL_PROBE_DIRS[di];
        if(world.buildingAt(x+dx*dist,z+dz*dist))return dist;
      }
    }
    return Infinity;
  }

  const greekPorticoZones=greekCoopPorticoClearZones(world);
  function nearGreekPortico(x,z,forBush=false){
    for(let i=0;i<greekPorticoZones.length;i++){
      const zone=greekPorticoZones[i];
      const r=forBush?zone[3]:zone[2];
      const dx=x-zone[0], dz=z-zone[1];
      if(dx*dx+dz*dz<r*r)return true;
    }
    return false;
  }

  function addTree(x,z,forcedConifer=null){
    if(nearDormEntrance(x,z,5.4)||nearPortalClearZone(x,z,false)||nearGreekPortico(x,z,false))return;
    const clearance=minBuildingClearance(x,z);
    if(clearance<1.9)return;
    const hox=x+54.30, hoz=z-40.05, hu=hox*.64475+hoz*.76439, hv=-hox*.76439+hoz*.64475;
    const hovdeElliottAlley=hu>-34&&hu<34&&hv>9&&hv<24;
    const engMall=!hovdeElliottAlley&&x>=-45&&x<=75&&z>=-65&&z<=105;
    const memorialMall=x>=-155&&x<=55&&z>=250&&z<=440;
    const westResStadiumAve=x>=-670&&x<=-200&&z>=-360&&z<=-305;
    const bellGrove=!hovdeElliottAlley&&Math.hypot(x+22.7,z-145.9)<92;
    const clappingGrove=Math.hypot(x-162.8,z-310.7)<28;
    const centennialSpine=!hovdeElliottAlley&&x>-7&&x<24&&z>62&&z<235;
    const windsorGrove=x>-735&&x<-485&&z>265&&z<572;
    const stateBlvdCurb=windsorGrove&&z>=469&&z<=495;
    const windsorTall=windsorGrove&&!stateBlvdCurb;
    const grantStAvenue=x>=273&&x<=307&&z>=145&&z<=495;
    const stewartPmuSouthLawn=!memorialMall&&!grantStAvenue&&x>=40&&x<=280&&z>=410&&z<=480;
    const corecPineWindbreak=x<-805&&z<-30;
    const thirdStCorec=!corecPineWindbreak&&x>=-860&&x<=-520&&z>=-40&&z<=175;
    const southMatureWoods=(x<-1180&&z>520&&z<720)||(x>=-650&&x<=120&&z>=880&&z<=1050);
    const hanleyNwGrove=x>-840&&x<-730&&z>430&&z<500;
    const discoveryModern=!windsorGrove&&!southMatureWoods&&!(x<-1180&&z>520)&&!hanleyNwGrove&&((x>=-1380&&x<=-660&&z>=440&&z<=535)||(x>=-1260&&x<=-420&&z>=535&&z<=880));
    const slayterTowerWoods=!isSlayterBowlTreeExclusion(x,z)&&x>=-1050&&x<=-640&&z>=-680&&z<=-380;
    const northwesternAthletics=!westResStadiumAve&&x>=-260&&x<=140&&z>=-720&&z<=-340;
    const islandGreekRow=!memorialMall&&!engMall&&x>=-465&&x<=-155&&z>=-260&&z<=475;
    const tapawingoPark=x>=1170&&x<=1320&&z>=835&&z<=990;
    const shape=hash(x,z,48);
    const newChaunceyMature=x>120&&x<1240&&z>-1025&&z<195;
    const inDowntownLafayette=x>1492&&z>855&&z<1335;
    const inLeveeCore=x<1235&&z>525&&z<985;
    const wabashRiparian=x>=1100&&!inDowntownLafayette&&!inLeveeCore&&!tapawingoPark;
    const urbanCurb=!grantStAvenue&&x>290&&x<630&&z>275&&z<565;
    const fireStationSeOak=Math.hypot(x-453.8,z-305.8)<4;
    const conifer=forcedConifer!==null?Boolean(forcedConifer):!hovdeElliottAlley&&!bellGrove&&!clappingGrove&&!centennialSpine&&!grantStAvenue&&!stewartPmuSouthLawn&&!thirdStCorec&&!northwesternAthletics&&!tapawingoPark&&!urbanCurb&&(wabashRiparian?shape>.96:discoveryModern?shape>.94:islandGreekRow?shape>.88:slayterTowerWoods?shape>.78:windsorTall?shape>.82:shape>.84);
    const ornamental=!windsorGrove&&!grantStAvenue&&!wabashRiparian&&!clappingGrove&&!memorialMall&&!southMatureWoods&&!slayterTowerWoods&&!islandGreekRow&&!tapawingoPark&&!fireStationSeOak&&(hovdeElliottAlley||(!bellGrove&&shape<.11));
    const trimmed=(x>96&&x<123&&z>490&&z<523)||(x>-353&&x<-325&&z>-375&&z<-325);
    const baseScale=hovdeElliottAlley?.44:trimmed?.56:fireStationSeOak?1.08:urbanCurb?.66:discoveryModern?.68:stewartPmuSouthLawn?.72:northwesternAthletics?.76:thirdStCorec?.78:westResStadiumAve?.82:engMall?.88:grantStAvenue?.88:centennialSpine?.90:ornamental?.68:tapawingoPark?1.08:islandGreekRow?1.10:memorialMall?1.10:slayterTowerWoods?1.14:southMatureWoods?1.14:windsorTall?(conifer?1.36:1.32):wabashRiparian?(conifer?1.18:1.24):stateBlvdCurb?1.10:clappingGrove?1.08:bellGrove?1.18:newChaunceyMature?1.06:1.0;
    let r=hovdeElliottAlley?baseScale*(.88+hash(x,z,333)*.22)
      :urbanCurb?baseScale*(.88+hash(x,z,333)*.24)
      :discoveryModern?baseScale*(.88+hash(x,z,333)*.24)
      :stewartPmuSouthLawn?baseScale*(.88+hash(x,z,333)*.24)
      :northwesternAthletics?baseScale*(.88+hash(x,z,333)*.24)
      :thirdStCorec?baseScale*(.88+hash(x,z,333)*.24)
      :westResStadiumAve?baseScale*(.88+hash(x,z,333)*.24)
      :engMall?baseScale*(.88+hash(x,z,333)*.24)
      :grantStAvenue?baseScale*(.90+hash(x,z,333)*.22)
      :centennialSpine?baseScale*(.88+hash(x,z,333)*.24)
      :memorialMall?baseScale*(.90+hash(x,z,333)*.28)
      :tapawingoPark?baseScale*(.90+hash(x,z,333)*.28)
      :islandGreekRow?baseScale*(.90+hash(x,z,333)*.30)
      :clappingGrove?baseScale*(.94+hash(x,z,333)*.20)
      :slayterTowerWoods?baseScale*(.90+hash(x,z,333)*.34)
      :southMatureWoods?baseScale*(.90+hash(x,z,333)*.34)
      :windsorTall?baseScale*(.92+hash(x,z,333)*.36)
      :wabashRiparian?baseScale*(.86+hash(x,z,333)*.44)
      :bellGrove?baseScale*(.88+hash(x,z,333)*.34)
      :baseScale*(.80+hash(x,z,333)*.62);
    const tall=conifer?1.0:hovdeElliottAlley?1.0:discoveryModern?1.04:stewartPmuSouthLawn?1.06:northwesternAthletics?1.06:thirdStCorec?1.08:engMall?1.14:memorialMall?1.24:grantStAvenue?1.15:tapawingoPark?1.18:islandGreekRow?1.22:slayterTowerWoods?1.24:southMatureWoods?1.24:windsorTall?1.38:wabashRiparian?1.32:stateBlvdCurb?1.24:clappingGrove?1.20:bellGrove&&!centennialSpine?1.24:centennialSpine?1.16:ornamental?1.05:1.12;
    let spread=conifer?1.0:hovdeElliottAlley?1.0:discoveryModern?.84:urbanCurb?.86:northwesternAthletics?.86:stewartPmuSouthLawn?.88:thirdStCorec?.88:westResStadiumAve?.92:engMall?.96:memorialMall?1.10:grantStAvenue?1.02:tapawingoPark?1.10:islandGreekRow?1.08:slayterTowerWoods?1.10:southMatureWoods?1.12:windsorTall?1.18:wabashRiparian?1.22:stateBlvdCurb?1.06:clappingGrove?1.12:bellGrove&&!centennialSpine?1.14:1.0;
    if(Number.isFinite(clearance)){
      const maxReach=Math.max(2.3,clearance-.55);
      const rawReach=(conifer?3.55:(ornamental?3.95:4.55)*spread)*r;
      if(rawReach>maxReach){
        const factor=maxReach/rawReach;
        if(conifer){
          r=Math.max(Math.min(r,.52),r*factor);
        }else{
          const targetSpread=spread*factor;
          if(targetSpread>=.62){
            spread=targetSpread;
          }else{
            const clampedSpread=Math.min(spread,.62);
            const remFactor=factor/(clampedSpread/spread);
            spread=clampedSpread;
            r=Math.max(Math.min(r,.52),r*remFactor);
          }
        }
      }
    }
    const palette=conifer?coniferColors:ornamental?ornamentalColors:wabashRiparian?riparianColors:deciduousColors;
    const color=palette[Math.floor(hash(x,z,1777)*(palette.length-.001))];
    collect(trees,x,z,130,{x,z,y:world.ground(x,z)+.30,r,tall,spread,conifer,ornamental,spin:hash(x,z,27)*tau,color});
  }
  for(const [x,z] of world.trees)addTree(x,z);
  for(const [x,z,isConifer] of WINDSOR_FOWLER_GROVE_TREES)addTree(x,z,isConifer);
  for(const [x,z,isConifer] of GRANT_ST_AVENUE_TREES)addTree(x,z,isConifer);
  for(const [x,z,isConifer] of TOMMY_JOHNSTON_PARK_TREES)addTree(x,z,isConifer);
  for(const [x,z,isConifer] of NORTH_CHAUNCEY_TREES)addTree(x,z,isConifer);

  function cardBatch(list,close){
    const planes=new T.PlaneGeometry(1,1);
    const count=close?15:2;
    const total=list.length*count;
    const kinds=new Float32Array(total);
    const lifts=new Float32Array(total);
    const dirs=new Float32Array(total*3);
    planes.setAttribute('leafKind',new T.InstancedBufferAttribute(kinds,1));
    planes.setAttribute('leafLift',new T.InstancedBufferAttribute(lifts,1));
    planes.setAttribute('leafDir',new T.InstancedBufferAttribute(dirs,3));
    const mesh=new T.InstancedMesh(planes,leaf,total);

    for(let group=0;group<list.length;group++){
      const {x,y,z,r,tall=1,spread=1,conifer,ornamental,spin,color}=list[group];
      const crownCenterY=y+(conifer?4.8:ornamental?3.7*tall:5.1*tall)*r;

      for(let i=0;i<count;i++){
        const index=group*count+i;
        let px,py,pz,rx,ry,rz,cw,ch,lift,shade;

        if(!close){
          const a=spin+i*Math.PI*.5;
          cw=(conifer?7.6:(ornamental?7.0:9.2)*spread)*r;
          ch=(conifer?9.4:ornamental?6.8*tall:8.6*tall)*r;
          px=x; py=y+ch*.49; pz=z;
          rx=0; ry=a; rz=0;
          lift=.56;
          shade=.90+i*.06;
          dirTmp.set(Math.cos(a)*.35,.88,Math.sin(a)*.35).normalize();
        }else if(conifer){
          if(i<2){
            // Inner dark evergreen core spine
            const a=spin+i*Math.PI*.5;
            px=x+Math.cos(a)*.12*r; pz=z+Math.sin(a)*.12*r;
            py=y+(4.4+i*1.45)*r;
            rx=0; ry=a; rz=0;
            cw=4.2*r; ch=5.4*r;
            lift=.16+i*.10; shade=.62+i*.06;
          }else if(i<6){
            // Tier 1: broad lower evergreen skirt
            const k=i-2, a=spin+k*(tau/4)+.12;
            const rad=1.34*r;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(2.85+(k%2)*.34)*r;
            rx=.26; ry=a+Math.PI*.5; rz=.12*Math.cos(a);
            cw=4.7*r; ch=3.75*r;
            lift=.26+(k%2)*.08; shade=.78+(k%2)*.06;
          }else if(i<10){
            // Tier 2: mid-lower conifer whorl
            const k=i-6, a=spin+.42+k*(tau/4);
            const rad=1.02*r;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(4.65+(k%2)*.34)*r;
            rx=.22; ry=a+Math.PI*.5; rz=.10*Math.sin(a);
            cw=4.1*r; ch=3.55*r;
            lift=.48+(k%2)*.08; shade=.88+(k%2)*.06;
          }else if(i<13){
            // Tier 3: upper conifer whorl
            const k=i-10, a=spin+.85+k*(tau/3);
            const rad=.66*r;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(6.45+(k%2)*.30)*r;
            rx=.18; ry=a+Math.PI*.5; rz=.08*Math.cos(a);
            cw=3.25*r; ch=3.35*r;
            lift=.72+(k%2)*.08; shade=.96+(k%2)*.05;
          }else{
            // Tier 4: tapered evergreen spire apex
            const k=i-13, a=spin+k*Math.PI*.5;
            px=x+Math.cos(a)*.10*r; pz=z+Math.sin(a)*.10*r;
            py=y+8.25*r;
            rx=0; ry=a; rz=0;
            cw=2.45*r; ch=3.45*r;
            lift=.94+k*.05; shade=1.05;
          }
          dirTmp.set(px-x,(py-crownCenterY)*.9+.45*r,pz-z).normalize();
        }else{
          // Broad-crowned Indiana oak / maple / elm / ornamental volumetric dome
          const hScale=ornamental?.78:1.0, wScale=(ornamental?.85:1.0)*spread;
          const hLift=hScale*tall, cH=hScale*Math.sqrt(tall);
          if(i<3){
            // Inner self-shadowed core volume (prevents hollow center gaps from any viewing angle)
            const a=spin+i*(tau/3)+.30;
            const rad=(.26+(i%2)*.18)*r*wScale;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(4.50+i*.48)*hLift*r;
            rx=i===0?.84:.44*Math.sin(a); ry=a; rz=.24*Math.cos(a);
            cw=5.0*wScale*r; ch=4.35*cH*r;
            lift=.10+i*.07; shade=.60+i*.04;
          }else if(i<9){
            // Full spreading lower-mid bough skirt (6 layered cards, lifted for clean walk-under clearance)
            const k=i-3, a=spin+k*(tau/6)+(k%2?.15:-.12);
            const rad=(1.60+(k%3)*.24)*r*wScale;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(4.18+(k%2)*.38+(k%3)*.15)*hLift*r;
            rx=.42+(k%2)*.18; ry=a+Math.PI*.5; rz=.20*Math.cos(a);
            cw=(4.95+(k%2)*.36)*wScale*r; ch=(3.90+(k%3)*.16)*cH*r;
            lift=.38+(k%3)*.09; shade=.82+(k%3)*.05;
          }else if(i<14){
            // Sunlit upper-mid crown shoulder tufts (5 layered cards, broad rounded oak/maple shoulders)
            const k=i-9, a=spin+.42+k*(tau/5);
            const rad=(1.16+(k%2)*.34)*r*wScale;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(5.60+(k%3)*.34)*hLift*r;
            rx=-.34-(k%2)*.18; ry=a+Math.PI*.5; rz=.18*Math.sin(a);
            cw=(4.78+(k%2)*.32)*wScale*r; ch=(3.92+(k%2)*.22)*cH*r;
            lift=.70+(k%3)*.08; shade=.96+(k%3)*.05;
          }else{
            // Rounded sunlit crown dome cap
            const a=spin+1.1;
            px=x+Math.cos(a)*.18*r*wScale; pz=z+Math.sin(a)*.18*r*wScale;
            py=y+6.68*hLift*r;
            rx=.62; ry=a; rz=.15;
            cw=5.05*wScale*r; ch=3.85*cH*r;
            lift=.98; shade=1.08;
          }
          dirTmp.set(px-x,(py-crownCenterY)*1.15+.55*r,pz-z).normalize();
        }

        pose.position.set(px,py,pz);
        pose.rotation.set(rx,ry,rz);
        pose.scale.set(cw,ch,1);
        pose.updateMatrix();
        mesh.setMatrixAt(index,pose.matrix);
        mesh.setColorAt(index,tint.set(color).multiplyScalar(shade));
        kinds[index]=(conifer?1:0)+(close?0:2);
        lifts[index]=lift;
        dirs[index*3]=dirTmp.x;
        dirs[index*3+1]=dirTmp.y;
        dirs[index*3+2]=dirTmp.z;
      }
    }
    mesh.castShadow=close;
    if(close)mesh.customDepthMaterial=depth;
    scene.add(mesh);
    return mesh;
  }

  for(const chunk of trees.values()){
    const {list}=chunk;
    const bark=new T.InstancedMesh(branch,trunk,list.length);
    for(let i=0;i<list.length;i++){
      const {x,y,z,r,tall=1,spin,conifer}=list[i];
      pose.position.set(x,y,z);
      pose.rotation.set(0,spin,0);
      pose.scale.set(r*(conifer?.88:1),r*(conifer?1.15:tall),r*(conifer?.88:1));
      pose.updateMatrix();
      bark.setMatrixAt(i,pose.matrix);
    }
    bark.castShadow=true;
    scene.add(bark);
    cameraChunks.push({...chunk,bark,near:cardBatch(list,true),far:cardBatch(list,false)});
  }

  // Spatial helper to keep foundation hedges clear of building entrances & paved roads/walkways
  const entranceGrid=new Map();
  if(world.entrances){
    for(const e of world.entrances)collect(entranceGrid,e.x,e.z,12,e);
  }
  function nearEntrance(x,z,minDist=3.8){
    const cx=Math.floor(x/12),cz=Math.floor(z/12);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const bucket=entranceGrid.get((cx+dx)+','+(cz+dz));
      if(!bucket)continue;
      for(const e of bucket.list)if(Math.hypot(x-e.x,z-e.z)<minDist)return true;
    }
    return false;
  }
  const roadGrid=new Map();
  for(const [type,name,rawWidth,line] of world.roads){
    if(type==='corridor'||/tunnel/i.test(name||''))continue;
    let width=rawWidth;
    if(type==='pedestrian'&&line.length){
      const mid=line[line.length>>1];
      if(/3rd street/i.test(name||''))width=Math.max(width,5.6);
      else if(mid[0]>-20&&mid[0]<28&&mid[1]>50&&mid[1]<305)width=Math.max(width,8.4);
    }
    const pad=width*.5+.55;
    for(let i=1;i<line.length;i++){
      const [ax,az]=line[i-1],[bx,bz]=line[i],len=Math.hypot(bx-ax,bz-az);
      if(len<.2)continue;
      const seg=[ax,az,bx,bz,pad];
      for(let d=0;d<=len;d+=14)collect(roadGrid,ax+(bx-ax)*d/len,az+(bz-az)*d/len,18,seg);
    }
  }
  function onRoad(x,z,extra=0){
    const cx=Math.floor(x/18),cz=Math.floor(z/18);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const bucket=roadGrid.get((cx+dx)+','+(cz+dz));
      if(!bucket)continue;
      for(const [ax,az,bx,bz,pad] of bucket.list){
        const vx=bx-ax,vz=bz-az,l2=vx*vx+vz*vz||1;
        const t=T.MathUtils.clamp(((x-ax)*vx+(z-az)*vz)/l2,0,1);
        if(Math.hypot(x-(ax+vx*t),z-(az+vz*t))<pad+extra)return true;
      }
    }
    return false;
  }

  // Spatial index of excluded OSM polygons (parking lots, water, athletic pitches, golf fairways/greens/tees)
  const excludedBushAreas=new Map();
  const gardenAreas=[];
  const parkWoodAreas=[];
  for(const [type,ring] of world.areas||[]){
    if(!ring||ring.length<3)continue;
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(const [px,pz] of ring){
      if(px<minX)minX=px; if(px>maxX)maxX=px;
      if(pz<minZ)minZ=pz; if(pz>maxZ)maxZ=pz;
    }
    const box=[minX,minZ,maxX,maxZ];
    const golfKind=classifyGolfArea(type,ring);
    if(type==='parking'||type==='water'||type==='pitch'||type==='recreation_ground'||golfKind==='fairway'||golfKind==='green'||golfKind==='tee'){
      const rec={box,ring};
      for(let gx=Math.floor(minX/80);gx<=Math.floor(maxX/80);gx++)
        for(let gz=Math.floor(minZ/80);gz<=Math.floor(maxZ/80);gz++)
          collect(excludedBushAreas,gx*80+40,gz*80+40,80,rec);
    }else if(type==='garden'){
      gardenAreas.push({box,ring});
    }else if(type==='park'||type==='wood'||type==='forest'){
      parkWoodAreas.push({type,box,ring});
    }
  }
  function inExcludedBushArea(x,z){
    const bucket=excludedBushAreas.get(Math.floor(x/80)+','+Math.floor(z/80));
    if(!bucket)return false;
    for(const a of bucket.list){
      if(x<a.box[0]||x>a.box[2]||z<a.box[1]||z>a.box[3])continue;
      if(inRing(x,z,a.ring))return true;
    }
    return false;
  }

  // Comprehensive hardscape, plaza, patio, pond, track, and bespoke-landscape exclusion check
  function onPlazaOrHardscape(x,z){
    if(Math.hypot(x-.8,z+4.7)<19.2)return true;          // Engineering Fountain Plaza
    if(Math.hypot(x+22.7,z-146)<11.2)return true;        // Bell Tower Plaza
    if(Math.hypot(x+31.15,z-168.85)<15.0)return true;    // Sinninger Reflecting Pool
    if(x>-2&&x<22&&z>108&&z<162)return true;             // WALC West Entry Plaza
    if(Math.hypot(x-162.8,z-310.7)<12.0)return true;     // Clapping Circle stone patio
    if(Math.hypot(x+173,z-397.1)<12.5)return true;       // Loeb Fountain / Founders Park Plaza
    if(Math.hypot(x+76.3,z-367.5)<6.8||Math.hypot(x+65.3,z-367.5)<5.8)return true; // John Purdue Fountain & Gravesite
    if(Math.hypot(x+237.2,z+294.2)<10.5)return true;     // Gateway to the Future Arch Plaza
    {
      const sx=x+237.2, sz=z+294.2, al=sx*.638+sz*.770, pe=-sx*.770+sz*.638;
      if(al>-4&&al<334&&Math.abs(pe)<3.1)return true;    // Stadium Mall split bike + pedestrian promenade
      for(const [cx,cz] of [[-202.9,-253.3],[-158.2,-198.9],[-117.1,-148.8],[-73.0,-95.4]]){
        const bx=x-cx, bz=z-cz, bu=bx*.638+bz*.770, bv=-bx*.770+bz*.638;
        if(Math.abs(bu)<3.3&&Math.abs(bv)<11.0)return true; // Stadium Mall 4 brick cross-intersections
      }
    }
    if(Math.hypot(x+4.8,z-395.5)<13.5)return true;       // Memorial Mall East / Stewart Plaza
    if(Math.hypot(x+224.2,z-126)<7.5)return true;        // Freedom Square
    if(x>65&&x<112&&z>-80&&z<-46)return true;            // MSEE SW atrium landing & stairs
    if(x>175&&x<288&&z>430&&z<468)return true;           // PMU South Terraces
    if(isStewartPmuHardscape(x,z))return true;           // 2025 Stewart-PMU Courtyard concrete & brick bike lane
    if(x>295&&x<720&&z>315&&z<675)return true;           // Chauncey Village urban sidewalks & plazas
    if(x>304&&x<319.4&&z>32.5&&z<45.5)return true;       // Delta Tau Delta purple/gold basketball court
    if(isChaunceyPodiumZone(x,z))return true;            // Rise on Chauncey & Hub on Campus retail terraces/colonnade
    {
      const ox=x+54.30, oz=z-40.05, hu=ox*.64475+oz*.76439, hv=-ox*.76439+oz*.64475;
      if(hu>-36&&hu<35&&hv>9&&hv<24.5)return true;       // Hovde-Elliott paved breezeway courtyard
    }
    return false;
  }

  const [bWest,bNorth,bEast,bSouth]=world.bounds;
  function inExtraBushExclusion(x,z){
    if(x<bWest+12||x>bEast-12||z<bNorth+12||z>bSouth-12)return true;
    if(x<-1000&&z>1050)return true;                      // KLAF Airport approach & airfield
    if(isUnionTerracePit(x,z)||isUnionTerraceSurface(x,z))return true;
    if(isInHicksPit(x,z)||isHicksPitSurface(x,z))return true;
    if(isInWlplPit(x,z)||isWlplPitSurface(x,z)||isWlplTreeExclusion(x,z))return true;
    if(isKrachStructureTreeExclusion(x,z))return true;
    if(isInDsigPatio(x,z)||isNwChapterTreeExclusion(x,z))return true;
    if(isPmuEntranceSurface('footway',x,z))return true;
    if(isCircleKForecourt(x,z))return true;
    if(isHaasPlazaTreeExclusion(x,z))return true;
    if(isSlayterBowlTreeExclusion(x,z))return true;
    if(isWinifredParkerPlazaExclusion(x,z))return true;
    if(x>-298&&x<-246&&z>48&&z<148)return true;          // Lawson Hall bespoke embankment & Third St median
    if(x>-534&&x<-472&&z>8&&z<44)return true;            // Frieda Parker Hall 4th St retail patios
    if(x>-390&&x<-290&&z>-400&&z<-325)return true;       // Cary Quad forecourt & Tudor portals
    if(x>-198&&x<-163&&z>-291&&z<-260)return true;       // Neil Armstrong Kirk Plaza & Moon Footprints
    if(x>273&&x<292&&z>372&&z<450)return true;           // PMU East driveway & porte-cochere
    if(x>264&&x<284&&z>480&&z<502)return true;           // State & Grant Gateway Arch
    if(x>-812&&x<-692&&z>-306&&z<-104)return true;       // Dave Rankin Track
    if(x>-1236&&x<-1060&&z>-116&&z<34)return true;       // Purdue IM Fields (soccer & flag football)
    if(x>110&&x<275&&z>-875&&z<-740)return true;         // WLHS Track
    if(x>446&&x<522&&z>728&&z<774)return true;           // Tommy Johnston Park courts & playground
    if(x>-661&&x<-561&&z>38&&z<91)return true;           // Krach Lawn open central grass
    if(x>301&&x<357&&z>250&&z<297)return true;           // University Church courtyard
    if(Math.hypot(x+64.6,z-117.8)<7.5)return true;       // Hail Purdue Wall sightline
    {
      const hox=x+54.30, hoz=z-40.05, hu=hox*.64475+hoz*.76439, hv=-hox*.76439+hoz*.64475;
      if(Math.abs(hu)<13.5&&hv>-25.5&&hv<-8.0)return true; // Hovde Hall grand NE portico & limestone stairs
    }
    if(Math.hypot(x+764,z-761.5)<18.5)return true;       // Discovery Park VOSS Sun plaza
    if(Math.hypot(x-1255.2,z-883.5)<23||Math.hypot(x-1220,z-932.2)<13.5)return true; // Tapawingo Oval & Fountain
    if(nearDormEntrance(x,z,5.5)||nearPortalClearZone(x,z,true)||nearGreekPortico(x,z,true))return true; // Keep all residence hall, landmark & Greek/Co-op portals clear of doorway shrubs
    return false;
  }

  function clearOfBuildings(x,z,r=0.56){
    return !(world.buildingAt(x,z)||world.buildingAt(x+r,z)||world.buildingAt(x-r,z)||world.buildingAt(x,z+r)||world.buildingAt(x,z-r));
  }

  // Foundation hedges, real OSM garden beds & curated campus ornamental bushes
  const greenery=new Map(), shrubOccupied=new Set();
  function canPlaceBush(x,z,roadPad=0.52,wallPad=0.54,allowPaved=false){
    if(inExtraBushExclusion(x,z)||onPlazaOrHardscape(x,z)||inExcludedBushArea(x,z))return false;
    if(!allowPaved&&world.isPavedLandcover?.(x,z))return false;
    if(!clearOfBuildings(x,z,wallPad)||nearEntrance(x,z,5.2)||onRoad(x,z,roadPad))return false;
    return true;
  }
  function addBush(x,z,yaw,sx,sy,sz,paletteName='boxwood',spacingCell=1.85,roadPad=0.48,wallPad=0.52,allowPaved=false){
    const key=Math.round(x/spacingCell)+','+Math.round(z/spacingCell);
    if(shrubOccupied.has(key)||!canPlaceBush(x,z,roadPad,wallPad,allowPaved))return false;
    shrubOccupied.add(key);
    const pal=BUSH_PALETTES[paletteName]||BUSH_PALETTES.boxwood;
    const col=pal[Math.floor(hash(x,z,409)*(pal.length-.001))];
    const kind=paletteName==='evergreen'?1:0;
    collect(greenery,x,z,180,[x,z,yaw,sx,sy,sz,col,kind]);
    return true;
  }

  // Layer 1: Exact polygon-edge foundation hedges along real OSM building rings
  for(const building of world.buildings){
    if(SKIP_BUSH_BUILDING_IDS.has(building.id))continue;
    if(building.name&&SKIP_BUSH_NAME_RE.test(building.name))continue;
    const ring=building.ring;
    if(!ring||ring.length<3)continue;
    const [bw,bn,be,bs]=building.box;
    const spanW=be-bw, spanD=bs-bn;
    const maxSpan=Math.max(spanW,spanD);
    if(maxSpan<7.5||(building.top-building.y)<3.4)continue; // skip sheds & detached carports
    const cx=building.x, cz=building.z;
    if(cx<-1000&&cz>1050)continue; // skip airport
    if(cx>295&&cx<720&&cz>315&&cz<675)continue; // skip dense urban Chauncey storefronts
    if(cx>330&&cx<630&&cz>=675&&cz<795)continue; // West Wood St block already has bespoke hedges/lawns

    const isFormal=FORMAL_HEDGE_IDS.has(building.id);
    const isCampusHall=isFormal||Boolean(building.name&&(maxSpan>=18||/Hall|Center|Laboratory|Building|Library|Chapel|Church|House|Quad|Towers|Commons|Residence/i.test(building.name)));
    // Keep dense residential neighborhoods tasteful & budget-friendly (~32% of outer houses get foundation shrubs)
    if(!isCampusHall&&hash(cx,cz,701)>0.32)continue;

    // Pick a coherent foundation palette per building (boxwood vs evergreen yew, occasional subtle accent)
    const bRoll=hash(cx,cz,523);
    const primaryPal=bRoll<0.48?'evergreen':bRoll<0.86?'boxwood':'hydrangea';
    const accentPal=bRoll<0.35?'barberry':'spirea';
    const step=isFormal?1.75:isCampusHall?2.35:2.85;
    const maxPerBldg=isFormal?22:isCampusHall?12:4;
    let placedForBldg=0;

    for(let i=0;i<ring.length&&placedForBldg<maxPerBldg;i++){
      const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%ring.length];
      const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
      if(len<3.6)continue;
      const tx=dx/len, tz=dz/len;
      // Determine true outward unit normal regardless of polygon winding
      const mx=(ax+bx)*.5, mz=(az+bz)*.5;
      let nx=tz, nz=-tx;
      const hitPos=world.buildingAt(mx+nx*.65,mz+nz*.65)?.id===building.id;
      const hitNeg=world.buildingAt(mx-nx*.65,mz-nz*.65)?.id===building.id;
      if(hitPos&&!hitNeg){nx=-nx;nz=-nz;}
      else if(hitPos===hitNeg)continue; // internal seam or degenerate edge

      const edgeYaw=Math.atan2(tx,tz);
      const margin=Math.min(2.1,len*.25);
      // Intentional planting-bed rhythm: cohesive 2-4 bush beds separated by clean lawn breaks
      const phase=hash(cx+i*13,cz-i*7,19)*10;
      for(let d=margin;d<=len-margin&&placedForBldg<maxPerBldg;d+=step){
        const bedCycle=(d+phase)%8.2;
        if(isFormal){
          if(bedCycle>4.6)continue;
        }else if(isCampusHall){
          if(bedCycle>3.6)continue;
        }else{
          if(bedCycle>2.8||hash(ax+d,az+d,14)>0.62)continue;
        }
        const px=ax+tx*d, pz=az+tz*d;
        const off=0.88+hash(px,pz,41)*0.14;
        const sxPos=px+nx*off, szPos=pz+nz*off;
        // Exact wall-anchoring double check: stepping inward 1.35m MUST hit this exact building
        if(world.buildingAt(sxPos-nx*1.35,szPos-nz*1.35)?.id!==building.id)continue;
        const isBedEnd=(bedCycle<step*0.85||bedCycle>3.6)&&isFormal&&hash(px,pz,83)>0.62;
        const pal=isBedEnd?accentPal:primaryPal;
        const scaleW=isFormal?(1.05+hash(px,pz,201)*.24):(0.88+hash(px,pz,201)*.28);
        const scaleH=isFormal?(0.76+hash(px,pz,205)*.19):(0.67+hash(px,pz,205)*.23);
        const scaleD=0.74+hash(px,pz,209)*.16;
        if(addBush(sxPos,szPos,edgeYaw+(hash(px,pz,91)-.5)*.24,scaleW,scaleH,scaleD,pal,1.45,0.65,0.48,isFormal||isCampusHall)){
          placedForBldg++;
        }
      }
    }
  }

  // Layer 2: Real OpenStreetMap landscaped campus garden beds (101 real OSM garden polygons)
  const gardenPalettes=['boxwood','hydrangea','spirea','barberry','evergreen'];
  for(const {box:[gx0,gz0,gx1,gz1],ring} of gardenAreas){
    // Reserve OSM #839 (PMU south "PURDUE" clipped evergreen topiary bed) & Hello Walk East outer beds for sculpted hedges
    if(gx0>220&&gx1<236&&gz0>460&&gz1<468)continue;
    if(gx0>-17&&gx1<-6&&gz0>379&&gz1<412)continue;
    const w=gx1-gx0, d=gz1-gz0;
    if(w<1.8||d<1.8)continue;
    const area=w*d;
    const cap=Math.min(10,Math.max(2,Math.round(area/26)));
    const bedPal=gardenPalettes[Math.floor(hash(gx0,gz0,613)*(gardenPalettes.length-.001))];
    const altPal=gardenPalettes[(Math.floor(hash(gx0,gz0,613)*5)+2)%gardenPalettes.length];
    let placed=0;
    const tries=cap*4;
    for(let t=0;t<tries&&placed<cap;t++){
      const rx=gx0+0.6+hash(gx0+t*7.3,gz0+t*3.1,733)*Math.max(0.1,w-1.2);
      const rz=gz0+0.6+hash(gx0+t*2.9,gz0+t*8.7,739)*Math.max(0.1,d-1.2);
      if(!inRing(rx,rz,ring))continue;
      const pal=hash(rx,rz,743)<0.72?bedPal:altPal;
      if(addBush(rx,rz,hash(rx,rz,751)*tau,0.82+hash(rx,rz,757)*.38,0.72+hash(rx,rz,761)*.36,0.82+hash(rx,rz,769)*.34,pal,1.9,0.52,0.62)){
        placed++;
      }
    }
  }

  // Layer 3: Subtle understory shrubs along real OSM park & woodland lawn borders (Hort Park, Arboretum, Windsor, parks)
  for(const {type,box:[px0,pz0,px1,pz1],ring} of parkWoodAreas){
    const cx=(px0+px1)*.5, cz=(pz0+pz1)*.5;
    if(cx<-1000&&cz>1050)continue;
    const isPark=type==='park';
    const maxEdgeBushes=isPark?10:12;
    let placed=0;
    for(let i=0;i<ring.length&&placed<maxEdgeBushes;i++){
      const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%ring.length];
      const len=Math.hypot(bx-ax,bz-az);
      if(len<10)continue;
      const nx=(bz-az)/len, nz=-(bx-ax)/len;
      for(let d=6;d<len-4&&placed<maxEdgeBushes;d+=14){
        const ex=ax+(bx-ax)*d/len, ez=az+(bz-az)*d/len;
        if(hash(ex,ez,811)>0.42)continue;
        const inset=2.6+hash(ex,ez,821)*3.2;
        const bxPos=inRing(ex+nx*inset,ez+nz*inset,ring)?ex+nx*inset:ex-nx*inset;
        const bzPos=inRing(ex+nx*inset,ez+nz*inset,ring)?ez+nz*inset:ez-nz*inset;
        if(!inRing(bxPos,bzPos,ring))continue;
        const pal=hash(bxPos,bzPos,827)<0.45?'evergreen':hash(bxPos,bzPos,829)<0.8?'hydrangea':'spirea';
        if(addBush(bxPos,bzPos,hash(bxPos,bzPos,839)*tau,0.95+hash(bxPos,bzPos,853)*.45,0.85+hash(bxPos,bzPos,857)*.42,0.95+hash(bxPos,bzPos,859)*.42,pal,3.2,0.85,1.2)){
          placed++;
        }
      }
    }
  }

  // Curated iconic Purdue campus ornamental beds (every single point still verified through canPlaceBush!)
  const ornamentalBeds=[
    // Engineering Mall lush lawn corners outside the 19.2m Fountain Plaza
    [-19.5,-17.5,.6,'boxwood'],[-21.2,-15.8,.6,'barberry'],[21.2,-17.2,-.6,'boxwood'],[22.6,-15.4,-.6,'spirea'],
    [-20.8,8.8,-.5,'evergreen'],[-22.2,7.0,-.5,'boxwood'],[22.0,8.6,.5,'evergreen'],[23.5,6.8,.5,'barberry'],
    // Bell Tower grove outer manicured pockets (outside 11.2m brick plaza & 15m Sinninger Pond)
    [-9.5,146.5,1.57,'boxwood'],[-9.5,149.2,1.57,'evergreen'],[-35.8,144.0,1.57,'boxwood'],[-35.8,146.8,1.57,'hydrangea'],
    // Memorial Mall / Oval Drive lawn framing accents
    [-88.0,342.0,.1,'boxwood'],[-85.5,342.2,.1,'barberry'],[-42.0,342.0,-.1,'boxwood'],[-39.5,342.2,-.1,'spirea'],
  ];
  for(const [x,z,yaw,pal] of ornamentalBeds){
    addBush(x,z,yaw,1.02+hash(x,z,301)*.24,.88+hash(x,z,305)*.22,0.98,pal,1.65,0.52,0.60);
  }

  const hedges=[];
  const hedgeMaterial=bushMaterial(foliage,windTime,world.snowCover);
  const bushBaseGeo=bushCardGeometry();
  const sampleBushGround=(x,z)=>Math.min(
    world.ground(x,z),
    world.ground(x+.38,z),
    world.ground(x-.38,z),
    world.ground(x,z+.38),
    world.ground(x,z-.38)
  );
  for(const chunk of greenery.values()){
    // Deterministic Fisher-Yates shuffle so Medium-tier 68% count stays evenly distributed across all buildings & beds
    for(let i=chunk.list.length-1;i>0;i--){
      const a=chunk.list[i];
      const j=Math.floor(hash(a[0],a[1],907+i)*(i+1));
      chunk.list[i]=chunk.list[j];
      chunk.list[j]=a;
    }
    const count=chunk.list.length;
    const chunkGeo=new T.BufferGeometry();
    for(const attrName of Object.keys(bushBaseGeo.attributes)){
      chunkGeo.setAttribute(attrName,bushBaseGeo.attributes[attrName]);
    }
    if(bushBaseGeo.index)chunkGeo.setIndex(bushBaseGeo.index);
    const kinds=new Float32Array(count);
    const mesh=new T.InstancedMesh(chunkGeo,hedgeMaterial,count);
    mesh.castShadow=false;
    mesh.receiveShadow=true;
    chunk.list.forEach(([x,z,yaw,sx,sy,sz,col,kind],i)=>{
      pose.position.set(x,sampleBushGround(x,z)+.22,z);
      pose.rotation.set(0,yaw,0);
      pose.scale.set(sx,sy,sz);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,tint.set(col));
      kinds[i]=kind;
    });
    chunkGeo.setAttribute('bushKind',new T.InstancedBufferAttribute(kinds,1));
    scene.add(mesh);
    hedges.push({...chunk,mesh});
  }

  // Layer 4: Verified real-world Purdue clipped architectural hedges (Google Earth 3D + Street View audit)
  // Built as lean distance-culled vertex-colored meshes (+1-2 draw calls when nearby, ~3.6k tris total, <0.15 MB RAM).
  const clippedHedges=[];
  {
    const clippedBuckets=new Map();
    const unitBox=new T.BoxGeometry(1,1,1).toNonIndexed();
    unitBox.deleteAttribute('uv');
    const unitGlobe=new T.IcosahedronGeometry(1,1).toNonIndexed();
    unitGlobe.deleteAttribute('uv');

    const HEDGE_STYLES={
      yew:{body:'#223d24',top:'#315332',mulch:'#3b3026'},
      boxwood:{body:'#2e4f30',top:'#3f663c',mulch:'#3f342a'},
      chartreuse:{body:'#567437',top:'#6c8c44',mulch:'#42362b'},
    };

    function paintGeo(geo,hex,tintScale=1){
      const count=geo.attributes.position.count;
      const colors=new Float32Array(count*3);
      tint.set(hex).multiplyScalar(tintScale);
      for(let i=0;i<count;i++)tint.toArray(colors,i*3);
      geo.setAttribute('color',new T.BufferAttribute(colors,3));
      return geo;
    }

    function pushClippedPart(zoneKey,cx,cz,geo,hex,tintScale=1){
      let b=clippedBuckets.get(zoneKey);
      if(!b){b={x:cx,z:cz,parts:[]};clippedBuckets.set(zoneKey,b);}
      b.parts.push(paintGeo(geo,hex,tintScale));
    }

    function pushSlopedHedgeSegment(zoneKey,ax,az,bx,bz,width,height,styleName='yew',checkSafe=true){
      const dx=bx-ax, dz=bz-az, fullLen=Math.hypot(dx,dz);
      if(fullLen<0.35)return;
      const subs=Math.max(1,Math.ceil(fullLen/5.5));
      const style=HEDGE_STYLES[styleName]||HEDGE_STYLES.yew;
      for(let s=0;s<subs;s++){
        const t0=s/subs, t1=(s+1)/subs;
        const x0=ax+dx*t0, z0=az+dz*t0;
        const x1=ax+dx*t1, z1=az+dz*t1;
        const mx=(x0+x1)*.5, mz=(z0+z1)*.5;
        if(checkSafe&&(onRoad(mx,mz,0.38)||world.buildingAt(mx,mz)||nearEntrance(mx,mz,3.8)))continue;
        const len=Math.hypot(x1-x0,z1-z0);
        const theta=Math.atan2(-(z1-z0),x1-x0);
        const gA=world.ground(x0,z0)+0.29;
        const gB=world.ground(x1,z1)+0.29;
        const avgG=(gA+gB)*.5;
        const slope=(gB-gA)/len;
        const embed=0.22;
        const bodyH=height*0.76;
        const crownH=height*0.26;
        const shade=0.95+hash(mx,mz,611)*0.10;

        const addSlopedBox=(bxLen,bh,bw,yCenter,hex,sc)=>{
          const g=unitBox.clone().scale(bxLen,bh,bw);
          if(Math.abs(slope)>0.0005){
            const pos=g.attributes.position;
            for(let k=0;k<pos.count;k++)pos.setY(k,pos.getY(k)+pos.getX(k)*slope);
            g.computeVertexNormals();
          }
          g.rotateY(theta).translate(mx,yCenter,mz);
          pushClippedPart(zoneKey,mx,mz,g,hex,sc);
        };

        // Dark mulch base skirt embedded into sloped lawn so zero floating seams appear
        addSlopedBox(len+0.18,0.08+embed,width+0.24,avgG+0.04-(0.08+embed)*.5,style.mulch,1);
        // Tightly sheared lower hedge body
        addSlopedBox(len+0.12,bodyH+embed*.5,width,avgG+bodyH*.5-embed*.25,style.body,shade);
        // Slightly tapered sun-lit clipped top crown
        addSlopedBox(len+0.06,crownH,width*0.84,avgG+bodyH+crownH*.42,style.top,shade);
      }
    }

    function pushHedgePolyline(zoneKey,pts,width,height,styleName='yew',checkSafe=true){
      for(let i=0;i<pts.length-1;i++){
        pushSlopedHedgeSegment(zoneKey,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],width,height,styleName,checkSafe);
      }
    }

    // Helper: trace inward-offset perimeter edges of an OSM grass ring facing a landmark center
    function traceRingFacingEdges(zoneKey,ring,cx,cz,maxMidR,inset,endTrim,width,height,styleName='yew'){
      const n=ring.length;
      for(let i=0;i<n;i++){
        const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%n];
        const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
        if(len<endTrim*2+0.7)continue;
        const mx=(ax+bx)*.5, mz=(az+bz)*.5;
        if(Math.hypot(mx-cx,mz-cz)>maxMidR)continue;
        let nx=-dz/len, nz=dx/len;
        if(!inRing(mx+nx*0.45,mz+nz*0.45,ring)){nx=-nx;nz=-nz;}
        if(!inRing(mx+nx*inset,mz+nz*inset,ring))continue;
        const ux=dx/len, uz=dz/len;
        const sx=ax+ux*endTrim+nx*inset, sz=az+uz*endTrim+nz*inset;
        const ex=bx-ux*endTrim+nx*inset, ez=bz-uz*endTrim+nz*inset;
        pushSlopedHedgeSegment(zoneKey,sx,sz,ex,ez,width,height,styleName,true);
      }
    }

    // 1. Engineering Fountain (0.8, -4.7): continuous dark evergreen yew hedges directly behind
    // all 6 outer curved Indiana-limestone seating walls & pineapple-finial piers
    const ENG_X=0.75, ENG_Z=-4.7;
    // 2. Purdue Bell Tower (-22.7, 145.9): continuous dark yew hedge wrapping all 4 plaza-rim grass rings
    const BELL_X=-22.7, BELL_Z=145.9;
    for(const [type,ring] of world.areas){
      if(type!=='grass'||ring.length<4)continue;
      let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,rMin=Infinity,rMax=0,area2=0;
      for(let i=0;i<ring.length;i++){
        const [ax,az]=ring[i], [bx,bz]=ring[(i+1)%ring.length];
        if(ax<minX)minX=ax; if(ax>maxX)maxX=ax; if(az<minZ)minZ=az; if(az>maxZ)maxZ=az;
        area2+=ax*bz-bx*az;
        const rE=Math.hypot(ax-ENG_X,az-ENG_Z);
        if(rE<rMin)rMin=rE; if(rE>rMax)rMax=rE;
      }
      const area=Math.abs(area2)*.5;
      // Engineering Mall 6 outer fountain-ring terraces (matching eng-mall-terraces.js 'outer' class)
      if(minX>-48&&maxX<52&&minZ>-62&&maxZ<52&&area>=50&&area<900&&rMax>=31&&rMin<36){
        traceRingFacingEdges('eng_bell',ring,ENG_X,ENG_Z,38.8,1.05,0.88,0.92,1.02,'yew');
      }
      // Bell Tower 4 inner plaza-ring lawns (#990, #994, #995, #998)
      if(minX>-52&&maxX<-6&&minZ>118&&maxZ<176&&area>=60&&area<220){
        let bMin=Infinity;
        for(const [px,pz] of ring){const d=Math.hypot(px-BELL_X,pz-BELL_Z);if(d<bMin)bMin=d;}
        if(bMin<13.5){
          traceRingFacingEdges('eng_bell',ring,BELL_X,BELL_Z,15.6,0.92,0.72,0.88,0.96,'yew');
        }
      }
    }

    // 3. Memorial Mall Hello Walk East outer perimeter beds (#944 & #947) behind curved limestone walls
    // (area directly behind Class of 1917 piers remains open lawn per Street View)
    pushHedgePolyline('mem_mall',[[-14.6,384.6],[-11.8,386.4],[-8.3,384.8],[-8.3,381.4]],0.82,0.82,'boxwood',false);
    pushHedgePolyline('mem_mall',[[-14.2,406.5],[-11.5,405.0],[-8.1,406.2],[-8.1,409.6]],0.82,0.82,'boxwood',false);

    // 4. Founders Park West Edge (#448 & #449, west of Loeb Fountain / University Hall)
    pushHedgePolyline('mem_mall',[[-188.8,385.1],[-188.8,395.1]],0.82,0.78,'boxwood',true);
    pushHedgePolyline('mem_mall',[[-188.8,400.4],[-188.8,410.2]],0.82,0.78,'boxwood',true);

    // 5. Hovde Hall / Elliott Hall driveway median island (#1020)
    pushHedgePolyline('eng_bell',[[-106.5,32.5],[-100.2,27.6],[-92.8,27.9]],0.80,0.64,'boxwood',true);

    // 6. MSEE Front Courtyard diagonal approach twin dark yew hedge rows
    pushHedgePolyline('eng_bell',[[66.4,-54.2],[72.0,-58.9]],0.72,0.72,'yew',true);
    pushHedgePolyline('eng_bell',[[62.6,-58.6],[68.2,-63.3]],0.72,0.72,'yew',true);

    // 7. PMU South West Terrace promenade border hedge (cleanly south of z=460.6 walk on #837/#838)
    // Note: PMU's clipped "PURDUE" topiary bed (#839) is already built in src/landmarks/pmu-entrance.js.
    pushHedgePolyline('pmu_krannert',[[189.2,463.0],[215.6,463.0]],0.86,0.80,'yew',true);

    // 8. Krannert Building North Facade continuous low dark evergreen foundation hedge (broken at entry)
    pushHedgePolyline('pmu_krannert',[[209.0,516.7],[237.5,516.7]],0.78,0.68,'yew',true);
    pushHedgePolyline('pmu_krannert',[[247.5,516.7],[276.0,516.7]],0.78,0.68,'yew',true);

    // 9. Mitch Daniels Blvd low spreading chartreuse evergreen curb strips (strictly on grass medians)
    pushHedgePolyline('pmu_krannert',[[194.5,497.1],[218.0,497.1]],0.92,0.42,'chartreuse',true);
    pushHedgePolyline('pmu_krannert',[[225.0,497.1],[250.0,497.1]],0.92,0.42,'chartreuse',true);
    pushHedgePolyline('pmu_krannert',[[254.0,497.1],[263.0,497.1]],0.92,0.42,'chartreuse',true);

    // 10. Gateway to the Future Arch (-237.2, -294.2, yaw=0.88): neat clipped boxwood globes on clean lawn edges only
    {
      const gx=-237.2, gz=-294.2, yaw=0.88, cosY=Math.cos(yaw), sinY=Math.sin(yaw);
      for(const side of [-1,1]){
        for(let k=0;k<4;k++){
          const lx=side*(7.6+k*0.95);
          const lz=-1.8-k*0.32;
          const wx=gx+lx*cosY+lz*sinY;
          const wz=gz-lx*sinY+lz*cosY;
          if(onRoad(wx,wz,0.60)||onPlazaOrHardscape(wx,wz)||world.isPavedLandcover?.(wx,wz)||world.buildingAt(wx,wz))continue;
          const gy=world.ground(wx,wz)+0.29;
          const r=0.40+hash(wx,wz,631)*0.05;
          const h=0.58+hash(wx,wz,637)*0.07;
          const g=unitGlobe.clone().scale(r,h*.55,r).translate(wx,gy+h*.44,wz);
          pushClippedPart('north_cary',wx,wz,g,HEDGE_STYLES.boxwood.top,0.92+hash(wx,wz,641)*0.12);
        }
      }
    }

    // 12. Third St Mall West: Windsor Residence Halls parking screen hedges (#518, #706, #630) & Krach Lawn borders
    pushHedgePolyline('west_third',[[-660.0,148.5],[-624.5,148.8]],0.86,0.92,'yew',true);
    pushHedgePolyline('west_third',[[-611.5,149.2],[-605.5,149.3]],0.84,0.90,'yew',true);
    pushHedgePolyline('west_third',[[-564.8,150.2],[-560.4,161.5],[-555.2,171.8]],0.84,0.90,'yew',true);
    pushHedgePolyline('west_third',[[-663.0,128.4],[-636.0,128.4]],0.78,0.74,'yew',true);
    pushHedgePolyline('west_third',[[-620.0,128.4],[-598.5,128.4]],0.78,0.74,'yew',true);

    // 13. Cary Quad Tower Dr North screen hedge (north of CQNW & CQNE, broken cleanly at center walk)
    pushHedgePolyline('north_cary',[[-421.0,-465.4],[-360.5,-465.4]],0.84,0.94,'yew',true);
    pushHedgePolyline('north_cary',[[-346.5,-463.7],[-288.0,-463.7]],0.84,0.94,'yew',true);

    unitBox.dispose();
    unitGlobe.dispose();

    const clippedHedgeMaterial=new T.MeshLambertMaterial({vertexColors:true});
    clippedHedgeMaterial.onBeforeCompile=shader=>{
      shader.uniforms.uSnow=world.snowCover;
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec3 vHedgeN;')
        .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvHedgeN=objectNormal;');
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nuniform float uSnow;\nvarying vec3 vHedgeN;')
        .replace('#include <color_fragment>',`#include <color_fragment>
          float snowTop=uSnow*smoothstep(.45,.92,vHedgeN.y)*.65;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.92,.95,.99),snowTop);
        `);
    };

    for(const bucket of clippedBuckets.values()){
      if(!bucket.parts.length)continue;
      const merged=mergeGeometries(bucket.parts,false);
      for(const p of bucket.parts)p.dispose();
      merged.computeBoundingSphere();
      const mesh=new T.Mesh(merged,clippedHedgeMaterial);
      mesh.castShadow=false;
      mesh.receiveShadow=true;
      scene.add(mesh);
      const bs=merged.boundingSphere;
      clippedHedges.push({x:bs.center.x,z:bs.center.z,r:bs.radius,mesh});
    }
  }
  // Dedicated grass-blade clearance index using world.js exact widened widths + >=0.75m padding (leaves bushes untouched).
  const grassRoadGrid=new Map();
  const grassClosedPedPolys=[];
  function grassEffWidth(type,name,rawWidth,line){
    if(!line||line.length<2)return rawWidth;
    const closed=line.length>=4&&Math.hypot(line[0][0]-line[line.length-1][0],line[0][1]-line[line.length-1][1])<.8;
    let width=rawWidth;
    const mid=line[line.length>>1];
    if(type==='pedestrian'){
      if(closed)width=Math.max(width,6.0);
      else if(/3rd street/i.test(name||''))width=Math.max(width,5.6);
      else if(mid[0]>-20&&mid[0]<28&&mid[1]>50&&mid[1]<305)width=Math.max(width,8.4);
    }else if(type==='footway'&&!closed&&name!=='Stadium Mall'){
      const span=Math.hypot(line[line.length-1][0]-line[0][0],line[line.length-1][1]-line[0][1]);
      if(span>=4){
        if(mid[0]>280&&mid[0]<595&&mid[1]>355&&mid[1]<565)width=Math.max(width,3.6);
        else if(mid[0]>270&&mid[0]<315&&mid[1]>-260&&mid[1]<760)width=Math.max(width,3.3);
        else if((mid[0]>-10&&mid[0]<280&&mid[1]>455&&mid[1]<535)||(mid[0]>-690&&mid[0]<-150&&mid[1]>85&&mid[1]<185)||(mid[0]>-60&&mid[0]<190&&mid[1]>-135&&mid[1]<140))width=Math.max(width,3.1);
      }
    }
    return width;
  }
  for(const [type,name,rawWidth,line] of world.roads){
    if(type==='corridor'||/tunnel/i.test(name||'')||!line||line.length<2)continue;
    const closed=type==='pedestrian'&&line.length>=4&&Math.hypot(line[0][0]-line[line.length-1][0],line[0][1]-line[line.length-1][1])<.8;
    if(closed){
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
      for(const [px,pz] of line){if(px<x0)x0=px;if(px>x1)x1=px;if(pz<z0)z0=pz;if(pz>z1)z1=pz;}
      grassClosedPedPolys.push({box:[x0,z0,x1,z1],ring:line});
    }
    const width=grassEffWidth(type,name,rawWidth,line);
    const pad=width*.5+.78;
    for(let i=1;i<line.length;i++){
      const [ax,az]=line[i-1],[bx,bz]=line[i],len=Math.hypot(bx-ax,bz-az);
      if(len<.2)continue;
      const seg=[ax,az,bx,bz,pad];
      for(let d=0;d<=len;d+=10)collect(grassRoadGrid,ax+(bx-ax)*d/len,az+(bz-az)*d/len,18,seg);
      collect(grassRoadGrid,bx,bz,18,seg);
    }
  }
  function onGrassRoadOrPlaza(x,z){
    for(let i=0;i<grassClosedPedPolys.length;i++){
      const p=grassClosedPedPolys[i];
      if(x>=p.box[0]-.8&&x<=p.box[2]+.8&&z>=p.box[1]-.8&&z<=p.box[3]+.8&&inRing(x,z,p.ring))return true;
    }
    const cx=Math.floor(x/18),cz=Math.floor(z/18);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const bucket=grassRoadGrid.get((cx+dx)+','+(cz+dz));
      if(!bucket)continue;
      for(const [ax,az,bx,bz,pad] of bucket.list){
        const vx=bx-ax,vz=bz-az,l2=vx*vx+vz*vz||1;
        const t=T.MathUtils.clamp(((x-ax)*vx+(z-az)*vz)/l2,0,1);
        if(Math.hypot(x-(ax+vx*t),z-(az+vz*t))<pad)return true;
      }
    }
    return false;
  }
  function nearPavedLandcover(x,z){
    const fn=world.isPavedLandcover;
    if(!fn)return false;
    return fn(x,z)||fn(x+.75,z)||fn(x-.75,z)||fn(x,z+.75)||fn(x,z-.75);
  }
  const grassSpots=new Map();
  for(const [type,name,rawWidth,line] of world.roads){
    if(!['footway','path','pedestrian'].includes(type))continue;
    if(/tunnel/i.test(name||''))continue;
    const width=grassEffWidth(type,name,rawWidth,line);
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[ex,ez]=line[i],dx=ex-x,dz=ez-z,length=Math.hypot(dx,dz);
      if(length<.2)continue;
      for(let distance=2;distance<length;distance+=3.4){
        const sign=hash(x+distance,z,44)>.5?1:-1, off=sign*(width*.5+.95);
        const px=x+(dx*distance-dz*off)/length,pz=z+(dz*distance+dx*off)/length;
        if(!world.buildingAt(px,pz)&&!onGrassRoadOrPlaza(px,pz)&&!onPlazaOrHardscape(px,pz)&&!inExcludedBushArea(px,pz)&&!inExtraBushExclusion(px,pz)&&!nearPavedLandcover(px,pz))collect(grassSpots,px,pz,140,[px,pz]);
      }
    }
  }
  const blades=new T.BufferGeometry();
  blades.setAttribute('position',new T.Float32BufferAttribute([
    -.075,0,0,.075,0,0,-.035,.32,.052, 0,0,-.065,0,0,.065,.08,.27,-.02,
    -.10,0,.04,0,0,.03,-.12,.24,.11,
  ],3));
  blades.computeVertexNormals();
  const grassMaterial=new T.MeshLambertMaterial({color:'#ffffff',side:T.DoubleSide});
  grassMaterial.onBeforeCompile=shader=>{
    shader.uniforms.uTime=windTime;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef USE_INSTANCING
          float gp=instanceMatrix[3][0]*.23+instanceMatrix[3][2]*.17;
        #else
          float gp=0.0;
        #endif
        transformed.x+=sin(uTime*1.9+gp)*transformed.y*.16;
      `);
  };
  const grass=[];
  for(const chunk of grassSpots.values()){
    const mesh=new T.InstancedMesh(blades,grassMaterial,chunk.list.length);
    chunk.list.forEach(([x,z],i)=>{
      pose.position.set(x,world.ground(x,z)+.252,z);
      pose.rotation.set(0,hash(x,z,52)*tau,0);
      pose.scale.setScalar(.62+hash(x,z,125)*.68);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,tint.set(grassColors[i%grassColors.length]).multiplyScalar(.88));
    });
    scene.add(mesh);
    grass.push({...chunk,mesh});
  }

  let lastX=Infinity,lastZ=Infinity,lastTier=-1,lastSnow=-1;
  return (camera,runtime)=>{
    windTime.value=typeof runtime==='number'?runtime:performance.now()*.001;
    const {x,z}=camera.position,tier=library.tier.value,snowy=world.snowCover.value>.35?1:0;
    if(tier===lastTier&&snowy===lastSnow&&Math.abs(x-lastX)+Math.abs(z-lastZ)<8)return;
    lastX=x;lastZ=z;lastTier=tier;lastSnow=snowy;
    const nearDist=tier===2?72:52;
    const farDist=tier===2?405:tier===1?315:340;
    const hedgeDist=tier===2?104:68;
    const grassDist=tier===2?54:46;
    for(const chunk of cameraChunks){
      const distance=Math.hypot(x-chunk.x,z-chunk.z);
      const detailed=tier>0&&distance<nearDist;
      chunk.near.visible=detailed;
      chunk.bark.visible=detailed;
      chunk.far.visible=!detailed&&distance<farDist;
    }
    for(const chunk of hedges){
      const visible=tier>0&&Math.hypot(x-chunk.x,z-chunk.z)<hedgeDist;
      chunk.mesh.visible=visible;
      if(visible){
        chunk.mesh.count=tier===2?chunk.list.length:Math.ceil(chunk.list.length*.52);
      }
    }
    const clippedDist=tier===2?245:tier===1?165:145;
    for(const chunk of clippedHedges){
      chunk.mesh.visible=Math.hypot(x-chunk.x,z-chunk.z)<clippedDist+chunk.r;
    }
    for(const chunk of grass){
      const visible=tier>0&&!snowy&&Math.hypot(x-chunk.x,z-chunk.z)<grassDist;
      chunk.mesh.visible=visible;
      if(visible){
        chunk.mesh.count=Math.ceil(chunk.list.length*(tier===2?.62:.30));
      }
    }
  };
}
