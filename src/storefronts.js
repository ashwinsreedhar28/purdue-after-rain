import * as T from 'three';

// Original sign artwork for the simulator. Colors describe the store identity;
// a name without a profile uses a storefront appropriate to its business type.
const brands={
  'Subway':['#087b46','#ffe049','SUBWAY','SANDWICHES',null,'SW'],
  'Yori':['#383233','#f4e9d2','YORI','KOREAN RESTAURANT'],
  'Chick-fil-A':['#a71129','#fff8ed','Chick-fil-A',null,'serif'],
  'Qdoba':['#934126','#ffe18c','QDOBA','MEXICAN EATS'],
  'Scoops + Sweets':['#754d5b','#ffdfb7','SCOOPS + SWEETS'],
  "Famous Frank's @ Cary Knight Spot":['#281d23','#f0c26f','FAMOUS FRANK’S','CARY KNIGHT SPOT'],
  'Au Bon Pain':['#e5ba35','#393329','AU BON PAIN','CAFÉ BAKERY','serif'],
  "Domino's":['#006e9e','#fcfcf7','Domino’s','PIZZA',null,'DM'],
  'Ohana Eats':['#313138','#f0ce89','OHANA EATS','HAWAIIAN GRILL'],
  'Pizza and Parm':['#6a3227','#ffe4af','PIZZA AND PARM'],
  'BBQ District':['#332322','#e5b77a','BBQ DISTRICT'],
  'Latin Inspired':['#934238','#fff0c5','LATIN INSPIRED'],
  'Sol Torro':['#9b3e2d','#ffedbd','SOL TORRO'],
  'Main Street Poke':['#25483e','#f4ead0','MAIN STREET POKE'],
  'Fresh Fare':['#486044','#fff0c9','FRESH FARE'],
  'Chick Master | Chi Hotpot':['#704330','#ffdc97','CHI HOTPOT','CHICK MASTER'],
  'The Pint':['#283c42','#f0d6a9','THE PINT','CRAFT BEER','serif'],
  'DAKSHIN':['#633725','#f5ca74','DAKSHIN','INDIAN CUISINE'],
  'Happy China':['#872628','#ffda87','HAPPY CHINA'],
  'O-ishi':['#35272b','#f3d391','O-ISHI'],
  'Town & Gown':['#343325','#f7e8c2','TOWN & GOWN','BISTRO','serif'],
  'YGF Malatang':['#9e3127','#ffe7b1','YGF MALATANG'],
  'Taste of India':['#623138','#f4d979','TASTE OF INDIA','INDIAN CUISINE','serif'],
  'Bao Dumpling':['#623931','#fff2d9','BAO DUMPLING'],
  'Sakanaya Purdue':['#262a2b','#f4e6d3','SAKANAYA'],
  'Maru Sushi':['#75343a','#fcf2de','MARU SUSHI'],
  'Noodles & I':['#543b31','#f7dfb7','NOODLES & I'],
  'Einstein Bros. Bagels':['#2d2727','#f6dfaa','EINSTEIN BROS.','BAGELS','serif'],
  'HotBox Pizza':['#201e1b','#ffae22','HOTBOX','PIZZA'],
  "AJ's":['#2b3029','#f1dfb0','AJ’S','BURGERS & BEEF'],
  'Strings':['#292728','#f0dfcc','STRINGS','RAMEN SHOP'],
  'Everbowl':['#333528','#fff6db','EVERBOWL'],
  'Java House':['#21353d','#faf0dc','JAVA HOUSE','COLD BREW COFFEE'],
  'Taco Express':['#905437','#fff0a5','TACO EXPRESS'],
  'Dusk Till Dawn Fried Chicken & Seafood':['#532c31','#ffd073','DUSK TILL DAWN','CHICKEN & SEAFOOD'],
  'Dos Amigos Mexican Restaurant':['#743c31','#ffdd93','DOS AMIGOS','MEXICAN RESTAURANT'],
  'BRU Burger Bar':['#312723','#f3e1c8','BRU','BURGER BAR','serif'],
  'Buffalo Wild Wings':['#242125','#ffcb05','BUFFALO WILD WINGS'],
  'RedSeven Kitchen + Cocktail':['#991e2f','#f7ede2','REDSEVEN','KITCHEN + COCKTAIL'],
  'KTV Bubble Tea':['#57436a','#fae2ed','KTV','BUBBLE TEA'],
  'Star City Coffee':['#252b3b','#f3d69d','STAR CITY','COFFEE'],
  'Taste':['#702a30','#f7ddab','TASTE'],
  'Peppercorns Kitchen':['#8d3027','#fae0b9','PEPPERCORNS','KITCHEN'],
  'La Hacienda':['#8e4434','#ffe3a4','LA HACIENDA','MEXICAN RESTAURANT','serif'],
  'Rolling Bowl':['#593b2c','#fbe5bb','ROLLING BOWL'],

  'Red Wok':['#852528','#fff1d5','RED WOK','128 PIERCE STREET',null,'RW'],
  'VERVE West Lafayette':['#292b2b','#f7eee5','verve','WEST LAFAYETTE'],
  'Campus Edge on Pierce':['#282e36','#eee6d9','CAMPUS EDGE','ON PIERCE'],
  'RISE on Chauncey':['#3a342a','#ffe897','RISE','ON CHAUNCEY','serif'],
  'Eclectic Massage Studio':['#433c55','#efe2d2','ECLECTIC','MASSAGE STUDIO','serif'],
  "Walk On's Sports Bistreaux":['#1e2e55','#fff4e1','WALK-ON’S','SPORTS BISTREAUX'],
  '811 Modern Bistro':['#302722','#e4cb9c','8ELEVEN','MODERN BISTRO','serif'],
  'Leaps Coffee Shop':['#2b4e52','#fff2db','LEAPS','COFFEE & PASTRY'],
  'Sushi Boss':['#222020','#f6dfb5','SUSHI BOSS'],
  'Boilermaker Market':['#272526','#e8ce91','BOILERMAKER MARKET'],
  'Shen Ye @ Harrison Grill':['#7c342d','#fff0d4','SHENYE','HARRISON GRILL'],
  'University Book Store':['#18191b','#e3c48d','UNIVERSITY BOOK STORE','PURDUE BOOKS & GEAR','serif'],
  "Mad Mushroom Pizza":['#642d55','#ffee95','MAD MUSHROOM','PIZZA'],
  'Tsaocaa':['#e9d0a2','#442c2a','TSAOCAA','TEA'],
  "Von's Comics":['#8e382f','#ffe5a0','VON’S','COMICS','serif'],
  "Von's Gifts":['#8e382f','#ffe5a0','VON’S','GIFTS & CARDS','serif'],
  "Von's Beads":['#8e382f','#ffe5a0','VON’S','BEADS & JEWELRY','serif'],
  "Von's Books":['#8e382f','#ffe5a0','VON’S SHOPS','BOOKS & RECORDS','serif'],
  "Jimmy John's":['#1c1c1e','#fdf3e9','JIMMY JOHN’S','SANDWICHES',null,'JJ'],
  'Hyderabad House':['#602a24','#f3d59e','HYDERABAD HOUSE','INDIAN CUISINE','serif'],
  "Henni's Hair Shop":['#604f45','#fff2d4','HENNI’S HAIR SHOP','HAIR SALON','serif'],
  'Mango Mango Dessert':['#f1d176','#52362a','MANGO MANGO','DESSERT'],
  'Potbelly':['#30251b','#e8c19a','POTBELLY','SANDWICH SHOP','serif'],
  'Greyhouse Coffee':['#222326','#e8e3db','GREYHOUSE','COFFEE & SUPPLY CO.','serif'],
  'Panda Express':['#ad252d','#fff9ed','PANDA EXPRESS','CHINESE KITCHEN',null,'P'],
  'Chase':['#174e91','#f8fcff','CHASE',null,null,'C'],
  'Vienna Coffee House & Bakery':['#653f2e','#f4e5cf','VIENNA','COFFEE HOUSE & BAKERY','serif'],
  'ampm':['#263a82','#fff3a9','ampm','MARKET'],
  'Chipotle':['#6a251e','#fff2dc','CHIPOTLE','MEXICAN GRILL',null,'C'],
  'The Tap':['#2c3435','#f4e0aa','THE TAP','CRAFT BEER & FOOD','serif'],
  'Red Mango':['#a93149','#fff1e0','RED MANGO','FROZEN YOGURT'],
  'Noodles & Company':['#4e301e','#f0c65e','NOODLES & COMPANY'],
  'Fiesta Mexican Grill':['#922c28','#f2d35b','FIESTA','MEXICAN GRILL','serif'],
  "Raising Cane's":['#ad202d','#fff2df','RAISING CANE’S','CHICKEN FINGERS',null,'C'],
  'Bibibop':['#623b68','#ffffff','BIBIBOP','ASIAN GRILL'],
  'Pizza Uncommon':['#41312f','#ec884c','PIZZA UNCOMMON','PIZZA'],
  'Triple XXX Family Restaurant':['#211f1d','#ffbc4e','TRIPLE XXX','FAMILY RESTAURANT','serif','XXX'],
  "McDonald's":['#32302e','#ffcb26','McDonald’s',null,null,'M'],
  'Silver Dipper':['#3d646e','#fff3cc','SILVER DIPPER','ICE CREAM','serif'],
  "O'Bryan's Nine Irish Brothers":['#263c2f','#e9cc86','NINE IRISH BROTHERS','TRADITIONAL IRISH PUB','serif'],
  "Bruno's Pizza":['#731e2d','#fee9bf','BRUNO’S','PIZZA','serif'],
  "Wendy's":['#a92232','#fff5e3','WENDY’S'],
  'Wabash Landing 9':['#2f3047','#ffe3a3','WABASH LANDING 9','CINEMA'],
  'Panera Bread':['#3e5237','#fff1d3','PANERA BREAD','BAKERY CAFE','serif'],
  'Latea':['#e6d3b6','#473936','LATEA','BUBBLE TEA'],
  'Village Bottle Shoppe':['#352630','#f3c190','VILLAGE BOTTLE SHOPPE','WINE & SPIRITS','serif'],
  'Starbucks':['#145744','#f3f8ed','STARBUCKS','COFFEE','serif','SB'],
  'Dairy Queen':['#b3223c','#fbeedb','DAIRY QUEEN','GRILL & CHILL',null,'DQ'],
  'Purdue Team Store':['#232322','#dfbf82','PURDUE TEAM STORE','PURDUE MERCHANDISE'],
  'Harry’s Chocolate Shop':['#422a26','#e9c785','HARRY’S','CHOCOLATE SHOP','serif'],
  'Target':['#a30c23','#fff1e2','target',null,null,'◎'],
  'Neon Cactus':['#20243a','#83e790','NEON CACTUS','WEST LAFAYETTE'],
  "Brother's":['#3e2620','#e5c395','BROTHERS','BAR & GRILL','serif'],
};
const categories={
  restaurant:['#754136','#f6dec0','DINING'], fast_food:['#8d3a2b','#ffe4a5','FOOD & DRINK'],
  cafe:['#594535','#fbe8c9','CAFÉ'], bar:['#342b2f','#f2c882','BAR'],
  convenience:['#365955','#eaf9df','MARKET'], supermarket:['#3b5949','#eef6d8','MARKET'],
  ice_cream:['#623b60','#ffedda','ICE CREAM'], confectionery:['#71496b','#f6e0d0','DESSERTS'],
  beauty:['#625266','#ffe4f0','STUDIO'], hairdresser:['#66534e','#fff0df','SALON'],
  books:['#3a454e','#efdfba','BOOKS'], clothes:['#39405e','#f4f3ec','APPAREL'],
};
const interiorGroups=[
  {title:'MEMORIAL UNION',point:[217,454],normal:[0,1],names:[
    'Chef Bill Kim','Sushi Boss','Aatish',"Walk On's Sports Bistreaux",'Boilermaker Market',
    'Pizza and Parm','BBQ District','Latin Inspired','Sol Torro','Main Street Poke','Fresh Fare',
  ]},
  {title:'UNION CLUB HOTEL',point:[287.9,368],normal:[1,0],names:['Leaps Coffee Shop','811 Modern Bistro']},
  {title:'WALC',point:[16.1,144],normal:[-1,0],names:['Au Bon Pain']},
  {title:'CARY QUADRANGLE',point:[-294,-334],normal:[0,1],names:["Famous Frank's @ Cary Knight Spot"]},
  {title:'HARRISON HALL',point:[-1060.4,400],normal:[1,0],names:['Shen Ye @ Harrison Grill']},
];
function indoorGroup(shop){
  return shop.name==='Starbucks'&&shop.branch==='Memorial Union'?interiorGroups[0]:
    interiorGroups.find(group=>group.names.includes(shop.name));
}
const modeled=new Set(['Harry’s Chocolate Shop','Target','Neon Cactus',"Brother's","McDonald's"]);

