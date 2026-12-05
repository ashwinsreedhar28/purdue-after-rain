import * as T from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { indoorPaintPoint, paintLifetime, paintOwnerLimit, paintSize, palette, paintStrokes } from './world-effects-rules.js';

const storageKey='purdue-spray-paint';
const clientKey='purdue-paint-owner';
const ownedKey='purdue-room-paint-ids';
const widths=[4,9,17];

function draw(context,ink){
  for(const {data,color,size} of paintStrokes(ink)??[]){
    context.strokeStyle=context.fillStyle=palette[color];
    context.lineWidth=widths[size];
    context.lineCap=context.lineJoin='round';
    context.beginPath();
    context.moveTo(data.charCodeAt(0),data.charCodeAt(1));
    if(data.length===2)context.lineTo(data.charCodeAt(0)+.02,data.charCodeAt(1));
    for(let i=2;i<data.length;i+=2)context.lineTo(data.charCodeAt(i),data.charCodeAt(i+1));
    context.stroke();
  }
}

export function paintEditor(canvas,colors,brush,clearButton,saveButton,submit){
  const context=canvas.getContext('2d');
  let strokes=[], active=null, points=0, color=0;
  function clear(){
    strokes=[];active=null;points=0;
    context.clearRect(0,0,256,256);
    saveButton.disabled=true;
  }
  for(const [index,shade] of palette.entries()){
    const swatch=document.createElement('button');
    swatch.type='button';
    swatch.className='swatch';
    swatch.style.setProperty('--ink',shade);
    swatch.setAttribute('aria-label',['White','Charcoal','Red','Orange','Yellow','Green','Blue','Violet'][index]);
    swatch.setAttribute('aria-pressed',String(color===index));
    swatch.addEventListener('click',()=>{
      color=index;
      for(const [i,button] of [...colors.children].entries())button.setAttribute('aria-pressed',String(i===color));
    });
    colors.append(swatch);
  }
  function sample(event){
    if(active?.pointer!==event.pointerId||points>=300)return;
    const rect=canvas.getBoundingClientRect();
    const x=T.MathUtils.clamp(Math.round((event.clientX-rect.x)*256/rect.width),0,255);
    const y=T.MathUtils.clamp(Math.round((event.clientY-rect.y)*256/rect.height),0,255);
    const data=active.data, fromX=data.at(-2), fromY=data.at(-1);
    if(data.length&&Math.hypot(x-fromX,y-fromY)<2)return;
    context.strokeStyle=palette[active.color];
    context.lineWidth=widths[active.size];
    context.lineCap=context.lineJoin='round';
    context.beginPath();
    context.moveTo(fromX??x,fromY??y);
    context.lineTo(data.length?x:x+.02,y);
    context.stroke();
    data.push(x,y);points++;
    saveButton.disabled=false;
  }
  canvas.addEventListener('pointerdown',event=>{
    if(active||strokes.length>=28||points>=300||event.button!==0)return;
    canvas.setPointerCapture(event.pointerId);
    active={pointer:event.pointerId,color,size:Number(brush.value),data:[]};
    strokes.push(active);
    sample(event);
  });
  canvas.addEventListener('pointermove',sample);
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(type,event=>{if(active?.pointer===event.pointerId)active=null;});
  }
  clearButton.addEventListener('click',clear);
  saveButton.addEventListener('click',()=>{
    const ink=strokes.map(stroke=>String(stroke.color)+stroke.size+btoa(String.fromCharCode(...stroke.data))).join('.');
    if(paintStrokes(ink))submit(ink);
  });
  return {clear};
}

