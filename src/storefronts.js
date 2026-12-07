import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { standaloneRestaurantIds, standaloneRestaurantFronts } from './landmarks/dining.js';
import { chaunceyPodiumIds } from './landmarks/chauncey-podiums.js';
import { cornerModeledShopNames } from './landmarks/corner-entrances.js';
import { northwesternStadiumIds } from './landmarks/northwestern-stadium.js';
import { chaunceyNorthwesternIds } from './landmarks/chauncey-northwestern.js';
import { northChaunceyIds } from './landmarks/north-chauncey.js';
import { STATE_STREET_COMMONS_ID } from './landmarks/state-street-commons.js';
import { wabashLandingIds } from './landmarks/wabash-landing.js';
import { lafayetteIds } from './landmarks/lafayette.js';
import { RIVER_MARKET_ID } from './landmarks/river-market.js';
import { HI_VINE_ID } from './landmarks/hivine.js';
import { storeHoursFor, isStoreOpen } from './store-hours.js';
import { buildStorePatrons } from './store-patrons.js';

// Original sign artwork for the simulator. Colors describe the store identity;
// a name without a profile uses a storefront appropriate to its business type.
const brands={
  'Subway':['#087b46','#ffe049','SUBWAY','SANDWICHES',null,'SW'],
  'Yori':['#383233','#f4e9d2','YORI','KOREAN RESTAURANT'],
  'Chick-fil-A':['#dd0031','#fff8ed','Chick-fil-A','FRIEDA PARKER HALL','serif'],
  "Jersey Mike's":['#0f3b75','#ffffff','JERSEY MIKE’S','SUBS',null,'JM'],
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
  'Rolling Bowl':['#59241e','#ffd84d','ROLLING BOWL','CHINESE KITCHEN',null,'RB'],

  'Red Wok':['#852528','#fff1d5','RED WOK','128 PIERCE STREET',null,'RW'],
  'Where Else':['#16171d','#f3c654','WHERE ELSE?','BAR · 308 W STATE','serif','?'],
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
  'Stadium University Book Store':['#18191b','#e3c48d','UNIVERSITY BOOK STORE','PURDUE BOOKS & GEAR','serif'],
  'CVS Pharmacy':['#cc141d','#ffffff','CVS pharmacy','PHARMACY · HEALTH',null,'CVS'],
  'Circle K':['#c81f26','#ffffff','CIRCLE K','FUEL · FOOD · DRINKS',null,'K'],
  'Discount Den':['#c42228','#fff3a8','DISCOUNT DEN','POP SHOP · SNACKS · BOOKS'],
  'Insomnia Cookies':['#2f1f52','#f8f0ff','INSOMNIA COOKIES','WARM COOKIES · LATE NIGHT'],
  'Renu Hair Studio':['#3d3339','#f7ead9','RENU HAIR STUDIO','SALON & STYLING','serif'],
  "Mad Mushroom Pizza":['#642d55','#ffee95','MAD MUSHROOM','PIZZA'],
  'Tsaocaa':['#2a1d19','#f6d899','TSAOCAA','BUBBLE TEA · DESSERTS',null,'TC'],
  'Poke Hibachi':['#1e2e36','#f6d483','POKE HIBACHI','POKE BOWLS · HIBACHI',null,'PH'],
  'Amused Clothing':['#5a2758','#ffe17a','AMUSED CLOTHING','VINTAGE · THRIFT · RECORDS','serif','AC'],
  'Garbanzo Mediterranean Fresh':['#2c6138','#fff3cf','GARBANZO','MEDITERRANEAN FRESH',null,'G'],
  'Underground Printing':['#191b1f','#f4f1ea','UNDERGROUND PRINTING','CUSTOM APPAREL'],
  'Boiler Up Bar':['#2b2420','#e5c27a','BOILER UP BAR','UNION CLUB HOTEL','serif'],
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
  {title:'UNION CLUB HOTEL',point:[287.9,368],normal:[1,0],names:['Leaps Coffee Shop','811 Modern Bistro','Boiler Up Bar']},
  {title:'WALC',point:[16.1,144],normal:[-1,0],names:['Au Bon Pain']},
  {title:'CARY QUADRANGLE',point:[-294,-334],normal:[0,1],names:["Famous Frank's @ Cary Knight Spot"]},
  {title:'HARRISON HALL',point:[-1060.4,400],normal:[1,0],names:['Shen Ye @ Harrison Grill']},
  {title:'LAWSON HALL',point:[-257.2,131.0],normal:[0.72,0.69],names:['Lawson On-The-Go!']},
];
function indoorGroup(shop){
  return shop.name==='Starbucks'&&shop.branch==='Memorial Union'?interiorGroups[0]:
    interiorGroups.find(group=>group.names.includes(shop.name));
}
const modeled=new Set(['Harry’s Chocolate Shop','Target','Neon Cactus',"Brother's",'Where Else',"McDonald's",'Chick-fil-A',"Jersey Mike's"]);
const modeledBuildingIds=new Set([116427236,230052563,-3001,256640455,116427228,301932787,886353320,HI_VINE_ID,RIVER_MARKET_ID,STATE_STREET_COMMONS_ID,...northwesternStadiumIds,...chaunceyNorthwesternIds,...northChaunceyIds,...wabashLandingIds,...lafayetteIds]);
const eateryTypes=new Set(['restaurant','fast_food','cafe','bar','ice_cream','confectionery']);

