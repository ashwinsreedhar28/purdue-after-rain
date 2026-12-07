import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { isStewartPmuCourtyardZone } from './landmarks/stewart-pmu-courtyard.js';
import { isCentennialPlanter } from './landmarks/centennial-mall.js';

const steel='#32383a', darkIron='#24292b', brushed='#586163';
const poleDark='#2d3336', poleMid='#42494d', poleCap='#646d72';
const board='#8d6443', boardDark='#7d573a';
const gold='#cfa856', goldMuted='#b89650';
const stoneBase='#8e8679', stoneWall='#b7ad9c', stoneCap='#ccc3b4', mulch='#33261d';
const material=new T.MeshLambertMaterial({vertexColors:true});
const transform=new T.Object3D();
const up=new T.Vector3(0,1,0);
const hash=(x,z,s)=>((Math.imul(Math.round(x*131)^(Math.round(z*73)<<7)^s,1597334677)>>>0)%8191)/8190;

function inPoly(x,z,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,zi]=ring[i],[xj,zj]=ring[j];
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/((zj-zi)||1e-9)+xi)inside=!inside;
  }
  return inside;
}

function model(build){
  const parts=[];
  function add(source,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const geometry=source.index?source.toNonIndexed():source;
    if(geometry!==source)source.dispose();
    if(rx)geometry.rotateX(rx);
    if(ry)geometry.rotateY(ry);
    if(rz)geometry.rotateZ(rz);
    const rgb=new T.Color(color),count=geometry.attributes.position.count;
    const colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)rgb.toArray(colors,i*3);
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    geometry.translate(x,y,z);
    parts.push(geometry);
  }
  build({
    box:(w,h,d,x,y,z,color,rx=0,ry=0,rz=0)=>add(new T.BoxGeometry(w,h,d),color,x,y,z,rx,ry,rz),
    cylinder:(a,b,h,x,y,z,color,segs=7,open=false,rx=0,ry=0,rz=0)=>add(new T.CylinderGeometry(a,b,h,segs,1,open),color,x,y,z,rx,ry,rz),
    rail:(radius,length,x,y,z,color,segs=5)=>add(new T.CylinderGeometry(radius,radius,length,segs,1,true).rotateZ(Math.PI/2),color,x,y,z),
    rod:(from,to,rt,rb,color,segs=5)=>{
      const a=new T.Vector3(...from),b=new T.Vector3(...to),d=b.clone().sub(a);
      const geo=new T.CylinderGeometry(rt,rb,d.length(),segs,1,true);
      geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()));
      add(geo,color,(a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5);
    },
    mound:(rad,sx,sy,sz,x,y,z,color)=>{
      const geo=new T.SphereGeometry(rad,5,4);
      geo.scale(sx,sy,sz);
      add(geo,color,x,y,z);
    },
  });
  const geometry=mergeGeometries(parts);
  parts.forEach(part=>part.dispose());
  return geometry;
}

// Warm slatted cedar wood + curved dark cast-iron legs & armrests
function bench(){
  return model(({box,rail,rod})=>{
    for(const x of [-.84,.84]){
      // Grounded foot pads sunk slightly into pavement/lawn
      box(.09,.12,.46,x,-.02,.02,darkIron);
      // Curved cast-iron front & rear leg uprights
      rod([x,.03,.19],[x,.45,.17],.032,.038,steel,5);
      rod([x,.03,-.18],[x,.46,-.20],.032,.038,steel,5);
      // Seat cradle & reclined backrest spine
      box(.056,.055,.46,x,.445,-.01,steel);
      rod([x,.45,-.21],[x,.93,-.30],.028,.034,steel,5);
      // Sculpted cast-iron armrest loop
      rod([x,.45,.19],[x,.65,.16],.024,.026,darkIron,5);
      rod([x,.65,.16],[x,.67,-.23],.026,.026,darkIron,5);
    }
    // Center leg support bracket & bottom tie rail
    box(.048,.43,.34,0,.22,-.02,darkIron);
    rail(.028,1.72,0,.24,-.04,steel,5);
    // Warm slatted cedar seat boards (ergonomic gentle slope)
    const seatZ=[-.175,-.048,.078,.202];
    seatZ.forEach((z,i)=>box(1.94,.044,.098,0,.485-.005*i,z,i%2?boardDark:board,.04));
    // Reclined slatted backrest boards
    const back=[[0,.635,-.245],[0,.765,-.270],[0,.892,-.294]];
    back.forEach(([x,y,z],i)=>box(1.94,.096,.042,x,y,z,i%2?boardDark:board,-.18));
  });
}

// Architectural Purdue campus trash/recycling receptacle with wood slats & rain hood
function bin(){
  return model(({box,cylinder})=>{
    cylinder(.255,.275,.14,0,-.01,0,darkIron,7,true);
    cylinder(.265,.235,.72,0,.40,0,steel,7,true);
    cylinder(.278,.278,.055,0,.76,0,goldMuted,7,false);
    cylinder(.275,.275,.045,0,.11,0,darkIron,7,true);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(.048,.58,.038,Math.sin(a)*.252,.43,Math.cos(a)*.252,i%2?'#5b4737':'#695340',0,a,0);
    }
    // Rain hood struts & beveled architectural canopy cap
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+Math.PI/4;
      box(.032,.14,.032,Math.sin(a)*.22,.85,Math.cos(a)*.22,darkIron);
    }
    cylinder(.14,.295,.11,0,.95,0,darkIron,7,false);
    cylinder(.145,.145,.025,0,1.01,0,brushed,7,false);
  });
}

// Helper: add a compact parked bicycle or turquoise Veo sit-down e-bike into a rack or corral
function addParkedBike({box,cylinder},ox,oz,ry,frameColor){
  const c=Math.cos(ry),s=Math.sin(ry);
  const px=(lx,lz)=>ox+lx*c+lz*s, pz=(lx,lz)=>oz-lx*s+lz*c;
  const tire='#1b2024',rim='#aeb7be',dark='#252b30';
  // Front & rear 700c wheels (6-seg low-poly, crisp at campus scale)
  for(const lz of [-.52,.52]){
    cylinder(.30,.30,.048,px(0,lz),.30,pz(0,lz),tire,6,false,0,ry,Math.PI/2);
    cylinder(.21,.21,.054,px(0,lz),.30,pz(0,lz),rim,6,false,0,ry,Math.PI/2);
  }
  // Lean box-tube diamond frame + fork + handlebars + saddle (~60% fewer tris than cylinders, identical silhouette)
  box(.038,.038,.56,px(0,.08),.73,pz(0,.08),frameColor,-.06,ry,0);
  box(.038,.038,.62,px(0,.10),.51,pz(0,.10),frameColor,.56,ry,0);
  box(.038,.52,.038,px(0,-.14),.58,pz(0,-.14),frameColor,-.20,ry,0);
  box(.040,.58,.040,px(0,.42),.60,pz(0,.42),frameColor,-.24,ry,0);
  box(.48,.032,.038,px(0,.30),.91,pz(0,.30),dark,0,ry,0);
  box(.13,.045,.22,px(0,-.17),.86,pz(0,-.17),dark,0,ry,0);
}
function addParkedVeo({box,cylinder},ox,oz,ry,lean=.08){
  const c=Math.cos(ry),s=Math.sin(ry);
  const px=(lx,lz)=>ox+lx*c+lz*s, pz=(lx,lz)=>oz-lx*s+lz*c;
  const teal='#20c8a4',dark='#1b2024',seat='#202428';
  // Chunky tires with signature matte-turquoise Veo wheel rims
  for(const lz of [-.48,.48]){
    cylinder(.19,.19,.082,px(0,lz),.19,pz(0,lz),dark,6,false,0,ry,Math.PI/2+lean);
    cylinder(.115,.115,.090,px(0,lz),.19,pz(0,lz),teal,6,false,0,ry,Math.PI/2+lean);
  }
  // Step-through turquoise chassis, steering column, handlebars, black moped seat & battery box
  box(.16,.075,.68,px(0,.02),.22,pz(0,.02),teal,0,ry,lean);
  box(.058,.74,.058,px(0,.39),.59,pz(0,.39),teal,-.20,ry,lean);
  box(.46,.036,.048,px(0,.30),.96,pz(0,.30),dark,0,ry,lean);
  box(.22,.10,.42,px(0,-.16),.71,pz(0,-.16),seat,0,ry,lean);
  box(.17,.24,.22,px(0,-.24),.51,pz(0,-.24),dark,0,ry,lean);
  box(.09,.04,.035,px(0,-.52),.41,pz(0,-.52),'#d93630',0,ry,lean);
}

// Sleek Purdue inverted-U-loop campus bike rack populated with 1 turquoise Veo + 2 commuter bicycles (+0 extra draw calls)
function rack(){
  return model(api=>{
    const {box,rail,rod}=api;
    // Twin flush anchor rails with deep-grounded foot plates (-0.14m skirt for off-pavement slopes)
    for(const z of [-.27,.27]){
      box(1.76,.035,.065,0,.018,z,darkIron);
      for(const x of [-.82,.82])box(.07,.24,.09,x,-.10,z,darkIron);
      box(.045,.042,.072,-.86,.02,z,goldMuted);
      box(.045,.042,.072,.86,.02,z,goldMuted);
    }
    // 4 clean inverted-U tubular hoops
    for(const x of [-.69,-.23,.23,.69]){
      rod([x,.02,-.27],[x,.60,-.27],.026,.028,steel,5);
      rod([x,.02,.27],[x,.60,.27],.026,.028,steel,5);
      rod([x,.60,-.27],[x,.72,-.16],.025,.026,brushed,5);
      rod([x,.60,.27],[x,.72,.16],.025,.026,brushed,5);
      rod([x,.72,-.16],[x,.72,.16],.026,.026,brushed,5);
    }
    rail(.016,1.42,0,.18,0,darkIron,5);
    // Parked turquoise Veo + 2 varied commuter bicycles tucked cleanly into 3 of the 4 hoops
    addParkedVeo(api,-.54,.04,.08,.07);
    addParkedBike(api,-.08,-.05,-.06,'#a83c38');
    addParkedBike(api,.38,.06,Math.PI+.09,'#35587c');
  });
}

// Dedicated 3-bike turquoise Veo Cosmo docking corral for major campus hubs (distance-culled, 0 calls at 210 W Wood St)
function veoCorral(){
  return model(api=>{
    addParkedVeo(api,-.82,.04,.06,.09);
    addParkedVeo(api,.02,-.05,-.05,.07);
    addParkedVeo(api,.84,.06,.11,.08);
  });
}

// Crisp black & Old Gold Purdue campus bollard
function bollard(){
  return model(({cylinder})=>{
    cylinder(.128,.142,.15,0,-.02,0,darkIron,7,false);
    cylinder(.088,.098,.78,0,.43,0,'#262b2d',8,true);
    cylinder(.097,.097,.048,0,.64,0,gold,8,true);
    cylinder(.095,.095,.048,0,.73,0,gold,8,true);
    cylinder(.082,.092,.045,0,.83,0,darkIron,8,true);
    cylinder(.035,.082,.040,0,.87,0,brushed,8,false);
  });
}

