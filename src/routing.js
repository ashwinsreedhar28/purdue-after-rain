export const pedestrian = new Set(['footway','pedestrian','path','steps','cycleway']);
const major = new Set(['primary','secondary','tertiary','residential','service','unclassified','living_street','trunk','primary_link','secondary_link','tertiary_link']);
export function makeRouter(roads, bus=false, walkingGuide=false){
  const nodes=[], ids=new Map();
  function id(point){
    const key=point.join(',');
    if(!ids.has(key)){ids.set(key,nodes.length);nodes.push({point,edges:[],rev:[],walk:false});}
    return ids.get(key);
  }
  for(const [type,,,points,walk,oneway=0] of roads){
    if(bus?!major.has(type):!pedestrian.has(type)&&!major.has(type))continue;
    if(walkingGuide&&(walk===false||['trunk','trunk_link','primary_link'].includes(type)))continue;
    const ow=bus?(oneway||0):0;
    for(let i=1;i<points.length;i++){
      const a=id(points[i-1]),b=id(points[i]);
      if(a===b)continue;
      const step=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
      const cost=step*(bus?(type==='service'?2:1):type==='cycleway'&&!walkingGuide?2.2:pedestrian.has(type)?1:walkingGuide?2.7:1.45);
      nodes[a].walk ||= pedestrian.has(type);nodes[b].walk ||= pedestrian.has(type);
      if(ow>=0){nodes[a].edges.push([b,cost]);nodes[b].rev.push(a);}
      if(ow<=0){nodes[b].edges.push([a,cost]);nodes[a].rev.push(b);}
    }
  }
  const components=new Int32Array(nodes.length).fill(-1), sizes=[];
  for(let i=0;i<nodes.length;i++){
    if(components[i]!==-1)continue;
    const queue=[i], c=sizes.length;
    components[i]=c;
    for(let j=0;j<queue.length;j++){
      const cur=nodes[queue[j]];
      for(const [index] of cur.edges)if(components[index]===-1){components[index]=c;queue.push(index);}
      for(const index of cur.rev)if(components[index]===-1){components[index]=c;queue.push(index);}
    }
    sizes.push(queue.length);
  }
  const main=sizes.indexOf(Math.max(...sizes));
  // For directed vehicle graphs, compute the main strongly-connected core reachable both from and to a hub node
  let strongOk=null;
  if(bus&&nodes.length){
    const hub=nodes.findIndex((n,i)=>components[i]===main&&n.edges.length>=2&&n.rev.length>=2);
    if(hub>=0){
      const fwd=new Uint8Array(nodes.length), bwd=new Uint8Array(nodes.length);
      const q1=[hub]; fwd[hub]=1;
      for(let j=0;j<q1.length;j++)for(const [nx] of nodes[q1[j]].edges)if(!fwd[nx]){fwd[nx]=1;q1.push(nx);}
      const q2=[hub]; bwd[hub]=1;
      for(let j=0;j<q2.length;j++)for(const pv of nodes[q2[j]].rev)if(!bwd[pv]){bwd[pv]=1;q2.push(pv);}
      strongOk=new Uint8Array(nodes.length);
      for(let i=0;i<nodes.length;i++)if(fwd[i]&&bwd[i])strongOk[i]=1;
    }
  }
  function near(x,z){
    let best=-1, score=Infinity;
    for(let i=0;i<nodes.length;i++){
      if(components[i]!==main)continue;
      if(strongOk&&!strongOk[i])continue;
      const n=nodes[i];
      const d=(x-n.point[0])**2+(z-n.point[1])**2+(!bus&&!n.walk?64:0);
      if(d<score){best=i;score=d;}
    }
    return best;
  }
  const cost=new Float64Array(nodes.length), prev=new Int32Array(nodes.length);
  function route(a,b){
    if(a<0||b<0)return [];
    cost.fill(Infinity);prev.fill(-1);cost[a]=0;
    const [ex,ez]=nodes[b].point;
    const heap=[];
    function push(index,priority,c){
      let i=heap.length;
      heap.push(null);
      while(i>0&&heap[(i-1)>>1][1]>priority){
        heap[i]=heap[(i-1)>>1];i=(i-1)>>1;
      }
      heap[i]=[index,priority,c];
    }
    function pop(){
      const top=heap[0], end=heap.pop();
      if(!heap.length)return top;
      let i=0;
      while(i*2+1<heap.length){
        let j=i*2+1;
        if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;
        if(heap[j][1]>=end[1])break;
        heap[i]=heap[j];i=j;
      }
      heap[i]=end;
      return top;
    }
    push(a,0,0);
    while(heap.length){
      const [i,,c]=pop();
      if(i===b)break;
      if(cost[i]!==c)continue;
      for(const [j,weight] of nodes[i].edges){
        const next=c+weight;
        if(next>=cost[j])continue;
        cost[j]=next;prev[j]=i;
        const [x,z]=nodes[j].point;
        push(j,next+Math.hypot(x-ex,z-ez),next);
      }
    }
    if(!Number.isFinite(cost[b]))return [];
    const points=[];
    for(let i=b;i!==-1;i=prev[i])points.push(nodes[i].point);
    return points.reverse();
  }
  return {near,route};
}
