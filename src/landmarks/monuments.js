import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

const bronze='#675346', edge='#806754', coat='#594b40', stone='#a49e8c', mortar='#7f5546';
export const monuments={
  armstrong:{x:-48,z:-222,yaw:.82},
  john:{x:-72.1,z:383.8,yaw:1.54},
  grave:{x:-81,z:371.7,yaw:1.1},
};

function plaque(group,lines,width,height,x,y,z,tilt=0){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=192;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#64533e';ctx.fillRect(0,0,512,192);
  ctx.strokeStyle='#ab9771';ctx.lineWidth=3;ctx.strokeRect(8,8,496,176);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ede1c6';
  lines.forEach((line,i)=>{
    ctx.font=(i===0?'700 39px':'500 26px')+' Georgia, serif';
    ctx.fillText(line,256,96+(i-(lines.length-1)/2)*51,470);
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const panel=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}));
  panel.position.set(x,y,z);panel.rotation.x=tilt;group.add(panel);
}

function body(scene,world,point,material,name,isJohn){
  const {x,z,yaw}=point;
  const b=landmarkBuilder(scene,{x,y:world.ground(x,z)+.30,z},material);
  b.model.rotation.y=yaw;
  const egg=(w,h,d,x,y,z,tint=bronze,rx=0,ry=0,rz=0)=>b.add(
    new T.SphereGeometry(1,14,10).scale(w,h,d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),tint);
  function limb(from,to,ra,rb,tint){
    const a=new T.Vector3(...from),p=new T.Vector3(...to),dir=p.clone().sub(a);
    b.add(new T.CylinderGeometry(rb,ra,dir.length(),12)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP,dir.normalize()))
      .translate(...a.lerp(p,.5).toArray()),tint);
  }
  const hip=isJohn?.64:.78;
  if(isJohn){
    b.box(2.06,.42,.58,.35,.254,-.09,mortar,1);
    b.box(2.18,.11,.70,.35,.515,-.09,stone,3);
    b.box(2.23,.07,.73,.35,.057,-.09,'#8b8578',3);
  }else{
    b.box(1.85,.64,.70,-.30,.325,-.07,'#87857b',3);
    b.box(1.89,.065,.73,-.30,.666,-.07,stone,3);
  }
  egg(.21,.14,.18,0,hip,.08,coat);
  egg(.207,.285,.127,-.023,hip+.275,.032,coat,-.11,0,-.12);
  egg(.149,.11,.115,-.06,hip+.485,.055,coat);
  egg(.066,.077,.065,-.058,hip+.53,.076,bronze);
  const headX=-.067, headY=hip+.667, headZ=.09, glance=isJohn?.12:.67;
  egg(.103,.14,.098,headX,headY,headZ,bronze,0,glance);
  egg(.097,.080,.093,headX,headY+.080,headZ-.010,coat,0,glance);
  const dx=Math.sin(glance),dz=Math.cos(glance);
  egg(.021,.032,.039,headX+dx*.094,headY-.012,headZ+dz*.094,edge,0,glance);
  for(const sign of [-1,1]){
    egg(.022,.040,.017,headX+sign*.097,headY-.012,headZ-.008,bronze,.14,glance);
    if(isJohn)egg(.043,.051,.050,headX+sign*.054,headY-.073,headZ+.028,coat);
  }
  for(const [side,kneeY,kneeZ,footX,footZ] of [
    [-1,hip-.08,.40,-.16,.42],[1,hip-.065,.38,.13,isJohn?.47:.19],
  ]){
    const knee=[side*.153,kneeY,kneeZ], ankle=[footX,.082,footZ];
    limb([side*.112,hip,.09],knee,.099,.068,bronze);
    egg(.072,.068,.069,...knee,bronze);
    limb(knee,ankle,.071,.044,bronze);
    egg(.060,.049,.117,footX,.051,footZ+.057,coat);
  }
  for(const [shoulder,elbow,hand] of [
    [[-.198,hip+.413,.045],[-.289,hip+.179,.068],isJohn?[-.32,hip+.065,.367]:[-.39,hip-.045,.21]],
    [[.153,hip+.43,.064],[.235,hip+.19,.182],isJohn?[.16,hip+.086,.423]:[.135,hip+.008,.36]],
  ]){
    limb(shoulder,elbow,.075,.053,coat);egg(.054,.057,.055,...elbow,coat);
    limb(elbow,hand,.052,.035,coat);
    egg(.043,.034,.054,...hand,edge);
  }
  for(let i=0;i<4;i++)egg(.014,.014,.009,-.013,hip+.17+i*.070,.160,edge);
  if(isJohn){
    b.add(new T.BoxGeometry(.20,.032,.22).rotateZ(-.13).translate(.125,hip+.071,.39),edge);
    b.add(new T.BoxGeometry(.18,.031,.22).rotateZ(.14).translate(-.053,hip+.079,.39),edge);
    limb([-.32,.037,.384],[-.32,hip+.08,.365],.013,.014,edge);
    egg(.045,.018,.018,-.293,hip+.117,.365,bronze);
  }else{
    for(let i=0;i<3;i++)b.box(.31-i*.019,.032,.25,-.45,hip-.078+i*.033,.19,i===1?edge:coat);
    b.add(new T.BoxGeometry(.23,.016,.032).rotateY(-.30).translate(.094,hip+.014,.365),edge);
  }
  const model=b.finish(name);
  if(isJohn)plaque(model,['JOHN PURDUE','Education was the flame that lit the world'],.92,.24,.57,.267,.206);
  else plaque(model,['NEIL ARMSTRONG','AERONAUTICAL ENGINEERING · 1955'],1.04,.31,-.38,.31,.287);
}

