import * as T from 'three';

const riseId=604071163;

// The Chauncey facade carries a gold vertical accent with backlit lettering.
export function buildRiseSigns(scene,world){
  const building=world.buildings.find(b=>b.id===riseId);
  if(!building)return;
  const [a,b]=building.ring;
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const x=a[0]+dx*.29,z=a[1]+dz*.29,nx=dz/length,nz=-dx/length;
  const yaw=Math.atan2(nx,nz);
  const mesh=(geometry,material,height,out)=>{
    const object=new T.Mesh(geometry,material);
    object.position.set(x+nx*out,height,z+nz*out);
    object.rotation.y=yaw;scene.add(object);return object;
  };
  const floor=world.ground(x+nx,z+nz)+4.4;
  const bottom=building.top-floor;
  const bar=mesh(new T.BoxGeometry(2.85,bottom,.20),new T.MeshStandardMaterial({color:'#c49a58',roughness:.38,metalness:.52}),floor+bottom/2,.06);
  bar.castShadow=bar.receiveShadow=true;bar.matrixAutoUpdate=false;bar.updateMatrix();
  const canvas=document.createElement('canvas');
  canvas.width=192;canvas.height=768;
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='700 129px Georgia, serif';
  ctx.shadowColor='#ffad3e';ctx.shadowBlur=14;
  ctx.strokeStyle='#f2ae41';ctx.lineWidth=5;ctx.fillStyle='#fff2b1';
  [...'RISE'].forEach((letter,i)=>{
    ctx.strokeText(letter,96,109+i*179);
    ctx.fillText(letter,96,109+i*179);
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const letters=mesh(new T.PlaneGeometry(2.35,13.2),
    new T.MeshBasicMaterial({map,transparent:true,alphaTest:.06,depthWrite:false}),building.top-8.5,.19);
  letters.name='RISE upper Chauncey sign';
}
