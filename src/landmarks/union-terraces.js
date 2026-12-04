import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

const stone='#b5a899', trim='#c5b7a4', steel='#323638', glass='#566d74';
const seat='#575e64', fabric='#9ba1a1';
const brick=['#8f6758','#946958','#895f52','#956e5d'];
const greens=['#486846','#587848','#627a47'];
const flowers=['#aca34d','#994f74','#d1b675'];

// Exhibit A places both courtyards south of the Union, one either side of the main stairs.
const west={left:174.8,right:220.7,north:445.45,south:459.55};
const east={left:235.9,right:255.3,north:440.40,south:459.55};

export function buildUnionTerraces(scene,world,material){
  if(!world.buildings.some(building=>building.id===117146490))return;
  const builder=landmarkBuilder(scene,{x:0,y:0,z:0},material);
  const {box,add}=builder;
  const foot=(x,z)=>world.ground(x,z)+.325;
  const post=new T.CylinderGeometry(1,1,1,8);
  const leaf=new T.IcosahedronGeometry(1,0);

  function upright(x,z,y,radius,height,color){
    add(post.clone().scale(radius,height,radius).translate(x,y,z),color);
  }

  function paving({left,right,north,south}){
    const width=right-left,depth=south-north;
    const nx=Math.ceil(width/2),nz=Math.ceil(depth/1.6);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=left+width*i/nx,z=north+depth*j/nz;
      const nextX=left+width*(i+1)/nx,nextZ=north+depth*(j+1)/nz;
      surface(x,nextX,z,nextZ,.330,brick[(i*7+j*19)%brick.length],1);
    }
  }

  function surface(left,right,north,south,rise,color,finish){
    const points=[
      left,world.ground(left,north)+rise,north,
      left,world.ground(left,south)+rise,south,
      right,world.ground(right,south)+rise,south,
      left,world.ground(left,north)+rise,north,
      right,world.ground(right,south)+rise,south,
      right,world.ground(right,north)+rise,north,
    ];
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geometry.computeVertexNormals();
    add(geometry,color,finish);
  }

  function planter(x,z,w,d,accent=0){
    const y=foot(x,z), h=.55;
    box(w,h,d,x,y+h/2,z,'#665b51');
    box(w+.09,.08,d+.09,x,y+h-.03,z,stone,3);
    box(w-.13,.05,d-.13,x,y+h,z,'#49413a');
    for(let i=0;i<Math.max(6,w*5);i++){
      const rx=(((i*317+3)%83)/83-.5)*(w-.13),rz=(((i*227+13)%67)/67-.5)*(d-.10);
      const high=.15+((i*19)%21)*.010;
      add(leaf.clone().scale(.255,high,.255).translate(x+rx,y+h+high*.7,z+rz),greens[i%3]);
      if(i%2===0)add(leaf.clone().scale(.079,.064,.079).translate(x+rx,y+h+high*1.65,z+rz),flowers[accent]);
    }
  }

  function stoneBench(x,z,width,yaw=0){
    const y=foot(x,z), c=Math.cos(yaw),s=Math.sin(yaw);
    for(const offset of [-width*.32,width*.32]){
      box(.27,.44,.50,x+c*offset,y+.22,z-s*offset,stone,3,yaw);
    }
    box(width,.145,.68,x,y+.48,z,trim,3,yaw);
    box(width-.08,.028,.60,x,y+.393,z,'#9a8c7e',3,yaw);
  }

  function seatWall(x,z,w,d,height){
    const y=foot(x,z);
    box(w,height,d,x,y+height*.5,z,stone,3);
    box(w+.035,.075,d+.065,x,y+height,z,trim,3);
    if(w>=d)for(let dx=-w*.5+1.15;dx<w*.5;dx+=1.15){
      box(.018,.02,d+.072,x+dx,y+height+.037,z,'#91877e');
    }
  }

  function door(x,z,w){
    const y=foot(x,z);
    box(w+.54,2.95,.18,x,y+1.48,z,trim,3);
    box(w,2.55,.08,x,y+1.28,z+.117,glass);
    box(w+.12,.11,.12,x,y+2.60,z+.158,stone,3);
    for(let i=0;i<=6;i++)box(.067,2.55,.125,x+(i/6-.5)*w,y+1.28,z+.164,trim);
    for(const level of [.76,1.30,1.85,2.18])box(w,.057,.12,x,y+level,z+.162,trim);
    for(const offset of [-.16,.16])box(.033,.22,.045,x+offset,y+1.04,z+.231,steel);
  }

  function lantern(x,z){
    const y=foot(x,z);
    box(.12,.09,.38,x,y+3.04,z+.16,steel);
    box(.22,.31,.21,x,y+2.81,z+.31,'#dcc8a0');
    for(const dx of [-.12,.12])for(const dz of [-.11,.11])box(.025,.34,.025,x+dx,y+2.81,z+.31+dz,steel);
    const hood=new T.CylinderGeometry(.085,.20,.11,4).rotateY(Math.PI/4);
    add(hood.translate(x,y+3.01,z+.31),steel);
    box(.26,.047,.25,x,y+2.635,z+.31,steel);
  }

  function chair(x,z,yaw){
    const y=foot(x,z),c=Math.cos(yaw),s=Math.sin(yaw);
    const piece=(w,h,d,u,v,t,color)=>box(w,h,d,x+u*c+t*s,y+v,z-u*s+t*c,color,0,yaw);
    piece(.44,.067,.45,0,.46,0,seat);
    for(const u of [-.17,.17])for(const v of [-.16,.16])piece(.033,.46,.033,u,.23,v,steel);
    for(const u of [-.193,.193])piece(.036,.48,.035,u,.64,-.198,steel);
    for(const level of [.62,.735,.85])piece(.42,.055,.04,0,level,-.205,seat);
  }

  function diningSet(x,z){
    const y=foot(x,z);
    upright(x,z,y+.77,.56,.064,seat);
    upright(x,z,y+.38,.043,.76,steel);
    upright(x,z,y+.039,.23,.08,steel);
    for(const [dx,dz,angle] of [[0,-.79,0],[.79,0,-Math.PI/2],[0,.79,Math.PI],[-.79,0,Math.PI/2]]){
      chair(x+dx,z+dz,angle);
    }
  }

  function umbrella(x,z,width){
    const y=foot(x,z);
    upright(x,z,y+.04,.24,.079,steel);
    upright(x,z,y+1.48,.052,2.95,steel);
    const top=new T.CylinderGeometry(.08,width*.5,.35,8).translate(x,y+2.83,z);
    add(top,'#858f98');
    upright(x,z,y+3.045,.073,.075,steel);
  }

  function sofa(x,z,width,yaw){
    const y=foot(x,z),c=Math.cos(yaw),s=Math.sin(yaw);
    const piece=(w,h,d,u,v,t,color)=>box(w,h,d,x+u*c+t*s,y+v,z-u*s+t*c,color,0,yaw);
    piece(width,.15,.82,0,.26,0,steel);
    piece(width-.16,.16,.69,0,.43,.03,seat);
    piece(width-.09,.43,.15,0,.67,-.35,fabric);
    for(const end of [-1,1]){
      piece(.11,.34,.80,end*(width*.5-.07),.50,0,steel);
      piece(.052,.23,.46,end*(width*.5-.15),.12,0,steel);
    }
  }

  function fireTable(x,z,width){
    const y=foot(x,z);
    box(width,.48,.88,x,y+.24,z,stone,3);
    box(width-.25,.034,.62,x,y+.49,z,'#333333');
    for(let i=0;i<24;i++){
      const dx=(((i*43)%29)/29-.5)*(width-.32),dz=(((i*23)%17)/17-.5)*.47;
      add(leaf.clone().scale(.064,.035,.062).translate(x+dx,y+.518,z+dz),i%4?'#68635d':'#8c8881');
    }
  }

  function pergola(){
    const left=182.9,right=204.65,north=449.35,south=453.8;
    const y=foot((left+right)/2,(north+south)/2);
    for(const x of [left,190.2,197.38,right])for(const z of [north,south]){
      box(.20,3.05,.20,x,y+1.525,z,steel);
      box(.27,.12,.27,x,y+.05,z,'#4c4e48');
    }
    for(const z of [north,south])box(right-left+.65,.235,.24,(left+right)/2,y+3.135,z,steel);
    for(let x=left-.28;x<right+.32;x+=.54)box(.105,.13,south-north+.72,x,y+3.255,(north+south)/2,steel);
    for(const z of [north,south])for(const x of [186.6,193.8,201.05])box(.72,.054,.12,x,y+2.994,z,'#dcd3ac');
    for(const [x,z] of [[left,south],[197.38,south],[right,north]]){
      for(let i=0;i<12;i++){
        add(leaf.clone().scale(.23,.35,.245).translate(x+Math.sin(i*1.7)*.16,y+.43+i*.235,z+.11),greens[i%3]);
      }
    }
  }

  paving(west);
  paving(east);
  surface(174.8,220.7,457.85,458.90,.352,trim,3);
  surface(235.9,255.3,457.33,458.88,.352,trim,3);
  surface(219.82,220.78,446.1,459.55,.350,trim,3);
  surface(175.45,177.20,445.5,457.85,.350,trim,3);
  for(const x of [181.9,187.2,194.5,204.0,213.1])door(x,445.25,3.25);
  for(const x of [237.7,242.4,247.5,252.0])door(x,440.31,3.3);
  for(const x of [179.3,185.4,199.4,209.0,217.0])lantern(x,445.30);
  for(const x of [235.9,240.4,244.8,250.0,254.25])lantern(x,440.37);

  pergola();
  for(const x of [185.85,190,194.2,198.3,202.25])diningSet(x,451.45);
  for(const x of [208.1,215.1])umbrella(x,448.0,3.35);
  sofa(210.4,449.27,4.05,0);
  sofa(210.4,452.60,3.38,Math.PI);
  fireTable(210.35,450.86,3.67);
  planter(206.45,447.47,.91,.79,1);
  planter(215.36,453.5,1.66,.91,1);
  planter(178.46,449.52,1.76,1.03,0);

  for(const [center,width] of [[180.65,8.0],[192.4,9.9],[204.7,8.9],[215.55,3.05]]){
    seatWall(center,455.95,width,.63,.40);
    seatWall(center,457.03,width,.70,.60);
  }
  for(const [x,z,width] of [[191.7,455.0,1.7],[202.3,455.0,1.8],[213.7,455.0,1.8]]){
    planter(x,z,width,.79,0);
  }

  seatWall(234.97,452.20,1.07,12.70,.46);
  seatWall(256.03,450.31,.72,14.95,.48);
  seatWall(244.6,458.8,4.0,.65,.42);
  seatWall(249.85,458.8,2.1,.65,.42);
  stoneBench(253.5,456.45,2.1,Math.PI/2);
  stoneBench(250.56,461.27,2.30);
  stoneBench(207.25,461.39,2.15);
  stoneBench(193.65,461.39,2.15);
  for(const [x,z,w,d,c] of [[236.0,457.2,1.65,1.0,2],[255.05,455.62,.88,2.35,0],[251.90,444.42,1.12,1.07,1],[238.47,445.40,1.0,.85,1]]){
    planter(x,z,w,d,c);
  }
  const stageX=252.73,stageZ=442.56,stageY=foot(stageX,stageZ);
  box(4.44,.32,3.05,stageX,stageY+.16,stageZ,stone,3);
  box(4.44,.045,3.05,stageX,stageY+.32,stageZ,'#777775',4);
  box(4.25,.16,.30,stageX,stageY+.08,stageZ+1.70,trim,3);
  diningSet(242.58,448.0);
  diningSet(250.45,450.25);
  diningSet(241.0,454.32);
  umbrella(242.72,448.21,2.95);
  umbrella(250.47,450.25,2.95);
  sofa(247.24,453.55,2.5,0);
  sofa(248.07,456.14,2.01,Math.PI);
  fireTable(247.79,454.88,2.18);

  post.dispose();leaf.dispose();
  builder.finish('Purdue Memorial Union State Street terraces');
}