function identity(p){
  if(brands[p.name])return brands[p.name];
  const [bg,ink,subtitle]=categories[p.type]||['#3b4751','#eee1ca',p.type.replaceAll('_',' ').toUpperCase()];
  const seed=[...p.name].reduce((sum,ch)=>(sum*31+ch.codePointAt(0))>>>0,0);
  const tint=new T.Color(bg).offsetHSL(((seed%13)-6)*.009,0,(((seed>>>8)%7)-3)*.012);
  const mark=p.name.match(/[\p{L}\p{N}]+/gu)?.slice(0,2).map(word=>word[0]).join('').toUpperCase();
  return ['#'+tint.getHexString(),ink,p.name,subtitle,['books','gift','jewelry'].includes(p.type)?'serif':null,mark];
}
export function storefrontIdentity(p){
  const [background,color,name,subtitle]=identity(p);
  return {background,color,name,subtitle};
}
function closePoint(x,z,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(length**2||1)));
  return {x:a[0]+dx*t,z:a[1]+dz*t,t,length};
}
function findFront(world,shop,segments,occupied){
  let street=null,streetDistance=Infinity;
  for(const [a,b] of segments){
    const p=closePoint(shop.x,shop.z,a,b);
    const d=(p.x-shop.x)**2+(p.z-shop.z)**2;
    if(d<streetDistance){street=p;streetDistance=d;}
  }
  let best=null;
  for(const building of world.buildings){
    if(shop.buildingId&&building.id!==shop.buildingId)continue;
    const [w,n,e,s]=building.box;
    if(shop.x<w-12||shop.x>e+12||shop.z<n-12||shop.z>s+12||building.top-building.y<2.8)continue;
    const ring=building.ring;
    const doors=world.entrances.filter(({x,z})=>x>=w-.7&&x<=e+.7&&z>=n-.7&&z<=s+.7&&Math.hypot(x-shop.x,z-shop.z)<13);
    const area=ring.reduce((sum,a,i)=>{const b=ring[(i+1)%ring.length];return sum+a[0]*b[1]-b[0]*a[1];},0);
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length], point=closePoint(shop.x,shop.z,a,b);
      if(point.length<2.8)continue;
      const tx=(b[0]-a[0])/point.length,tz=(b[1]-a[1])/point.length;
      const nx=tz*Math.sign(area),nz=-tx*Math.sign(area);
      const nominal=Math.min(5.7,point.length-.4);
      for(const offset of [0,-3,3,-6,6,-9,9]){
        const width=Math.min(nominal,offset===0?5.7:4);
        const along=Math.max(width/2,Math.min(point.length-width/2,point.t*point.length+offset));
        const x=a[0]+tx*along,z=a[1]+tz*along;
        if(world.buildingAt(x+nx*.75,z+nz*.75))continue;
        const streetSide=street?(street.x-x)*nx+(street.z-z)*nz:0;
        const shared=occupied.some(([sx,sz,sw])=>Math.hypot(x-sx,z-sz)<(width+sw)*.41);
        if(shared)continue;
        const door=doors.find(p=>Math.hypot(p.x-x,p.z-z)<width*.45);
        const score=Math.hypot(x-shop.x,z-shop.z)+Math.max(0,-streetSide)*.66+(streetSide<0?5:0)-(door?(door.main?3:1.5):0);
        if(score>29||best&&score>=best.score)continue;
        best={x,z,nx,nz,width,score,door,building,y:world.ground(x+nx,z+nz)};
      }
    }
  }
  return best;
}
function signatureMark(c,shop,color,face,mark){
  c.save();c.translate(50,45);
  c.fillStyle=c.strokeStyle=color;
  if(shop.name==="Domino's"){
    c.rotate(-Math.PI/4);
    c.fillStyle='#c3242d';c.fillRect(-16,-18,32,18);
    c.fillStyle='#0874a7';c.fillRect(-16,0,32,18);
    c.fillStyle='#fff8ed';
    for(const [x,y] of [[0,-9],[-7,5],[7,13]]){
      c.beginPath();c.arc(x,y,3.5,0,Math.PI*2);c.fill();
    }
  }else if(shop.name==='Subway'){
    c.font='900 23px system-ui';c.fillText('S',-8,0);
    c.fillStyle='#ffffff';c.fillText('W',10,0);
    c.fillStyle=color;c.beginPath();c.moveTo(-24,-1);c.lineTo(-14,-10);c.lineTo(-14,8);c.fill();
    c.fillStyle='#ffffff';c.beginPath();c.moveTo(26,1);c.lineTo(17,-9);c.lineTo(17,10);c.fill();
  }else if(shop.name==='Starbucks'){
    c.lineWidth=3;c.beginPath();c.arc(0,0,29,0,Math.PI*2);c.stroke();
    c.beginPath();c.ellipse(0,4,8,13,0,0,Math.PI*2);c.fill();
    c.beginPath();c.moveTo(-11,-8);c.lineTo(-8,-18);c.lineTo(0,-13);c.lineTo(7,-18);c.lineTo(11,-8);c.fill();
    for(const side of [-1,1]){
      c.beginPath();c.moveTo(side*10,16);c.bezierCurveTo(side*29,7,side*8,-4,side*20,-12);c.stroke();
      c.beginPath();c.moveTo(side*6,24);c.bezierCurveTo(side*27,15,side*14,3,side*23,-5);c.stroke();
    }
  }else{
    c.lineWidth=3;c.beginPath();c.arc(0,0,30,0,Math.PI*2);c.stroke();
    c.font='bold '+(mark.length>2?18:29)+'px '+face;c.fillText(mark,0,0,52);
  }
  c.restore();
}
function artwork(shop){
  const [background,color,title,subtitle,font='sans-serif',mark]=identity(shop);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=300;
  const c=canvas.getContext('2d'), face=font==='serif'?'Georgia, serif':'system-ui, sans-serif';
  // Architectural brick/stone pilasters & dark base surround
  c.fillStyle='#2a2623';c.fillRect(0,0,512,300);
  // Realistic dark reflective architectural display glass with subtle warm interior depth
  const warmInterior=shop.type==='bar'?'#423328':'#524436';
  const glaze=c.createLinearGradient(0,101,0,270);
  glaze.addColorStop(0,'#1c2830');
  glaze.addColorStop(.20,'#2c3840');
  glaze.addColorStop(.52,warmInterior);
  glaze.addColorStop(.86,'#23282b');
  glaze.addColorStop(1,'#14191c');
  c.fillStyle=glaze;c.fillRect(14,101,484,167);
  // Subtle warm interior pendant lamp pools inside storefront glass
  for(const lx of [68,154,358,444]){
    const pool=c.createRadialGradient(lx,130,3,lx,154,68);
    pool.addColorStop(0,'rgba(255,216,144,0.44)');
    pool.addColorStop(.48,'rgba(226,162,82,0.16)');
    pool.addColorStop(1,'rgba(226,162,82,0)');
    c.fillStyle=pool;c.fillRect(14,101,484,167);
    // Tiny pendant fixture silhouette
    c.fillStyle='rgba(20,22,24,0.65)';c.fillRect(lx-1,101,2,20);
    c.fillStyle='rgba(255,232,182,0.75)';c.fillRect(lx-5,121,10,4);
  }
  // Crisp diagonal daytime sky reflection sheen across display glass
  c.fillStyle='rgba(196,226,244,0.16)';
  c.beginPath();c.moveTo(28,101);c.lineTo(122,101);c.lineTo(60,268);c.lineTo(14,268);c.closePath();c.fill();
  c.fillStyle='rgba(210,234,248,0.11)';
  c.beginPath();c.moveTo(138,101);c.lineTo(164,101);c.lineTo(102,268);c.lineTo(78,268);c.closePath();c.fill();
  c.beginPath();c.moveTo(330,101);c.lineTo(396,101);c.lineTo(334,268);c.lineTo(284,268);c.closePath();c.fill();
  // Subtle interior counter & shelving silhouettes
  c.fillStyle='#c9a36e';c.globalAlpha=.24;
  for(let i=0;i<7;i++)c.fillRect(24+i*70,226-(i%2)*14,38,34);
  c.globalAlpha=1;
  // Deep under-awning / fascia shadow drop onto top of storefront glass
  const fasciaShadow=c.createLinearGradient(0,99,0,136);
  fasciaShadow.addColorStop(0,'rgba(8,10,14,0.74)');
  fasciaShadow.addColorStop(.55,'rgba(10,12,16,0.28)');
  fasciaShadow.addColorStop(1,'rgba(10,12,16,0)');
  c.fillStyle=fasciaShadow;c.fillRect(14,99,484,37);
  // Grounded dark architectural kickplate & masonry side pilasters
  c.fillStyle='#242220';c.fillRect(14,268,484,32);
  c.fillStyle='#3d3935';c.fillRect(14,266,484,4);
  for(const px of [0,498]){
    c.fillStyle='#6d5a4f';c.fillRect(px,98,14,202);
    c.fillStyle='rgba(0,0,0,0.26)';c.fillRect(px===0?11:498,98,3,202);
  }
  // Crisp bronze/branded storefront mullions, transom rail & entry door
  c.strokeStyle='#1d2124';c.lineWidth=7;c.strokeRect(14,100,484,168);
  c.strokeStyle=background;c.lineWidth=3.5;c.strokeRect(16,102,480,164);
  c.lineWidth=5;c.strokeStyle='#222629';
  c.beginPath();c.moveTo(14,132);c.lineTo(498,132);c.stroke();
  for(const x of [106,202,310,406]){
    c.beginPath();c.moveTo(x,100);c.lineTo(x,268);c.stroke();
  }
  c.strokeRect(206,110,100,184);
  c.fillStyle='#e5c998';c.fillRect(291,208,5,26);
  // Crisp illuminated fascia signboard with top brick/stone cornice bar
  c.fillStyle=background;c.fillRect(0,6,512,94);
  c.fillStyle='#5c4d44';c.fillRect(0,0,512,7);
  c.fillStyle='rgba(255,246,226,0.16)';c.fillRect(0,7,512,8);
  c.fillStyle='rgba(0,0,0,0.28)';c.fillRect(0,95,512,5);
  c.fillStyle=color;c.fillRect(12,90,488,2.5);
  c.textAlign='center';c.textBaseline='middle';
  const start=mark?67:0;
  if(mark)signatureMark(c,shop,color,face,mark);
  c.shadowColor='rgba(0,0,0,0.42)';c.shadowBlur=4;c.shadowOffsetY=1.5;
  c.font='bold 52px '+face;
  c.fillText(title,(512+start)*.5,subtitle?40:51,475-start);
  if(subtitle){
    c.font='700 19px system-ui';
    c.fillText(subtitle,(512+start)*.5,72,475-start);
  }
  c.shadowBlur=0;c.shadowOffsetY=0;
  return canvas;
}
function tripleXxx(scene,front,texture){
  const {building,x,z,nx,nz}=front;
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#25201e';ctx.fillRect(0,0,256,128);
  ctx.fillStyle='#cf622d';
  for(let i=0;i<256;i+=32)ctx.fillRect(i,0,16,128);
  const stripe=new T.CanvasTexture(canvas);stripe.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshLambertMaterial({map:stripe});
  const ring=building.ring;
  const area=ring.reduce((sum,a,i)=>{
    const b=ring[(i+1)%ring.length];return sum+a[0]*b[1]-b[0]*a[1];
  },0);
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1];
    const width=Math.hypot(dx,dz);
    const normalX=dz/width*Math.sign(area),normalZ=-dx/width*Math.sign(area);
    const cladding=new T.Mesh(new T.PlaneGeometry(width,2),material);
    cladding.position.set((a[0]+b[0])/2+normalX*.035,building.top-1.2,(a[1]+b[1])/2+normalZ*.035);
    cladding.rotation.y=Math.atan2(normalX,normalZ);
    scene.add(cladding);
  }
  const geometry=new T.PlaneGeometry(5.4,1.25);
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,.67+uv.getY(i)*.33);
  const sign=new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture,color:'#ffddb0'}));
  sign.position.set(x+nx*.29,building.top+.29,z+nz*.29);
  sign.rotation.y=Math.atan2(nx,nz);
  scene.add(sign);
}

