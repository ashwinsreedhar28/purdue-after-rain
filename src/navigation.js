import { makeRouter } from './routing.js';

// The baked grid uses a local projection. Correct its axis scales when reporting distance.
const scaleX=1.0014061, scaleZ=1.0042404;
export function groundDistance(ax,az,bx,bz){
  return Math.hypot((bx-ax)*scaleX,(bz-az)*scaleZ);
}
export function distanceLabel(metres){
  return metres>=1000?(metres/1000).toFixed(1)+' km':Math.round(metres)+' m';
}
function closest(x,z,a,b){
  const dx=b[0]-a[0], dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
  return [a[0]+dx*t,a[1]+dz*t,t];
}
export function navigation(world){
  const router=makeRouter(world.roads,false,true);
  let destination=null, path=[], nextReroute=0, arrived=false, goal=null, lengths=[];
  function plan(player,place){
    const [x,z]=place.approach||place.arrival||[place.x,place.z];
    const a=[player.x,player.z];
    let b=[x,z];
    const start=router.near(player.x,player.z);
    const end=router.near(x,z);
    const onBuilding=Boolean(world.buildingAt(x,z));
    // If both start and custom pin/destination are far off the campus road graph (e.g. open KLAF tarmac), route directly.
    const startOffGraph=start?Math.hypot(player.x-start[0],player.z-start[1])>95:true;
    const endOffGraph=end?Math.hypot(x-end[0],z-end[1])>95:true;
    if(place.customPin&&startOffGraph&&endOffGraph&&!onBuilding)return [a,b];
    const line=router.route(start,end);
    if(line.length<=1)return place.customPin&&!onBuilding?[a,b]:line.length?[a,...line,onBuilding?line[0]:b]:[];
    // Directions end at the closest mapped approach if dropped inside a building, or >48m off-road for non-pin POIs.
    if(onBuilding) b=line.at(-1);
    else if(!place.customPin&&Math.hypot(b[0]-line.at(-1)[0],b[1]-line.at(-1)[1])>48)b=line.at(-1);
    return [a,...line,b];
  }
  function setPath(line){
    path=line;goal=path.at(-1);
    lengths=new Float64Array(path.length);
    for(let i=path.length-2;i>=0;i--){
      const [ax,az]=path[i],[bx,bz]=path[i+1];
      lengths[i]=lengths[i+1]+groundDistance(ax,az,bx,bz);
    }
  }
  function routeLength(line){
    let metres=0;
    for(let i=1;i<line.length;i++)metres+=groundDistance(...line[i-1],...line[i]);
    return metres;
  }
  function start(player,place){
    const line=plan(player,place);
    if(!line.length)return false;
    destination=place;arrived=false;nextReroute=0;setPath(line);
    return true;
  }
  function clear(){destination=null;arrived=false;setPath([]);}
  function update(player,yaw,now){
    if(!goal)return null;
    if(arrived||groundDistance(player.x,player.z,...goal)<8){
      arrived=true;
      return {name:destination.name,arrived:true,path:[]};
    }
    let best=null;
    for(let i=1;i<path.length;i++){
      const point=closest(player.x,player.z,path[i-1],path[i]);
      const distance=groundDistance(player.x,player.z,point[0],point[1]);
      if(!best||distance<best.distance)best={i,point,distance};
    }
    if(best.distance>25&&now>=nextReroute){
      nextReroute=now+2;
      const line=plan(player,destination);
      if(line.length){setPath(line);return update(player,yaw,now);}
    }
    const targetIndex=Math.min(path.length-1,best.i);
    let target=path[targetIndex],index=targetIndex;
    while(index<path.length-1&&groundDistance(player.x,player.z,...target)<9)target=path[++index];
    const angle=Math.atan2(target[0]-player.x,player.z-target[1])-yaw;
    const relative=Math.atan2(Math.sin(angle),Math.cos(angle));
    const direction=Math.abs(relative)>2.3?'Turn around':relative>.57?'Bear right':relative<-.57?'Bear left':'Continue ahead';
    const remaining=best.distance+groundDistance(best.point[0],best.point[1],...path[best.i])+lengths[best.i];
    return {name:destination.name,path:[best.point.slice(0,2),...path.slice(best.i)],angle,direction,remaining};
  }
  return {plan,routeLength,start,clear,update};
}