function archetype(shop){
  const n=shop.name||'';
  if(/Coffee|Bakery|Bagels|Panera|Starbucks|Greyhouse|Vienna|Leaps|Au Bon Pain|Java|Tea|Latea|Tsaocaa|Mango Mango/i.test(n)||shop.type==='cafe')return 'cafe';
  if(shop.type==='bar'||/Pint|Tap|Irish|Brothers|Harry|Cactus|Bottle|Walk On|RedSeven|Where Else/i.test(n))return 'pub';
  if(/Pizza|Domino|HotBox|Mad Mushroom|Bruno/i.test(n))return 'pizza';
  if(shop.type==='ice_cream'||shop.type==='confectionery'||/Dipper|Red Mango|Scoops|Everbowl|Dairy Queen|Sugar/i.test(n))return 'ice_cream';
  if(/Wok|Panda|Noodles|Strings|Sushi|Sakanaya|Maru|Malatang|Bao|China|O-ishi|Dakshin|India|Hyderabad|Rolling Bowl|Yori|Bibibop|Peppercorns|Hotpot|Poke|Shen Ye|Aatish/i.test(n))return 'asian';
  if(eateryTypes.has(shop.type))return 'fast_casual';
  return 'retail';
}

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
  const owner=!shop.buildingId?world.buildingAt(shop.x,shop.z):null;
  const forcedFront=owner&&standaloneRestaurantFronts[owner.id];
  if(forcedFront)street={x:forcedFront[0],z:forcedFront[1]};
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
        const alleyHit=world.buildingAt(x+nx*2.1,z+nz*2.1)||world.buildingAt(x+nx*3.4,z+nz*3.4);
        const alleyBlk=alleyHit&&alleyHit.id!==building.id;
        const wrongOwner=owner&&building.id!==owner.id;
        const streetSide=street?(street.x-x)*nx+(street.z-z)*nz:0;
        const shared=occupied.some(([sx,sz,sw])=>Math.hypot(x-sx,z-sz)<(width+sw)*.41);
        if(shared)continue;
        const door=doors.find(p=>Math.hypot(p.x-x,p.z-z)<width*.45);
        const refX=forcedFront?forcedFront[0]:shop.x, refZ=forcedFront?forcedFront[1]:shop.z;
        const score=Math.hypot(x-refX,z-refZ)+Math.max(0,-streetSide)*.66+(streetSide<0?5:0)+(alleyBlk?18:0)+(wrongOwner?14:0)-(door?(door.main?3:1.5):0);
        if(score>29||best&&score>=best.score)continue;
        best={x,z,nx,nz,width,score,door,building,y:world.ground(x+nx,z+nz)};
      }
    }
  }
  return best;
}
function signatureMark(c,shop,color,face,mark){
  c.save();c.translate(58,54);
  c.fillStyle=c.strokeStyle=color;
  if(shop.name==="Domino's"){
    c.rotate(-Math.PI/4);
    c.fillStyle='#c3242d';c.fillRect(-18,-20,36,20);
    c.fillStyle='#0874a7';c.fillRect(-18,0,36,20);
    c.fillStyle='#fff8ed';
    for(const [x,y] of [[0,-10],[-8,6],[8,14]]){
      c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill();
    }
  }else if(shop.name==='Subway'){
    c.font='900 26px system-ui';c.fillText('S',-9,0);
    c.fillStyle='#ffffff';c.fillText('W',11,0);
    c.fillStyle=color;c.beginPath();c.moveTo(-27,-1);c.lineTo(-15,-11);c.lineTo(-15,9);c.fill();
    c.fillStyle='#ffffff';c.beginPath();c.moveTo(29,1);c.lineTo(18,-10);c.lineTo(18,11);c.fill();
  }else if(shop.name==='Starbucks'){
    c.lineWidth=3.5;c.beginPath();c.arc(0,0,33,0,Math.PI*2);c.stroke();
    c.beginPath();c.ellipse(0,4,9,15,0,0,Math.PI*2);c.fill();
    c.beginPath();c.moveTo(-12,-9);c.lineTo(-9,-20);c.lineTo(0,-14);c.lineTo(8,-20);c.lineTo(12,-9);c.fill();
    for(const side of [-1,1]){
      c.beginPath();c.moveTo(side*11,18);c.bezierCurveTo(side*32,8,side*9,-5,side*22,-13);c.stroke();
      c.beginPath();c.moveTo(side*7,27);c.bezierCurveTo(side*30,17,side*15,3,side*25,-6);c.stroke();
    }
  }else if(shop.name==="Raising Cane's"){
    c.lineWidth=3.5;c.beginPath();c.ellipse(0,0,35,24,0,0,Math.PI*2);c.stroke();
    c.font='900 17px Georgia, serif';c.fillText('CANE’S',0,1,60);
  }else{
    c.lineWidth=3.2;c.beginPath();c.arc(0,0,32,0,Math.PI*2);c.stroke();
    c.lineWidth=1.2;c.beginPath();c.arc(0,0,27,0,Math.PI*2);c.stroke();
    c.font='bold '+(mark.length>2?19:31)+'px '+face;c.fillText(mark,0,1,54);
  }
  c.restore();
}