function signMaterial(canvas){
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return new T.MeshBasicMaterial({map:texture,color:'#efe7d8'});
}
function signPanel(scene,material,w,h,x,y,z,yaw,name){
  const face=new T.Mesh(new T.PlaneGeometry(w,h),material);
  face.position.set(x,y,z);face.rotation.y=yaw;face.name=name;scene.add(face);
  return face;
}
function exteriorArrival(world,shop,x,z,nx,nz,blade=false){
  let alternate=null;
  for(const distance of [7,5,10,3,14,18]){
    for(const side of blade?[-6,6,-3,3]:[0,-3,3,-6,6]){
      const ax=x+nx*distance+nz*side,az=z+nz*distance-nx*side;
      if(world.buildingAt(ax,az))continue;
      const length=Math.hypot(ax-x,az-z);
      const dx=(ax-x)/length,dz=(az-z)/length;
      const clear=[.24,.52,.78].every(t=>!world.buildingAt(x+(ax-x)*t,z+(az-z)*t));
      if(!clear)continue;
      alternate??=[ax,az,.05];
      if(world.buildingAt(ax+dx*3,az+dz*3))continue;
      shop.arrival=[ax,az,.05];shop.lookAt=[x,z];
      return;
    }
  }
  if(alternate){shop.arrival=alternate;shop.lookAt=[x,z];}
}
function brandedBlade(scene,shop,front){
  const {x,z,nx,nz,y}=front;
  const redWok=shop.name==='Red Wok';
  const [bg,ink,title]=identity(shop);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=redWok?640:170;
  const c=canvas.getContext('2d');
  c.fillStyle=redWok?'#d7a85c':bg;c.fillRect(0,0,canvas.width,canvas.height);
  c.strokeStyle=redWok?'#3c5749':ink;c.lineWidth=8;c.strokeRect(11,11,234,canvas.height-22);
  c.fillStyle=redWok?'#762529':ink;c.textAlign='center';c.textBaseline='middle';
  if(redWok){
    c.font='bold 63px Georgia, serif';
    [...'REDWOK'].forEach((letter,i)=>c.fillText(letter,128,74+i*96+(i>=3?18:0)));
    c.fillStyle='#ffeab0';
    for(let i=38;i<615;i+=47){c.beginPath();c.arc(18,i,5,0,Math.PI*2);c.arc(237,i,5,0,Math.PI*2);c.fill();}
  }else{
    c.font='bold 36px system-ui';
    const split=title.lastIndexOf(' ',Math.ceil(title.length/2)+3);
    const words=title.length>11&&split>2?[title.slice(0,split),title.slice(split+1)]:[title];
    words.forEach((line,i)=>c.fillText(line,128,85+(i-(words.length-1)/2)*42,223));
  }
  const material=signMaterial(canvas),yaw=Math.atan2(nx,nz)+Math.PI/2;
  const width=redWok?.95:1.42,height=redWok?2.66:.86,out=redWok?.87:1.01;
  const dx=x+nx*out,dz=z+nz*out,centerY=y+(redWok?3.55:3.39);
  const mount=new T.Mesh(new T.BoxGeometry(.085,.09,out+.08),new T.MeshLambertMaterial({color:'#433b33'}));
  mount.position.set(x+nx*out*.48,centerY+height*.39,z+nz*out*.48);
  mount.rotation.y=Math.atan2(nx,nz);scene.add(mount);
  return [1,-1].map(side=>signPanel(scene,material,width,height,
    dx+nz*side*.025,centerY,dz-nx*side*.025,yaw+(side===1?0:Math.PI),shop.name+' blade sign'));
}
function directory(scene,world,group,shops){
  if(!shops.length)return;
  const [x,z]=group.point,[nx,nz]=group.normal,y=world.ground(x,z);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128+shops.length*71;
  const c=canvas.getContext('2d');
  c.fillStyle='#262722';c.fillRect(0,0,canvas.width,canvas.height);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#e8d29e';
  c.font='700 27px system-ui';c.fillText(group.title,256,38,460);
  c.font='600 21px system-ui';c.fillText(group.title==='STREET DIRECTORY'?'NEAR THIS ENTRANCE':'DINING INSIDE',256,74);
  shops.forEach((shop,i)=>{
    const [bg,ink,title]=identity(shop);
    c.fillStyle=bg;c.fillRect(18,107+i*71,476,60);
    c.fillStyle=ink;c.font='bold 33px system-ui';c.fillText(title,256,137+i*71,441);
    exteriorArrival(world,shop,x,z,nx,nz);
  });
  const width=1.7,height=width*canvas.height/canvas.width;
  const material=signMaterial(canvas),yaw=Math.atan2(nx,nz);
  const centerY=y+.53+height/2;
  signPanel(scene,material,width,height,x,centerY,z,yaw,group.title+' exterior dining directory');
  const backing=new T.Mesh(new T.BoxGeometry(width,.53+height,.10),new T.MeshLambertMaterial({color:'#343630'}));
  backing.position.set(x-nx*.06,y+(.53+height)/2,z-nz*.06);backing.rotation.y=yaw;scene.add(backing);
}

