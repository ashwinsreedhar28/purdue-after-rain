import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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

function buildRearEntranceAndSheetz(b,world){
  const brick='#855747', white='#eae5dc', cream='#dfd6c5', slate='#524f4d';
  const blockWall='#9c9586', coping='#bbb3a2', concrete='#b6b1a7', darkMetal='#2d3236';
  const deckWood='#8f6b4b', warmGlass='#e6b768';
  const y=world.ground(108.5,546.0);

  function gableRoof(cx,yBot,cz,w,d,rise,wallCol,roofCol){
    const shape=new T.Shape([new T.Vector2(-w/2,0),new T.Vector2(w/2,0),new T.Vector2(0,rise)]);
    b.add(new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}).translate(cx,yBot,cz-d/2),wallCol,wallCol===brick?1:3);
    const slope=Math.hypot(w/2,rise)+.24, tilt=Math.atan2(rise,w/2);
    for(const s of [-1,1]){
      b.add(new T.BoxGeometry(slope,.14,d+.32).rotateZ(-s*tilt).translate(cx+s*w/4,yBot+rise/2+.08,cz),roofCol,2);
    }
    b.box(.14,.12,d+.34,cx,yBot+rise+.10,cz,roofCol,2);
  }

  // --- 1. REAR 3-STORY BRICK GABLE PAVILION + EXTERIOR CHIMNEY (2026 Sheetz St Street View) ---
  b.box(8.0,9.5,4.8,108.4,y+4.75,543.4,brick,1);
  gableRoof(108.4,y+9.5,543.4,8.2,5.0,2.55,brick,slate);
  // Crisp white gable raking trim & arched louvered attic vent
  b.box(8.5,.24,.28,108.4,y+9.45,545.88,white,3);
  b.box(.82,1.25,.14,108.4,y+10.75,545.92,white,3);
  // 2nd-floor grouped white-trimmed rear hall window + warm dusk glow
  b.box(2.65,1.68,.16,108.4,y+6.75,545.88,white,3);
  b.box(2.35,1.42,.08,108.4,y+6.75,545.94,warmGlass,5);
  // Tall red-brick rear exterior chimney rising up the west side of the pavilion
  b.box(1.15,12.2,1.05,103.85,y+6.1,543.5,brick,1);
  b.box(1.30,.18,1.20,103.85,y+12.28,543.5,cream,3);

  // --- 2. ICONIC TWIN-PEDIMENT WHITE-COLUMNED REAR PORTE-COCHERE & ENTRY STEPS ---
  const pZ=549.1;
  // Twin side-by-side white triangular pediments w/ dark slate double-gable roofs (pano_sheetz_rear.jpg)
  for(const gx of [106.2,110.6]){
    gableRoof(gx,y+4.95,pZ,4.45,5.35,1.35,white,slate);
  }
  // Wide white classical entablature fascia & soffit ceiling
  b.box(9.1,.68,5.45,108.4,y+4.62,pZ,white,3);
  // 4 tall crisp white columns + base plinths & capitals
  for(const colX of [104.2,107.0,109.8,112.6]){
    b.add(new T.CylinderGeometry(.21,.24,3.55,8).translate(colX,y+2.60,551.45),white,3);
    b.box(.54,.30,.54,colX,y+.92,551.45,cream,3);
    b.box(.52,.22,.52,colX,y+4.36,551.45,white,3);
  }
  // Raised concrete rear landing + broad entry steps descending south to the parking lot
  b.box(9.0,1.02,4.8,108.4,y+.36,549.0,concrete,4);
  for(let i=0;i<5;i++){
    const h=.85*(1-i/5);
    b.box(4.6,h,.38,108.4,y+h/2-.06,551.45+i*.36,concrete,4);
  }
  // Crisp white/dark steel entry handrails flanking rear steps
  for(const rx of [106.0,110.8]){
    b.box(.06,.92,.06,rx,y+1.30,551.30,darkMetal,0);
    b.box(.06,.92,.06,rx,y+.45,553.05,darkMetal,0);
    b.add(new T.BoxGeometry(.055,.055,1.95).rotateX(.44).translate(rx,y+1.26,552.18),darkMetal,0);
  }
  // Recessed white-framed glazed double rear doors + warm glowing transom + carriage lanterns & soffit light
  // Flush on the south face of the OSM rear brick projection (z = 548.62) so they sit cleanly inside the portico!
  b.box(2.95,3.05,.24,109.2,y+2.30,548.68,white,3);
  b.box(2.40,2.48,.12,109.2,y+2.08,548.78,warmGlass,5);
  b.box(.09,2.48,.10,109.2,y+2.08,548.84,white,3);
  b.box(2.40,.42,.12,109.2,y+3.52,548.78,warmGlass,5);
  for(const lx of [107.35,111.05])b.box(.22,.42,.20,lx,y+2.65,548.82,'#f7d991',5);
  b.box(.58,.08,.58,108.8,y+4.24,549.8,'#f8dea0',5);

  // --- 3. WEST WHITE-RAILED CONCRETE REAR TERRACE & EAST TIMBER DECK ---
  // West raised rear porch deck connecting along 1958 wing (x = 97.4 .. 103.9)
  b.box(6.5,.98,3.2,100.65,y+.35,545.3,concrete,4);
  b.box(6.5,.07,.07,100.65,y+1.66,546.85,white,3);
  b.box(6.5,.06,.06,100.65,y+.98,546.85,white,3);
  for(let px=97.6;px<=103.6;px+=1.2)b.box(.05,.72,.05,px,y+1.32,546.85,white,3);
  // East raised timber deck & rail (x = 112.9 .. 117.4)
  b.box(4.5,.22,3.1,115.15,y+1.18,545.1,deckWood,0);
  b.box(4.5,.08,.08,115.15,y+2.05,546.6,deckWood,0);
  for(const dx of [113.1,115.15,117.2])b.box(.12,2.10,.12,dx,y+1.05,546.55,deckWood,0);

  // --- 4. FRONT STATE ST WHITE LATTICE PORCH RAILINGS & LAWN SIGN FRAME (pano_phidelt_front.jpg) ---
  const fy=world.ground(108.8,523.9);
  for(const [rx,rw] of [[101.0,4.6],[116.6,4.6]]){
    b.box(rw,.07,.08,rx,fy+1.92,521.45,white,3);
    b.box(rw,.07,.08,rx,fy+1.16,521.45,white,3);
    for(let ux=rx-rw/2;ux<=rx+rw/2+.05;ux+=.92)b.box(.05,.76,.05,ux,fy+1.54,521.45,white,3);
  }
  // White "Phi ★ Delt" front lawn sign board backing (x = 89.2, z = 528.8) — posts tucked cleanly behind board
  const sy=world.ground(89.2,528.8);
  b.box(5.6,1.18,.20,89.2,sy+.86,528.82,white,3);
  for(const sx of [86.8,91.6])b.box(.18,1.50,.22,sx,sy+.75,528.98,cream,3);

  // --- 5. SHEETZ STREET SPLIT-FACE LIMESTONE RETAINING WALL, DUAL STAIRWAYS & UTILITY SHED ---
  // North segment (State St corner -> basement side stairs at z = 537)
  for(const [z0,z1] of [[523.4,536.2],[538.1,547.8],[550.2,552.0]]){
    const mz=(z0+z1)/2, len=z1-z0, wy=world.ground(122.4,mz);
    b.box(.48,1.15,len,122.4,wy+.55,mz,blockWall,3);
    b.box(.58,.12,len+.06,122.4,wy+1.16,mz,coping,3);
  }
  // Two Sheetz St stair cutouts + galvanized steel pipe handrails (z = 537.1 & z = 549.0)
  for(const sz of [537.1,549.0]){
    const wy=world.ground(122.4,sz);
    for(let s=0;s<4;s++){
      b.box(.36,.20+s*.16,1.72,123.35-s*.34,wy+.10+s*.08,sz,concrete,4);
    }
    for(const dz of [-.86,.86]){
      b.box(.05,.88,.05,123.50,wy+.48,sz+dz,iron,0);
      b.box(.05,.88,.05,122.15,wy+1.12,sz+dz,iron,0);
      b.add(new T.BoxGeometry(1.52,.05,.05).rotateZ(-.42).translate(122.82,wy+1.22,sz+dz),iron,0);
    }
  }
  // Small white gabled utility shed at SE corner of Phi Delt parking lot (x = 117.8, z = 564.8)
  const shy=world.ground(117.8,564.8);
  b.box(4.8,2.65,6.2,117.8,shy+1.32,564.8,white,3);
  gableRoof(117.8,shy+2.65,564.8,5.1,6.5,1.05,white,slate);
}