// Indiana-limestone low seat-wall planter with lush greenery top (1 instanced draw call)
function planterWall(){
  return model(({box,mound})=>{
    // Sunk weathered limestone footing so planters sit solidly on gentle grades
    box(3.38,.20,1.32,0,-.02,0,stoneBase);
    // Warm Indiana limestone ashlar wall body + crisp horizontal reveal groove
    box(3.24,.44,1.18,0,.28,0,stoneWall);
    box(3.16,.04,1.12,0,.50,0,stoneBase);
    // Overhanging beveled Indiana-limestone seat coping cap framing the soil recess
    box(3.40,.085,.25,0,.555,-.51,stoneCap);
    box(3.40,.085,.25,0,.555,.51,stoneCap);
    box(.25,.085,.82,-1.575,.555,0,stoneCap);
    box(.25,.085,.82,1.575,.555,0,stoneCap);
    // Recessed dark damp mulch soil bed
    box(2.78,.06,.76,0,.515,0,mulch);
    // Layered lush boxwood & ornamental grass greenery top
    mound(.42,1.15,.68,.88,-1.02,.70,.05,'#395732');
    mound(.44,1.18,.74,.92,-.38,.74,-.04,'#48693c');
    mound(.45,1.20,.78,.94,.34,.75,.04,'#3f6036');
    mound(.41,1.12,.68,.86,1.02,.69,-.05,'#517342');
    mound(.34,1.05,.62,.82,-.68,.64,.14,'#5a7c46');
    mound(.34,1.05,.62,.82,.72,.64,-.12,'#446539');
    // Subtle Purdue golden ornamental plumes in the center of the bed
    mound(.28,.85,1.12,.72,-.04,.84,.02,'#9c8544');
    mound(.22,.78,.98,.66,.16,.80,-.06,'#ad934c');
  });
}

// Authentic Purdue post-top vertical caged pedestrian lantern (~4.45m tall, frosted amber-gold lantern at x=0, y=3.98)
function lamp(){
  return model(({box,cylinder})=>{
    // Octagonal chamfered concrete foundation plinth extended -0.22m downward so off-pavement poles never float
    cylinder(.178,.215,.40,0,-.04,0,'#9a968b',8,false);
    // Matte-black cast-iron bell-flared pedestal base with stepped rings & white pole-ID tag
    cylinder(.168,.182,.09,0,.20,0,'#181c1f',8,false);
    cylinder(.178,.178,.042,0,.26,0,'#23282c',8,false);
    cylinder(.112,.166,.38,0,.47,0,'#1c2125',8,true);
    cylinder(.082,.112,.26,0,.79,0,'#20252a',8,true);
    cylinder(.094,.094,.044,0,.94,0,'#272c31',8,false);
    box(.034,.13,.012,0,.62,.106,'#e8e6de');
    // Slender straight tapered cast-iron shaft (no side-arm crook)
    cylinder(.048,.076,2.48,0,2.20,0,'#1d2226',6,true);
    // Flared lantern fitter cup & lower black bezel ring
    cylinder(.138,.054,.22,0,3.55,0,'#191d20',6,true);
    cylinder(.158,.140,.048,0,3.68,0,'#15181b',6,false);
    // 6 crisp vertical matte-black lantern cage ribs aligned to the 6 corners of the frosted glass diffuser
    for(let k=0;k<6;k++){
      const th=k*Math.PI/3;
      cylinder(.013,.013,.56,Math.sin(th)*.145,3.98,Math.cos(th)*.145,'#14171a',3,true);
    }
    // Compact stepped matte-black hexagonal dome cap & subtle finial nub
    cylinder(.154,.168,.046,0,4.28,0,'#15181b',6,false);
    cylinder(.072,.150,.088,0,4.345,0,'#1d2226',6,false);
    cylinder(.016,.032,.06,0,4.415,0,'#262b30',5,false);
  });
}

// Tall Galvanized Steel Highway Cobra-Head Streetlight (~9.0m tall, flat LED luminaire head at x=+2.36, y=8.95)
function roadStreetLight(){
  const galvBase='#8f9396', galvFlange='#767e84', galvLow='#a2aab0', galvHigh='#bac2c8', galvArm='#c5ccd2';
  const cobraTop='#cfd5da', cobraUnder='#7c848a';
  return model(({box,cylinder,rod})=>{
    // Chamfered octagonal concrete foundation pedestal sunk -0.22m for highway embankments
    cylinder(.22,.26,.48,0,-.02,0,galvBase,8,false);
    // Steel anchor bolt flange & lower galvanized collar
    cylinder(.165,.195,.12,0,.27,0,galvFlange,8,false);
    cylinder(.132,.158,.58,0,.62,0,galvLow,7,true);
    // Tall slender tapered galvanized steel shaft (~8.2m)
    cylinder(.064,.128,7.60,0,4.68,0,galvHigh,7,true);
    cylinder(.072,.072,.08,0,8.46,0,galvFlange,7,false);
    // Smooth upswept galvanized steel cantilever davit/cobra arm + sleek gusset strut
    rod([0,8.18,0],[.98,8.86,0],.048,.058,galvArm,5);
    rod([.98,8.86,0],[2.12,9.02,0],.038,.046,galvArm,5);
    rod([0,7.64,0],[.92,8.72,0],.022,.026,galvLow,4);
    // Sleek flat die-cast LED cobra-head fixture housing
    box(.74,.095,.30,2.36,9.00,0,cobraTop);
    box(.56,.055,.26,2.34,8.95,0,cobraUnder);
    box(.38,.045,.20,2.24,9.06,0,galvHigh);
  });
}

// Crisp Purdue Old Gold & Black vertical street banner texture (128x256, <= 256x256 budget)
function purdueBannerTexture(){
  const w=128, h=256;
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');
  // Deep Boilermaker black fabric field
  ctx.fillStyle='#16181c';
  ctx.fillRect(0,0,w,h);
  // Subtle diagonal tonal athletic chevron stripes
  ctx.fillStyle='#1e2228';
  ctx.beginPath();
  ctx.moveTo(0,152); ctx.lineTo(w,108); ctx.lineTo(w,144); ctx.lineTo(0,188); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0,56); ctx.lineTo(w,22); ctx.lineTo(w,40); ctx.lineTo(0,74); ctx.closePath();
  ctx.fill();
  // Crisp Purdue Old Gold outer & inner trim borders
  ctx.fillStyle='#cfb16a';
  ctx.fillRect(0,10,w,6);
  ctx.fillRect(0,h-26,w,6);
  ctx.strokeStyle='#cfb16a';
  ctx.lineWidth=4;
  ctx.strokeRect(8,22,w-16,h-54);
  ctx.strokeStyle='#9e8549';
  ctx.lineWidth=1.5;
  ctx.strokeRect(13,27,w-26,h-64);
  // Stylized varsity Purdue block "P" motif (slanted athletic stance, Old Gold fill + crisp highlight)
  ctx.save();
  ctx.translate(w*.5,104);
  ctx.transform(1,0,-.15,1,0,0);
  ctx.font='900 104px Georgia, serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.lineWidth=7;
  ctx.strokeStyle='#8e743b';
  ctx.strokeText('P',0,2);
  ctx.fillStyle='#cfb16a';
  ctx.fillText('P',0,0);
  ctx.lineWidth=2;
  ctx.strokeStyle='#ebd59a';
  ctx.strokeText('P',0,0);
  ctx.restore();
  // Gold divider rule & crisp "PURDUE" wordmark
  ctx.fillStyle='#cfb16a';
  ctx.fillRect(24,164,w-48,2.5);
  ctx.fillStyle='#e2c985';
  ctx.font='800 20px system-ui, -apple-system, sans-serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillText('PURDUE',w*.5,188);
  ctx.fillStyle='#cfb16a';
  ctx.font='700 9px system-ui, -apple-system, sans-serif';
  ctx.fillText('WEST LAFAYETTE',w*.5,208);
  // Dark matte-iron mounting rod swatch strip at bottom (y=246..256 -> UV v=0..0.039)
  ctx.fillStyle='#181c1f';
  ctx.fillRect(0,h-10,w,10);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

// Double-sided non-mirrored Purdue banner + upper/lower mounting rods (1 single InstancedMesh draw call!)
function purdueBannerGeometry(){
  const parts=[];
  const mapUv=(geo,u0,u1,v0,v1)=>{
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,u0+uv.getX(i)*(u1-u0),v0+uv.getY(i)*(v1-v0));
    }
  };
  // Front & back faces mapped to UV v=0.05..1.0 so "P / PURDUE" reads left-to-right from both approaches
  const front=new T.PlaneGeometry(.46,1.14).toNonIndexed();
  mapUv(front,0,1,.05,1);
  front.translate(.32,2.66,.005);
  parts.push(front);
  const back=new T.PlaneGeometry(.46,1.14).toNonIndexed();
  mapUv(back,0,1,.05,1);
  back.rotateY(Math.PI);
  back.translate(.32,2.66,-.005);
  parts.push(back);
  // Twin dark-iron horizontal banner arms sampling the dark swatch at bottom of texture (v=0.01..0.03)
  for(const y of [3.24,2.08]){
    const arm=new T.BoxGeometry(.56,.024,.024).toNonIndexed();
    mapUv(arm,.1,.9,.01,.03);
    arm.translate(.31,y,0);
    parts.push(arm);
  }
  const merged=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());
  return merged;
}

// Authentic West Lafayette red/yellow municipal fire hydrant (local +X = steamer nozzle toward street)
function fireHydrant(){
  const red='#b82c25', redDark='#99221c', yellow='#dfb124', capMetal='#c2c8cc', pad='#77756f';
  return model(({cylinder,box})=>{
    // Grounded concrete curb collar
    cylinder(.165,.195,.14,0,-.01,0,pad,6,false);
    // Cast-iron red lower flange & main barrel
    cylinder(.145,.155,.06,0,.09,0,redDark,6,false);
    cylinder(.122,.136,.52,0,.38,0,red,6,true);
    cylinder(.148,.148,.052,0,.64,0,redDark,6,false);
    // Safety-yellow domed bonnet (tapered hex dome) & silver operating nut
    cylinder(.062,.132,.10,0,.71,0,yellow,6,false);
    cylinder(.030,.034,.06,0,.79,0,capMetal,5,false);
    // Twin side hose nozzles (along Z) + front steamer cap facing street (+X)
    box(.082,.082,.32,0,.47,0,yellow);
    cylinder(.058,.058,.14,.11,.44,0,yellow,5,false,0,0,Math.PI/2);
    box(.03,.04,.04,.185,.44,0,capMetal);
  });
}

// Green pad-mounted utility / transformer box for lawn verges
function utilityBox(){
  const pad='#9c9a92', body='#2d4f38', dark='#223c2a', seam='#1c2124', latch='#b2babf', decal='#dfb124';
  return model(({box})=>{
    // Precast concrete equipment pad sunk slightly for gentle lawn slopes
    box(1.56,.24,1.36,0,-.06,0,pad);
    // Matte utility-green steel enclosure & overhanging rain-shedding hinged lid
    box(1.24,1.06,1.04,0,.59,0,body);
    box(1.30,.065,1.10,0,1.14,0,dark);
    // Rear cooling radiator fins
    for(const x of [-.38,-.13,.13,.38]){
      box(.045,.76,.10,x,.56,-.56,dark);
    }
    // Front access door seam, padlock hasp & small yellow high-voltage decal
    box(.028,.88,.025,0,.58,.525,seam);
    box(.09,.12,.04,.12,.54,.535,latch);
    box(.14,.10,.02,-.28,.78,.528,decal);
  });
}

