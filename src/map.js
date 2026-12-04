import { distanceLabel, groundDistance } from './navigation.js';

const shopTypes=new Set(['bar','pub','cafe','restaurant','fast_food','department_store','bakery','supermarket','clothes','hairdresser','convenience','books','beauty','ice_cream','nightclub','beverages','copyshop','gift','mobile_phone','dentist','bank','jewelry','massage','tea','deli','shoes','cinema']);
const diningTypes=new Set(['restaurant','fast_food','cafe','bar','pub','ice_cream','deli','biergarten','food_court']);
const storeLandmarks=new Set(['Harry’s Chocolate Shop','Target','Neon Cactus']);
const housing=new Set(['VERVE West Lafayette','Campus Edge on Pierce','RISE on Chauncey']);
export function corridorShops(world,landmarks){
  const corridor=world.roads.filter(([,name])=>['West State Street','State Street','Mitch Daniels Boulevard','Brown Street','Tapawingo Drive'].includes(name))
    .flatMap(([, , , points])=>points.slice(1).map((p,i)=>[points[i],p]));
  const distance=(p,[[ax,az],[bx,bz]])=>{
    const dx=bx-ax,dz=bz-az;
    const q=Math.max(0,Math.min(1,((p.x-ax)*dx+(p.z-az)*dz)/(dx*dx+dz*dz||1)));
    return Math.hypot(p.x-ax-q*dx,p.z-az-q*dz);
  };
  const normalize=name=>name.toLowerCase().replaceAll("'",'’');
  const seen=new Map(landmarks.map(p=>[normalize(p.name),[p]]));
  const shops=world.places.filter(p=>{
    const name=normalize(p.name);
    if(!diningTypes.has(p.type)&&(!(p.shop||shopTypes.has(p.type))||p.x>1370||
      !corridor.some(segment=>distance(p,segment)<115)))return false;
    const matches=seen.get(name)||[];
    if(matches.some(item=>Math.hypot(item.x-p.x,item.z-p.z)<22))return false;
    matches.push(p);seen.set(name,matches);return true;
  });
  for(const p of shops){
    if(p.name==='Starbucks'){
      if(p.x>800)p.branch='Wabash Landing';
      else if(p.z>340)p.branch='Memorial Union';
      else p.branch='Campus';
    }
  }
  return shops.sort((a,b)=>a.x-b.x);
}