function drawInteriorScene(c,kind,background,color){
  // Glass zone spans x: 20..620, y: 112..314
  const gx=20, gy=112, gw=600, gh=202;
  // Base architectural interior depth gradient
  const glaze=c.createLinearGradient(0,gy,0,gy+gh);
  if(kind==='cafe'){
    glaze.addColorStop(0,'#342c24');glaze.addColorStop(.24,'#6d523a');
    glaze.addColorStop(.58,'#916c46');glaze.addColorStop(.88,'#453427');glaze.addColorStop(1,'#241c16');
  }else if(kind==='pub'){
    glaze.addColorStop(0,'#27201a');glaze.addColorStop(.26,'#573a25');
    glaze.addColorStop(.60,'#7c5130');glaze.addColorStop(.88,'#3a271c');glaze.addColorStop(1,'#1e1611');
  }else if(kind==='ice_cream'){
    glaze.addColorStop(0,'#3b4650');glaze.addColorStop(.25,'#7f7062');
    glaze.addColorStop(.56,'#a38c73');glaze.addColorStop(.88,'#544941');glaze.addColorStop(1,'#2c2724');
  }else if(kind==='asian'){
    glaze.addColorStop(0,'#2f241f');glaze.addColorStop(.25,'#6f4832');
    glaze.addColorStop(.56,'#96603b');glaze.addColorStop(.88,'#422d22');glaze.addColorStop(1,'#241914');
  }else if(kind==='pizza'){
    glaze.addColorStop(0,'#322621');glaze.addColorStop(.26,'#744934');
    glaze.addColorStop(.58,'#985f3d');glaze.addColorStop(.88,'#422d24');glaze.addColorStop(1,'#231914');
  }else if(kind==='fast_casual'){
    glaze.addColorStop(0,'#313b42');glaze.addColorStop(.24,'#63675d');
    glaze.addColorStop(.56,'#8d795a');glaze.addColorStop(.88,'#46443e');glaze.addColorStop(1,'#242628');
  }else{
    glaze.addColorStop(0,'#2c3b46');glaze.addColorStop(.25,'#4b5c66');
    glaze.addColorStop(.56,'#75695a');glaze.addColorStop(.88,'#383f44');glaze.addColorStop(1,'#20262a');
  }
  c.fillStyle=glaze;c.fillRect(gx,gy,gw,gh);

  // Subtle back-wall architectural wainscoting & shelving lines inside the shop
  c.fillStyle='rgba(255,222,170,0.09)';
  c.fillRect(gx+10,gy+54,gw-20,5);
  c.fillStyle='rgba(16,12,10,0.34)';
  c.fillRect(gx,gy+gh-64,gw,64);

  if(kind==='cafe'){
    // Hanging chalkboard menu board behind counter
    c.fillStyle='#1f2421';c.fillRect(46,144,126,56);
    c.strokeStyle='#a88255';c.lineWidth=3;c.strokeRect(46,144,126,56);
    c.fillStyle='rgba(248,236,208,0.68)';
    for(let row=0;row<4;row++){c.fillRect(58,154+row*10,row===0?78:96-(row*11),3);}
    // Illuminated pastry display case & espresso bar
    c.fillStyle='#5c3d26';c.fillRect(36,252,190,62);
    const caseGlow=c.createLinearGradient(0,224,0,262);
    caseGlow.addColorStop(0,'rgba(255,232,182,0.52)');caseGlow.addColorStop(1,'rgba(218,162,92,0.22)');
    c.fillStyle=caseGlow;c.fillRect(42,226,178,30);
    c.fillStyle='#c47e3c';
    for(let p=0;p<6;p++){c.beginPath();c.arc(58+p*28,247,8,Math.PI,0);c.fill();}
    // Right-side cafe window seating tables
    c.fillStyle='#4a3322';c.fillRect(410,256,192,58);
    c.fillStyle='rgba(255,214,148,0.42)';
    for(const tx of [454,548]){c.fillRect(tx-22,250,44,6);c.fillRect(tx-3,256,6,48);}
    // Warm Edison filament pendants
    for(const lx of [84,174,458,548]){
      const pool=c.createRadialGradient(lx,152,3,lx,176,82);
      pool.addColorStop(0,'rgba(255,214,132,0.54)');pool.addColorStop(.5,'rgba(232,162,74,0.20)');pool.addColorStop(1,'rgba(232,162,74,0)');
      c.fillStyle=pool;c.fillRect(gx,gy,gw,gh);
      c.fillStyle='#1c1714';c.fillRect(lx-1,gy,2,32);
      c.fillStyle='#ffe4a8';c.beginPath();c.arc(lx,gy+35,5,0,Math.PI*2);c.fill();
    }
  }else if(kind==='pub'){
    // Backlit wooden bottle shelves & cozy amber booth sconces
    c.fillStyle='rgba(255,186,88,0.26)';
    c.fillRect(42,150,170,10);c.fillRect(42,174,170,10);
    c.fillStyle='#2e1c13';c.fillRect(36,246,188,68);
    c.fillRect(408,246,194,68);
    // Glowing neon OPEN window accent
    c.save();
    c.shadowColor='#ff5442';c.shadowBlur=12;
    c.strokeStyle='#ff7c66';c.lineWidth=2.5;c.strokeRect(436,158,76,30);
    c.fillStyle='#ffd27a';c.font='bold 16px system-ui';c.textAlign='center';c.textBaseline='middle';
    c.fillText('OPEN',474,174);
    c.restore();
    for(const lx of [92,176,474,554]){
      const pool=c.createRadialGradient(lx,160,4,lx,185,84);
      pool.addColorStop(0,'rgba(255,192,98,0.52)');pool.addColorStop(.55,'rgba(214,128,46,0.18)');pool.addColorStop(1,'rgba(214,128,46,0)');
      c.fillStyle=pool;c.fillRect(gx,gy,gw,gh);
      c.fillStyle='#201610';c.fillRect(lx-1,gy,2,28);
      c.fillStyle='#3d5c48';c.beginPath();c.moveTo(lx-14,gy+38);c.lineTo(lx+14,gy+38);c.lineTo(lx+7,gy+26);c.lineTo(lx-7,gy+26);c.closePath();c.fill();
      c.fillStyle='#ffd890';c.fillRect(lx-8,gy+38,16,3);
    }
  }else if(kind==='asian'){
    // Vertical cedar wall slats + warm glowing paper lantern orbs
    c.fillStyle='rgba(176,112,62,0.22)';
    for(let sx=30;sx<610;sx+=18)c.fillRect(sx,gy+16,5,gh-78);
    // Warm menu panel
    c.fillStyle='rgba(255,232,184,0.44)';c.fillRect(44,148,144,44);
    c.fillStyle='#5c2822';c.fillRect(48,152,136,36);
    c.fillStyle='rgba(255,228,168,0.75)';
    for(let row=0;row<3;row++)c.fillRect(58,160+row*9,90-(row*14),3);
    for(const lx of [88,184,456,552]){
      const pool=c.createRadialGradient(lx,158,4,lx,170,84);
      pool.addColorStop(0,'rgba(255,204,116,0.62)');pool.addColorStop(.5,'rgba(235,142,66,0.22)');pool.addColorStop(1,'rgba(235,142,66,0)');
      c.fillStyle=pool;c.fillRect(gx,gy,gw,gh);
      c.fillStyle='#261812';c.fillRect(lx-1,gy,2,24);
      c.fillStyle='#f7c676';c.beginPath();c.ellipse(lx,gy+38,13,16,0,0,Math.PI*2);c.fill();
      c.strokeStyle='rgba(150,48,32,0.55)';c.lineWidth=1.5;c.stroke();
    }
  }else if(kind==='ice_cream'){
    // Bright illuminated dipping cabinet with pastel gelato pans
    c.fillStyle='#e6dccd';c.fillRect(38,248,194,64);
    const scoops=['#f6e5c8','#f2a4b6','#8b5a42','#a7dfb8','#f7cf68','#d6b3eb'];
    for(let i=0;i<6;i++){
      c.fillStyle=scoops[i];c.fillRect(48+i*29,232,23,18);
    }
    c.fillStyle='rgba(255,250,240,0.34)';c.fillRect(40,218,190,34);
    for(const lx of [90,180,456,548]){
      const pool=c.createRadialGradient(lx,150,4,lx,174,86);
      pool.addColorStop(0,'rgba(255,244,214,0.58)');pool.addColorStop(.55,'rgba(255,212,168,0.22)');pool.addColorStop(1,'rgba(255,212,168,0)');
      c.fillStyle=pool;c.fillRect(gx,gy,gw,gh);
      c.fillStyle='#3c3632';c.fillRect(lx-1,gy,2,28);
      c.fillStyle='#fff7e4';c.beginPath();c.arc(lx,gy+34,9,0,Math.PI*2);c.fill();
    }
  }else if(kind==='pizza'||kind==='fast_casual'){
    // Bright modern 3-panel backlit digital menu boards + brushed steel order counter
    for(const mx of [44,104,164,424,484,544]){
      const mGlow=c.createRadialGradient(mx+24,166,4,mx+24,166,52);
      mGlow.addColorStop(0,'rgba(255,232,178,0.36)');mGlow.addColorStop(1,'rgba(255,220,150,0)');
      c.fillStyle=mGlow;c.fillRect(mx-20,124,90,90);
      c.fillStyle='#1b1d1f';c.fillRect(mx,144,50,42);
      c.fillStyle=kind==='pizza'?'rgba(255,204,122,0.78)':'rgba(246,238,214,0.74)';
      c.fillRect(mx+4,148,42,8);
      c.fillStyle='rgba(255,235,196,0.45)';
      c.fillRect(mx+4,160,34,4);c.fillRect(mx+4,168,38,4);c.fillRect(mx+4,176,26,4);
    }
    // Stainless steel ordering counter & seating
    c.fillStyle='#4e5256';c.fillRect(36,250,192,12);
    c.fillStyle='#323438';c.fillRect(36,262,192,52);
    c.fillStyle='#5c4534';c.fillRect(412,254,190,10);
    for(const lx of [92,184,458,548]){
      const pool=c.createRadialGradient(lx,146,4,lx,176,94);
      pool.addColorStop(0,'rgba(255,234,178,0.68)');pool.addColorStop(.5,'rgba(242,192,118,0.28)');pool.addColorStop(1,'rgba(232,178,104,0)');
      c.fillStyle=pool;c.fillRect(gx,gy,gw,gh);
      c.fillStyle='#1f2226';c.fillRect(lx-1,gy,2,26);
      c.fillStyle='#2a2e33';c.beginPath();c.moveTo(lx-12,gy+34);c.lineTo(lx+12,gy+34);c.lineTo(lx+5,gy+24);c.lineTo(lx-5,gy+24);c.closePath();c.fill();
      c.fillStyle='#ffefc4';c.fillRect(lx-8,gy+34,16,4);
    }
  }else{
    // Retail vitrines & shelves
    for(const lx of [92,186,456,548]){
      const pool=c.createRadialGradient(lx,146,4,lx,174,80);
      pool.addColorStop(0,'rgba(255,232,186,0.42)');pool.addColorStop(.5,'rgba(220,182,122,0.14)');pool.addColorStop(1,'rgba(220,182,122,0)');
      c.fillStyle=pool;c.fillRect(gx,gy,gw,gh);
    }
    c.fillStyle='rgba(222,196,156,0.24)';
    for(let i=0;i<8;i++)c.fillRect(32+i*76,244-(i%2)*14,44,44);
  }

  // Crisp daytime sky reflection sheen across display glass
  c.fillStyle='rgba(196,226,246,0.17)';
  c.beginPath();c.moveTo(36,gy);c.lineTo(148,gy);c.lineTo(74,gy+gh);c.lineTo(20,gy+gh);c.closePath();c.fill();
  c.fillStyle='rgba(216,238,252,0.11)';
  c.beginPath();c.moveTo(166,gy);c.lineTo(198,gy);c.lineTo(124,gy+gh);c.lineTo(96,gy+gh);c.closePath();c.fill();
  c.beginPath();c.moveTo(418,gy);c.lineTo(504,gy);c.lineTo(426,gy+gh);c.lineTo(364,gy+gh);c.closePath();c.fill();

  // Realistic shadow cast by the 3D pitched awning onto upper glass (keeps interior bright & readable!)
  const awningShadow=c.createLinearGradient(0,gy,0,gy+46);
  awningShadow.addColorStop(0,'rgba(6,8,12,0.44)');
  awningShadow.addColorStop(.52,'rgba(8,10,14,0.16)');
  awningShadow.addColorStop(1,'rgba(8,10,14,0)');
  c.fillStyle=awningShadow;c.fillRect(gx,gy,gw,54);

  // Subtle window lettering decal on eateries
  if(kind==='pizza'||kind==='cafe'||kind==='ice_cream'){
    c.save();
    c.fillStyle='rgba(255,248,232,0.62)';
    c.font='700 13px system-ui';c.textAlign='center';c.textBaseline='middle';
    const tag=kind==='pizza'?'HOT PIZZA · SLICES':kind==='cafe'?'ESPRESSO · BAKERY':'HAND-SCOOPED';
    c.fillText(tag,124,202);
    c.restore();
  }
}