function footprints(scene,world,material){
  const x=monuments.armstrong.x,z=monuments.armstrong.z;
  const b=landmarkBuilder(scene,{x,y:0,z},material);
  for(let i=0;i<20;i++){
    const localX=-1.2-i*.69,localZ=1.53+Math.sin(i*.21)*1.63+(i%2?.18:-.18);
    const y=world.ground(x+localX,z+localZ)+.308;
    const angle=-Math.PI/2+i*.025;
    b.add(new T.BoxGeometry(.145,.018,.34).rotateY(angle).translate(localX,y,localZ),'#5f5d55',4);
    for(let tread=0;tread<7;tread++){
      const distance=(tread-3)*.041;
      b.add(new T.BoxGeometry(.119,.009,.019).rotateY(angle)
        .translate(localX+Math.sin(angle)*distance,y+.011,localZ+Math.cos(angle)*distance),'#969084',4);
    }
  }
  b.finish('Armstrong Moon Boot Impressions');
}

export function buildMonuments(scene,world,material){
  body(scene,world,monuments.armstrong,material,'Neil Armstrong Statue',false);
  body(scene,world,monuments.john,material,'John Purdue Statue',true);
  footprints(scene,world,material);
  const {x,z,yaw}=monuments.grave;
  const b=landmarkBuilder(scene,{x,y:world.ground(x,z)+.30,z},material);
  b.model.rotation.y=yaw;
  b.add(new T.CylinderGeometry(2.36,2.36,.10,32).translate(0,.095,0),'#464941');
  b.add(new T.RingGeometry(2.12,2.40,32).rotateX(-Math.PI/2).translate(0,.149,0),stone,3);
  b.add(new T.CylinderGeometry(.036,.064,9.2,10).translate(0,4.71,0),'#a3a6a3');
  b.add(new T.SphereGeometry(.10,10,8).translate(0,9.35,0),'#a48757');
  b.box(.91,.21,.50,.63,.21,1.26,'#898980',3);
  b.add(new T.BoxGeometry(.84,.09,.49).rotateX(.28).translate(.63,.343,1.26),'#969488',3);
  const monument=b.finish('John Purdue Gravesite');
  plaque(monument,['CLASS OF 1946','MEMORIAL GIFTS'],.64,.26,.63,.392,1.26,-1.28);
}
