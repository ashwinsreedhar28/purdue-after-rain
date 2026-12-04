import * as T from 'three';
import { fireBowls, fireLifetime, fireRadius } from './world-effects-rules.js';

export function campusFires(scene,world){
  const units=new Map(), flames=new Map();
  const fireGeometry=new T.ConeGeometry(.28,.91,7);
  const flameMaterials=['#ffc448','#ff852b','#fc5b22'].map(color=>new T.MeshBasicMaterial({color,transparent:true}));
  for(const bowl of fireBowls){
    const y=world.ground(bowl.x,bowl.z)+.28;
    const unit=new T.Group();
    unit.position.set(bowl.x,y,bowl.z);
    const base=new T.Mesh(new T.CylinderGeometry(.68,.49,.30,12),
      new T.MeshStandardMaterial({color:'#424b4c',roughness:.82,metalness:.35}));
    base.position.y=.23;
    const rim=new T.Mesh(new T.TorusGeometry(.65,.055,6,16),base.material);
    rim.position.y=.39;rim.rotation.x=Math.PI/2;
    const stones=new T.Mesh(new T.CylinderGeometry(.54,.53,.07,12),new T.MeshStandardMaterial({color:'#292d2b'}));
    stones.position.y=.39;
    unit.add(base,rim,stones);
    scene.add(unit);
    const fire=new T.Group();
    fire.position.copy(unit.position);
    const light=new T.PointLight('#ff8240',0,6,2);
    light.position.y=1.1;fire.add(light);
    const tongues=Array.from({length:9},(_,i)=>{
      const flame=new T.Mesh(fireGeometry,flameMaterials[i%3]);
      fire.add(flame);return flame;
    });
    fire.visible=false;
    light.visible=false;
    scene.add(fire);
    units.set(bowl.id,{...bowl,y,fire,light,tongues});
  }
  const offline=new Map();
  let online=false;
  function nearby(player){
    if(player.y<-16)return;
    return [...units.values()].find(unit=>Math.hypot(unit.x-player.x,unit.z-player.z)<3.7&&
      Math.abs(unit.y-player.y)<2.7);
  }
  function ignite(id,now){offline.set(id,now+fireLifetime);}
  function receive([type,paint,fires]){
    if(type==='effects'){
      flames.clear();
      for(const record of fires)flames.set(record.id,record.until);
    }else if(type==='fire-add')flames.set(paint.id,paint.until);
  }
  const burning=(id,now)=>((online?flames:offline).get(id)??0)>now;
  function update(now,time,player,inside){
    let heat=false;
    for(const unit of units.values()){
      const {fire,light,tongues}=unit;
      const distance=Math.hypot(player.x-unit.x,player.z-unit.z);
      const lit=burning(unit.id,now)&&!inside;
      fire.visible=light.visible=lit&&distance<90;
      if(!fire.visible)continue;
      light.intensity=10+Math.sin(time*8.9)*2.5;
      for(const [i,flame] of tongues.entries()){
        const phase=time*(2.4+i%3*.6)+i*2.17;
        const x=Math.cos(i*2.399)*.40,z=Math.sin(i*2.399)*.40;
        const height=.58+.52*(.5+.5*Math.sin(phase));
        flame.position.set(x+.07*Math.sin(phase),.42+height*.47,z+.055*Math.cos(phase));
        flame.rotation.set(Math.sin(phase)*.25,phase*.44,Math.cos(phase)*.16);
        flame.scale.set(.62+.22*Math.cos(phase),height,.72);
      }
      heat ||= distance<fireRadius&&player.y<unit.y+2.15&&player.y>unit.y-1.2;
    }
    return heat;
  }
  return {nearby,ignite,receive,burning,update,setOnline:value=>{online=value;}};
}