function artwork(shop){
  if(typeof document==='undefined')return null;
  const [background,color,title,subtitle,font='sans-serif',mark]=identity(shop);
  const kind=archetype(shop);
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;
  const c=canvas.getContext('2d'), face=font==='serif'?'Georgia, serif':'system-ui, sans-serif';

  // Dark bronze/masonry surround backing
  c.fillStyle='#24201d';c.fillRect(0,0,640,360);
  drawInteriorScene(c,kind,background,color);

  // Grounded wainscot kickplate tailored to venue style (y: 314..360)
  const kickBg=kind==='cafe'?'#423125':kind==='pub'?'#24332a':kind==='ice_cream'?'#d8ccb8':kind==='asian'?'#3b2a22':'#282726';
  c.fillStyle=kickBg;c.fillRect(20,314,600,46);
  // Subtle recessed architectural kickplate panels
  c.strokeStyle='rgba(0,0,0,0.32)';c.lineWidth=2.5;
  for(const kx of [30,138,396,504])c.strokeRect(kx,324,96,26);
  c.fillStyle='#4f4942';c.fillRect(20,312,600,5);

  // Masonry / brick side pilasters
  const pilaster=kind==='cafe'||kind==='pub'?'#5c4a3e':'#6d5a4f';
  for(const px of [0,620]){
    c.fillStyle=pilaster;c.fillRect(px,106,20,254);
    c.fillStyle='rgba(0,0,0,0.28)';c.fillRect(px===0?16:620,106,4,254);
  }

  // Crisp storefront mullion frame, transom rail & entry doorway
  const frameCol=kind==='pub'?'#1f2c24':kind==='cafe'?'#2e241d':'#1c2024';
  c.strokeStyle=frameCol;c.lineWidth=8;c.strokeRect(20,112,600,202);
  c.strokeStyle=background;c.lineWidth=3.5;c.strokeRect(22,114,596,198);
  c.lineWidth=5;c.strokeStyle=frameCol;
  // Upper transom bar
  c.beginPath();c.moveTo(20,148);c.lineTo(620,148);c.stroke();
  // Cafe / Pub divided upper transom muntins for authentic craftsmanship
  if(kind==='cafe'||kind==='pub'){
    c.lineWidth=2.5;
    for(let tx=60;tx<610;tx+=44){c.beginPath();c.moveTo(tx,112);c.lineTo(tx,148);c.stroke();}
  }
  c.lineWidth=5.5;
  for(const x of [134,254,386,506]){
    c.beginPath();c.moveTo(x,112);c.lineTo(x,314);c.stroke();
  }
  // Center recessed entry door with transom, push-bar/brass handle & hours decal
  c.fillStyle='rgba(12,14,16,0.28)';c.fillRect(257,115,126,245);
  c.strokeStyle=frameCol;c.lineWidth=7;c.strokeRect(258,120,124,238);
  c.fillStyle='#2c2b29';c.fillRect(262,318,116,40); // door bottom kickplate
  c.fillStyle=kind==='pub'||kind==='cafe'?'#e6c47e':'#cfd4d8';
  c.fillRect(362,232,6,34); // vertical pull handle
  c.fillRect(274,244,92,5); // horizontal push bar
  c.fillStyle='rgba(255,248,232,0.74)';c.font='700 10px system-ui';c.textAlign='center';
  c.fillText(shop.hours?.label||'OPEN DAILY',320,218,106);

  // Crisp illuminated fascia signboard (y: 6..108) with bright overhead gooseneck-lamp light cones
  c.fillStyle=background;c.fillRect(0,6,640,102);
  for(const lx of [150,320,490]){
    const cone=c.createRadialGradient(lx,8,4,lx,54,132);
    cone.addColorStop(0,'rgba(255,244,212,0.38)');cone.addColorStop(.55,'rgba(255,232,188,0.14)');cone.addColorStop(1,'rgba(255,232,188,0)');
    c.fillStyle=cone;c.fillRect(0,6,640,102);
  }
  c.fillStyle='#5c4d44';c.fillRect(0,0,640,7);
  c.fillStyle='rgba(255,248,230,0.16)';c.fillRect(0,7,640,7);
  c.fillStyle='rgba(0,0,0,0.34)';c.fillRect(0,102,640,6);
  // Crisp inner rule accent
  c.strokeStyle=color;c.lineWidth=2.5;c.globalAlpha=.72;
  c.strokeRect(12,15,616,84);
  c.globalAlpha=1;
  c.textAlign='center';c.textBaseline='middle';
  const start=mark?82:0;
  if(mark)signatureMark(c,shop,color,face,mark);
  c.fillStyle=color;
  c.shadowColor='rgba(0,0,0,0.48)';c.shadowBlur=5;c.shadowOffsetY=2;
  c.font='bold 58px '+face;
  c.fillText(title,(640+start)*.5,subtitle?46:57,590-start);
  if(subtitle){
    c.font='700 21px system-ui';
    c.fillText(subtitle,(640+start)*.5,81,590-start);
  }
  c.shadowBlur=0;c.shadowOffsetY=0;
  return canvas;
}

function awningStripeTexture(){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
  const c=canvas.getContext('2d');
  c.fillStyle='#ece8df';c.fillRect(0,0,256,128);
  // Crisp alternating Sunbrella woven awning stripes
  c.fillStyle='#b6b0a6';
  for(let x=0;x<256;x+=32)c.fillRect(x,0,16,128);
  // Subtle horizontal fabric weave & front valance trim line
  c.fillStyle='rgba(0,0,0,0.08)';
  for(let y=0;y<128;y+=6)c.fillRect(0,y,256,1);
  c.fillStyle='rgba(255,255,255,0.22)';c.fillRect(0,112,256,4);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
  return tex;
}