function addPhiSignsAndPavementInlays(b,world){
  if(typeof document==='undefined')return;
  // Single shared 1024x512 atlas for:
  // [0..512, 0..256]    = Sheetz Street "Φ Δ Θ" inlaid concrete pavement medallion
  // [512..1024, 0..256] = State St front-stair footstone "Φ Δ Θ" plaque
  // [0..512, 256..512]  = Front lawn "Phi ★ Delt" banner sign
  // [512..1024, 256..512] = West-wing vertical "Φ Δ Θ" crest banner
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const ctx=c.getContext('2d');
  if(!ctx)return;

  // 1. Sheetz Street pavement inlay (light weathered limestone concrete slab w/ deep azure-navy engraved Φ Δ Θ)
  ctx.fillStyle='#cbc4b6';ctx.fillRect(0,0,512,256);
  ctx.strokeStyle='#1f4678';ctx.lineWidth=14;ctx.strokeRect(18,18,476,220);
  ctx.strokeStyle='#7a7368';ctx.lineWidth=4;ctx.strokeRect(32,32,448,192);
  ctx.fillStyle='#1b3f6e';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 132px Georgia, serif';
  ctx.fillText('Φ Δ Θ',256,118);
  ctx.font='bold 28px Georgia, serif';ctx.fillStyle='#3d4959';
  ctx.fillText('PHI DELTA THETA · 1893',256,198);

  // 2. State St front-stair footstone "Φ Δ Θ" inlay (pano_phidelt_front.jpg)
  ctx.fillStyle='#ddd5c3';ctx.fillRect(512,0,512,256);
  ctx.strokeStyle='#5a5347';ctx.lineWidth=10;ctx.strokeRect(528,16,480,224);
  ctx.fillStyle='#2a2621';ctx.font='bold 136px Georgia, serif';
  ctx.fillText('Φ Δ Θ',768,132);

  // 3. White "Phi ★ Delt" front lawn sign (pano_phidelt_front.jpg)
  ctx.fillStyle='#f0ece2';ctx.fillRect(0,256,512,256);
  ctx.strokeStyle='#1e4b84';ctx.lineWidth=12;ctx.strokeRect(14,270,484,228);
  ctx.fillStyle='#1c4a85';ctx.font='italic bold 96px Georgia, serif';
  ctx.fillText('Phi ★ Delt',256,374);
  ctx.fillStyle='#4a6d9c';ctx.fillRect(44,442,424,18);

  // 4. West-wing vertical "Φ Δ Θ" letters (pano_phidelt_front.jpg)
  ctx.fillStyle='#f0ece2';ctx.fillRect(512,256,512,256);
  ctx.fillStyle='#1f354d';ctx.font='bold 74px Georgia, serif';
  ctx.fillText('Φ',768,308);
  ctx.fillText('Δ',768,386);
  ctx.fillText('Θ',768,464);

  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;

  const pieces=[];
  function uvPanel(w,h,u0,v0,u1,v1,buildGeo){
    const g=new T.PlaneGeometry(w,h);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,u0+uv.getX(i)*(u1-u0),v0+uv.getY(i)*(v1-v0));
    }
    buildGeo(g);
    pieces.push(g);
  }

  // Sheetz Street pavement inlay flush on the west sidewalk directly outside Phi Delt (x=125.6, z=541.5)
  // Oriented cleanly along Sheetz Street so walkers & drivers read "Φ Δ Θ" right in the pavement!
  const sheetzY=world.ground(125.6,541.5)+.316;
  uvPanel(2.95,1.55,0,.5,.5,1,g=>g.rotateX(-Math.PI/2).rotateY(Math.PI/2).translate(125.6,sheetzY,541.5));

  // State Street front-stair footstone "Φ Δ Θ" inlay flush at bottom of front steps (x=108.8, z=514.3)
  const frontFootY=world.ground(108.8,514.3)+.316;
  uvPanel(1.95,.88,.5,.5,1,1,g=>g.rotateX(-Math.PI/2).rotateY(Math.PI).translate(108.8,frontFootY,514.3));

  // White "Phi ★ Delt" front lawn sign (facing north toward State St)
  const lawnSignY=world.ground(89.2,528.8)+.86;
  uvPanel(5.45,1.10,0,0,.5,.5,g=>g.rotateY(Math.PI).translate(89.2,lawnSignY,528.68));

  // West-wing vertical "Φ Δ Θ" white band letters (facing north toward State St)
  const wingY=world.ground(77.5,531.6)+6.2;
  uvPanel(1.28,4.15,.5,0,1,.5,g=>g.rotateY(Math.PI).translate(77.3,wingY,531.42));

  const merged=mergeGeometries(pieces);
  for(const p of pieces)p.dispose();
  const mat=new T.MeshLambertMaterial({
    map:tex,
    polygonOffset:true,
    polygonOffsetFactor:-2,
    polygonOffsetUnits:-2,
  });
  const mesh=new T.Mesh(merged,mat);
  mesh.receiveShadow=true;
  b.model.add(mesh);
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
  buildRearEntranceAndSheetz(b,world);
  addPhiSignsAndPavementInlays(b,world);
  return b.finish('Phi Delta Theta grounds, rear entrance & Sheetz St inlay');
}
