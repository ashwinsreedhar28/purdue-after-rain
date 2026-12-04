export const pedestrian = new Set(['footway','pedestrian','path','steps','cycleway']);
const major = new Set(['primary','secondary','tertiary','residential','service','unclassified','living_street','trunk','primary_link','secondary_link','tertiary_link']);
export function makeRouter(roads, bus=false, walkingGuide=false){
  const nodes=[], ids=new Map();
  function id(point){
    const key=point.join(',');
    if(!ids.has(key)){ids.set(key,nodes.length);nodes.push({point,edges:[],walk:false});}
    return ids.get(key);
  }
  for(const [type,,,points,walk] of roads){
    if(bus?!major.has(type):!pedestrian.has(type)&&!major.has(type))continue;
    if(walkingGuide&&(walk===false||['trunk','trunk_link','primary_link'].includes(type)))continue;
    for(let i=1;i<points.length;i++){
      const a=id(points[i-1]),b=id(points[i]);
      if(a===b)continue;
      const step=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]);
      const cost=step*(bus?(type==='service'?2:1):type==='cycleway'&&!walkingGuide?2.2:pedestrian.has(type)?1:walkingGuide?2.7:1.45);
      nodes[a].walk ||= pedestrian.has(type);nodes[b].walk ||= pedestrian.has(type);
      nodes[a].edges.push([b,cost]);nodes[b].edges.push([a,cost]);
    }
  }
  const components=new Int32Array(nodes.length).fill(-1), sizes=[];
  for(let i=0;i<nodes.length;i++){
    if(components[i]!==-1)continue;
    const queue=[i], c=sizes.length;
    components[i]=c;
    for(let j=0;j<queue.length;j++)for(const [index] of nodes[queue[j]].edges)if(components[index]===-1){components[index]=c;queue.push(index);}
    sizes.push(queue.length);
  }
  const main=sizes.indexOf(Math.max(...sizes));
  function near(x,z){
    let best=-1, score=Infinity;
    for(let i=0;i<nodes.length;i++){
      if(components[i]!==main)continue;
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