function chalkboardTexture(){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=256;
  const c=canvas.getContext('2d');
  c.fillStyle='#4a3525';c.fillRect(0,0,192,256);
  c.fillStyle='#1f2523';c.fillRect(14,16,164,218);
  c.strokeStyle='#e8dfc8';c.lineWidth=2;c.strokeRect(22,24,148,202);
  c.fillStyle='#f7ecd4';c.textAlign='center';c.textBaseline='middle';
  c.font='bold 22px Georgia, serif';c.fillText('TODAY’S',96,62);
  c.fillStyle='#ffd685';c.font='bold 24px system-ui';c.fillText('SPECIALS',96,92);
  c.fillStyle='rgba(245,236,214,0.75)';
  c.fillRect(46,114,100,2);
  c.font='600 15px system-ui';
  c.fillText('FRESH MADE',96,142);
  c.fillText('DAILY MENU',96,168);
  c.fillStyle='#9edbb0';c.font='bold 16px system-ui';c.fillText('WELCOME IN',96,200);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

function signMaterial(canvas){
  if(!canvas)return new T.MeshLambertMaterial({color:'#dfd6c7'});
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return new T.MeshLambertMaterial({
    map:texture,
    emissiveMap:texture,
    emissive:new T.Color('#ffe8c4'),
    emissiveIntensity:.24,
  });
}
function signPanel(scene,material,w,h,x,y,z,yaw,name){
  const face=new T.Mesh(new T.PlaneGeometry(w,h),material);
  face.position.set(x,y,z);face.rotation.y=yaw;face.name=name;
  face.matrixAutoUpdate=false;face.updateMatrix();
  scene.add(face);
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
  if(typeof document==='undefined')return [];
  const {x,z,nx,nz,y}=front;
  const redWok=shop.name==='Red Wok';
  const whereElse=shop.name==='Where Else';
  const shift=whereElse?(front.width||5.7)*.44:0;
  const ax=x+nz*shift, az=z-nx*shift;
  const [bg,ink,title]=identity(shop);
  const canvas=document.createElement('canvas');
  canvas.width=256;
  canvas.height=redWok?640:whereElse?384:170;
  const c=canvas.getContext('2d');
  c.fillStyle=redWok?'#d7a85c':whereElse?'#121318':bg;
  c.fillRect(0,0,canvas.width,canvas.height);
  if(whereElse){
    c.save();
    c.shadowColor='#ffbf3f';c.shadowBlur=14;
    c.strokeStyle='#ffd86b';c.lineWidth=7;
    c.strokeRect(12,12,232,360);
    c.shadowColor='#ff5e3a';c.shadowBlur=8;
    c.strokeStyle='#ff7c52';c.lineWidth=2.5;
    c.strokeRect(22,22,212,340);
    c.fillStyle='#ffe89c';
    for(const [bx,by] of [[24,24],[232,24],[24,360],[232,360]]){
      c.beginPath();c.arc(bx,by,5,0,Math.PI*2);c.fill();
    }
    c.textAlign='center';c.textBaseline='middle';
    c.shadowColor='#ffbe3b';c.shadowBlur=12;
    c.fillStyle='#f9d164';
    c.font='bold 54px Georgia, serif';
    c.fillText('WHERE',128,128,200);
    c.font='bold 58px Georgia, serif';
    c.fillText('ELSE?',128,208,200);
    c.shadowBlur=6;
    c.fillStyle='#ff9a62';
    c.font='700 22px system-ui';
    c.fillText('BAR · 308',128,298,196);
    c.restore();
  }else{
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
  }
  const material=signMaterial(canvas),yaw=Math.atan2(nx,nz)+Math.PI/2;
  const width=redWok?.95:whereElse?.90:1.42;
  const height=redWok?2.66:whereElse?1.26:.86;
  const out=redWok?.87:whereElse?.86:1.01;
  const dx=ax+nx*out,dz=az+nz*out,centerY=y+(redWok?3.55:whereElse?3.18:3.39);
  const panels=[1,-1].map(side=>signPanel(scene,material,width,height,
    dx+nz*side*.025,centerY,dz-nx*side*.025,yaw+(side===1?0:Math.PI),shop.name+' blade sign'));
  // Attach iron mounting bracket(s) to the primary blade panel so they distance-cull cleanly outside 155m
  const mountMat=new T.MeshLambertMaterial({color:whereElse?'#262426':'#433b33'});
  for(const my of (whereElse?[height*.42,-height*.42]:[height*.39])){
    const mount=new T.Mesh(new T.BoxGeometry(out+.08,.085,.085),mountMat);
    mount.position.set(out*.52,my,-.025);
    mount.matrixAutoUpdate=false;mount.updateMatrix();
    panels[0].add(mount);
  }
  return panels;
}
function directory(scene,world,group,shops){
  if(!shops.length||typeof document==='undefined')return;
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
  const panel=signPanel(scene,material,width,height,x,centerY,z,yaw,group.title+' exterior dining directory');
  const backing=new T.Mesh(new T.BoxGeometry(width,.53+height,.10),new T.MeshLambertMaterial({color:'#343630'}));
  backing.position.set(x-nx*.06,y+(.53+height)/2,z-nz*.06);backing.rotation.y=yaw;
  backing.matrixAutoUpdate=false;backing.updateMatrix();scene.add(backing);
  return [panel,backing];
}

// Helper: clean non-indexed geometry merger for batched architectural storefront kits
function mergeUnit(parts){
  const norm=parts.map(g=>{
    const out=g.index?g.toNonIndexed():g;
    if(out!==g)g.dispose();
    if(!out.attributes.uv){
      const n=out.attributes.position.count;
      out.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));
    }
    return out;
  });
  const merged=mergeGeometries(norm,false);
  for(const g of norm)g.dispose();
  return merged;
}

function buildFrameProto(){
  // Unit-width (1.0) architectural surround: projecting fascia cabinet, cornice cap, side pilasters & base plinth
  return mergeUnit([
    new T.BoxGeometry(1.03,.96,.24).translate(0,1.08,-.13),      // signbox cabinet depth
    new T.BoxGeometry(1.07,.10,.34).translate(0,1.60,-.07),      // top cornice lip
    new T.BoxGeometry(.044,3.18,.24).translate(-.502,0,-.10),    // left pilaster
    new T.BoxGeometry(.044,3.18,.24).translate(.502,0,-.10),     // right pilaster
    new T.BoxGeometry(1.04,.24,.22).translate(0,-1.48,-.11),     // grounded base plinth
  ]);
}

function buildAwningProto(){
  // Realistic sloped wedge fabric awning with hanging front valance skirt (width = 1 along X, projects +Z)
  const wedge=new T.Shape([
    new T.Vector2(0,0),
    new T.Vector2(.88,-.24),
    new T.Vector2(.88,-.38),
    new T.Vector2(.82,-.38),
    new T.Vector2(.82,-.27),
    new T.Vector2(0,-.12),
  ]);
  const geo=new T.ExtrudeGeometry(wedge,{depth:1,bevelEnabled:false})
    .rotateY(-Math.PI/2)
    .translate(.5,0,0);
  // Map UVs so fabric stripes run cleanly front-to-back along width
  const pos=geo.attributes.position, uv=geo.attributes.uv;
  for(let i=0;i<pos.count;i++){
    uv.setXY(i,(pos.getX(i)+.5)*2.4,pos.getZ(i)*1.1+pos.getY(i)*-.6);
  }
  return geo;
}