// CityBus blue/gold route sign pole texture (128x170, <= 256x256 budget) with embedded 12px material swatches
function cityBusSignTexture(){
  const w=128, h=170;
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');
  const signH=154;
  // CityBus royal blue sign face
  ctx.fillStyle='#1a4f8b';
  ctx.fillRect(0,0,w,signH);
  ctx.strokeStyle='#f2f0e8';
  ctx.lineWidth=4;
  ctx.strokeRect(4,4,w-8,signH-8);
  // Gold header banner
  ctx.fillStyle='#e0be6e';
  ctx.fillRect(8,8,w-16,34);
  ctx.fillStyle='#142236';
  ctx.font='800 19px system-ui, -apple-system, sans-serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillText('CityBus',w*.5,25);
  // Crisp bus silhouette icon
  ctx.fillStyle='#f7f5ee';
  ctx.fillRect(36,52,56,38);
  ctx.fillStyle='#1a4f8b';
  ctx.fillRect(41,58,46,16);
  ctx.fillStyle='#e0be6e';
  ctx.fillRect(41,79,11,7);
  ctx.fillRect(76,79,11,7);
  // BUS STOP & route labels
  ctx.fillStyle='#f7f5ee';
  ctx.font='800 14px system-ui, -apple-system, sans-serif';
  ctx.fillText('BUS STOP',w*.5,112);
  ctx.fillStyle='#e0be6e';
  ctx.font='700 12px system-ui, -apple-system, sans-serif';
  ctx.fillText('1B · 4B · 15',w*.5,134);
  // Bottom 16px solid material swatch strip (y=154..170 -> UV v=0..0.094) for pole, concrete base, blue backing & gold cap
  ctx.fillStyle='#8d959b'; ctx.fillRect(0,signH,32,h-signH);   // Swatch 0: galvanized steel U-channel post
  ctx.fillStyle='#6e6c66'; ctx.fillRect(32,signH,32,h-signH);  // Swatch 1: concrete curb socket
  ctx.fillStyle='#1a4f8b'; ctx.fillRect(64,signH,32,h-signH);  // Swatch 2: blue backing & schedule header
  ctx.fillStyle='#e0be6e'; ctx.fillRect(96,signH,32,h-signH);  // Swatch 3: gold top cap trim
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

// Complete CityBus route sign pole (socket + steel post + backing + double-sided sign faces in 1 single draw call!)
function cityBusSignPoleGeometry(){
  const parts=[];
  const mapUv=(geo,u0,u1,v0,v1)=>{
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,u0+uv.getX(i)*(u1-u0),v0+uv.getY(i)*(v1-v0));
    }
  };
  const swatch=(geo,idx)=>{
    const u=(idx+.5)/4;
    mapUv(geo,u-.04,u+.04,.02,.06);
  };
  // Concrete base socket sunk slightly for sloped curbs
  const base=new T.CylinderGeometry(.095,.125,.24,6).toNonIndexed();
  swatch(base,1);
  base.translate(0,-.04,0);
  parts.push(base);
  // Galvanized steel U-channel post (2.68m tall)
  const post=new T.BoxGeometry(.052,2.68,.044).toNonIndexed();
  swatch(post,0);
  post.translate(0,1.32,0);
  parts.push(post);
  // Sign backing plate + gold top bar + small lower schedule placard
  const backPlate=new T.BoxGeometry(.44,.58,.026).toNonIndexed();
  swatch(backPlate,2);
  backPlate.translate(0,2.34,0);
  parts.push(backPlate);
  const topCap=new T.BoxGeometry(.46,.042,.034).toNonIndexed();
  swatch(topCap,3);
  topCap.translate(0,2.65,0);
  parts.push(topCap);
  const sched=new T.BoxGeometry(.24,.30,.024).toNonIndexed();
  swatch(sched,0);
  sched.translate(0,1.76,0);
  parts.push(sched);
  const schedHead=new T.BoxGeometry(.22,.065,.028).toNonIndexed();
  swatch(schedHead,2);
  schedHead.translate(0,1.87,0);
  parts.push(schedHead);
  // Crisp front (+Z) & back (-Z) CityBus sign face quads (local +X points toward street, +/-Z face along street)
  const vMin=16/170;
  const front=new T.PlaneGeometry(.42,.55).toNonIndexed();
  mapUv(front,.01,.99,vMin,1);
  front.translate(0,2.34,.016);
  parts.push(front);
  const back=new T.PlaneGeometry(.42,.55).toNonIndexed();
  mapUv(back,.01,.99,vMin,1);
  back.rotateY(Math.PI);
  back.translate(0,2.34,-.016);
  parts.push(back);
  const merged=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());
  return merged;
}

// Upgraded CityBus glass transit shelter with architectural steel frame & cedar bench
function busShelter(){
  return model(({box,cylinder})=>{
    for(const x of [-1.76,1.76])for(const z of [-.62,.58]){
      box(.16,.14,.16,x,-.02,z,darkIron);
      box(.09,.248*10,.09,x,1.26,z,steel);
      cylinder(.062,.062,.05,x,.55,z,goldMuted,8);
    }
    // Cantilevered architectural roof canopy + fascia trim + bright underside soffit
    box(3.88,.14,1.64,0,2.58,0,'#2b3234');
    box(3.92,.045,1.68,0,2.65,0,darkIron);
    box(3.56,.03,1.38,0,2.50,0,'#d4ccbc');
    // Rear & side glass mullion frame rails
    box(3.62,.075,.09,0,.20,-.62,steel);
    box(3.52,.09,.07,0,1.28,-.62,steel);
    box(3.54,.095,.08,0,2.36,-.62,steel);
    for(const x of [-1.76,1.76]){
      box(.07,.07,1.20,x,.20,-.02,steel);
      box(.07,.07,1.20,x,2.36,-.02,steel);
    }
    // Warm slatted cedar passenger bench on steel brackets
    for(const z of [-.48,-.35,-.22])box(2.38,.05,.10,0,.49,z,board);
    box(2.38,.09,.045,0,.74,-.54,boardDark);
    for(const x of [-.92,.92])box(.075,.50,.36,x,.24,-.35,darkIron);
  });
}

function shelterGlassGeometry(){
  const parts=[
    new T.PlaneGeometry(3.44,2.04).translate(0,1.29,-.63),
    new T.PlaneGeometry(1.12,2.04).rotateY(Math.PI/2).translate(-1.76,1.29,-.02),
    new T.PlaneGeometry(1.12,2.04).rotateY(Math.PI/2).translate(1.76,1.29,-.02),
  ];
  const merged=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());
  return merged;
}

function shelterSign(){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#e8dfc5';ctx.fillRect(0,0,256,64);
  ctx.fillStyle='#1c3133';ctx.fillRect(5,5,246,54);
  ctx.fillStyle='#d4b782';ctx.fillRect(10,10,236,2);ctx.fillRect(10,52,236,2);
  ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#f6ebd0';ctx.fillText('CITYBUS · CAMPUS LOOP',128,33);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return new T.MeshBasicMaterial({map:texture,side:T.DoubleSide});
}

function lampHaloTexture(){
  const w=64, h=256;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  // Top band (y 0..85 -> UV v 0.67..1.00): warm radial lantern bloom
  const halo=ctx.createRadialGradient(32,42,2,32,42,30);
  halo.addColorStop(0,'rgba(255,244,212,0.94)');
  halo.addColorStop(.32,'rgba(255,214,148,0.46)');
  halo.addColorStop(.70,'rgba(248,186,104,0.12)');
  halo.addColorStop(1,'rgba(248,182,96,0)');
  ctx.fillStyle=halo;ctx.fillRect(0,0,w,86);
  // Middle band (y 90..182 -> UV v 0.29..0.65): full-height flared trapezoidal volumetric downward cone
  const coneImg=ctx.createImageData(w,92);
  const cd=coneImg.data;
  for(let py=0;py<92;py++){
    const t=py/91;
    const hw=4.8+25.2*t;
    const topFade=t<.06?t/.06:1;
    const botFade=t>.86?(1-t)/.14:1;
    const vInt=Math.pow(1-t*.70,1.3)*topFade*botFade*.38;
    for(let px=0;px<w;px++){
      const dx=Math.abs(px-31.5)/hw;
      const a=dx<1?Math.pow(1-dx,1.75)*vInt:0;
      const idx=(py*w+px)*4;
      cd[idx]=255;cd[idx+1]=232;cd[idx+2]=192;cd[idx+3]=Math.round(a*255);
    }
  }
  ctx.putImageData(coneImg,0,90);
  // Bottom band (y 189..254 -> UV v 0.01..0.26): soft horizontal ground-kissing light pool disc
  const pool=ctx.createRadialGradient(32,222,2,32,222,30);
  pool.addColorStop(0,'rgba(255,234,192,0.38)');
  pool.addColorStop(.45,'rgba(252,206,138,0.16)');
  pool.addColorStop(1,'rgba(245,186,108,0)');
  ctx.fillStyle=pool;ctx.fillRect(0,188,w,68);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

// Full-height ground-hitting lamp glow cone + lantern halo + soft ground-kissing disc (10 tris)
// Normalized to a 4.36m tall luminaire (y=0 bulb, y=-4.36 ground) — scaled smoothly for 8.55m streetlights
function lampHaloGeometry(){
  const parts=[];
  function quad(w,h,y,yaw,vMin,vMax,rotX=0){
    const g=new T.PlaneGeometry(w,h).toNonIndexed();
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,vMin+uv.getY(i)*(vMax-vMin));
    if(rotX)g.rotateX(rotX);
    if(yaw)g.rotateY(yaw);
    g.translate(0,y,0);
    parts.push(g);
  }
  // Crossed glowing lantern bloom around fixture head
  quad(2.1,2.1,0,0,.67,.99);
  quad(2.1,2.1,0,Math.PI/2,.67,.99);
  // Full-height downward light cone stretching from luminaire (y=+0.06) to pavement (y=-4.34)
  quad(4.8,4.40,-2.14,Math.PI/4,.29,.64);
  quad(4.8,4.40,-2.14,-Math.PI/4,.29,.64);
  // Soft horizontal ground-kissing light pool disc at y=-4.26 (0.10m above road/walkway)
  quad(6.4,6.4,-4.26,0,.01,.26,-Math.PI/2);
  const merged=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());
  return merged;
}

// Soft outward-decaying volumetric beam texture for 3D building window light projection (u=0 wall -> u=1 air)
function windowGlowTexture(){
  const size=128;
  const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
  const ctx=canvas.getContext('2d');
  const img=ctx.createImageData(size,size);
  const d=img.data;
  for(let py=0;py<size;py++){
    const v=Math.abs(py/(size-1)-.5)*2;
    for(let px=0;px<size;px++){
      const u=px/(size-1);
      const out=Math.pow(1-u,1.95)*Math.min(1,u/.055);
      const halfSpan=.56+.44*u;
      const cross=v<halfSpan?Math.pow(1-v/halfSpan,1.75):0;
      const a=out*cross*.44;
      const idx=(py*size+px)*4;
      d[idx]=255;d[idx+1]=244;d[idx+2]=224;d[idx+3]=Math.round(a*255);
    }
  }
  ctx.putImageData(img,0,0);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

// 3D Outward Volumetric Building Window Glow & Downward Spill Shaft (4 tris/bay; local +Z = outward normal)
function windowGlowGeometry(){
  const parts=[];
  // Quad A: Outward-projecting vertical fin (z=+0.06m -> +3.66m, 3.8m tall)
  const fin=new T.PlaneGeometry(3.6,3.8).toNonIndexed();
  fin.rotateY(-Math.PI/2);
  fin.translate(0,-.35,1.86);
  parts.push(fin);
  // Quad B: Wide outward-and-downward tilted spill veil (5.4m wide, projects 3.23m out & 2.11m down)
  const veil=new T.PlaneGeometry(5.4,3.8).toNonIndexed();
  veil.rotateX(-.98);
  veil.translate(0,-1.05,1.65);
  const vuv=veil.attributes.uv;
  for(let i=0;i<vuv.count;i++){
    const oldU=vuv.getX(i), oldV=vuv.getY(i);
    vuv.setXY(i,1-oldV,oldU);
  }
  parts.push(veil);
  const merged=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());
  return merged;
}

function inHeroMall(x,z){
  return (x>-80&&x<110&&z>-165&&z<245)||
    (x>-175&&x<295&&z>185&&z<500)||
    (x>-710&&x<-70&&z>75&&z<215)||
    (x>-335&&x<-105&&z>-565&&z<85)||
    (x>275&&x<545&&z>200&&z<650);
}

function inCampusCore(x,z){
  return x>-1060&&x<630&&z>-790&&z<940;
}

function inCoreCampus(x,z){
  // Bell Tower / Centennial Mall / WALC, Engineering Mall, Memorial Mall / Stewart / PMU, State Street
  return (x>-68&&x<88&&z>62&&z<235)||
    (x>-48&&x<48&&z>-68&&z<70)||
    (x>-48&&x<285&&z>315&&z<480)||
    (x>-60&&x<640&&z>480&&z<568);
}