export function campusMap(world,landmarks,shops,guide,actions){
  const $=s=>document.querySelector(s);
  const base=document.createElement('canvas');base.width=1560;base.height=1240;
  const ctx=base.getContext('2d');
  const [l,t,r,b]=world.bounds;
  const sx=base.width/(r-l),sz=base.height/(b-t);
  const px=x=>(x-l)*sx,py=z=>(z-t)*sz;
  function path(points){
    ctx.beginPath();
    points.forEach(([x,z],i)=>i?ctx.lineTo(px(x),py(z)):ctx.moveTo(px(x),py(z)));
  }
  ctx.fillStyle='#28332f';ctx.fillRect(0,0,base.width,base.height);
  for(const [type,ring] of world.areas){
    path(ring);ctx.fillStyle=type==='water'?'#334e61':type==='parking'?'#3b4142':'#35433a';ctx.fill();
  }
  const local=new Set(['footway','path','steps','cycleway']);
  for(const [type,,width,line] of world.roads){
    path(line);ctx.strokeStyle=local.has(type)?'#657268':'#838984';
    ctx.lineWidth=Math.max(.62,width*sx);ctx.stroke();
  }
  for(const building of world.buildings){path(building.ring);ctx.fillStyle='#99968c';ctx.fill();}
  const full=$('#fullmap'), mini=$('#minimap'), c=full.getContext('2d'), mc=mini.getContext('2d');
  const list=$('#destinations'), search=$('#map-search'), selection=$('#map-selection');
  const walk=$('#map-walk'), visit=$('#map-visit'), summary=$('#map-summary'), sign=$('#map-sign'), locatePete=$('#map-pete');
  const places=[...landmarks,...shops];
  const normalizeBuilding=name=>name.toLowerCase().replace(/\s*\([^()]*\)$/,'');
  const buildings=world.buildings.filter(b=>b.name&&!places.some(p=>
    Math.hypot(p.x-b.x,p.z-b.z)<145&&[p.name,p.osmName].some(name=>
      name&&normalizeBuilding(name)===normalizeBuilding(b.name)
    )
  )).sort((a,b)=>{
    const area=({box:[w,n,e,s]})=>(e-w)*(s-n);
    return area(b)-area(a);
  }).map(({name,x,z})=>({name,x,z}));
  const keyBuildings=[...landmarks,...buildings];
  let labelBoxes=[];

  let threat=null, selected=null, player={x:0,z:0}, route=[], zoom=1, panX=0,panY=0, drag=null;
  const fx=full.width/base.width, fy=full.height/base.height;
  const X=x=>px(x)*fx*zoom+panX, Y=z=>py(z)*fy*zoom+panY;
  const destinationPoint=p=>route.at(-1)||p.approach||p.arrival||[p.x,p.z];
  const normalize=name=>name.toLowerCase().replace(/[:’']/g,'');
  const labelFor=place=>place.branch?place.name+' · '+place.branch:place.name;
  const buttons=[];
  function add(place,building=false){
    const button=document.createElement('button');
    button.textContent=labelFor(place);button.setAttribute('aria-pressed','false');
    button.addEventListener('click',()=>select(place));
    button.hidden=building;
    buttons.push({place,button,building});list.append(button);
  }
  landmarks.filter(p=>!storeLandmarks.has(p.name)&&!housing.has(p.name)).forEach(p=>add(p));
  const housingTitle=document.createElement('small');housingTitle.textContent='NEARBY HOUSING';list.append(housingTitle);
  landmarks.filter(p=>housing.has(p.name)).forEach(p=>add(p));
  const title=document.createElement('small');title.textContent='STORES, DINING & NIGHTLIFE';list.append(title);
  [...landmarks.filter(p=>storeLandmarks.has(p.name)),...shops].forEach(p=>add(p));
  const buildingsTitle=document.createElement('small');buildingsTitle.textContent='BUILDINGS';buildingsTitle.hidden=true;list.append(buildingsTitle);
  buildings.forEach(place=>add(place,true));
  search.addEventListener('input',()=>{
    const query=normalize(search.value.trim());
    for(const {button,building} of buttons)button.hidden=building&&!query||!normalize(button.textContent).includes(query);
    buildingsTitle.hidden=!query||!buildings.some(p=>normalize(p.name).includes(query));
    housingTitle.hidden=!landmarks.some(p=>housing.has(p.name)&&normalize(p.name).includes(query));
    title.hidden=![...landmarks.filter(p=>storeLandmarks.has(p.name)),...shops].some(p=>normalize(labelFor(p)).includes(query));
  });
  function dot(context,x,y,radius,color){
    context.beginPath();context.arc(x,y,radius,0,2*Math.PI);context.fillStyle=color;context.fill();
  }
  function threatMarker(context,x,y,size){
    context.beginPath();
    context.moveTo(x,y-size);context.lineTo(x+size,y);context.lineTo(x,y+size);
    context.lineTo(x-size,y);context.closePath();
    context.fillStyle='#ed635a';context.fill();
    context.lineWidth=2;context.strokeStyle='#32191b';context.stroke();
    dot(context,x,y,size*.22,'#fff3dc');
  }
  function routeLine(context,line,project,width){
    if(line.length<2)return;
    context.save();
    context.beginPath();context.lineJoin='round';context.lineCap='round';
    line.forEach(([x,z],i)=>{const p=project(x,z);i?context.lineTo(...p):context.moveTo(...p);});
    context.strokeStyle='#1b251f';context.lineWidth=width+3;context.stroke();
    context.strokeStyle='#a9ead3';context.lineWidth=width;context.stroke();
    context.restore();
  }
  function buildingLabels(){
    labelBoxes=[];
    const screenWidth=full.getBoundingClientRect().width||full.width;
    const fontSize=Math.min(41,Math.max(14,11.5*full.width/screenWidth));
    const limit=zoom<1.35?landmarks.length:Infinity;
    c.font='650 '+fontSize+'px system-ui';
    c.textBaseline='middle';
    for(const p of keyBuildings.slice(0,limit)){
      const x=X(p.x),y=Y(p.z);
      if(x<6||x>full.width-6||y<7||y>full.height-7)continue;
      const name=p.name.replace(/\s*\([^()]*\)$/,'');
      const text=name.length>38?name.slice(0,35)+'…':name;
      const width=c.measureText(text).width+10,height=fontSize+6;
      const offsets=[[8,-height-2],[8,5],[-width-8,-height-2],[-width-8,5],[8,-height-17],[8,20]];
      let box=null;
      for(const [dx,dy] of offsets){
        const left=x+dx,top=y+dy;
        if(left<3||left+width>full.width-3||top<3||top+height>full.height-4)continue;
        if(labelBoxes.some(o=>left<o.x+o.width+3&&left+width+3>o.x&&top<o.y+o.height+2&&top+height+2>o.y))continue;
        box={x:left,y:top,width,height,p};break;
      }
      if(!box)continue;
      labelBoxes.push(box);
      c.fillStyle='#152120ea';c.fillRect(box.x,box.y,box.width,box.height);
      c.fillStyle=p===selected?'#a9ead3':'#f8efd8';
      c.fillText(text,box.x+5,box.y+height/2);
    }
  }
  function renderFull(position=player){
    player=position;
    c.fillStyle='#242e2a';c.fillRect(0,0,full.width,full.height);
    c.drawImage(base,panX,panY,full.width*zoom,full.height*zoom);
    routeLine(c,route,(x,z)=>[X(x),Y(z)],3.8);
    for(const p of shops)dot(c,X(p.x),Y(p.z),zoom>2?3.3:2.4,'#e0e5df');
    for(const p of landmarks)dot(c,X(p.x),Y(p.z),4.4,'#d4b782');
    dot(c,X(player.x),Y(player.z),6,'#1c2527');
    dot(c,X(player.x),Y(player.z),4,'#ffffff');
    if(selected){
      const [x,z]=destinationPoint(selected);
      dot(c,X(x),Y(z),8,'#142a24');
      dot(c,X(x),Y(z),5.2,'#a9ead3');
    }
    buildingLabels();
    if(threat){
      const x=Math.max(16,Math.min(full.width-16,X(threat.x)));
      const y=Math.max(34,Math.min(full.height-52,Y(threat.z)));
      threatMarker(c,x,y,10);
      c.font='700 17px system-ui';c.textBaseline='middle';
      const left=x+126>full.width?x-119:x+13;
      const top=Math.max(20,Math.min(full.height-20,y));
      c.fillStyle='#301c20f0';c.fillRect(left-4,top-11,107,23);
      c.fillStyle='#ffc6b8';c.fillText('Purdue Pete',left,top);
    }
    const scale=zoom>=3?100:250;
    const realWidth=scale/groundDistance(0,0,1,0)*sx*fx*zoom;
    c.fillStyle='#121a18e8';c.fillRect(12,full.height-42,realWidth+18,29);
    c.fillStyle='#fff5df';c.fillRect(20,full.height-34,realWidth,2);
    c.font='12px system-ui';c.fillText(scale+' m',20,full.height-16);
  }
  function select(place,fit=true){
    selected=place;
    route=guide.plan(player,place);
    selection.textContent=labelFor(place);
    sign.hidden=!place.storefront;
    if(place.storefront){
      const {background,color,name}=place.storefront;
      sign.style.background=background;sign.style.color=color;sign.textContent=name;
    }
    summary.textContent=(place.address?place.address+' · ':'')+(route.length?distanceLabel(guide.routeLength(route))+' walking route':'No mapped walking route');
    walk.disabled=!route.length;visit.disabled=false;
    for(const item of buttons)item.button.setAttribute('aria-pressed',String(item.place===place));
    if(fit&&route.length)fitRoute(route);
    renderFull();
  }
  function fitRoute(line){
    const xs=line.map(([x])=>px(x)*fx),ys=line.map(([,z])=>py(z)*fy);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    zoom=Math.max(1,Math.min(6,(full.width-94)/Math.max(1,right-left),(full.height-94)/Math.max(1,bottom-top)));
    panX=full.width/2-(left+right)*zoom/2;
    panY=full.height/2-(top+bottom)*zoom/2;
    constrain();
  }
  walk.addEventListener('click',()=>{if(selected)actions.walk(selected);});
  visit.addEventListener('click',()=>{if(selected)actions.visit(selected);});
  function constrain(){
    panX=Math.max(full.width*(1-zoom),Math.min(0,panX));
    panY=Math.max(full.height*(1-zoom),Math.min(0,panY));
  }
  function scaleBy(factor,x=full.width/2,y=full.height/2){
    const next=Math.max(1,Math.min(6,zoom*factor));
    panX=x-(x-panX)*next/zoom;panY=y-(y-panY)*next/zoom;zoom=next;
    constrain();renderFull();
  }
  $('#map-plus').addEventListener('click',()=>scaleBy(1.55));
  $('#map-minus').addEventListener('click',()=>scaleBy(1/1.55));
  function centerOn(position){
    zoom=Math.max(zoom,2);
    panX=full.width/2-px(position.x)*fx*zoom;
    panY=full.height/2-py(position.z)*fy*zoom;
    constrain();renderFull();
  }
  $('#map-center').addEventListener('click',()=>centerOn(player));
  locatePete.addEventListener('click',()=>{if(threat)centerOn(threat);});
  function point(e){
    const rect=full.getBoundingClientRect();
    return [(e.clientX-rect.left)/rect.width*full.width,(e.clientY-rect.top)/rect.height*full.height];
  }
  full.addEventListener('wheel',e=>{e.preventDefault();scaleBy(Math.exp(-e.deltaY*.002),...point(e));},{passive:false});
  full.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    full.setPointerCapture(e.pointerId);
    const [x,y]=point(e);
    drag={id:e.pointerId,x,y,travelled:0};
  });
  full.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const [x,y]=point(e);
    const dx=x-drag.x,dy=y-drag.y;
    drag.travelled+=Math.hypot(dx,dy);drag.x=x;drag.y=y;
    panX+=dx;panY+=dy;constrain();renderFull();
  });
  full.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    const click=drag.travelled<7;drag=null;
    if(!click)return;
    const [x,y]=point(e);
    const label=labelBoxes.find(o=>x>=o.x&&x<=o.x+o.width&&y>=o.y&&y<=o.y+o.height);
    if(label){select(label.p);return;}
    let nearest=null,distance=18;
    for(const p of [...places,...buildings]){
      const d=Math.hypot(X(p.x)-x,Y(p.z)-y);
      if(d<distance){nearest=p;distance=d;}
    }
    if(nearest)select(nearest);
  });
  full.addEventListener('lostpointercapture',()=>drag=null);
  function open(position,encounter){
    player=position;threat=encounter;
    locatePete.hidden=!threat;
    if(selected)select(selected,false);else renderFull();
  }
  function renderMini(player,yaw,buses,activeLine=[],hunter=null){
    const s=mini.width;
    mc.fillStyle='#1e2624';mc.fillRect(0,0,s,s);
    const x=px(player.x),z=py(player.z),scale=1.35;
    const project=(a,b)=>[(px(a)-x)*scale,(py(b)-z)*scale];
    mc.save();mc.translate(s/2,s/2);mc.rotate(-yaw);
    mc.drawImage(base,-x*scale,-z*scale,base.width*scale,base.height*scale);
    routeLine(mc,activeLine,project,3);
    landmarks.forEach(p=>dot(mc,...project(p.x,p.z),3,'#d4b782'));
    buses.forEach(bus=>dot(mc,...project(bus.x,bus.z),3,'#a4d3df'));
    if(hunter){
      const [dx,dy]=project(hunter.x,hunter.z);
      const edge=(s/2-10)/Math.max(1,Math.hypot(dx,dy));
      const scale=Math.min(1,edge);
      threatMarker(mc,dx*scale,dy*scale,7);
    }
    mc.restore();mc.beginPath();mc.moveTo(s/2,s/2-8);mc.lineTo(s/2+6,s/2+6);mc.lineTo(s/2-6,s/2+6);mc.fillStyle='#f4e3ba';mc.fill();
  }
  return {open,renderMini,shops};
}