function buildGooseneckProto(){
  // Crisp low-poly iron gooseneck lamp arm + flared shade (only 32 tris per lamp!)
  const metal=mergeUnit([
    new T.BoxGeometry(.08,.10,.05).translate(0,0,.025),
    new T.BoxGeometry(.028,.028,.44).translate(0,.03,.24),
    new T.BoxGeometry(.028,.12,.028).translate(0,-.03,.45),
    new T.ConeGeometry(.14,.10,5).translate(0,-.11,.45),
  ]);
  const bulb=new T.CylinderGeometry(.08,.11,.025,5).translate(0,-.162,.45);
  return {metal,bulb};
}

function buildBistroTableProto(){
  // Crisp low-poly round cafe bistro table + 2 facing wrought-iron chairs (only ~120 tris total!)
  const parts=[
    new T.CylinderGeometry(.42,.42,.045,8).translate(0,.74,0),            // tabletop
    new T.BoxGeometry(.06,.72,.06).translate(0,.36,0),                     // pedestal post
    new T.BoxGeometry(.38,.04,.38).translate(0,.02,0),                     // cast-iron base
  ];
  for(const side of [-1,1]){
    const cx=side*.64;
    parts.push(
      new T.BoxGeometry(.36,.04,.36).translate(cx,.45,0),                  // chair seat
      new T.BoxGeometry(.04,.44,.34).translate(cx+side*.17,.67,0),         // chair backrest
      new T.BoxGeometry(.032,.44,.032).translate(cx-.14,.22,-.14),
      new T.BoxGeometry(.032,.44,.032).translate(cx+.14,.22,-.14),
      new T.BoxGeometry(.032,.44,.032).translate(cx-.14,.22,.14),
      new T.BoxGeometry(.032,.44,.032).translate(cx+.14,.22,.14),
    );
  }
  return mergeUnit(parts);
}

function buildUmbrellaProto(){
  const pole=new T.BoxGeometry(.036,1.52,.036).translate(0,1.46,0);
  const canopy=new T.ConeGeometry(.84,.30,6).translate(0,2.16,0);
  const valance=new T.CylinderGeometry(.84,.84,.09,6,1,true).translate(0,1.97,0);
  return mergeUnit([pole,canopy,valance]);
}

function buildChalkboardProto(){
  // Wooden A-frame chalkboard sign grounded at y = 0
  const frame=mergeUnit([
    new T.BoxGeometry(.54,.88,.045).rotateX(-.18).translate(0,.44,.08),
    new T.BoxGeometry(.54,.88,.045).rotateX(.18).translate(0,.44,-.08),
  ]);
  return frame;
}

