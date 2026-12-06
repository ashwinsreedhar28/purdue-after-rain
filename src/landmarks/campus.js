import { landmarkMaterial } from '../facades.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const glass = '#536069';
const warmGlass = '#d59d52';
const warmGlassSoft = '#c89249';
const stone = '#9e9a8d';
const brick = '#835e53';

function model(masonry) {
  const parts = [];
  function add(geometry, color, colors) {
    const positions = geometry.attributes.position;
    if (!colors) {
      colors = new Float32Array(positions.count * 3);
      const tint = new T.Color(color);
      for (let i = 0; i < positions.count; i++) tint.toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(geometry);
  }
  function box(x,y,z,w,h,d,color,angle=0) {
    add(new T.BoxGeometry(w,h,d).toNonIndexed().rotateY(angle).translate(x,y,z), color);
  }
  function panel(x,y,z,w,h,color,angle) {
    add(new T.PlaneGeometry(w,h).toNonIndexed().rotateY(angle).translate(x,y,z), color);
  }
  function extrusion(ring, y, height, color) {
    const shape = new T.Shape(ring.map(([x,z]) => new T.Vector2(x,-z)));
    add(new T.ExtrudeGeometry(shape, {depth:height,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0), color);
  }
  function cylinder(radiusTop,radiusBase,height,x,y,z,color,segments=12) {
    add(new T.CylinderGeometry(radiusTop,radiusBase,height,segments).toNonIndexed().translate(x,y,z),color);
  }
  function finish(scene, name) {
    const mesh = new T.Mesh(mergeGeometries(parts), masonry);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
    for (const geometry of parts) geometry.dispose();
  }
  return {add,box,panel,extrusion,cylinder,finish};
}
function sign(scene,text,x,y,z,width,height,angle=0,options={}) {
  const canvas = document.createElement('canvas');
  canvas.width = options.canvasWidth ?? 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (options.background) {
    ctx.fillStyle = options.background;
    ctx.fillRect(0,0,canvas.width,128);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = options.foreground || '#e0d4b9';
  ctx.font = options.font ?? 'bold 52px system-ui';
  ctx.fillText(text, canvas.width/2, 65, canvas.width*.947);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(width,height), new T.MeshBasicMaterial({map:texture,transparent:!options.background,depthWrite:!!options.background}));
  mesh.rotation.y = angle;
  mesh.position.set(x,y,z);
  scene.add(mesh);
}

function clipX(ring, boundary, keepEast) {
  const clipped = [];
  for (let i=0; i<ring.length; i++) {
    const a=ring[i], b=ring[(i+1)%ring.length];
    const aInside=keepEast ? a[0]>=boundary : a[0]<=boundary;
    const bInside=keepEast ? b[0]>=boundary : b[0]<=boundary;
    if (aInside) clipped.push(a);
    if (aInside !== bInside) {
      clipped.push([boundary,a[1]+(b[1]-a[1])*(boundary-a[0])/(b[0]-a[0])]);
    }
  }
  return clipped;
}

function buildShreve(scene,world,b,masonry) {
  const m = model(masonry);
  const low=-976.7, high=-915.4, y=b.y;
  m.extrusion(b.ring,y-1.1,3.4,'#8c8b82');
  m.extrusion(clipX(b.ring,low,false),y+2.3,20.5,brick);
  m.extrusion(clipX(b.ring,high,true),y+2.3,20.5,'#7c5c54');
  m.extrusion(clipX(clipX(b.ring,low,true),high,false),y+2.3,5.6,'#775e56');
  for (const x of [-982.6,-909.3]) {
    m.box(x,y+22.9,200.4,12.75,.45,74.35,'#a19e90');
    m.box(x,y+24.2,197,8.5,2.5,22,'#74787a');
    for (const side of [-1,1]) {
      for (let i=0;i<18;i++) {
        const z=166+i*4;
        const face=x+side*6.36, angle=side*Math.PI/2;
        m.panel(face,y+12.1,z,1.08,19.42,stone,angle);
        for(let level=0;level<7;level++) {
          const yy=y+3.7+level*2.8;
          const lit = (i + level * 5) % 5 === 0;
          m.panel(face+side*.02,yy+.09,z,.79,1.9,lit ? ((i+level)%2 ? warmGlass : warmGlassSoft) : glass,angle);
          m.panel(face+side*.04,yy+.12,z,.8,.065,stone,angle);
        }
      }
    }
  }
  for (let i=0;i<15;i++) {
    const x=-975.1+i*4;
    const z=174.2;
    if (Math.abs(x - (-945.8)) >= 3.2) m.box(x,y+4.85,z-.58,.48,6.05,1.25,stone);
    if (Math.abs((x+1.9) - (-945.8)) >= 2.8) m.box(x+1.9,y+2.15,z-.4,3.2,2.6,.18,i%3===0?warmGlassSoft:glass);
    m.box(x+1.9,y+5.11,z-.41,3.2,2.2,.18,i%3===1?warmGlass:glass);
    m.box(x+1.9,y+4.08,z-.49,3.2,.18,.24,stone);
  }
  m.box(-946.3,y+7.98,173.4,61.8,.45,2.8,'#969188');
  // North main entrance canopy & grounded double-door vestibule flush on e[23] (z = 173.75)
  const entryX=-945.8, entryZ=173.75;
  const gWall=world.ground(entryX,entryZ-.35), gOut=world.ground(entryX,entryZ-3.4);
  const gMin=Math.min(gWall,gOut), doorY=Math.max(gWall,gOut)+.06;
  const padSkirt=Math.max(.65,doorY-(gMin-.75));
  const bronze='#2b2e33', gold='#cfa85c', stoneHi='#cbc3b2';
  // Grounded limestone landing pad + dark walk-off mat (replaces broken 4-tier solid wall!)
  m.box(entryX,doorY-padSkirt*.5,entryZ-1.55,8.6,padSkirt,3.1,stone);
  m.box(entryX,doorY+.02,entryZ-.65,4.2,.04,.95,'#25282c');
  const drop=doorY-gOut;
  if (drop>.18&&drop<1.6) {
    const steps=Math.min(3,Math.max(1,Math.round(drop/.17)));
    for (let s=0;s<steps;s++) {
      const sy=doorY-((s+1)/(steps+1))*drop;
      const sh=Math.max(.30,sy-(gMin-.60));
      m.box(entryX,sy-sh*.5,entryZ-3.1-s*.42-.21,7.8,sh,.44,stoneHi);
    }
    const rLen=steps*.42+.35;
    for (const side of [-1,1]) {
      const rx=entryX+side*3.65;
      m.box(rx,doorY+.45,entryZ-3.05,.06,.90,.06,bronze);
      m.box(rx,gOut+.45,entryZ-3.05-rLen,.06,.90,.06,bronze);
      m.box(rx,(doorY+gOut)*.5+.88,entryZ-3.05-rLen*.5,.055,.055,rLen,bronze);
    }
  }
  // Projecting bronze & gold-trimmed canopy + warm soffit glow + slope-grounded columns
  const canopyY=doorY+3.72;
  m.box(entryX,canopyY,entryZ-1.65,9.4,.42,3.3,bronze);
  m.box(entryX,canopyY+.25,entryZ-1.68,9.6,.09,3.4,gold);
  m.box(entryX,canopyY-.22,entryZ-1.60,7.8,.06,2.2,warmGlass);
  for (const side of [-1,1]) {
    const px=entryX+side*4.15, pz=entryZ-2.95;
    const pGround=world.ground(px,pz);
    const pBot=Math.min(doorY,pGround)-.75;
    const pH=Math.max(1.0,(canopyY-.21)-pBot);
    m.box(px,pBot+pH*.5,pz,.36,pH,.36,stoneHi);
    m.box(px,Math.max(doorY,pGround)+.12,pz,.50,.28,.50,stone);
  }
  // Recessed bronze portal surround, double glass doors + sidelights + crash bars + sconces
  const openW=4.2, openH=2.92;
  m.box(entryX-openW*.5-.16,doorY+openH*.5,entryZ-.18,.32,openH+.28,.36,bronze);
  m.box(entryX+openW*.5+.16,doorY+openH*.5,entryZ-.18,.32,openH+.28,.36,bronze);
  m.box(entryX,doorY+openH+.15,entryZ-.20,openW+.76,.30,.42,stoneHi);
  m.panel(entryX,doorY+openH*.5,entryZ-.18,openW,openH,warmGlass,Math.PI);
  m.panel(entryX,doorY+openH*.5,entryZ-.21,.09,openH,bronze,Math.PI);
  m.panel(entryX,doorY+2.20,entryZ-.21,openW,.095,bronze,Math.PI);
  m.panel(entryX,doorY+.14,entryZ-.21,openW,.28,bronze,Math.PI);
  for (const side of [-1,1]) {
    m.panel(entryX+side*1.20,doorY+openH*.5,entryZ-.21,.085,openH,bronze,Math.PI);
    m.panel(entryX+side*.60,doorY+1.06,entryZ-.23,.92,.055,stoneHi,Math.PI);
    m.panel(entryX+side*.17,doorY+1.10,entryZ-.235,.055,.52,stoneHi,Math.PI);
    // Flanking warm wall sconces
    m.box(entryX+side*(openW*.5+.18),doorY+2.08,entryZ-.38,.14,.34,.14,bronze);
    m.panel(entryX+side*(openW*.5+.18),doorY+2.08,entryZ-.46,.10,.22,'#ffe2a6',Math.PI);
  }

  // Grounded South Courtyard Entrance flush on e[7] (x = -945.9, z = 230.05) facing Earhart Hall!
  const sX=-945.9, sZ=230.05;
  const sgWall=world.ground(sX,sZ+.3), sgOut=world.ground(sX,sZ+2.1);
  const sgMin=Math.min(sgWall,sgOut), sDoorY=Math.max(sgWall,sgOut)+.06;
  const sSkirt=Math.max(.60,sDoorY-(sgMin-.70));
  m.box(sX,sDoorY-sSkirt*.5,sZ+1.0,5.6,sSkirt,2.0,stone);
  m.box(sX,sDoorY+3.55,sZ+.95,6.2,.34,1.9,bronze);
  m.box(sX,sDoorY+3.75,sZ+.97,6.3,.07,1.96,gold);
  m.box(sX-1.76,sDoorY+1.45,sZ+.16,.28,3.0,.32,bronze);
  m.box(sX+1.76,sDoorY+1.45,sZ+.16,.28,3.0,.32,bronze);
  m.box(sX,sDoorY+3.02,sZ+.18,3.9,.28,.38,stoneHi);
  m.panel(sX,sDoorY+1.45,sZ+.18,3.2,2.85,warmGlass,0);
  m.panel(sX,sDoorY+1.45,sZ+.21,.085,2.85,bronze,0);
  m.panel(sX,sDoorY+2.16,sZ+.21,3.2,.09,bronze,0);
  for (const side of [-1,1]) {
    m.panel(sX+side*.17,sDoorY+1.08,sZ+.23,.05,.50,stoneHi,0);
  }

  m.finish(scene,'Shreve Hall');
  sign(scene,'SHREVE HALL',-983.2,y+11,163.59,7,1.4,Math.PI);
  sign(scene,'SHREVE HALL',entryX,canopyY+.01,entryZ-3.33,8.4,.48,Math.PI,{
    background:'#23262b',foreground:'#f2e8d4',font:'700 50px Georgia, serif',canvasWidth:1024,
  });
}

function pitchedRoof(m,x,y,z,width,depth,rise,roofColor,gableColor,angle=0) {
  const shape=new T.Shape();
  shape.moveTo(-width/2,0);
  shape.lineTo(width/2,0);
  shape.lineTo(0,rise);
  shape.closePath();
  const roof=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  const position=roof.attributes.position;
  const normal=roof.attributes.normal;
  const sloped=new T.Color(roofColor), end=new T.Color(gableColor);
  const colors=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++){
    (Math.abs(normal.getZ(i))>.8?end:sloped).toArray(colors,i*3);
  }
  roof.translate(0,0,-depth/2).rotateY(angle).translate(x,y,z);
  m.add(roof,roofColor,colors);
}

function buildPhi(scene,world,b,masonry) {
  const m=model(masonry), y=b.y, x=108.8, front=523.92;
  const wallBrick='#855747', cream='#e4dbcc', trim='#c7baaa', slate='#575350';
  const shutters='#3d4342', sash='#beb8ae', glazing='#55676e', plinth='#78645a';
  const main=clipX(b.ring,98.7,true);
  m.extrusion(b.ring,y-1.05,2.35,plinth);
  m.extrusion(b.ring,y+1.3,7.95,wallBrick);
  m.extrusion(main,y+9.25,2.21,cream);
  m.extrusion(b.ring,y+8.64,.20,trim);
  m.extrusion(b.ring,y+9.25,.28,cream);

  // The original house has a slate ridge running parallel to the street.
  // Its shallow north pediment projects in front of it above the portico.
  pitchedRoof(m,108.7,y+11.46,533.97,16.0,20.6,2.2,slate,cream,Math.PI/2);
  pitchedRoof(m,x,y+11.16,526.81,9.3,6.92,2.45,slate,wallBrick);
  m.box(87.1,y+9.54,536.2,23.3,.39,10.6,slate);
  pitchedRoof(m,87.2,y+9.59,536.25,10.4,23.1,1.67,slate,wallBrick,Math.PI/2);
  for(const dx of [-9.05,9.10]){
    m.box(x+dx,y+12.19,535.3,.85,2.3,.97,wallBrick);
    m.box(x+dx,y+13.37,535.3,.99,.20,1.11,cream);
  }
  for(const direction of [-1,1]){
    m.add(new T.BoxGeometry(5.29,.18,.21).toNonIndexed().rotateZ(-direction*Math.atan2(2.45,4.65))
      .translate(x+direction*2.33,y+12.4,front-.65),cream);
  }
  for(const [radius,depth,z,color] of [[.52,.13,front-.65,cream],[.42,.06,front-.74,warmGlassSoft]]){
    m.add(new T.CylinderGeometry(radius,radius,depth,18).toNonIndexed().rotateX(Math.PI/2)
      .translate(x,y+12.36,z),color);
  }
  m.box(x,y+12.36,front-.79,.78,.055,.045,sash);
  m.box(x,y+12.36,front-.79,.055,.78,.045,sash);

  function window(px,py,pz,width,height,angle=0,withShutters=false,paneColor=glazing) {
    const shifted=(horizontal,outward)=>[px+Math.cos(angle)*horizontal+Math.sin(angle)*outward,
      pz-Math.sin(angle)*horizontal+Math.cos(angle)*outward];
    function part(offset,dy,outward,w,h,d,color) {
      const [tx,tz]=shifted(offset,outward);
      m.box(tx,py+dy,tz,w,h,d,color,angle);
    }
    part(0,0,.015,width+.13,height+.13,.08,sash);
    part(0,0,.057,width,height,.025,paneColor);
    part(0,-height/2-.11,.073,width+.30,.12,.17,cream);
    part(0,.015,.085,width,.065,.025,sash);
    for(const upright of [-1,1])part(upright*width/6,0,.086,.046,height,.026,sash);
    if(withShutters)for(const side of [-1,1]){
      part(side*(width/2+.26),0,.045,.38,height+.08,.054,shutters);
    }
  }

  // Window panels along the mapped sides of the original house and 1958 wing.
  const winding=b.ring.reduce((sum,[ax,az],i)=>{
    const [bx,bz]=b.ring[(i+1)%b.ring.length];
    return sum+ax*bz-bx*az;
  },0);
  for(let i=0;i<b.ring.length;i++){
    const [ax,az]=b.ring[i],[bx,bz]=b.ring[(i+1)%b.ring.length];
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    if(length<3)continue;
    const outward=winding>0?1:-1;
    const nx=dz/length*outward,nz=-dx/length*outward;
    const count=Math.max(1,Math.round(length/2.8));
    const angle=Math.atan2(nx,nz);
    for(let j=0;j<count;j++){
      const t=(j+.5)/count;
      const wx=ax+dx*t,wz=az+dz*t;
      if(nz<-.9&&wx>99.1&&wz<527)continue;
      const floors=wx>99.1?[2.88,5.89,10.35]:[2.72,5.35,7.58];
      for(let f=0;f<floors.length;f++){
        const height=floors[f];
        const lit=((i+j*3+f*5)%5)===0;
        window(wx+.045*nx,y+height,wz+.045*nz,1.07,1.39,angle,height>9.5,lit?warmGlassSoft:glazing);
      }
    }
  }
  for(const dx of [-8.13,-5.33,5.33,8.13]){
    const wall=front+(Math.abs(dx)>5.4?2.67:0);
    const width=Math.abs(dx)>5.4?1.64:1.03;
    for(const height of [2.82,5.93,10.32]){
      const lit=height<4||(height<7&&Math.abs(dx)<6);
      window(x+dx,y+height,wall-.014,width,1.65,Math.PI,height>9.5,lit?warmGlass:glazing);
    }
  }
  window(x,y+5.67,front-.02,1.80,1.58,Math.PI,false,warmGlass);
  for(const [mid,width,wall] of [[0,11.2,front],[-7.2,4.5,front+2.67],[7.2,4.5,front+2.67]]){
    m.box(x+mid,y+8.93,wall-.02,width,.34,.21,cream);
    m.box(x+mid,y+11.19,wall-.02,width,.26,.30,cream);
  }
  for(const yOffset of [9.62,9.92,10.22,10.52,10.82]){
    for(const [a,c] of [[-9.4,-5.9],[5.9,9.4]]){
      m.box(x+(a+c)/2,y+yOffset,front+2.59,c-a,.035,.06,trim);
    }
  }

  const porchZ=front-2.38;
  for(const dx of [-4.82,-2.79,2.79,4.82]){
    const shaft=new T.CylinderGeometry(.245,.30,5.92,24,1,true).toNonIndexed();
    const position=shaft.attributes.position;
    for(let vertex=0;vertex<position.count;vertex++){
      const px=position.getX(vertex), pz=position.getZ(vertex);
      const channel=Math.round(Math.atan2(px,pz)/Math.PI*12);
      if(channel%2)continue;
      position.setX(vertex,px*.93);
      position.setZ(vertex,pz*.93);
    }
    shaft.computeVertexNormals();
    m.add(shaft.translate(x+dx,y+4.04,porchZ),cream);
    m.box(x+dx,y+1.01,porchZ,.83,.23,.82,stone);
    m.box(x+dx,y+1.20,porchZ,.63,.16,.62,cream);
    m.box(x+dx,y+7.02,porchZ,.59,.20,.62,cream);
    for(const side of [-1,1]){
      m.add(new T.CylinderGeometry(.14,.14,.11,10).toNonIndexed().rotateX(Math.PI/2)
        .translate(x+dx+side*.23,y+6.93,porchZ-.29),cream);
    }
  }
  m.box(x,y+7.47,front-1.27,11.95,.84,3.07,cream);
  m.box(x,y+7.95,front-1.28,12.21,.18,3.28,trim);
  m.box(x,y+8.12,front-1.29,12.36,.16,3.38,cream);

  function balustrade(px,base,pz,width,count) {
    m.box(px,base+.055,pz,width+.1,.11,.16,trim);
    m.box(px,base+.71,pz,width+.15,.13,.22,cream);
    for(let i=0;i<count;i++){
      const baluster=px-width/2+i*width/(count-1);
      m.cylinder(.055,.085,.32,baluster,base+.28,pz,cream,6);
      m.cylinder(.079,.055,.25,baluster,base+.54,pz,cream,6);
    }
  }
  balustrade(x,y+8.23,front-2.92,11.42,24);
  m.box(x,y+4.94,front-.63,3.12,.20,1.28,cream);
  balustrade(x,y+5.04,front-1.27,2.87,8);

  // Fanlight and sidelights frame the raised central entrance with warm hospitality glow.
  m.box(x,y+2.42,front-.08,2.92,2.75,.20,cream);
  m.box(x,y+2.43,front-.19,1.43,2.54,.10,'#5c4438');
  for(const dx of [-1.04,1.04])m.box(x+dx,y+2.43,front-.21,.43,2.39,.08,warmGlass);
  for(const dy of [1.61,2.23,2.92])m.box(x,y+dy,front-.25,1.11,.42,.06,'#765a48');
  const fan=new T.Shape();
  fan.absellipse(0,0,1.44,.61,0,Math.PI);
  fan.closePath();
  m.add(new T.ShapeGeometry(fan).toNonIndexed().rotateY(Math.PI).translate(x,y+3.80,front-.21),cream);
  const inset=new T.Shape();
  inset.absellipse(0,0,1.30,.48,0,Math.PI);
  inset.closePath();
  m.add(new T.ShapeGeometry(inset).toNonIndexed().rotateY(Math.PI).translate(x,y+3.84,front-.24),warmGlass);
  for(const dx of [-.76,0,.76]){
    const rise=.47*Math.sqrt(1-(dx/1.3)**2);
    m.add(new T.BoxGeometry(.04,Math.hypot(dx,rise),.035).toNonIndexed()
      .rotateZ(-Math.atan2(dx,rise)).translate(x+dx/2,y+3.84+rise/2,front-.28),cream);
  }

  m.box(x,y+.97,front-1.52,12.02,.28,3.05,stone);
  const approach=world.ground(x,front-5.8);
  const rise=Math.max(.42,y+1.11-approach);
  for(let i=0;i<6;i++){
    const height=rise*(i+1)/6;
    m.box(x,approach+height/2,front-5.55+i*.46,6.14-i*.08,height,.54,stone);
  }
  for(const dx of [-3.62,3.62]){
    m.box(x+dx,y+.31,front-3.97,.65,1.55,2.27,wallBrick);
    m.box(x+dx,y+1.11,front-3.97,.78,.13,2.42,trim);
  }
  const markerX=x+8.2, markerZ=front-8.4, markerY=world.ground(markerX,markerZ);
  m.box(markerX,markerY+.34,markerZ,3.24,.68,.68,wallBrick);
  m.box(markerX,markerY+.98,markerZ,3.0,.66,.22,cream);
  m.finish(scene,'Phi Delta Theta');
  sign(scene,'PHI DELTA THETA',x,y+7.48,front-2.829,11,.92,Math.PI,{foreground:'#272520',font:'bold 106px Georgia',canvasWidth:1360});
  sign(scene,'503  STATE  ·  Φ Δ Θ',markerX,markerY+.98,markerZ-.116,2.8,.48,Math.PI,{foreground:'#382e29'});
}

function buildMackey(scene,b,annex,masonry) {
  const m=model(masonry), y=b.y, segments=54;
  const x=b.x-0.5,z=b.z;
  m.extrusion(b.ring,y-1,3.2,'#a29886');
  m.extrusion(b.ring,y+2.2,11.8,'#8a6357');
  m.extrusion(annex.ring,annex.y-1.45,7.05,'#8a6357');
  m.extrusion(annex.ring,annex.y+5.6,.40,stone);
  m.extrusion(annex.ring,annex.y+.09,.23,'#b1a997');
  m.cylinder(48.8,48.7,.48,x,y+6.1,z,stone,segments);
  m.cylinder(49.05,49.05,.38,x,y+13.42,z,'#cfb991',segments);
  m.cylinder(48.85,48.9,.51,x,y+13.85,z,'#b6a18c',segments);
  const profile=[[0,19.35],[12,19.15],[22,18.65],[32,17.8],[41,16.58],[48.8,14.7],[48.8,13.95]];
  m.add(new T.LatheGeometry(profile.toReversed().map(([rr,yy])=>new T.Vector2(rr,yy)),segments).toNonIndexed().translate(x,y,z),'#948b81');
  // Iconic Mackey Arena radial aluminum dome ribs & central acoustic crown lantern
  m.cylinder(9.6,10.2,.55,x,y+19.38,z,'#6d747a',24);
  m.cylinder(8.2,8.4,.28,x,y+19.72,z,'#cfb991',24);
  for(let r=0;r<18;r++){
    const a=r*2*Math.PI/18;
    const g=new T.BoxGeometry(.36,.34,39.5).toNonIndexed().rotateX(.115).rotateY(a);
    g.translate(x+Math.sin(a)*28.5,y+17.0,z+Math.cos(a)*28.5);
    m.add(g,'#c6bfb2');
  }
  for(let i=0;i<54;i++){
    const a=i*2*Math.PI/54;
    const dx=Math.sin(a),dz=Math.cos(a);
    const xw=x+48.75*dx,zw=z+48.75*dz;
    m.box(xw,y+9.7,zw,.44,6.9,.47,stone,a);
    for (const offset of [.95,1.57,2.19]) {
      m.box(xw+offset*dz+dx*.06,y+10.27,zw-offset*dx+dz*.06,.24,4.75,.32,i%3===0?warmGlass:glass,a);
    }
  }
  for(const side of [{angle:Math.PI*.5,radius:60.5,width:26},{angle:-Math.PI*.27,radius:52,width:19}]){
    const a=side.angle, sx=Math.sin(a),sz=Math.cos(a),ex=x+sx*side.radius,ez=z+sz*side.radius;
    const across=(u,v)=>[ex+u*sz+v*sx,ez-u*sx+v*sz];
    const [xx,zz]=across(0,1.7);
    m.box(xx,y+3,zz,side.width,4.5,4.2,'#744e42',a);
    m.box(xx,y+5.58,zz,side.width+.8,.52,4.7,stone,a);
    // Projecting dark-metal & Purdue Gold game-day entrance canopy over plaza doors
    const [cxp,czp]=across(0,4.5);
    m.box(cxp,y+4.68,czp,side.width*.86,.26,2.8,'#31373e',a);
    m.box(cxp,y+4.86,czp,side.width*.88,.14,2.9,'#cfb991',a);
    for(let i=-4;i<=4;i++){
      const [gx,gz]=across(i*1.62,3.85);
      m.box(gx,y+2.8,gz,1.42,2.45,.15,Math.abs(i)<=2?warmGlassSoft:'#3f4c54',a);
      m.box(gx,y+2.81,gz,.11,2.45,.21,stone,a);
      m.box(gx,y+4.19,gz,1.42,.55,.15,warmGlass,a);
    }
  }
  const eastWall=x+64.75;
  m.box(eastWall-1.5,y+8.34,z,5.8,5.3,31,'#886052',Math.PI);
  m.box(eastWall-1.4,y+11.15,z,6.2,.42,31.6,'#cfb991',Math.PI);
  for(const side of [-1,1]) {
    const cz=z+side*18.2;
    m.box(eastWall-1.6,y+8,cz,5.7,6.5,5.8,'#8a6357');
    m.box(eastWall+1.28,y+9,cz,.12,4,4.65,warmGlassSoft);
    m.box(eastWall+1.45,y+9,cz,.16,4.25,.09,stone);
  }
  for(let i=-5;i<=5;i++){
    m.box(eastWall+1.4,y+2.7,z+i*1.94,.1,2.3,1.7,i%2===0?warmGlass:glass);
    m.box(eastWall+1.46,y+2.72,z+i*1.94,.12,2.3,.09,stone);
  }
  m.finish(scene,'Mackey Arena');
  const signAngle=-Math.PI*.27;
  sign(scene,'MACKEY ARENA',x+Math.sin(signAngle)*56.08,y+5.52,z+Math.cos(signAngle)*56.08,13,1.1,signAngle,{foreground:'#f0e6d2',background:'#24272c'});
  sign(scene,'MACKEY ARENA',eastWall+1.47,y+8.4,z,24,4.2,Math.PI/2,{background:'#24272c',foreground:'#cfb991'});
}

export function buildCampus(scene,world) {
  const masonry = landmarkMaterial(world.evening);
  const lookup = new Map(world.buildings.map(building=>[building.id,building]));
  buildShreve(scene,world,lookup.get(128488704),masonry);
  buildPhi(scene,world,lookup.get(117396592),masonry);
  buildMackey(scene,lookup.get(74144839),lookup.get(195521218),masonry);
}