export function buildProps(scene,world){
  const baseGround=world.baseGround||world.ground;
  function instance(geometry,surface,locations,offset=0){
    const mesh=new T.InstancedMesh(geometry,surface,locations.length);
    for(let i=0;i<locations.length;i++){
      const [x,z,angle]=locations[i];
      transform.position.set(x,world.ground(x,z)+.30+offset,z);
      transform.rotation.set(0,angle,0);
      transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);
    }
    scene.add(mesh);
    return mesh;
  }

  // Spatial guards to keep props & streetlamps strictly clear of doorways, roads, bike paths, and walkways
  const entranceCells=new Map();
  if(world.entrances){
    for(const e of world.entrances){
      const key=Math.floor(e.x/12)+','+Math.floor(e.z/12);
      if(!entranceCells.has(key))entranceCells.set(key,[]);
      entranceCells.get(key).push(e);
    }
  }
  function nearEntrance(x,z,minDist=3.6){
    const cx=Math.floor(x/12),cz=Math.floor(z/12);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const list=entranceCells.get((cx+dx)+','+(cz+dz));
      if(!list)continue;
      for(const e of list)if(Math.hypot(x-e.x,z-e.z)<minDist)return true;
    }
    return false;
  }

  const walkTypes=new Set(['footway','path','pedestrian','steps','cycleway']);
  const driveCells=new Map(), cycleCells=new Map(), walkCells=new Map(), stepCells=new Map();
  function indexSegment(map,ax,az,bx,bz,hw,name=''){
    const len=Math.hypot(bx-ax,bz-az);
    if(len<.2)return;
    const seg=[ax,az,bx,bz,hw,name];
    for(let d=0;d<=len;d+=14){
      const px=ax+(bx-ax)*d/len,pz=az+(bz-az)*d/len;
      const key=Math.floor(px/20)+','+Math.floor(pz/20);
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(seg);
    }
    const ek=Math.floor(bx/20)+','+Math.floor(bz/20);
    if(!map.has(ek))map.set(ek,[]);
    if(map.get(ek)[map.get(ek).length-1]!==seg)map.get(ek).push(seg);
  }
  // Match world.js widened pedestrian malls & heavy-traffic urban sidewalk widths identically
  function effectiveRoadWidth(type,name,rawWidth,points){
    if(!points||points.length<2)return rawWidth;
    const closed=points.length>=4&&Math.hypot(points[0][0]-points[points.length-1][0],points[0][1]-points[points.length-1][1])<.8;
    let width=rawWidth;
    const midPt=points[points.length>>1];
    if(type==='pedestrian'){
      if(closed)width=Math.max(width,6.0);
      else if(/3rd street/i.test(name||''))width=Math.max(width,5.6);
      else if(midPt[0]>-20&&midPt[0]<28&&midPt[1]>50&&midPt[1]<305)width=Math.max(width,8.4);
    }else if(type==='footway'&&!closed&&name!=='Stadium Mall'){
      const spanEst=Math.hypot(points[points.length-1][0]-points[0][0],points[points.length-1][1]-points[0][1]);
      if(spanEst>=4){
        if(midPt[0]>280&&midPt[0]<595&&midPt[1]>355&&midPt[1]<565)width=Math.max(width,3.6);
        else if(midPt[0]>270&&midPt[0]<315&&midPt[1]>-260&&midPt[1]<760)width=Math.max(width,3.3);
        else if((midPt[0]>-10&&midPt[0]<280&&midPt[1]>455&&midPt[1]<535)||(midPt[0]>-690&&midPt[0]<-150&&midPt[1]>85&&midPt[1]<185)||(midPt[0]>-60&&midPt[0]<190&&midPt[1]>-135&&midPt[1]<140))width=Math.max(width,3.1);
      }
    }
    return width;
  }
  for(const [type,name,width,points] of world.roads){
    if(type==='corridor'||/tunnel/i.test(name))continue;
    const effW=effectiveRoadWidth(type,name,width,points);
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i];
      if(type==='cycleway')indexSegment(cycleCells,ax,az,bx,bz,effW*.5,name);
      else if(type==='steps'){
        indexSegment(walkCells,ax,az,bx,bz,effW*.5,name);
        indexSegment(stepCells,ax,az,bx,bz,effW*.5,name);
      }else if(type==='footway'||type==='path'||type==='pedestrian')indexSegment(walkCells,ax,az,bx,bz,effW*.5,name);
      else if(!walkTypes.has(type))indexSegment(driveCells,ax,az,bx,bz,effW*.5,name);
    }
  }
  function isRestrictedTerrainOrFixture(x,z,cmPad=.55){
    if(isCentennialPlanter(x,z,cmPad))return true;
    // Wetherill Chemistry north retaining walls & terrace boxes
    if(x>=21.5&&x<=53.6&&z>=263.5&&z<=273.0)return true;
    if(x>=65.6&&x<=96.3&&z>=263.5&&z<=273.0)return true;
    // Reject raised Engineering Mall grass terraces & earthwork mounds
    if(world.ground(x,z)-baseGround(x,z)>.22)return true;
    return false;
  }
  function nearestSeg(map,x,z){
    const cx=Math.floor(x/20),cz=Math.floor(z/20);
    let margin=Infinity,seg=null,px=0,pz=0;
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const list=map.get((cx+dx)+','+(cz+dz));
      if(!list)continue;
      for(const s of list){
        const [ax,az,bx,bz,hw]=s;
        const vx=bx-ax,vz=bz-az,l2=vx*vx+vz*vz||1;
        const t=T.MathUtils.clamp(((x-ax)*vx+(z-az)*vz)/l2,0,1);
        const qx=ax+vx*t,qz=az+vz*t;
        const m=Math.hypot(x-qx,z-qz)-hw;
        if(m<margin){margin=m;seg=s;px=qx;pz=qz;}
      }
    }
    return {margin,seg,px,pz};
  }
  const marginOf=(map,x,z)=>nearestSeg(map,x,z).margin;

  function clearSpot(x,z,walkPad=.55,cyclePad=.95,drivePad=.90){
    if(world.buildingAt(x,z))return false;
    if(isStewartPmuCourtyardZone(x,z))return false;
    if(isRestrictedTerrainOrFixture(x,z,.55))return false;
    if(Math.hypot(x+10,z-20)<9.5)return false;           // Spawn plaza clear
    if(Math.hypot(x-.8,z+4.7)<13.0)return false;          // Engineering Fountain basin clear
    if(Math.hypot(x+22.7,z-145.9)<5.4)return false;       // Bell Tower archway base clear
    if(Math.hypot(x+10.75,z-274.40)<5.6)return false;     // Lion Head Fountain plaza clear
    if(x>34&&x<45&&z>72&&z<81)return false;               // ME Gatewood south entrance plaza clear
    if(nearEntrance(x,z))return false;
    if(marginOf(driveCells,x,z)<drivePad)return false;
    if(marginOf(cycleCells,x,z)<cyclePad)return false;
    if(marginOf(walkCells,x,z)<walkPad)return false;
    if(marginOf(stepCells,x,z)<1.6)return false;
    return true;
  }

  // Footprint-aware check for 3.40m x 1.32m limestone planters so corners never protrude into bike paths or walkways
  const planterSamples=[[0,0],[1.65,.64],[1.65,-.64],[-1.65,.64],[-1.65,-.64],[0,.64],[0,-.64]];
  function clearPlanter(x,z,angle){
    if(Math.hypot(x+10,z-20)<9.5)return false;
    if(Math.hypot(x-.8,z+4.7)<13.2)return false;
    if(Math.hypot(x+22.7,z-145.9)<6.0)return false;
    if(Math.hypot(x+10.75,z-274.40)<5.8)return false;
    if(x>124&&x<172&&z>447&&z<488)return false; // PMU-to-Hicks renovated hillside & stepped limestone seating
    if(isStewartPmuCourtyardZone(x,z))return false; // 2025 Stewart Center & PMU Courtyard plaza
    if(x>-3&&x<13&&z>74&&z<286)return false; // Centennial Mall REA planters & flowerpots
    if(nearEntrance(x,z,3.6))return false;
    const c=Math.cos(angle),s=Math.sin(angle);
    for(const [lx,lz] of planterSamples){
      const px=x+lx*c+lz*s,pz=z-lx*s+lz*c;
      if(world.buildingAt(px,pz))return false;
      if(isRestrictedTerrainOrFixture(px,pz,.55))return false;
      if(marginOf(driveCells,px,pz)<.55)return false;
      if(marginOf(cycleCells,px,pz)<.45)return false;
      if(marginOf(walkCells,px,pz)<.20)return false;
      if(marginOf(stepCells,px,pz)<1.6)return false;
    }
    return true;
  }

  const placements=[[],[],[],[]], planters=[], veoCorrals=[], occupied=new Set(), planterCells=new Set();
  const caps=[145,115,155,130];

  // Curated 3-bike turquoise Veo docking corrals at major Purdue campus hubs (all on paved plazas/sidewalks, z <= 540 so 0 calls at 210 W Wood St)
  const heroVeoHubs=[
    [-29.5,49.0,.68],[23.0,33.0,-.3],[-39.5,122.0,0],[12.5,148.0,Math.PI/2], // Hovde Breezeway, Engineering Mall & Bell Tower
    [98.0,258.0,0],[138.0,210.0,.4],[206.0,182.0,0],[148.0,148.0,Math.PI/2], // WALC, Potter, Dudley/Lambertus (clear of steps)
    [62.0,276.0,0],[-58.0,320.0,Math.PI/2],[-102.0,362.0,Math.PI/2],[66.0,382.0,0], // Wetherill, Memorial Mall, Univ Hall, Stewart
    [170.0,320.0,.2],[274.0,310.0,Math.PI/2],[78.0,452.0,0],[261.0,493.0,0], // PMU, Grant St, Hicks promenade, State St
    [-118.0,38.0,.3],[-176.0,72.0,Math.PI/2],[-249.0,96.0,Math.PI/2],[-136.0,-78.0,0], // Chaney-Hale, Armory, Lawson, Pharmacy
    [-176.0,-268.0,0],[34.0,-98.0,0],[212.0,32.0,-.6],[258.0,-72.0,-.6], // Armstrong, Physics, MSEE, Wang/NW
    [-468.0,148.0,0],[-565.0,148.0,0],[-665.0,147.0,0],[-718.0,36.0,Math.PI/2], // 3rd St Mall, Krach, CoRec
    [-778.0,152.0,0],[-631.0,271.0,0],[-504.0,261.0,0],[-395.0,-333.0,0], // Shreve/Earhart, Windsor, Cary Quad
    [-542.0,-212.0,0],[-445.0,-395.0,0],[-275.0,-465.0,.4],[395.0,522.0,0], // Tarkington/Wiley, Ford, Mackey, Chauncey State St
  ];
  for(const [x,z,angle] of heroVeoHubs){
    if(clearSpot(x,z)){
      veoCorrals.push([x,z,angle]);
      occupied.add(Math.round(x/8)+','+Math.round(z/8));
    }else{
      // Nudge slightly along cardinal offsets if exact coordinate overlaps a footway edge
      for(const [ox,oz] of [[2.2,0],[-2.2,0],[0,2.2],[0,-2.2],[3.5,2.0],[-3.5,-2.0]]){
        if(clearSpot(x+ox,z+oz)){
          veoCorrals.push([x+ox,z+oz,angle]);
          occupied.add(Math.round((x+ox)/8)+','+Math.round((z+oz)/8));
          break;
        }
      }
    }
  }

  // Curated limestone seat-wall planters in hero Purdue plazas (verified clear of bike paths, roads & footways)
  const heroPlanters=[
    // Bell Tower & Centennial Mall promenade framing (clear of the x=-3.8 bike path)
    [-22.6,125.0,0],
    // Engineering Mall plaza edges
    [-14.5,-15.5,.35],
    // Memorial Mall / Stewart / PMU / State Street / Chauncey plazas
    [4.2,390,Math.PI/2],
    [208,458,0],
    [338,522,0],[436,522,0],
    [477.5,507.2,-.45],[503.5,513.5,0],
  ];
  for(const [x,z,angle] of heroPlanters){
    const pid=Math.round(x/10)+','+Math.round(z/10);
    if(!clearPlanter(x,z,angle)||planterCells.has(pid))continue;
    planterCells.add(pid);
    occupied.add(Math.round(x/8)+','+Math.round(z/8));
    planters.push([x,z,angle]);
  }

  // Two-pass walkway furnishing: prioritize core Purdue malls/plazas first so iconic spaces are richly furnished
  for(const coreOnly of [true,false]){
    for(const [type,name,width,points] of world.roads){
      if(!['footway','path','pedestrian','living_street'].includes(type))continue;
      const effW=effectiveRoadWidth(type,name,width,points);
      for(let index=1;index<points.length;index++){
        const [ax,az]=points[index-1],[bx,bz]=points[index],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
        if(len<10)continue;
        const midCore=inCoreCampus((ax+bx)*.5,(az+bz)*.5);
        if(midCore!==coreOnly)continue;
        const angle=Math.atan2(-dz,dx);
        const step=coreOnly?16:22;
        for(let length=5+hash(ax,az,73)*8;length<len-4;length+=step){
          const sign=hash(ax+length,az,2)>.52?1:-1;
          const off=(effW*.5+1.18)*sign;
          const x=ax+(dx*length-dz*off)/len,z=az+(dz*length+dx*off)/len;
          const id=Math.round(x/8)+','+Math.round(z/8);
          if(occupied.has(id)||!clearSpot(x,z))continue;
          // Add extra limestone seat-wall planters along core pedestrian plazas when footprint is fully clear
          if(coreOnly&&planters.length<46&&hash(x,z,613)>.80&&clearPlanter(x,z,angle)){
            const pid=Math.round(x/18)+','+Math.round(z/18);
            if(!planterCells.has(pid)){
              planterCells.add(pid);
              occupied.add(id);
              planters.push([x,z,angle]);
              continue;
            }
          }
          occupied.add(id);
          // Favor benches slightly more on core Purdue malls & Bell Tower walkways
          const r=hash(x,z,907);
          const kind=coreOnly?(r<.36?0:r<.58?1:r<.80?2:3):Math.min(3,Math.floor(r*4));
          if(placements[kind].length<caps[kind]){
            const rot=kind===0&&sign<0?Math.PI:(kind===2&&hash(x,z,311)>.5?Math.PI:0);
            placements[kind].push([x,z,angle+rot]);
          }
        }
      }
    }
  }

  // Pre-bake flat typed transform buffers for distance-streamed campus street furniture (cuts 75k-110k off-range tris!)
  function bakeFurnitureStream(geometry,surface,locations,name,castShadow=true,receiveShadow=false,groundFn=world.ground,yOff=.30){
    const n=locations.length;
    const xs=new Float32Array(n), zs=new Float32Array(n), mats=new Float32Array(n*16);
    transform.scale.set(1,1,1);
    for(let i=0;i<n;i++){
      const [x,z,angle]=locations[i];
      xs[i]=x; zs[i]=z;
      transform.position.set(x,groundFn(x,z)+yOff,z);
      transform.rotation.set(0,angle,0);
      transform.updateMatrix();
      transform.matrix.toArray(mats,i*16);
    }
    const mesh=new T.InstancedMesh(geometry,surface,Math.max(1,n));
    mesh.name=name;
    mesh.count=0;
    mesh.visible=false;
    mesh.frustumCulled=false;
    mesh.castShadow=castShadow;
    mesh.receiveShadow=receiveShadow;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return {mesh,arr:mesh.instanceMatrix.array,xs,zs,mats,n};
  }
  const propNames=['Campus benches','Campus trash bins','Campus bike racks','Campus bollards'];
  const propStreams=[bench,bin,rack,bollard].map((make,i)=>bakeFurnitureStream(make(),material,placements[i],propNames[i],i!==2,false));
  if(planters.length){
    propStreams.push(bakeFurnitureStream(planterWall(),material,planters,'Limestone campus planters',true,true));
  }
  const veoStream=veoCorrals.length?bakeFurnitureStream(veoCorral(),material,veoCorrals,'Campus Veo docking corrals',false,false,baseGround,.286):null;

  // Blocked areas (sports pitches, water, fountains, terraces & pits) for poles
  const blockedAreas=(world.areas||[]).filter(([k])=>k==='pitch'||k==='water').map(([,ring])=>{
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(const [x,z] of ring){if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z;}
    return {ring,box:[x0,z0,x1,z1]};
  });
  function inBlockedArea(x,z){
    for(const a of blockedAreas){
      const [x0,z0,x1,z1]=a.box;
      if(x>=x0&&x<=x1&&z>=z0&&z<=z1&&inPoly(x,z,a.ring))return true;
    }
    if(Math.hypot(x+31.15,z-168.85)<15.0||Math.hypot(x+25.0,z-178.0)<15.0)return true; // Sinninger Pond
    if(Math.hypot(x-.8,z+4.7)<13.5)return true;    // Engineering Fountain
    if(Math.hypot(x+10.75,z-274.40)<5.6)return true; // Lion Head Fountain plaza
    if(Math.hypot(x+22.7,z-145.9)<7.0)return true; // Bell Tower
    if(Math.hypot(x+10,z-20)<9.5)return true;      // Spawn Plaza
    if(Math.hypot(x-51.0,z-350.0)<10.5)return true;// Clapping Circle
    if(x>-810&&x<-695&&z>-305&&z<-100)return true; // Dave Rankin Track
    {
      const rdx=x+391.05, rdz=z+643.52;
      const re=rdx*.9655-rdz*.2603, rs=rdx*.2603+rdz*.9655;
      if(re>-106&&re<86&&rs>-128&&rs<98)return true; // Ross-Ade Stadium bowl, field, Pavilion & South End Zone
    }
    if(x>170&&x<260&&z>440&&z<462)return true;     // PMU sunken terraces
    if(x>22&&x<120&&z>467&&z<490)return true;      // Hicks sunken pit
    return false;
  }

  function poleClear(x,z,drivePad=.55){
    if(world.buildingAt(x,z)||inBlockedArea(x,z)||nearEntrance(x,z,2.8))return false;
    if(isRestrictedTerrainOrFixture(x,z,.55))return false;
    return marginOf(driveCells,x,z)>=drivePad&&marginOf(cycleCells,x,z)>=.55&&marginOf(walkCells,x,z)>=.25&&marginOf(stepCells,x,z)>=1.6;
  }

  const allPoleGrid=new Map();
  const pedLamps=[];    // 4.45m black fluted Purdue acorn/lantern lamps [x,z,angle]
  const roadLights=[];  // 9.0m tall galvanized steel cobra-head highway lights [x,z,angle]
  const bannerPoles=[]; // Purdue Old Gold & Black light-pole banners on signature campus corridors [x,z,angle]
  const bannerGrid=new Map();

  function isCampusChaunceyZone(x,z){
    return x>=-1380&&x<=740&&z>=-560&&z<=820;
  }
  function isHighwayCobraZone(x,z,roadName=''){
    // Outer highways & arterials: River Rd (x > 740), US-231 / Airport Rd (x < -1380 || z > 820), far north (z < -560),
    // and Northwestern Ave north of Stadium (z < -340)
    if(!isCampusChaunceyZone(x,z))return true;
    if(z<-340&&/Northwestern/i.test(roadName||''))return true;
    return false;
  }
  function isBannerCorridor(x,z,roadName=''){
    if(!isCampusChaunceyZone(x,z))return false;
    const rn=roadName||'';
    if(/Mitch Daniels/i.test(rn)&&x>=-1120&&x<=310)return true;
    if(/West State Street/i.test(rn)&&x>=280&&x<=560)return true;
    if(/Grant Street/i.test(rn)&&z>=-320&&z<=760)return true;
    if(/West Stadium Avenue/i.test(rn)&&x>=-1080&&x<=290)return true;
    if(x>=-65&&x<=75&&z>=-145&&z<=95)return true;                       // Engineering Mall
    if(/Memorial Mall/i.test(rn)||(x>=-80&&x<=105&&z>=275&&z<=495))return true; // Memorial Mall
    return false;
  }
  function tooCloseInGrid(grid,cellSize,x,z,minDist){
    const cx=Math.floor(x/cellSize), cz=Math.floor(z/cellSize), m2=minDist*minDist;
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const list=grid.get((cx+dx)+','+(cz+dz));
      if(!list)continue;
      for(const [lx,lz] of list){
        const rx=x-lx, rz=z-lz;
        if(rx*rx+rz*rz<m2)return true;
      }
    }
    return false;
  }
  function addToSpatialGrid(grid,cellSize,pt){
    const k=Math.floor(pt[0]/cellSize)+','+Math.floor(pt[1]/cellSize);
    if(!grid.has(k))grid.set(k,[]);
    grid.get(k).push(pt);
  }
  function maybeAddBanner(pt,roadName=''){
    if(!pt||bannerPoles.length>=150)return;
    const [x,z,angle]=pt;
    if(!isBannerCorridor(x,z,roadName))return;
    if(tooCloseInGrid(bannerGrid,24,x,z,21))return;
    const tipX=x+.58*Math.cos(angle), tipZ=z-.58*Math.sin(angle);
    if(world.buildingAt(tipX,tipZ))return;
    bannerPoles.push(pt);
    addToSpatialGrid(bannerGrid,24,pt);
  }

  function tooClosePole(x,z,minDist){
    return tooCloseInGrid(allPoleGrid,22,x,z,minDist);
  }
  function registerPole(list,x,z,targetX,targetZ,minDist,drivePad=.55){
    if(tooClosePole(x,z,minDist)||!poleClear(x,z,drivePad))return null;
    const angle=Math.atan2(-(targetZ-z),targetX-x);
    const pt=[x,z,angle];
    list.push(pt);
    addToSpatialGrid(allPoleGrid,22,pt);
    return pt;
  }

  // 1. Existing OSM & curated lamps -> campus fluted Purdue lanterns (or highway cobras outside campus/NW north of Stadium)
  const cmGapOffsets=[
    [0,1.8],[0,-1.8],[0,2.5],[0,-2.5],[0,3.2],[0,-3.2],
    [1.8,0],[-1.8,0],[2.5,0],[-2.5,0],[3.2,0],[-3.2,0],
    [1.8,1.8],[1.8,-1.8],[-1.8,1.8],[-1.8,-1.8],
    [2.4,2.0],[2.4,-2.0],[-2.4,2.0],[-2.4,-2.0],
  ];
  for(const [lx,lz] of world.lamps){
    let x=lx,z=lz,ok=poleClear(x,z);
    const dN=nearestSeg(driveCells,x,z), cN=nearestSeg(cycleCells,x,z), wN=nearestSeg(walkCells,x,z);
    if(!ok&&isCentennialPlanter(x,z,.45)){
      for(const [ox,oz] of cmGapOffsets){
        const cx=x+ox,cz=z+oz;
        if(!isCentennialPlanter(cx,cz,.55)&&poleClear(cx,cz)){x=cx;z=cz;ok=true;break;}
      }
    }
    if(!ok){
      const checks=[
        {...dN,need:.72},
        {...cN,need:.72},
        {...wN,need:.45},
      ].sort((a,b)=>(a.margin-a.need)-(b.margin-b.need));
      const worst=checks[0];
      if(worst.seg){
        const [ax,az,bx,bz,hw]=worst.seg;
        const len=Math.hypot(bx-ax,bz-az)||1;
        const nx=-(bz-az)/len,nz=(bx-ax)/len;
        const side=((x-worst.px)*nx+(z-worst.pz)*nz)>=0?1:-1;
        for(const s of [side,-side]){
          for(const extra of [worst.need,worst.need+.6]){
            const cx=worst.px+nx*(hw+extra)*s,cz=worst.pz+nz*(hw+extra)*s;
            if(poleClear(cx,cz)){x=cx;z=cz;ok=true;break;}
          }
          if(ok)break;
        }
      }
    }
    if(ok){
      const best=[wN,cN,dN].sort((a,b)=>a.margin-b.margin)[0];
      const tx=best.seg?best.px:x+Math.cos(hash(x,z,11)*6.2832);
      const tz=best.seg?best.pz:z+Math.sin(hash(x,z,11)*6.2832);
      const nearDriveName=(dN.seg&&dN.margin<7)?(dN.seg[5]||''):'';
      if(isHighwayCobraZone(x,z,nearDriveName)){
        registerPole(roadLights,x,z,dN.seg?dN.px:tx,dN.seg?dN.pz:tz,14.0,.62);
      }else{
        const pt=registerPole(pedLamps,x,z,tx,tz,6.0);
        if(pt)maybeAddBanner(pt,nearDriveName||(wN.seg?wN.seg[5]:''));
      }
    }
  }

  // 2. Streetlight Differentiation: Black fluted Purdue lanterns inside campus & Chauncey Village;
  //    Tall galvanized steel cobra-head lights on outer highways & arterials (NW Ave north of Stadium, River Rd, US-231 / Airport Rd)
  const arterialRe=/State Street|Mitch Daniels|Northwestern Avenue|Grant Street|West Stadium|Harrison Street|Martin Jischke|Russell Street|University Street|3rd Street|Salisbury Street|Chauncey Avenue|North River|South River|Old US Highway|Tapawingo|Fowler|Wiggins|Columbia Street|South Street|Wood Street|McCormick|Lindberg|Cherry Lane|Tower Drive|David Ross|Steven Beering/i;
  for(const [type,name,width,pts] of world.roads){
    if(walkTypes.has(type)||type==='service'||type==='corridor'||type==='track')continue;
    const isArterial=type==='primary'||type==='secondary'||type==='tertiary'||arterialRe.test(name);
    const step=isArterial?30:44;
    const minDist=isArterial?21:30;
    let accum=0;
    for(let i=1;i<pts.length;i++){
      const [ax,az]=pts[i-1],[bx,bz]=pts[i];
      const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
      if(len<4)continue;
      const nx=-dz/len, nz=dx/len;
      let d=(step-(accum%step))%step;
      if(d<5)d+=step;
      let idx=0;
      for(;d<len-3;d+=step,idx++){
        const px=ax+dx*d/len, pz=az+dz*d/len;
        const side=((idx+Math.round(ax*.2))&1)?1:-1;
        const highway=isHighwayCobraZone(px,pz,name);
        const targetList=highway?roadLights:pedLamps;
        for(const extra of [.90,1.85,2.95]){
          const off=width*.5+extra;
          const ptA=registerPole(targetList,px+nx*off*side,pz+nz*off*side,px,pz,minDist,.62);
          if(ptA){
            if(!highway)maybeAddBanner(ptA,name);
            break;
          }
          const ptB=registerPole(targetList,px-nx*off*side,pz-nz*off*side,px,pz,minDist,.62);
          if(ptB){
            if(!highway)maybeAddBanner(ptB,name);
            break;
          }
        }
      }
      accum+=len;
    }
  }

  // 3. Heritage Purdue Ornamental Pedestrian Lampposts along malls, walkways, quads, dorms, Chauncey & Grant St
  for(const [type,name,width,pts] of world.roads){
    if(!['footway','pedestrian','cycleway','living_street'].includes(type))continue;
    if(/tunnel/i.test(name))continue;
    const effW=effectiveRoadWidth(type,name,width,pts);
    let accum=0;
    for(let i=1;i<pts.length;i++){
      const [ax,az]=pts[i-1],[bx,bz]=pts[i];
      const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
      if(len<3)continue;
      const mx=(ax+bx)*.5, mz=(az+bz)*.5;
      if(!inCampusCore(mx,mz))continue;
      const hero=inHeroMall(mx,mz);
      const step=hero?19:26;
      const minDist=hero?13.5:18.5;
      const nx=-dz/len, nz=dx/len;
      let d=(step-(accum%step))%step;
      if(d<4)d+=step;
      for(;d<len-2;d+=step){
        const px=ax+dx*d/len, pz=az+dz*d/len;
        const side=hash(px,pz,31)>.5?1:-1;
        const off=effW*.5+(type==='cycleway'?.95:.72);
        const pt=registerPole(pedLamps,px+nx*off*side,pz+nz*off*side,px,pz,minDist)
          ||registerPole(pedLamps,px-nx*off*side,pz-nz*off*side,px,pz,minDist);
        if(pt)maybeAddBanner(pt,name);
      }
      accum+=len;
    }
  }

  // 3b. Curated Engineering Mall outer circular promenade Heritage Purdue lampposts
  // (OSM circular ring road#2937 has ~4m curved chord segments skipped by straight-segment stepping,
  // while keeping the inner r < 28m fountain lawn cleanly open for the fountain & carved lantern piers)
  for(const [type,,width,pts] of world.roads){
    if(type!=='footway'||pts.length<20)continue;
    const [p0x,p0z]=pts[0];
    const r0=Math.hypot(p0x-.75,p0z+4.7);
    if(r0<29||r0>36)continue;
    let acc=0, next=6;
    for(let i=1;i<pts.length;i++){
      const [ax,az]=pts[i-1],[bx,bz]=pts[i];
      const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
      if(len<.2)continue;
      while(next<=acc+len){
        const t=(next-acc)/len;
        const px=ax+dx*t, pz=az+dz*t;
        const ang=Math.atan2(pz+4.7,px-.75);
        const ox=Math.cos(ang), oz=Math.sin(ang);
        const half=width*.5;
        const pt=registerPole(pedLamps,px+ox*(half+.85),pz+oz*(half+.85),px,pz,13.0)
          ||registerPole(pedLamps,px+ox*(half+1.55),pz+oz*(half+1.55),px,pz,13.0)
          ||registerPole(pedLamps,px-ox*(half+.85),pz-oz*(half+.85),px,pz,13.0);
        if(pt)maybeAddBanner(pt,'Engineering Mall');
        next+=16.5;
      }
      acc+=len;
    }
  }

  // Pre-bake flat typed transform buffers for zero-allocation distance streaming + export world.lampLights for groundFX.bake
  const nPed=pedLamps.length, nRoad=roadLights.length;
  const pedX=new Float32Array(nPed), pedZ=new Float32Array(nPed);
  const pedPoleMats=new Float32Array(nPed*16), pedGlobeMats=new Float32Array(nPed*16), pedHaloMats=new Float32Array(nPed*16);
  const roadX=new Float32Array(nRoad), roadZ=new Float32Array(nRoad);
  const roadPoleMats=new Float32Array(nRoad*16), roadLensMats=new Float32Array(nRoad*16), roadHaloMats=new Float32Array(nRoad*16);
  const lampLights=[];

  const pedHaloYScale=3.98/4.36;
  for(let i=0;i<nPed;i++){
    const [x,z,angle]=pedLamps[i];
    const gy=world.ground(x,z)+.30;
    pedX[i]=x; pedZ[i]=z;
    transform.scale.set(1,1,1);
    transform.rotation.set(0,angle,0);
    transform.position.set(x,gy,z);
    transform.updateMatrix();
    transform.matrix.toArray(pedPoleMats,i*16);
    transform.position.set(x,gy+3.98,z);
    transform.updateMatrix();
    transform.matrix.toArray(pedGlobeMats,i*16);
    transform.scale.set(1,pedHaloYScale,1);
    transform.position.set(x,gy+3.98,z);
    transform.updateMatrix();
    transform.matrix.toArray(pedHaloMats,i*16);
    lampLights.push([x,z,8.4,.92]);
  }
  const roadHaloYScale=8.95/4.36;
  for(let i=0;i<nRoad;i++){
    const [x,z,angle]=roadLights[i];
    const gy=world.ground(x,z)+.30;
    const lx=x+2.36*Math.cos(angle), lz=z-2.36*Math.sin(angle);
    roadX[i]=x; roadZ[i]=z;
    transform.scale.set(1,1,1);
    transform.rotation.set(0,angle,0);
    transform.position.set(x,gy,z);
    transform.updateMatrix();
    transform.matrix.toArray(roadPoleMats,i*16);
    transform.position.set(lx,gy+8.92,lz);
    transform.updateMatrix();
    transform.matrix.toArray(roadLensMats,i*16);
    transform.position.set(lx,gy+8.95,lz);
    transform.scale.set(1.62,roadHaloYScale,1.62);
    transform.updateMatrix();
    transform.matrix.toArray(roadHaloMats,i*16);
    lampLights.push([lx,lz,14.2,1.0]);
  }
  transform.scale.set(1,1,1);
  if(Array.isArray(world.extraLights)){
    for(const light of world.extraLights)lampLights.push(light);
  }
  // Populate world.lampLights synchronously before prepareGround() bakes groundShade.b
  world.lampLights=lampLights;

  function makeStreamed(geometry,surface,capacity,name,withColor=false){
    const mesh=new T.InstancedMesh(geometry,surface,Math.max(1,capacity));
    mesh.name=name;
    mesh.count=0;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if(withColor){
      mesh.setColorAt(0,new T.Color(1,1,1));
      mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    }
    scene.add(mesh);
    return mesh;
  }

  const pedCap=Math.max(1,Math.min(nPed,900));
  const roadCap=Math.max(1,Math.min(nRoad,420));
  const haloCap=Math.max(1,Math.min(nPed+nRoad,1250));

  const pedPoleMesh=makeStreamed(lamp(),material,pedCap,'Pedestrian lampposts');
  const glow=new T.MeshBasicMaterial({color:'#ffe4a8'});
  glow.color.setRGB(1.45,1.08,.56);
  const pedGlobeMesh=makeStreamed(new T.CylinderGeometry(.139,.133,.54,6),glow,pedCap,'Pedestrian lamp globes');

  const roadPoleMesh=makeStreamed(roadStreetLight(),material,roadCap,'Highway galvanized cobra lights');
  const roadGlow=new T.MeshBasicMaterial({color:'#eef4ff'});
  roadGlow.color.setRGB(1.06,1.02,.96);
  const roadLensMesh=makeStreamed(new T.BoxGeometry(.52,.045,.20),roadGlow,roadCap,'Highway cobra LED lenses');

  // Shared dusk/night volumetric lamp halo + full-height downward light cone + ground-kissing disc (0 midday draw calls!)
  const haloMaterial=new T.MeshBasicMaterial({
    map:lampHaloTexture(),
    transparent:true,
    opacity:.0,
    blending:T.AdditiveBlending,
    depthWrite:false,
    side:T.DoubleSide,
  });
  const lampHalos=makeStreamed(lampHaloGeometry(),haloMaterial,haloCap,'Streetlamp halos',true);
  lampHalos.visible=false;

  // 4. 3D Outward Volumetric Building Window Glow & Downward Spill Shafts (0 midday draw calls, 1 dusk/night draw call!)
  // Exclude Ross-Ade Stadium complex (8706157, 1193765873, 1122575972) so outdoor bowl & Pavilion use dedicated stadium lighting
  const skipGlowIds=new Set([1033674918,1033674919,1033674920,942369305,941664819,8706157,1193765873,1122575972]);
  const glowList=[];
  for(const b of (world.buildings||[])){
    if(!b.ring||b.ring.length<3||skipGlowIds.has(b.id))continue;
    const bh=(b.top??0)-(b.y??0);
    if(bh<4.5||/parking|garage/i.test(b.name||''))continue;
    if(Math.max(b.box[2]-b.box[0],b.box[3]-b.box[1])<5.5)continue;
    let area2=0;
    for(let i=0;i<b.ring.length;i++){
      const [x1,z1]=b.ring[i],[x2,z2]=b.ring[(i+1)%b.ring.length];
      area2+=x1*z2-x2*z1;
    }
    const sign=area2>0?1:-1;
    const cx0=(b.box[0]+b.box[2])*.5, cz0=(b.box[1]+b.box[3])*.5;
    const inMain=cx0>-1080&&cx0<720&&cz0>-790&&cz0<950;
    if(!inMain&&bh<9)continue;
    const spacing=bh>=12?9.5:11.5;
    for(let i=0;i<b.ring.length;i++){
      const [ax,az]=b.ring[i],[bx,bz]=b.ring[(i+1)%b.ring.length];
      const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
      if(len<6.0)continue;
      let nx=(dz/len)*sign, nz=(-dx/len)*sign;
      const mx=(ax+bx)*.5, mz=(az+bz)*.5;
      if(world.buildingAt(mx+nx*1.2,mz+nz*1.2)===b){nx=-nx;nz=-nz;}
      const count=Math.max(1,Math.floor(len/spacing));
      const yaw=Math.atan2(nx,nz);
      for(let k=0;k<count;k++){
        const f=(k+.5)/count;
        const wx=ax+dx*f, wz=az+dz*f;
        if(world.buildingAt(wx+nx*2.8,wz+nz*2.8))continue;
        const gy=world.ground(wx,wz)+.30;
        glowList.push([wx,gy+Math.min(3.4,bh*.48),wz,yaw,hash(wx,wz,401),hash(wx,wz,509),hash(wx,wz,617)]);
        if(bh>=13.5&&(k&1)===0){
          glowList.push([wx,gy+Math.min(bh-3.2,bh*.65),wz,yaw,hash(wx+3,wz,401),hash(wx+3,wz,509),hash(wx+3,wz,617)]);
        }
      }
    }
  }
  const nWin=glowList.length;
  const winX=new Float32Array(nWin), winZ=new Float32Array(nWin);
  const winOn=new Float32Array(nWin), winLate=new Float32Array(nWin);
  const winMats=new Float32Array(nWin*16), winCols=new Float32Array(nWin*3);
  for(let i=0;i<nWin;i++){
    const [wx,wy,wz,yaw,rOn,rLate,rTone]=glowList[i];
    winX[i]=wx; winZ[i]=wz;
    winOn[i]=.16+rOn*.56;
    winLate[i]=rLate;
    transform.scale.set(1,1,1);
    transform.position.set(wx,wy,wz);
    transform.rotation.set(0,yaw,0);
    transform.updateMatrix();
    transform.matrix.toArray(winMats,i*16);
    const o=i*3;
    if(rTone<.44){winCols[o]=1.0;winCols[o+1]=.72;winCols[o+2]=.36;}
    else if(rTone<.80){winCols[o]=1.0;winCols[o+1]=.83;winCols[o+2]=.52;}
    else if(rTone<.90){winCols[o]=.94;winCols[o+1]=.60;winCols[o+2]=.28;}
    else{winCols[o]=.72;winCols[o+1]=.85;winCols[o+2]=1.0;}
  }
  const windowGlowMaterial=new T.MeshBasicMaterial({
    map:windowGlowTexture(),
    transparent:true,
    opacity:.0,
    blending:T.AdditiveBlending,
    depthWrite:false,
    side:T.DoubleSide,
  });
  const winCap=Math.max(1,Math.min(nWin,2400));
  const buildingWindowGlows=makeStreamed(windowGlowGeometry(),windowGlowMaterial,winCap,'Building window glows',true);
  buildingWindowGlows.visible=false;

  // Upgraded CityBus glass shelters with warm evening interior LED strip light
  const shelterCorners=[[0,0],[1.9,.82],[1.9,-.82],[-1.9,.82],[-1.9,-.82]];
  function clearShelter(x,z,angle){
    const c=Math.cos(angle), s=Math.sin(angle);
    for(const [lx,lz] of shelterCorners){
      const px=x+lx*c+lz*s, pz=z-lx*s+lz*c;
      if(world.buildingAt(px,pz)||marginOf(driveCells,px,pz)<.55)return false;
    }
    return true;
  }
  const shelters=[
    [-970,249,.02],                 // West Campus
    [454.0,519.6,Math.PI-.04],      // Chauncey / West State St (clean gap between alley & east mosaic railing, clear of Jimmy John's terrace)
    [-188,-486,Math.PI/2],          // Mackey Arena
  ];
  for(const cand of [
    [212.0,501.5,0],                // PMU State St stop
    [-462.0,134.0,Math.PI],         // WALC / Third St stop
    [297.6,242.9,-Math.PI/2],       // Grissom Hall (BUS184)
    [299.8,610.0,-Math.PI/2],       // Rawls / Wood St Garage (BUS154)
  ]){
    if(clearShelter(cand[0],cand[1],cand[2]))shelters.push(cand);
  }
  const glass=new T.MeshLambertMaterial({color:'#8ba7ae',transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false});
  instance(busShelter(),material,shelters);
  instance(shelterGlassGeometry(),glass,shelters);
  instance(new T.PlaneGeometry(1.90,.38).translate(0,2.34,.64),shelterSign(),shelters);
  const shelterLights=instance(new T.BoxGeometry(2.74,.042,.15).translate(0,2.47,-.04),glow,shelters);
  shelterLights.name='Bus shelter lights';

  // 5. Tier-D Streetscape Fine Details (strictly <= 4 added InstancedMesh draw calls, all distance-culled):
  //    (a) Purdue Old Gold & Black light-pole banners (1 InstancedMesh, 128x256 CanvasTexture)
  //    (b) West Lafayette red/yellow fire hydrants (1 InstancedMesh, vertexColors)
  //    (c) Green pad-mounted utility / transformer boxes (1 InstancedMesh, vertexColors)
  //    (d) CityBus blue/gold route sign poles on OSM bus_stop locations (1 InstancedMesh, 128x170 CanvasTexture)
  const bannerMaterial=new T.MeshLambertMaterial({map:purdueBannerTexture()});
  const bannerStream=bannerPoles.length
    ?bakeFurnitureStream(purdueBannerGeometry(),bannerMaterial,bannerPoles,'Purdue light-pole banners',false,false)
    :null;

  // (b) Fire hydrants (~45-60 instances spaced every ~95-120m along campus & neighborhood curbs)
  const hydrants=[], hydrantGrid=new Map();
  function nearShelter(x,z,minDist=4.2){
    for(const [sx,sz] of shelters)if(Math.hypot(x-sx,z-sz)<minDist)return true;
    return false;
  }
  function clearHydrant(x,z){
    if(x<-1320||x>820||z<-620||z>920)return false;
    if(Math.hypot(x+538,z+321)<35)return false; // Avoid duplicating Owen Hall landmark hydrant
    if(tooCloseInGrid(hydrantGrid,100,x,z,96))return false;
    if(tooClosePole(x,z,2.8)||nearShelter(x,z,4.5))return false;
    if(!poleClear(x,z,.74))return false;
    if(marginOf(walkCells,x,z)<.42||marginOf(cycleCells,x,z)<.75)return false;
    if(isStewartPmuCourtyardZone(x,z))return false;
    return true;
  }
  for(const coreOnly of [true,false]){
    const cap=coreOnly?40:58;
    for(const [type,,width,pts] of world.roads){
      if(hydrants.length>=cap)break;
      if(walkTypes.has(type)||type==='service'||type==='corridor'||type==='track')continue;
      if(width<5.0)continue;
      let accum=hash(pts[0][0],pts[0][1],733)*85;
      for(let i=1;i<pts.length&&hydrants.length<cap;i++){
        const [ax,az]=pts[i-1],[bx,bz]=pts[i];
        const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
        if(len<6)continue;
        const mx=(ax+bx)*.5, mz=(az+bz)*.5;
        const inCore=mx>=-880&&mx<=660&&mz>=-480&&mz<=740;
        if(inCore!==coreOnly){accum+=len;continue;}
        const nx=-dz/len, nz=dx/len;
        const step=coreOnly?96:114;
        let d=(step-(accum%step))%step;
        if(d<4)d+=step;
        for(;d<len-3&&hydrants.length<cap;d+=step){
          const px=ax+dx*d/len, pz=az+dz*d/len;
          const side=hash(px,pz,811)>.5?1:-1;
          let placed=false;
          for(const s of [side,-side]){
            for(const extra of [.88,1.38]){
              const hx=px+nx*(width*.5+extra)*s, hz=pz+nz*(width*.5+extra)*s;
              if(clearHydrant(hx,hz)){
                const angle=Math.atan2(-(pz-hz),px-hx);
                const pt=[hx,hz,angle];
                hydrants.push(pt);
                addToSpatialGrid(hydrantGrid,100,pt);
                placed=true;
                break;
              }
            }
            if(placed)break;
          }
        }
        accum+=len;
      }
    }
  }
  const hydrantStream=hydrants.length
    ?bakeFurnitureStream(fireHydrant(),material,hydrants,'Curbside fire hydrants',false,false)
    :null;

  // (c) Green pad-mounted utility / transformer boxes (~30-40 instances discreetly tucked on lawn verges)
  const utilBoxes=[], utilGrid=new Map();
  const utilFootprint=[[0,0],[.84,.72],[.84,-.72],[-.84,.72],[-.84,-.72]];
  function clearUtilBox(x,z,angle){
    if(x<-1250||x>760||z<-580||z>860)return false;
    if(Math.hypot(x+262,z+325)<32)return false; // Avoid duplicating Cary Quad east-lawn transformers
    if(tooCloseInGrid(utilGrid,115,x,z,112))return false;
    if(tooCloseInGrid(hydrantGrid,100,x,z,6.5))return false;
    if(tooClosePole(x,z,3.0)||nearShelter(x,z,5.5)||nearEntrance(x,z,4.8))return false;
    if(isStewartPmuCourtyardZone(x,z))return false;
    const c=Math.cos(angle), s=Math.sin(angle);
    for(const [lx,lz] of utilFootprint){
      const px=x+lx*c+lz*s, pz=z-lx*s+lz*c;
      if(world.buildingAt(px,pz)||inBlockedArea(px,pz)||isRestrictedTerrainOrFixture(px,pz,.55))return false;
      if(marginOf(driveCells,px,pz)<1.25||marginOf(cycleCells,px,pz)<1.0||marginOf(walkCells,px,pz)<.70||marginOf(stepCells,px,pz)<1.8)return false;
    }
    return true;
  }
  for(const coreOnly of [true,false]){
    const cap=coreOnly?26:38;
    for(const [type,,width,pts] of world.roads){
      if(utilBoxes.length>=cap)break;
      if(walkTypes.has(type)||type==='service'||type==='corridor'||type==='track')continue;
      if(width<5.0)continue;
      let accum=hash(pts[0][0],pts[0][1],919)*95;
      for(let i=1;i<pts.length&&utilBoxes.length<cap;i++){
        const [ax,az]=pts[i-1],[bx,bz]=pts[i];
        const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
        if(len<8)continue;
        const mx=(ax+bx)*.5, mz=(az+bz)*.5;
        const inCore=mx>=-880&&mx<=660&&mz>=-480&&mz<=740;
        if(inCore!==coreOnly){accum+=len;continue;}
        const nx=-dz/len, nz=dx/len;
        const step=coreOnly?108:124;
        let d=(step-(accum%step))%step;
        if(d<5)d+=step;
        for(;d<len-4&&utilBoxes.length<cap;d+=step){
          const px=ax+dx*d/len, pz=az+dz*d/len;
          const side=hash(px,pz,947)>.5?1:-1;
          let placed=false;
          for(const s of [side,-side]){
            for(const extra of [2.5,3.6,4.8]){
              const ux=px+nx*(width*.5+extra)*s, uz=pz+nz*(width*.5+extra)*s;
              const angle=Math.atan2(-(pz-uz),px-ux)+Math.PI/2;
              if(clearUtilBox(ux,uz,angle)){
                const pt=[ux,uz,angle];
                utilBoxes.push(pt);
                addToSpatialGrid(utilGrid,115,pt);
                placed=true;
                break;
              }
            }
            if(placed)break;
          }
        }
        accum+=len;
      }
    }
  }
  const utilBoxStream=utilBoxes.length
    ?bakeFurnitureStream(utilityBox(),material,utilBoxes,'Utility transformer boxes',true,true)
    :null;

  // (d) CityBus blue/gold route sign poles on real OSM bus_stop locations (avoiding the 2 Stadium Ave landmark poles)
  const busSignPoles=[], busSignGrid=new Map();
  const rawStops=[
    ...(Array.isArray(world.stops)?world.stops:[]),
    ...((world.places||[]).filter(p=>p&&p.type==='bus_stop')),
  ];
  function clearBusPole(x,z){
    if(world.buildingAt(x,z)||inBlockedArea(x,z)||isRestrictedTerrainOrFixture(x,z,.55))return false;
    if(nearEntrance(x,z,2.4)||nearShelter(x,z,2.3))return false;
    if(marginOf(driveCells,x,z)<.68||marginOf(cycleCells,x,z)<.55||marginOf(stepCells,x,z)<1.5)return false;
    return true;
  }
  for(const st of rawStops){
    const sx=st.x??st[0], sz=st.z??st[1];
    if(!Number.isFinite(sx)||!Number.isFinite(sz))continue;
    // Avoid duplicating the 2 curated Stadium Ave CityBus poles at (-462, -319) and (-10, -314)
    if(Math.hypot(sx+462,sz+319)<22||Math.hypot(sx+10,sz+314)<22)continue;
    if(tooCloseInGrid(busSignGrid,20,sx,sz,14))continue;
    const dN=nearestSeg(driveCells,sx,sz);
    let bx=sx, bz=sz, ok=clearBusPole(bx,bz)&&dN.margin<=4.5;
    if(!ok&&dN.seg){
      const [ax,az,ex,ez,hw]=dN.seg;
      const slen=Math.hypot(ex-ax,ez-az)||1;
      const tx=(ex-ax)/slen, tz=(ez-az)/slen;
      const nx=-tz, nz=tx;
      const side=((sx-dN.px)*nx+(sz-dN.pz)*nz)>=0?1:-1;
      for(const along of [0,2.8,-2.8,4.6,-4.6]){
        for(const s of [side,-side]){
          for(const extra of [.88,1.55,2.35]){
            const cx=dN.px+tx*along+nx*(hw+extra)*s;
            const cz=dN.pz+tz*along+nz*(hw+extra)*s;
            if(clearBusPole(cx,cz)){bx=cx;bz=cz;ok=true;break;}
          }
          if(ok)break;
        }
        if(ok)break;
      }
    }
    if(ok){
      const rN=nearestSeg(driveCells,bx,bz);
      const angle=rN.seg?Math.atan2(-(rN.pz-bz),rN.px-bx):0;
      const pt=[bx,bz,angle];
      busSignPoles.push(pt);
      addToSpatialGrid(busSignGrid,20,pt);
    }
  }
  const busSignMaterial=new T.MeshLambertMaterial({map:cityBusSignTexture()});
  const busSignStream=busSignPoles.length
    ?bakeFurnitureStream(cityBusSignPoleGeometry(),busSignMaterial,busSignPoles,'CityBus route sign poles',false,false)
    :null;

  const tierDStreams=[
    bannerStream&&{stream:bannerStream,rMed:115,rHigh:200},
    hydrantStream&&{stream:hydrantStream,rMed:85,rHigh:148},
    utilBoxStream&&{stream:utilBoxStream,rMed:85,rHigh:152},
    busSignStream&&{stream:busSignStream,rMed:110,rHigh:195},
  ].filter(Boolean);

  // Zero-allocation camera-distance streaming state
  let lastLampX=Infinity, lastLampZ=Infinity, lastLampTier=-1, lastHaloOn=false;
  let lastWinX=Infinity, lastWinZ=Infinity, lastWinTier=-1, lastWinEve=-1, lastWinHr=-1;
  const pedPoleArr=pedPoleMesh.instanceMatrix.array;
  const pedGlobeArr=pedGlobeMesh.instanceMatrix.array;
  const roadPoleArr=roadPoleMesh.instanceMatrix.array;
  const roadLensArr=roadLensMesh.instanceMatrix.array;
  const haloMatArr=lampHalos.instanceMatrix.array;
  const haloColArr=lampHalos.instanceColor.array;
  const winMatArr=buildingWindowGlows.instanceMatrix.array;
  const winColArr=buildingWindowGlows.instanceColor.array;

  function copyMat(src,si,dst,di){
    const s=si*16, d=di*16;
    for(let k=0;k<16;k++)dst[d+k]=src[s+k];
  }

  return (camera,tier)=>{
    const t=tier??1;
    const evening=world.evening.value;
    const hour=world.evening.clock?world.evening.clock.value.x:21;
    glow.color.setRGB(.84+.64*evening,.83+.27*evening,.79-.21*evening);
    roadGlow.color.setRGB(.54+.96*evening,.56+.92*evening,.58+.88*evening);
    const haloAlpha=Math.max(0,(evening-.10)/.90);
    const halosActive=haloAlpha>.02;
    haloMaterial.opacity=haloAlpha*(t===0?.42:.74);
    shelterLights.visible=evening>.14;

    const cx=camera?.position?.x??0, cz=camera?.position?.z??0;
    const movedLamps=Math.abs(cx-lastLampX)+Math.abs(cz-lastLampZ)>=16;
    if(t!==lastLampTier||movedLamps||halosActive!==lastHaloOn){
      lastLampX=cx; lastLampZ=cz; lastLampTier=t; lastHaloOn=halosActive;
      const rPed=t===0?140:t===1?146:205;
      const rRoad=t===0?190:t===1?214:305;
      const rProp=t===0?105:t===1?108:162;
      const rRack=t===0?72:t===1?82:118;
      const rPed2=rPed*rPed, rRoad2=rRoad*rRoad, rProp2=rProp*rProp, rRack2=rRack*rRack;
      for(let s=0;s<propStreams.length;s++){
        const ps=propStreams[s];
        if(t===0&&(s===1||s===3||s===4)){
          ps.mesh.count=0;
          ps.mesh.visible=false;
          continue;
        }
        const lim2=s===2?rRack2:rProp2;
        let out=0;
        for(let i=0;i<ps.n;i++){
          const dx=ps.xs[i]-cx, dz=ps.zs[i]-cz;
          if(dx*dx+dz*dz<=lim2){
            copyMat(ps.mats,i,ps.arr,out++);
          }
        }
        ps.mesh.count=out;
        ps.mesh.visible=out>0;
        if(out>0)ps.mesh.instanceMatrix.needsUpdate=true;
      }
      if(veoStream){
        const rVeo=t===0?75:t===1?90:118;
        const rVeo2=rVeo*rVeo;
        let vOut=0;
        for(let i=0;i<veoStream.n;i++){
          const dx=veoStream.xs[i]-cx, dz=veoStream.zs[i]-cz;
          if(dx*dx+dz*dz<=rVeo2)copyMat(veoStream.mats,i,veoStream.arr,vOut++);
        }
        veoStream.mesh.count=vOut;
        veoStream.mesh.visible=vOut>0;
        if(vOut>0)veoStream.mesh.instanceMatrix.needsUpdate=true;
      }
      for(let k=0;k<tierDStreams.length;k++){
        const item=tierDStreams[k], st=item.stream;
        if(t===0){
          st.mesh.count=0;
          st.mesh.visible=false;
          continue;
        }
        const rad=t===1?item.rMed:item.rHigh, rad2=rad*rad;
        let dOut=0;
        for(let i=0;i<st.n;i++){
          const dx=st.xs[i]-cx, dz=st.zs[i]-cz;
          if(dx*dx+dz*dz<=rad2)copyMat(st.mats,i,st.arr,dOut++);
        }
        st.mesh.count=dOut;
        st.mesh.visible=dOut>0;
        if(dOut>0)st.mesh.instanceMatrix.needsUpdate=true;
      }
      let pOut=0, rOut=0, hOut=0;
      for(let i=0;i<nPed;i++){
        const dx=pedX[i]-cx, dz=pedZ[i]-cz;
        if(dx*dx+dz*dz<=rPed2){
          if(pOut<pedCap){
            copyMat(pedPoleMats,i,pedPoleArr,pOut);
            copyMat(pedGlobeMats,i,pedGlobeArr,pOut);
            pOut++;
          }
          if(halosActive&&hOut<haloCap){
            copyMat(pedHaloMats,i,haloMatArr,hOut);
            const c=hOut*3;
            haloColArr[c]=1.0; haloColArr[c+1]=.84; haloColArr[c+2]=.58;
            hOut++;
          }
        }
      }
      for(let i=0;i<nRoad;i++){
        const dx=roadX[i]-cx, dz=roadZ[i]-cz;
        if(dx*dx+dz*dz<=rRoad2){
          if(rOut<roadCap){
            copyMat(roadPoleMats,i,roadPoleArr,rOut);
            copyMat(roadLensMats,i,roadLensArr,rOut);
            rOut++;
          }
          if(halosActive&&hOut<haloCap){
            copyMat(roadHaloMats,i,haloMatArr,hOut);
            const c=hOut*3;
            haloColArr[c]=1.0; haloColArr[c+1]=.94; haloColArr[c+2]=.82;
            hOut++;
          }
        }
      }
      pedPoleMesh.count=pOut; pedPoleMesh.visible=pOut>0; pedPoleMesh.instanceMatrix.needsUpdate=true;
      pedGlobeMesh.count=pOut; pedGlobeMesh.visible=pOut>0; pedGlobeMesh.instanceMatrix.needsUpdate=true;
      roadPoleMesh.count=rOut; roadPoleMesh.visible=rOut>0; roadPoleMesh.instanceMatrix.needsUpdate=true;
      roadLensMesh.count=rOut; roadLensMesh.visible=rOut>0; roadLensMesh.instanceMatrix.needsUpdate=true;
      lampHalos.count=hOut; lampHalos.visible=halosActive&&hOut>0;
      if(halosActive&&hOut>0){
        lampHalos.instanceMatrix.needsUpdate=true;
        lampHalos.instanceColor.needsUpdate=true;
      }
    }

    const winAlpha=Math.max(0,(evening-.16)/.84);
    if(winAlpha<=.01){
      if(buildingWindowGlows.visible){
        buildingWindowGlows.visible=false;
        buildingWindowGlows.count=0;
        lastWinEve=-1;
      }
    }else{
      windowGlowMaterial.opacity=winAlpha*(t===0?.34:.52);
      const eveBucket=Math.round(evening*20);
      const hrBucket=Math.floor(hour*2);
      const movedWin=Math.abs(cx-lastWinX)+Math.abs(cz-lastWinZ)>=16;
      if(t!==lastWinTier||movedWin||eveBucket!==lastWinEve||hrBucket!==lastWinHr){
        lastWinX=cx; lastWinZ=cz; lastWinTier=t; lastWinEve=eveBucket; lastWinHr=hrBucket;
        const rWin=t===0?110:t===1?170:250;
        const rWin2=rWin*rWin;
        const after22=((hour-22)%24+24)%24;
        const nightThin=after22<8.0?Math.min(.62,after22*.11):0;
        let wOut=0;
        for(let i=0;i<nWin&&wOut<winCap;i++){
          if(evening<=winOn[i]||winLate[i]<=nightThin)continue;
          const dx=winX[i]-cx, dz=winZ[i]-cz;
          if(dx*dx+dz*dz<=rWin2){
            copyMat(winMats,i,winMatArr,wOut);
            const si=i*3, di=wOut*3;
            winColArr[di]=winCols[si]; winColArr[di+1]=winCols[si+1]; winColArr[di+2]=winCols[si+2];
            wOut++;
          }
        }
        buildingWindowGlows.count=wOut;
        buildingWindowGlows.visible=wOut>0;
        if(wOut>0){
          buildingWindowGlows.instanceMatrix.needsUpdate=true;
          buildingWindowGlows.instanceColor.needsUpdate=true;
        }
      }
    }

    if(tier!==undefined){
      const minor=tier>0;
      propStreams[1].mesh.visible=minor&&propStreams[1].mesh.count>0;
      propStreams[3].mesh.visible=minor&&propStreams[3].mesh.count>0;
      if(propStreams[4])propStreams[4].mesh.visible=minor&&propStreams[4].mesh.count>0;
      for(let k=0;k<tierDStreams.length;k++){
        const m=tierDStreams[k].stream.mesh;
        m.visible=minor&&m.count>0;
      }
    }
  };
}