export function buildStorefronts(scene,world,shops){
  // Calibrate Frieda Parker Hall 1st-floor retail destinations: Chick-fil-A (west L-wing toward Wiley)
  // and Jersey Mike's Subs (east-adjacent inside Frieda Parker along 4th Street Mall).
  const cfaShop=shops.find(s=>s.name==='Chick-fil-A');
  if(cfaShop){
    Object.assign(cfaShop,{
      x:-514.5,z:24.2,buildingId:886353320,
      address:'401 N. Russell St. · Frieda Parker Hall',
      arrival:[-514.5,35.8,0.04],lookAt:[-514.5,28.5],
    });
  }
  if(!shops.some(s=>s.name==="Jersey Mike's")){
    shops.push({
      name:"Jersey Mike's",x:-492.0,z:24.2,type:'fast_food',shop:true,buildingId:886353320,
      address:'401 N. Russell St. · Frieda Parker Hall',
      arrival:[-492.0,35.8,0.04],lookAt:[-492.0,28.5],
    });
    shops.sort((a,b)=>a.x-b.x);
  }
  const streetTypes=new Set(['residential','secondary','tertiary','primary','service','living_street']);
  const segments=world.roads.filter(([type])=>streetTypes.has(type)||type==='pedestrian'||type==='footway')
    .flatMap(([, , ,line])=>line.slice(1).map((p,i)=>[line[i],p]));
  const vehRoads=world.roads.filter(([type])=>streetTypes.has(type));
  // Fast spatial lookup so patio furniture never spawns in vehicular roadways
  const roadGrid=new Map();
  for(const [,,width,line] of vehRoads){
    for(let i=1;i<line.length;i++){
      const [ax,az]=line[i-1],[bx,bz]=line[i],len=Math.hypot(bx-ax,bz-az);
      for(let d=0;d<=len;d+=14){
        const k=Math.floor((ax+(bx-ax)*(d/(len||1)))/18)+','+Math.floor((az+(bz-az)*(d/(len||1)))/18);
        if(!roadGrid.has(k))roadGrid.set(k,[]);
        roadGrid.get(k).push([ax,az,bx,bz,width]);
      }
    }
  }
  function nearStreet(x,z,pad){
    const cx=Math.floor(x/18),cz=Math.floor(z/18);
    for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
      const list=roadGrid.get((cx+ox)+','+(cz+oz));
      if(!list)continue;
      for(const [ax,az,bx,bz,w] of list){
        const dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz||1;
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2));
        if(Math.hypot(x-(ax+dx*t),z-(az+dz*t))<w*.5+pad)return true;
      }
    }
    return false;
  }

  const occupied=[], signs=[], frames=[], awnings=[], lamps=[], tables=[], umbrellas=[], chalkboards=[];
  const storefrontWindows=[], bistroTables=[], bespokeFronts=[];
  const grouped=interiorGroups.map(group=>({group,shops:[]}));
  const pinnedNames=new Set(["Henni's Hair Shop",'Miss Sugar Dessert']);
  const priority=[...shops.filter(shop=>pinnedNames.has(shop.name)),...shops.filter(shop=>!pinnedNames.has(shop.name))];

  for(const shop of priority){
    shop.storefront=storefrontIdentity(shop);
    shop.hours=storeHoursFor(shop);
    if(modeled.has(shop.name))continue;
    const inside=indoorGroup(shop);
    if(inside){grouped.find(entry=>entry.group===inside).shops.push(shop);continue;}
    if(shop.name==='Miss Sugar Dessert'){
      // 107 N Chauncey Ave — sits right beside Taco Express on the east Chauncey Ave frontage, not the rear parking lot wall.
      shop.x=570.90;
      shop.z=491.8;
    }
    const front=shop.name==="Henni's Hair Shop"
      ? {x:482.25,z:437.8,nx:1,nz:0,y:world.ground(483.2,437.8),width:5.55,building:world.buildings.find(item=>item.id===116427257)}
      : shop.name==='Miss Sugar Dessert'
        ? {x:570.90,z:491.8,nx:0.9999,nz:0.0166,y:world.ground(572.2,491.8),width:5.4,building:world.buildings.find(item=>item.id===116427239)}
        : findFront(world,shop,segments,occupied);
    if(front){
      const {x,z,nx,nz,y,width,building}=front;
      const yaw=Math.atan2(nx,nz);
      // Standalone restaurants, Chauncey Rise/Hub podiums, corner-modeled shops & custom landmark buildings
      // skip generic flat storefront panels while preserving street-facing arrival coordinates for fast travel.
      if((building&&(standaloneRestaurantIds.has(building.id)||modeledBuildingIds.has(building.id)||chaunceyPodiumIds.has(building.id)))||cornerModeledShopNames.has(shop.name)||shop.name==='Taste of India'){
        if(!shop.arrival)exteriorArrival(world,shop,front.door?.x??x,front.door?.z??z,nx,nz);
        bespokeFronts.push({x,z,nx,nz,y,width,yaw,kind:archetype(shop),shop});
        occupied.push([x,z,width]);
        continue;
      }
      const kind=archetype(shop);
      const isEatery=eateryTypes.has(shop.type);
      const material=signMaterial(artwork(shop));
      const sidewalkY=y+.28;
      const panelH=3.14;
      const panelCenterY=sidewalkY+panelH*.5;
      const face=signPanel(scene,material,width,panelH,x+nx*.29,panelCenterY,z+nz*.29,yaw,shop.name+' exterior storefront');
      storefrontWindows.push({x,z,nx,nz,sidewalkY,width,yaw,kind,shop});
      occupied.push([x,z,width]);
      // 3D architectural storefront frame & fascia cabinet (proud of procedural building pilasters at 0.24m)
      const frameTint=kind==='cafe'?'#3b2e26':kind==='pub'?'#243028':'#2c2a29';
      frames.push([x+nx*.27,panelCenterY,z+nz*.27,yaw,width,frameTint]);
      // 3D pitched striped fabric awning mounted right below the fascia signboard & above display glass
      awnings.push([x+nx*.28,sidewalkY+2.24,z+nz*.28,yaw,width+.08,shop.storefront.background]);
      // 3D gooseneck sign lamps above the fascia signboard
      const lampCount=width>4.2?3:2;
      for(let li=0;li<lampCount;li++){
        const u=((li+.5)/lampCount-.5)*width*.74;
        const lx=x+nz*u+nx*.30, lz=z-nx*u+nz*.30;
        lamps.push([lx,sidewalkY+3.12,lz,yaw]);
      }
      // Sidewalk patio seating + A-frame chalkboard menu boards for eateries with verified clear sidewalk space
      if(isEatery){
        const sideSigns=width>=4.4?[-1,1]:[1];
        for(let si=0;si<sideSigns.length;si++){
          const s=sideSigns[si];
          const along=s*Math.min(width*.40,2.15);
          const tx=x+nz*along+nx*2.25, tz=z-nx*along+nz*2.25;
          if(!world.buildingAt(tx,tz)&&!nearStreet(tx,tz,1.35)&&!tables.some(([ox,,oz])=>Math.hypot(ox-tx,oz-tz)<2.4)){
            const ty=world.ground(tx,tz)+.29;
            if(Math.abs(ty-sidewalkY)<.55){
              tables.push([tx,ty,tz,yaw+(si*.35)]);
              bistroTables.push({x:tx,y:ty,z:tz,yaw:yaw+(si*.35),kind,shop});
              // One striped patio umbrella on one side keeps the storefront signboard crisp and unobstructed
              if(si===0&&(kind==='cafe'||kind==='pub'||kind==='ice_cream')){
                umbrellas.push([tx,ty,tz,yaw,shop.storefront.background]);
              }
            }
          }
        }
        // A-frame chalkboard near door (offset right/left of doorway)
        const ax=x-nz*(width*.24)+nx*1.32, az=z+nx*(width*.24)+nz*1.32;
        if(!world.buildingAt(ax,az)&&!nearStreet(ax,az,.95)&&!tables.some(([ox,,oz])=>Math.hypot(ox-ax,oz-az)<1.35)){
          const ay=world.ground(ax,az)+.29;
          if(Math.abs(ay-sidewalkY)<.45)chalkboards.push([ax,ay,az,yaw+.22]);
        }
      }
      exteriorArrival(world,shop,front.door?.x??x,front.door?.z??z,nx,nz);
      face.userData.shop=shop;
      signs.push(face);
      if(shop.name==='Red Wok'||shop.name==='Poke Hibachi'){
        const blades=brandedBlade(scene,shop,front);
        for(const p of blades)p.userData.shop=shop;
        signs.push(...blades);
      }
    }else{
      // A narrow blade remains visible when adjacent tenants share the same building face.
      const wall=findFront(world,shop,segments,[]);
      if(wall){
        if((wall.building&&(standaloneRestaurantIds.has(wall.building.id)||modeledBuildingIds.has(wall.building.id)||chaunceyPodiumIds.has(wall.building.id)))||cornerModeledShopNames.has(shop.name)){
          if(!shop.arrival)exteriorArrival(world,shop,wall.x,wall.z,wall.nx,wall.nz,true);
          bespokeFronts.push({x:wall.x,z:wall.z,nx:wall.nx,nz:wall.nz,y:wall.y,width:wall.width,yaw:Math.atan2(wall.nx,wall.nz),kind:archetype(shop),shop});
        }else{
          const blades=brandedBlade(scene,shop,wall);
          for(const p of blades)p.userData.shop=shop;
          signs.push(...blades);
          exteriorArrival(world,shop,wall.x,wall.z,wall.nx,wall.nz,true);
        }
      }else if(!cornerModeledShopNames.has(shop.name)&&!shop.arrival){
        const offsets=[0,3,6,10,15,22,32];
        const point=offsets.flatMap(radius=>Array.from({length:12},(_,i)=>{
          const a=i*Math.PI/6;
          return [shop.x+Math.cos(a)*radius,shop.z+Math.sin(a)*radius];
        })).find(([x,z])=>!world.buildingAt(x,z));
        if(point)directory(scene,world,{title:'STREET DIRECTORY',point,normal:[0,1]},[shop]);
      }
    }
  }

  // Bucket 3D storefront kits by spatial district cell (220m) so distant neighborhoods cost ZERO GPU triangles/draw calls!
  const pose=new T.Object3D(), tint=new T.Color();
  const cellSize=220;
  const cells=new Map();
  function bucket(x,z){
    const cx=Math.floor(x/cellSize), cz=Math.floor(z/cellSize), key=cx+','+cz;
    let b=cells.get(key);
    if(!b){
      b={x:(cx+.5)*cellSize,z:(cz+.5)*cellSize,frames:[],awnings:[],lamps:[],tables:[],umbrellas:[],chalkboards:[],archGroup:new T.Group(),patioGroup:new T.Group()};
      b.archGroup.name='Storefront architecture '+key;
      b.patioGroup.name='Sidewalk patios '+key;
      cells.set(key,b);
    }
    return b;
  }
  for(const item of frames)bucket(item[0],item[2]).frames.push(item);
  for(const item of awnings)bucket(item[0],item[2]).awnings.push(item);
  for(const item of lamps)bucket(item[0],item[2]).lamps.push(item);
  for(const item of tables)bucket(item[0],item[2]).tables.push(item);
  for(const item of umbrellas)bucket(item[0],item[2]).umbrellas.push(item);
  for(const item of chalkboards)bucket(item[0],item[2]).chalkboards.push(item);

  const frameGeo=frames.length?buildFrameProto():null;
  const frameMat=frames.length?new T.MeshLambertMaterial({color:'#ffffff'}):null;
  const awningGeo=awnings.length?buildAwningProto():null;
  const stripeTex=(awnings.length||umbrellas.length)?awningStripeTexture():null;
  const awningMat=awnings.length?new T.MeshLambertMaterial({color:'#ffffff',map:stripeTex}):null;
  const lampProto=lamps.length?buildGooseneckProto():null;
  const lampMetalMat=lamps.length?new T.MeshLambertMaterial({color:'#232528'}):null;
  const lampBulbMat=lamps.length?new T.MeshBasicMaterial({color:'#d8cbb4'}):null;
  const tableGeo=tables.length?buildBistroTableProto():null;
  const tableMat=tables.length?new T.MeshLambertMaterial({color:'#3b322b'}):null;
  const umbGeo=umbrellas.length?buildUmbrellaProto():null;
  const umbMat=umbrellas.length?new T.MeshLambertMaterial({color:'#ffffff',map:stripeTex,side:T.DoubleSide}):null;
  const boardGeo=chalkboards.length?buildChalkboardProto():null;
  const boardMat=chalkboards.length?new T.MeshLambertMaterial({map:chalkboardTexture()}):null;

  const districtCells=[];
  for(const b of cells.values()){
    // Re-center cell culling anchor to actual centroid of its storefronts for tight culling accuracy
    const allPts=[...b.frames,...b.awnings,...b.tables];
    if(allPts.length){
      b.x=allPts.reduce((s,p)=>s+p[0],0)/allPts.length;
      b.z=allPts.reduce((s,p)=>s+p[2],0)/allPts.length;
    }
    if(b.frames.length){
      const m=new T.InstancedMesh(frameGeo,frameMat,b.frames.length);
      for(let i=0;i<b.frames.length;i++){
        const [fx,fy,fz,yaw,w,col]=b.frames[i];
        pose.position.set(fx,fy,fz);pose.rotation.set(0,yaw,0);pose.scale.set(w,1,1);pose.updateMatrix();
        m.setMatrixAt(i,pose.matrix);m.setColorAt(i,tint.set(col));
      }
      m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();
      b.archGroup.add(m);
    }
    if(b.awnings.length){
      const m=new T.InstancedMesh(awningGeo,awningMat,b.awnings.length);
      for(let i=0;i<b.awnings.length;i++){
        const [cx,cy,cz,yaw,w,bg]=b.awnings[i];
        pose.position.set(cx,cy,cz);pose.rotation.set(0,yaw,0);pose.scale.set(w,1,1);pose.updateMatrix();
        m.setMatrixAt(i,pose.matrix);m.setColorAt(i,tint.set(bg).lerp(new T.Color('#ffffff'),.14));
      }
      m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();
      b.archGroup.add(m);
    }
    if(b.lamps.length){
      const lm=new T.InstancedMesh(lampProto.metal,lampMetalMat,b.lamps.length);
      const lb=new T.InstancedMesh(lampProto.bulb,lampBulbMat,b.lamps.length);
      for(let i=0;i<b.lamps.length;i++){
        const [lx,ly,lz,yaw]=b.lamps[i];
        pose.position.set(lx,ly,lz);pose.rotation.set(0,yaw,0);pose.scale.set(1,1,1);pose.updateMatrix();
        lm.setMatrixAt(i,pose.matrix);lb.setMatrixAt(i,pose.matrix);
      }
      lm.matrixAutoUpdate=false;lm.updateMatrix();lb.matrixAutoUpdate=false;lb.updateMatrix();
      b.archGroup.add(lm,lb);
    }
    if(b.tables.length){
      const tm=new T.InstancedMesh(tableGeo,tableMat,b.tables.length);
      for(let i=0;i<b.tables.length;i++){
        const [tx,ty,tz,yaw]=b.tables[i];
        pose.position.set(tx,ty,tz);pose.rotation.set(0,yaw,0);pose.scale.set(1,1,1);pose.updateMatrix();
        tm.setMatrixAt(i,pose.matrix);
      }
      tm.receiveShadow=true;tm.matrixAutoUpdate=false;tm.updateMatrix();
      b.patioGroup.add(tm);
    }
    if(b.umbrellas.length){
      const um=new T.InstancedMesh(umbGeo,umbMat,b.umbrellas.length);
      for(let i=0;i<b.umbrellas.length;i++){
        const [ux,uy,uz,yaw,bg]=b.umbrellas[i];
        pose.position.set(ux,uy,uz);pose.rotation.set(0,yaw,0);pose.scale.set(1,1,1);pose.updateMatrix();
        um.setMatrixAt(i,pose.matrix);um.setColorAt(i,tint.set(bg).lerp(new T.Color('#f6efe2'),.22));
      }
      um.castShadow=um.receiveShadow=true;um.matrixAutoUpdate=false;um.updateMatrix();
      b.patioGroup.add(um);
    }
    if(b.chalkboards.length){
      const bm=new T.InstancedMesh(boardGeo,boardMat,b.chalkboards.length);
      for(let i=0;i<b.chalkboards.length;i++){
        const [bx,by,bz,yaw]=b.chalkboards[i];
        pose.position.set(bx,by,bz);pose.rotation.set(0,yaw,0);pose.scale.set(1,1,1);pose.updateMatrix();
        bm.setMatrixAt(i,pose.matrix);
      }
      bm.receiveShadow=true;bm.matrixAutoUpdate=false;bm.updateMatrix();
      b.patioGroup.add(bm);
    }
    if(b.archGroup.children.length)scene.add(b.archGroup);
    if(b.patioGroup.children.length)scene.add(b.patioGroup);
    districtCells.push(b);
  }

  for(const entry of grouped){
    const dirMeshes=directory(scene,world,entry.group,entry.shops);
    if(dirMeshes)signs.push(...dirMeshes);
  }
  const patrons=buildStorePatrons(scene,world,{storefrontWindows,bistroTables,bespokeFronts,nearStreet});
  let lastEvening=-1;
  return (x,z,active,tier=1)=>{
    const evening=world.evening?.value??.5;
    const hour=world.evening?.clock?.value?.x??13;
    const dusk=Math.max(0,Math.min(1,(evening-.16)/.56));
    const duskBucket=Math.round(dusk*25);
    const tintChanged=Math.abs(evening-lastEvening)>.02;
    if(tintChanged){
      lastEvening=evening;
      if(lampBulbMat)lampBulbMat.color.setRGB(.78+dusk*.22,.74+dusk*.15,.64-dusk*.10);
    }
    const archRange=tier===0?145:tier===1?175:240;
    const patioRange=tier===0?105:tier===1?125:165;
    const signRange=tier===0?95:tier===1?115:155;
    for(const cell of districtCells){
      const dist=Math.hypot(cell.x-x,cell.z-z);
      cell.archGroup.visible=active&&dist<archRange;
      cell.patioGroup.visible=active&&dist<patioRange;
    }
    for(const sign of signs){
      const vis=active&&Math.hypot(sign.position.x-x,sign.position.z-z)<signRange;
      sign.visible=vis;
      if(vis&&sign.material){
        const shop=sign.userData?.shop;
        const open=shop?isStoreOpen(shop.hours||shop,hour):true;
        const key=(open?100:0)+duskBucket;
        if(sign.userData.lightKey!==key){
          sign.userData.lightKey=key;
          if('emissiveIntensity' in sign.material){
            if(open){
              sign.material.emissiveIntensity=.30+dusk*.92;
              sign.material.emissive.setRGB(1,.93-dusk*.04,.78-dusk*.08);
              if(sign.material.color)sign.material.color.setRGB(1,1,1);
            }else{
              // Closed storefront: dim commercial security night-light & readable fascia under street/gooseneck lamps
              sign.material.emissiveIntensity=.14+dusk*.24;
              sign.material.emissive.setRGB(.70,.75,.86);
              if(sign.material.color)sign.material.color.setRGB(.84-dusk*.12,.86-dusk*.10,.90-dusk*.08);
            }
          }else if(sign.material.color){
            sign.material.color.setRGB(.90+dusk*.14,.90+dusk*.08,.88-dusk*.04);
          }
        }
      }
    }
    patrons.update(x,z,active,tier,hour,evening);
  };
}