export function buildStorefronts(scene,world,shops){
  const segments=world.roads.filter(([type])=>['residential','secondary','tertiary','primary','pedestrian','footway','service','living_street'].includes(type))
    .flatMap(([, , ,line])=>line.slice(1).map((p,i)=>[line[i],p]));
  const occupied=[], signs=[], canopies=[];
  const grouped=interiorGroups.map(group=>({group,shops:[]}));
  const priority=[...shops.filter(shop=>shop.name==="Henni's Hair Shop"),...shops.filter(shop=>shop.name!=="Henni's Hair Shop")];
  for(const shop of priority){
    shop.storefront=storefrontIdentity(shop);
    if(modeled.has(shop.name))continue;
    const inside=indoorGroup(shop);
    if(inside){grouped.find(entry=>entry.group===inside).shops.push(shop);continue;}
    const front=shop.name==="Henni's Hair Shop"
      ? {x:482.25,z:437.8,nx:1,nz:0,y:world.ground(483.2,437.8),width:5.55,building:world.buildings.find(item=>item.id===116427257)}
      : findFront(world,shop,segments,occupied);
    if(front){
      const {x,z,nx,nz,y,width}=front;
      const material=signMaterial(artwork(shop));
      const yaw=Math.atan2(nx,nz);
      const face=signPanel(scene,material,width,2.95,x+nx*.19,y+1.8,z+nz*.19,yaw,shop.name+' exterior storefront');
      occupied.push([x,z,width]);
      canopies.push([x+nx*.40,y+3.31,z+nz*.40,yaw,width+.12,shop.storefront.background]);
      exteriorArrival(world,shop,front.door?.x??x,front.door?.z??z,nx,nz);
      signs.push(face);
      if(shop.name==='Red Wok')signs.push(...brandedBlade(scene,shop,front));
      if(shop.name==='Triple XXX Family Restaurant'&&front.building?.id===116427250)tripleXxx(scene,front,material.map);
    }else{
      // A narrow blade remains visible when adjacent tenants share the same building face.
      const wall=findFront(world,shop,segments,[]);
      if(wall){
        signs.push(...brandedBlade(scene,shop,wall));
        exteriorArrival(world,shop,wall.x,wall.z,wall.nx,wall.nz,true);
      }else{
        const offsets=[0,3,6,10,15,22,32];
        const point=offsets.flatMap(radius=>Array.from({length:12},(_,i)=>{
          const a=i*Math.PI/6;
          return [shop.x+Math.cos(a)*radius,shop.z+Math.sin(a)*radius];
        })).find(([x,z])=>!world.buildingAt(x,z));
        if(point)directory(scene,world,{title:'STREET DIRECTORY',point,normal:[0,1]},[shop]);
      }
    }
  }
  if(canopies.length){
    // Single batched InstancedMesh for sleek 3D storefront canopy hoods (1 draw call)
    const hoodGeo=new T.BoxGeometry(1,.14,.52).rotateX(.18);
    const hoodMat=new T.MeshLambertMaterial({color:'#ffffff'});
    const hoods=new T.InstancedMesh(hoodGeo,hoodMat,canopies.length);
    const pose=new T.Object3D(), tint=new T.Color();
    for(let i=0;i<canopies.length;i++){
      const [cx,cy,cz,yaw,w,bg]=canopies[i];
      pose.position.set(cx,cy,cz);
      pose.rotation.set(0,yaw,0);
      pose.scale.set(w,1,1);
      pose.updateMatrix();
      hoods.setMatrixAt(i,pose.matrix);
      hoods.setColorAt(i,tint.set(bg).multiplyScalar(.82));
    }
    hoods.name='Storefront canopies';
    scene.add(hoods);
  }
  for(const entry of grouped)directory(scene,world,entry.group,entry.shops);
  let lastEvening=-1;
  return (x,z,active)=>{
    const evening=world.evening?.value??.5;
    const dusk=Math.max(0,Math.min(1,(evening-.18)/.54));
    const tintChanged=Math.abs(evening-lastEvening)>.02;
    if(tintChanged)lastEvening=evening;
    for(const sign of signs){
      const vis=active&&Math.hypot(sign.position.x-x,sign.position.z-z)<145;
      sign.visible=vis;
      if(vis&&tintChanged&&sign.material?.color){
        sign.material.color.setRGB(.88+dusk*.15,.88+dusk*.08,.86-dusk*.04);
      }
    }
  };
}
