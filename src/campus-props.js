import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const steel='#444b4d', board='#7f6450', black='#363b39';
const material=new T.MeshLambertMaterial({vertexColors:true});
const transform=new T.Object3D();
const hash=(x,z,s)=>((Math.imul(Math.round(x*131)^(Math.round(z*73)<<7)^s,1597334677)>>>0)%8191)/8190;

function model(build){
  const parts=[];
  function add(source,color,x,y,z){
    const geometry=source.index?source.toNonIndexed():source;
    if(geometry!==source)source.dispose();
    const rgb=new T.Color(color),count=geometry.attributes.position.count;
    const colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)rgb.toArray(colors,i*3);
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    geometry.translate(x,y,z);parts.push(geometry);
  }
  build({
    box:(w,h,d,x,y,z,color)=>add(new T.BoxGeometry(w,h,d),color,x,y,z),
    cylinder:(a,b,h,x,y,z,color)=>add(new T.CylinderGeometry(a,b,h,8),color,x,y,z),
    rail:(radius,length,x,y,z,color)=>add(new T.CylinderGeometry(radius,radius,length,8).rotateZ(Math.PI/2),color,x,y,z),
  });
  const geometry=mergeGeometries(parts);
  parts.forEach(part=>part.dispose());
  return geometry;
}

function bench(){
  return model(({box,rail})=>{
    for(const x of [-.79,.79]){
      box(.073,.47,.36,x,.25,0,steel);
      box(.072,.43,.069,x,.67,-.218,steel);
    }
    for(const z of [-.192,-.053,.084,.22])box(1.97,.058,.108,0,.48,z,board);
    for(const y of [.64,.79,.925])box(1.97,.092,.051,0,y,-.23,board);
    rail(.043,1.78,0,.35,-.08,steel);
  });
}
function bin(){
  return model(({box,cylinder})=>{
    cylinder(.27,.235,.76,0,.40,0,'#444943');
    cylinder(.278,.278,.084,0,.78,0,black);
    cylinder(.25,.25,.074,0,.10,0,black);
    box(.28,.043,.093,0,.826,0,'#171b1c');
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(.04,.59,.04,Math.sin(a)*.244,.43,Math.cos(a)*.244,'#595e53');
    }
  });
}
function rack(){
  return model(({rail,cylinder})=>{
    for(const x of [-.64,0,.64])for(const z of [-.27,.27])cylinder(.029,.032,.67,x,.34,z,steel);
    for(const z of [-.27,.27])rail(.043,1.36,0,.68,z,steel);
    for(const x of [-.64,0,.64])rail(.033,.56,x,.65,0,'#687070');
  });
}
function bollard(){
  return model(({cylinder})=>{
    cylinder(.091,.105,.8,0,.4,0,steel);
    cylinder(.103,.103,.055,0,.71,0,'#b6a583');
    cylinder(.077,.091,.059,0,.82,0,black);
  });
}
function lamp(){
  return model(({box,cylinder,rail})=>{
    cylinder(.111,.155,.62,0,.31,0,black);
    cylinder(.039,.072,4.07,0,2.43,0,'#505753');
    rail(.039,.51,.24,4.47,0,steel);
    box(.47,.098,.36,.5,4.48,0,'#4b514a');
    box(.36,.036,.27,.5,4.419,0,'#e5c998');
  });
}
function busShelter(){
  return model(({box})=>{
    for(const x of [-1.75,1.75])for(const z of [-.61,.58])box(.085,2.51,.089,x,1.28,z,steel);
    box(3.77,.122,1.52,0,2.56,0,'#404948');
    box(3.60,.075,.11,0,.20,-.62,steel);
    box(3.51,.11,.08,0,1.3,-.62,steel);
    box(3.52,.10,.082,0,2.34,-.62,steel);
    box(2.33,.075,.46,0,.48,-.36,board);
    for(const x of [-.87,.87])box(.071,.49,.32,x,.245,-.36,steel);
  });
}
function shelterSign(){
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=48;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#e4dbc1';ctx.fillRect(0,0,192,48);
  ctx.fillStyle='#203637';ctx.fillRect(4,4,184,40);
  ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillStyle='#eee2c6';ctx.fillText('CITYBUS · CAMPUS LOOP',96,30);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map:texture,side:T.DoubleSide});
}

export function buildProps(scene,world){
  function instance(geometry,surface,locations,offset=0){
    const mesh=new T.InstancedMesh(geometry,surface,locations.length);
    for(let i=0;i<locations.length;i++){
      const [x,z,angle]=locations[i];
      transform.position.set(x,world.ground(x,z)+.30+offset,z);
      transform.rotation.set(0,angle,0);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
    }
    scene.add(mesh);
    return mesh;
  }
  const placements=[[],[],[],[]], occupied=new Set();
  for(const [type,,width,points] of world.roads){
    if(!['footway','path','pedestrian','living_street'].includes(type))continue;
    for(let index=1;index<points.length;index++){
      const [ax,az]=points[index-1],[bx,bz]=points[index],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
      if(len<11)continue;
      const angle=Math.atan2(-dz,dx);
      for(let length=6+hash(ax,az,73)*10;length<len-4;length+=22){
        const sign=hash(ax+length,az,2)>.52?1:-1;
        const off=(width*.5+1.16)*sign;
        const x=ax+(dx*length-dz*off)/len,z=az+(dz*length+dx*off)/len;
        const id=Math.round(x/9)+','+Math.round(z/9);
        if(world.buildingAt(x,z)||occupied.has(id)||Math.hypot(x+10,z-22)<8)continue;
        occupied.add(id);
        const kind=Math.min(3,Math.floor(hash(x,z,907)*4));
        if(placements[kind].length<125)placements[kind].push([x,z,angle+(kind===0&&sign<0?Math.PI:0)]);
      }
    }
  }
  const meshes=[bench,bin,rack,bollard].map((make,i)=>instance(make(),material,placements[i]));
  for(const mesh of meshes)mesh.castShadow=true;
  const lampPoints=world.lamps.map(([x,z])=>[x,z,hash(x,z,11)*Math.PI*2]);
  instance(lamp(),material,lampPoints);
  const glow=new T.MeshBasicMaterial({color:'#f8d09c'});
  glow.color.setRGB(1.06,.63,.32);
  const lamps=lampPoints.map(([x,z,angle])=>[x+.50*Math.cos(angle),z-.50*Math.sin(angle),angle]);
  instance(new T.BoxGeometry(.35,.026,.25),glow,lamps,4.402);
  const shelters=[[-970,249,.02],[467,520,-.02],[-188,-486,Math.PI/2]];
  const glass=new T.MeshLambertMaterial({color:'#778e92',transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false});
  instance(busShelter(),material,shelters);
  instance(new T.PlaneGeometry(3.43,2.03).translate(0,1.29,-.63),glass,shelters);
  instance(new T.PlaneGeometry(1.85,.37).translate(0,2.32,.635),shelterSign(),shelters);
  return ()=>{
    const evening=world.evening.value;
    glow.color.setRGB(.43+.93*evening,.35+.31*evening,.24+.08*evening);
  };
}