export function sprayPaint(scene,exterior,interior){
  const own=localStorage.getItem(clientKey)??crypto.randomUUID();
  localStorage.setItem(clientKey,own);
  const local=new Map(), remote=new Map(), ownedRemote=new Set();
  let enabled=false, showRemote=true, dirty=false;
  try{
    for(const id of JSON.parse(localStorage.getItem(ownedKey)??'[]'))ownedRemote.add(id);
    for(const record of JSON.parse(localStorage.getItem(storageKey)??'[]')){
      if(record.until>Date.now())local.set(record.id,record);
    }
  }catch{}
  const meshes=new Map();
  const ray=new T.Raycaster(), matrix=new T.Matrix3();
  const size=new T.Vector3(paintSize,paintSize,.14);
  const up=new T.Vector3(0,1,0), front=new T.Vector3(0,0,1);
  const origin=new T.Vector3(), normal=new T.Vector3(), offset=new T.Vector3();
  const visible=hit=>{
    for(let object=hit.object;object;object=object.parent)if(!object.visible)return false;
    return !!hit.face&&hit.object.isMesh&&!hit.object.isInstancedMesh;
  };
  const roots=inside=>inside?interior:exterior;
  function aim(camera,position,inside){
    ray.setFromCamera({x:0,y:0},camera);
    ray.far=13;
    const hit=ray.intersectObjects(roots(inside),true).find(visible);
    if(!hit||hit.point.distanceTo(position)>7)return null;
    matrix.getNormalMatrix(hit.object.matrixWorld);
    const facing=hit.face.normal.clone().applyMatrix3(matrix).normalize();
    if(facing.dot(ray.ray.direction)>0)facing.negate();
    return {point:hit.point.toArray().map(n=>Math.round(n*1000)/1000),
      normal:facing.toArray().map(n=>Math.round(n*10000)/10000)};
  }
  function eraseMesh(id){
    const mesh=meshes.get(id);
    if(!mesh)return;
    if(mesh!==true){
      scene.remove(mesh);mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    }
    meshes.delete(id);
  }
  function materialize(record){
    origin.fromArray(record.point);
    normal.fromArray(record.normal).normalize();
    const inside=indoorPaintPoint(record.point);
    ray.set(offset.copy(origin).addScaledVector(normal,.18),normal.clone().negate());
    ray.far=.37;
    const hit=ray.intersectObjects(roots(inside),true).find(visible);
    if(!hit){meshes.set(record.id,true);return;}
    const basis=new T.Matrix4().lookAt(normal,new T.Vector3(),Math.abs(normal.y)>.995?front:up);
    const rotation=new T.Euler().setFromRotationMatrix(basis);
    const decal=new DecalGeometry(hit.object,origin,rotation,size);
    if(!decal.attributes.position.count){decal.dispose();meshes.set(record.id,true);return;}
    const artwork=document.createElement('canvas');
    artwork.width=artwork.height=256;
    draw(artwork.getContext('2d'),record.ink);
    const map=new T.CanvasTexture(artwork);map.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(decal,new T.MeshBasicMaterial({
      map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,alphaTest:.04,
    }));
    mesh.renderOrder=2;scene.add(mesh);meshes.set(record.id,mesh);
  }
  function setOnline(value){enabled=value;}
  function setVisible(value){showRemote=value;}
  function saveLocal(){
    localStorage.setItem(storageKey,JSON.stringify([...local.values()]));
    dirty=false;
  }
  function addLocal(target,ink,now){
    if(local.size>=paintOwnerLimit){
      const first=local.keys().next().value;
      local.delete(first);eraseMesh(first);
    }
    const id=crypto.randomUUID();
    local.set(id,{id,...target,ink,until:now+paintLifetime});
    saveLocal();
  }
  function saveOwned(){localStorage.setItem(ownedKey,JSON.stringify([...ownedRemote]));}
  function receive([type,value]){
    if(type==='effects'){
      for(const id of remote.keys())eraseMesh(id);
      remote.clear();
      for(const record of value)remote.set(record.id,record);
      for(const id of ownedRemote)if(!remote.has(id))ownedRemote.delete(id);
      saveOwned();
    }else if(type==='paint-add')remote.set(value.id,value);
    else if(type==='paint-own'){
      ownedRemote.add(value);saveOwned();
    }else if(type==='paint-remove'){
      for(const id of value){remote.delete(id);eraseMesh(id);ownedRemote.delete(id);}
      saveOwned();
    }
  }
  function clearOwn(){
    for(const id of local.keys())eraseMesh(id);
    local.clear();
    saveLocal();
    for(const id of ownedRemote){remote.delete(id);eraseMesh(id);}
    ownedRemote.clear();saveOwned();
  }
  function update(now,player,inside,floor=null){
    const onActiveFloor=point=>floor===null||point[1]>=floor-1.1&&point[1]<floor+3.53;
    const shown=enabled?remote:local;
    for(const source of [local,remote])for(const [id,record] of source){
      if(record.until>now)continue;
      source.delete(id);eraseMesh(id);
      if(ownedRemote.delete(id))saveOwned();
      if(source===local)dirty=true;
    }
    for(const [id,mesh] of meshes){
      if(mesh!==true)mesh.visible=shown.has(id)&&(!enabled||showRemote||ownedRemote.has(id))&&
        indoorPaintPoint(shown.get(id).point)===inside&&onActiveFloor(shown.get(id).point);
    }
    for(const record of shown.values()){
      if(meshes.has(record.id)||enabled&&!showRemote&&!ownedRemote.has(record.id)||
        indoorPaintPoint(record.point)!==inside||!onActiveFloor(record.point)||Math.hypot(record.point[0]-player.x,record.point[2]-player.z)>55)continue;
      materialize(record);
      break;
    }
    if(dirty)saveLocal();
  }
  return {own,aim,addLocal,setOnline,setVisible,receive,clearOwn,update,count:()=>enabled?remote.size:local.size,rendered:()=>[...meshes.values()].filter(mesh=>mesh!==true&&mesh.visible).length};
}
