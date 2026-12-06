import { person } from './people.js';
import { punchFlag } from './emotes.js';
import { chapterFronts } from './landmarks/chapters.js';
import { fraternityFronts } from './landmarks/greek-coop.js';
import { deltaSigmaPhiFront } from './landmarks/nw-chapters.js';

export function fiveBrotherNames(entries){
  const names=entries.map(value=>value.trim().replace(/\s+/g,' ').toLowerCase())
    .filter(value=>/^\p{L}[\p{L}\p{M}'’. -]*$/u.test(value));
  return new Set(names).size===5;
}

export function fraternityGreeters(scene,world){
  const greeters=[...fraternityFronts(world),...chapterFronts,deltaSigmaPhiFront].flatMap(front=>{
    for(const step of [6.1,8.1,10.1,4.3]){
      const x=front.x+front.nx*step,z=front.z+front.nz*step;
      if(world.buildingAt(x,z))continue;
      return [{name:front.name,displayName:'pledge',x,z,y:world.ground(x,z),angle:Math.atan2(front.nx,front.nz),
        actor:null,armed:true,punchAt:-Infinity}];
    }
    return [];
  });
  function update(position,time,visible){
    let nearby=null;
    let nearest=3.45;
    for(const [index,greeter] of greeters.entries()){
      const {x,y,z}=greeter;
      const distance=Math.hypot(x-position.x,z-position.z);
      if(distance>9)greeter.armed=true;
      const inView=visible&&distance<36;
      if(inView&&!greeter.actor){
        greeter.actor=person(['#575066','#566052','#503b42'][index%3],['#a77355','#82563e','#bd8d6b'][index%3],index);
        greeter.actor.model.position.set(x,y,z);
        greeter.actor.model.name=greeter.displayName;
        scene.add(greeter.actor.model);
      }
      if(greeter.actor){
        greeter.actor.model.visible=inView;
        if(inView){
          greeter.actor.model.rotation.y=distance<6?Math.atan2(position.x-x,position.z-z):greeter.angle;
          greeter.actor.pose(0,false,false,0,punchFlag,time-greeter.punchAt);
        }
      }
      if(inView&&greeter.armed&&distance<nearest&&Math.abs(y-position.y)<1.8){
        nearby=greeter;
        nearest=distance;
      }
    }
    return nearby;
  }
  return {update,greeters};
}
