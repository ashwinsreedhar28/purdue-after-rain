import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';
import { person } from '../people.js';

const x=108.8,z=530,ground=-35;
const wood='#764a30',trim='#442a20',brass='#b18b55',cream='#ded3be',felt='#2c7961',steel='#3a4147';
const plankColors=['#764f3c','#7b533e','#8b5e46','#805640','#895b43'];
const levelLabels={main:'First Floor',upper:'Second Floor',basement:'Basement'};
const floorOpenings={main:[2.12,3.92,1.84,4.44],upper:[-.90,.90,.58,3.19]};
const basement={right:-10.49,brickRight:-5.65,wingJoint:-.74,wingLeft:13.64,roomsFront:-5.18,
  hallFront:-8.14,wingFront:-13.95,back:9.20};
const basementFootprint=[
  [basement.right,basement.wingJoint,basement.hallFront,basement.back],
  [basement.wingJoint,basement.wingLeft,basement.wingFront,basement.roomsFront],
  [basement.brickRight,basement.wingJoint,basement.wingFront,basement.hallFront],
];
const splitAt=(start,end,center,halfWidth)=>[[start,center-halfWidth],[center+halfWidth,end]];
const absolute=([u,v])=>[x+u,z+v];

function crest(ctx){
  ctx.fillStyle='#eee5cf';ctx.fillRect(0,0,256,256);
  ctx.strokeStyle='#664531';ctx.lineWidth=7;ctx.strokeRect(6,6,244,244);
  ctx.fillStyle='#263b72';ctx.strokeStyle='#b99852';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(62,42);ctx.lineTo(194,42);ctx.lineTo(194,111);
  ctx.quadraticCurveTo(194,157,128,180);ctx.quadraticCurveTo(62,157,62,111);ctx.closePath();
  ctx.fill();ctx.stroke();
  ctx.save();ctx.clip();ctx.translate(122,109);ctx.rotate(Math.PI/4);
  ctx.fillStyle='#d3b770';ctx.fillRect(-78,-12,156,24);ctx.restore();
  ctx.fillStyle='#f3e7c3';ctx.font='22px Georgia';ctx.textAlign='center';
  for(const [u,v] of [[129,70],[160,70],[176,101]])ctx.fillText('★',u,v);
  ctx.fillStyle='#3b3240';ctx.font='bold 27px Georgia';ctx.fillText('Φ Δ Θ',128,220);
}

function portraits(ctx){
  ctx.fillStyle='#4a382c';ctx.fillRect(0,0,256,256);
  ctx.fillStyle='#e0cba1';ctx.fillRect(7,7,242,242);
  ctx.fillStyle='#3e2f29';ctx.font='bold 15px Georgia';ctx.textAlign='center';
  ctx.fillText('INDIANA THETA',128,29);
  for(let row=0;row<4;row++)for(let column=0;column<8;column++){
    const u=19+column*28,v=43+row*46;
    ctx.fillStyle='#7d7368';ctx.fillRect(u,v,20,32);
    ctx.fillStyle='#383b44';ctx.fillRect(u+2,v+17,16,15);
    ctx.fillStyle=['#cc9a77','#916747','#d3aa89'][(column+row*2)%3];
    ctx.beginPath();ctx.ellipse(u+10,v+13,5,8,0,0,Math.PI*2);ctx.fill();
  }
}

function astronaut(ctx){
  ctx.fillStyle='#544531';ctx.fillRect(0,0,256,256);
  ctx.strokeStyle='#ccaa73';ctx.lineWidth=4;ctx.strokeRect(11,11,234,234);
  for(let i=0;i<9;i++){
    ctx.fillStyle=i%2===0?'#bb9870':'#e2caa5';
    ctx.fillRect(30,62+i*8,92,8);
  }
  ctx.fillStyle='#877760';ctx.fillRect(30,62,41,38);
  ctx.fillStyle='#d4b996';ctx.beginPath();ctx.arc(169,84,23,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#534637';ctx.fillRect(160,76,32,11);
  ctx.fillStyle='#c5a681';ctx.fillRect(145,108,48,60);ctx.fillRect(149,166,15,39);ctx.fillRect(175,166,15,39);
  ctx.fillStyle='#f4dcb4';ctx.font='14px Georgia';ctx.textAlign='center';ctx.fillText('NEIL A. ARMSTRONG',128,228);
}

function brickArt(columns){
  return ctx=>{
    const rows=13,width=256/columns,height=256/rows;
    const tones=['#804137','#8c493c','#704034','#985441','#86483a','#744238'];
    ctx.fillStyle='#5c4840';ctx.fillRect(0,0,256,256);
    for(let row=0;row<rows;row++)for(let column=-1;column<columns;column++){
      const u=(column+(row%2)*.5)*width,v=row*height;
      ctx.fillStyle=tones[(column+1+row*7)%tones.length];
      ctx.fillRect(u+.8,v+1,width-1.6,height-2);
      ctx.fillStyle='#ffffff11';ctx.fillRect(u+1,v+1.3,width-2,1.2);
    }
  };
}

function finishArt(model,panels){
  if(!panels.length)return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=256*Math.ceil(panels.length/4);
  const ctx=canvas.getContext('2d'),rows=canvas.height/256;
  const geometries=panels.map(({u,y,v,w,h,angle,draw,flat},index)=>{
    const column=index%4,row=Math.floor(index/4);
    ctx.save();ctx.translate(column*256,row*256);draw(ctx);ctx.restore();
    const geometry=new T.PlaneGeometry(w,h);
    const uv=geometry.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+column)/4,(uv.getY(i)+rows-1-row)/rows);
    if(flat)geometry.rotateX(-Math.PI/2);
    return geometry.rotateY(angle).translate(u,y,v);
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  model.add(new T.Mesh(mergeGeometries(geometries),new T.MeshBasicMaterial({map})));
  for(const geometry of geometries)geometry.dispose();
}

const residentNames=['Owen','Miles','Caleb','Nathan','Drew'];
const sitterBack=-10.21;
const sitterStart=.39;
const sitterPositions=residentNames.map((name,index)=>({name,u:sitterBack+.46,v:sitterStart+index*.92}));

function wallSitters(builder,solids){
  const outfits=[
    ['#323b4d','#29303e','#a77555'],
    ['#343439','#303035','#bd8f71'],
    ['#263748','#23313e','#79523c'],
    ['#38424c','#303942','#95664c'],
    ['#43434b','#373744','#cc9b7c'],
  ];
  function segment(start,end,radius,color){
    const a=new T.Vector3(...start),b=new T.Vector3(...end);
    const direction=b.clone().sub(a);
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize());
    const leg=new T.CapsuleGeometry(radius,Math.max(.05,direction.length()-radius),3,8);
    builder.add(leg.applyQuaternion(rotation).translate(...a.lerp(b,.5).toArray()),color);
  }
  function lapel(points,px,py,pz,color){
    const outline=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    builder.add(new T.ShapeGeometry(outline).rotateY(Math.PI).translate(px,py,pz),color);
  }
  const wall=0,azure='#007fff';
  for(const [i,[shirt,pants,skin]] of outfits.entries()){
    const px=i*.92,hip=.49+(i%3)*.018;
    builder.add(new T.CapsuleGeometry(.18,.30,3,8).translate(px,hip+.29,wall),shirt);
    const front=wall-.171;
    lapel([[-.105,.466],[.105,.466],[.056,.231],[0,.156],[-.056,.231]],px,hip,front,'#e7e2da');
    for(const side of [-1,1]){
      const profile=[[.11,.472],[.145,.385],[.089,.352],[.122,.313],[.024,.153]];
      lapel(profile.map(([x,y])=>[side*x,y]),px,hip,front-.022,shirt);
    }
    lapel([[-.036,.435],[0,.463],[.036,.435],[.017,.401],[-.017,.401]],px,hip,front-.024,azure);
    lapel([[-.019,.405],[.019,.405],[.030,.227],[0,.196],[-.030,.227]],px,hip,front-.024,azure);
    builder.box(.025,.025,.015,px,hip+.115,front-.006,'#202126');

    builder.add(new T.IcosahedronGeometry(.136,2).translate(px,hip+.72,wall-.025),skin);
    builder.add(new T.SphereGeometry(.137,9,6).scale(1,.41,1).translate(px,hip+.809,wall-.012),
      i===1?'#795739':'#30272b');
    for(const side of [-1,1]){
      const kneeX=px+side*.122;
      const kneeZ=wall-.44, ankleZ=kneeZ-.025;
      segment([kneeX,hip,wall],[kneeX,hip-.012,kneeZ],.080,pants);
      segment([kneeX,hip-.012,kneeZ],[kneeX,.108,ankleZ],.065,pants);
      builder.box(.142,.104,.255,kneeX,.052,ankleZ-.06,'#2e2c2c');
      segment([px+side*.198,hip+.45,wall],[px+side*.218,hip+.225,wall-.10],.057,shirt);
      segment([px+side*.218,hip+.225,wall-.10],[kneeX,hip+.095,kneeZ+.09],.049,skin);
    }
    solids.push([px-.25,px+.25,wall-.60,wall+.20]);
  }
}

function buildLevel(scene,finish,id,base){
  const {box,add,finish:complete}=landmarkBuilder(scene,{x,y:base,z},finish);
  const solids=[],art=[],glass=[],studying=[];
  const solid=(w,h,d,u,y,v,color)=>{
    box(w,h,d,u,y,v,color);
    solids.push([u-w/2,u+w/2,v-d/2,v+d/2]);
  };
  const panel=(w,h,u,y,v,draw,angle=Math.PI,flat=false)=>art.push({u,y,v,w,h,angle,draw,flat});
  function wall(w,d,u,v,paint=cream,paneling=true){
    solid(w,3.38,d,u,1.69,v,paint);
    if(!paneling)return;
    box(w+.035,.17,d+.055,u,.085,v,trim);
    box(w+.045,.12,d+.06,u,3.29,v,trim);
  }
  function partition(u,front,back,doorways,paint=cream){
    let start=front;
    for(const [center,half] of doorways){
      wall(.18,center-half-start,u,(start+center-half)/2,paint);
      box(.20,.88,half*2,u,2.94,center,paint);
      box(.26,.11,half*2+.12,u,2.47,center,trim);
      for(const side of [-1,1])box(.26,2.50,.09,u,1.25,center+side*half,trim);
      start=center+half;
    }
    wall(.18,back-start,u,(start+back)/2,paint);
  }
  function seat(u,v,angle=0,color='#4d3028'){
    box(.49,.10,.47,u,.47,v,color,0,angle);
    const sin=Math.sin(angle),cos=Math.cos(angle);
    box(.49,.51,.075,u-sin*.22,.73,v-cos*.22,color,0,angle);
    for(const dx of [-.17,.17])for(const dz of [-.17,.17]){
      box(.065,.45,.065,u+dx*cos+dz*sin,.225,v-dx*sin+dz*cos,trim);
    }
  }
  function light(u,v,intensity=22,height=3.29,reach=12){
    box(.76,.075,.39,u,height,v,'#f6dba5');
    const bulb=new T.PointLight('#ffe5c2',intensity,reach,2);
    bulb.position.set(u,height-.30,v);
    return bulb;
  }
  function door(u,v,facing){
    const angle=facing==='right'?Math.PI/2:0;
    function piece(w,h,d,du,y,dv,color){
      box(w,h,d,u+Math.cos(angle)*du+Math.sin(angle)*dv,y,v-Math.sin(angle)*du+Math.cos(angle)*dv,color,0,angle);
    }
    piece(1.55,2.48,.22,0,1.24,0,trim);
    piece(1.34,2.33,.07,0,1.16,.14,wood);
    for(const y of [.54,1.64])piece(1.05,.84,.025,0,y,.19,'#593723');
    piece(.11,.09,.07,.45,1.09,.24,brass);
  }
  function window(u,v){
    box(.11,1.83,1.74,u,2.02,v,trim);
    box(.12,1.64,1.58,u+Math.sign(-u)*.045,2.02,v,'#c7d8df');
    box(.13,.065,1.61,u+Math.sign(-u)*.081,2.01,v,'#f8ebd6');
    box(.13,1.66,.065,u+Math.sign(-u)*.081,2.02,v,'#f8ebd6');
    box(.23,.11,1.83,u+Math.sign(-u)*.065,1.12,v,wood);
  }
  function steps(u,start,direction,tall=1.12){
    const width=1.64,count=7;
    for(let i=0;i<count;i++){
      const height=(i+1)*tall/count;
      box(width,.21,.38,u,height-.10,start+direction*i*.37,wood);
    }
    for(const side of [-1,1]){
      const railX=u+side*.86;
      for(const i of [0,3,6]){
        box(.10,.92,.10,railX,.46+(i+1)*tall/count,start+direction*i*.37,trim);
      }
      const a=new T.Vector3(railX,.95+tall/count,start);
      const b=new T.Vector3(railX,.95+tall,start+direction*2.22);
      const midpoint=a.clone().lerp(b,.5),axis=b.clone().sub(a);
      const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize());
      add(new T.BoxGeometry(.10,axis.length()+.04,.11).applyQuaternion(rotation).translate(...midpoint),trim);
    }
  }
  const lights=[];
  for(const {treads} of stairs[id])steps(...treads);
  const slab=(left,right,front,back)=>box(right-left,.22,back-front,(left+right)/2,-.11,(front+back)/2,
    id==='basement'?'#505052':'#76543f');
  const opening=floorOpenings[id];
  const wallPaint=id==='basement'?'#777170':cream;
  if(id==='basement'){
    for(const [left,right,front,back] of basementFootprint){
      slab(left,right,front,back);
      box(right-left,.20,back-front,(left+right)/2,3.48,(front+back)/2,'#4a4b50');
    }
    const {right,brickRight,wingJoint,wingLeft,roomsFront,hallFront,wingFront,back}=basement;
    function horizontal(left,right,v,color=wallPaint){
      wall(right-left,.21,(left+right)/2,v,color);
    }
    function vertical(u,front,back,color=wallPaint){
      wall(.21,back-front,u,(front+back)/2,color);
    }
    horizontal(right,wingJoint,back);
    vertical(right,hallFront,back);
    vertical(wingJoint,roomsFront,back);
    horizontal(right,brickRight,hallFront);
    vertical(brickRight,wingFront,hallFront,'#403a36');
    horizontal(brickRight,wingJoint,wingFront,'#403a36');
    horizontal(wingJoint,wingLeft,wingFront);
    horizontal(wingJoint,wingLeft,roomsFront);
    vertical(wingLeft,wingFront,roomsFront);
  }else{
    if(opening){
      const [left,right,front,back]=opening;
      slab(-10.50,left,-8.17,9.23);slab(right,10.50,-8.17,9.23);
      slab(left,right,-8.17,front);slab(left,right,back,9.23);
      box(right-left,.13,back-front,(left+right)/2,-1.08,(front+back)/2,'#4c372c');
      for(const u of [left,right])box(.13,1.21,back-front,u,-.58,(front+back)/2,'#664839');
      box(right-left,1.21,.13,(left+right)/2,-.58,front,'#664839');
    }else slab(-10.50,10.50,-8.17,9.23);
    box(21,.20,17.4,0,3.48,.53,'#d5c8b4');
    wall(21,.21,0,-8.14,wallPaint);wall(21,.21,0,9.20,wallPaint);
    wall(.21,17.4,-10.49,.53,wallPaint);wall(.21,17.4,10.49,.53,wallPaint);
  }

  if(id!=='basement'){
    for(let row=0;row<43;row++)for(let col=0;col<6;col++){
      const left=-10.46+col*3.49,right=left+3.48,v=-7.88+row*.398;
      const color=plankColors[(row*13+col*9)%plankColors.length];
      if(opening&&v+.195>opening[2]&&v-.195<opening[3]&&left<opening[1]&&right>opening[0]){
        for(const [a,b] of [[left,Math.min(right,opening[0])],[Math.max(left,opening[1]),right]]){
          if(a<b)box(b-a,.014,.39,(a+b)/2,.006,v,color);
        }
      }else box(3.48,.014,.39,(left+right)/2,.006,v,color);
    }
  }
  if(id==='main'){
    door(0,-7.90);
    box(2.28,.034,2.32,0,.025,-3.98,trim);
    panel(2.14,2.14,0,.045,-3.98,crest,Math.PI,true);
    panel(.77,.26,1.45,1.27,-4.12,ctx=>{
      ctx.fillStyle='#272631';ctx.fillRect(13,31,230,194);
      ctx.fillStyle='#f1e3c8';ctx.font='bold 49px system-ui';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('Elliot',128,131);
    });
    for(const v of [-4.10,-3.86]){
      box(.44,.19,.20,1.63,.108,v,'#302c38',0,.10);
      box(.21,.21,.21,1.49,.219,v,'#34303a',0,.27);
      box(.23,.094,.16,1.87,.053,v,'#242328');
    }
    wall(.20,3.10,3.6,-6.38);wall(.20,4.00,3.6,-.33);
    wall(6.85,.20,7.0,1.65);
    for(const v of [-5.08,-1.62,2.43])window(10.32,v);
    window(-10.32,-5.08);
    // The player faces +Z at the entrance, so the billiards room is on the -X side.
    const poolX=-6.12,poolZ=-1.15;
    solid(1.60,.28,2.84,poolX,.69,poolZ,'#633220');
    for(const dx of [-.63,.63])for(const dz of [-1.10,1.10]){
      add(new T.CylinderGeometry(.13,.105,.62,12).translate(poolX+dx,.31,poolZ+dz),'#6b3828');
      box(.30,.105,.31,poolX+dx,.07,poolZ+dz,trim);
    }
    box(1.53,.05,2.70,poolX,.855,poolZ,felt);
    for(const side of [-1,1]){
      box(.125,.10,2.87,poolX+side*.78,.91,poolZ,wood);
      box(1.60,.10,.125,poolX,.91,poolZ+side*1.39,wood);
      for(const dz of [-1.34,0,1.34]){
        add(new T.CylinderGeometry(.084,.084,.015,14).translate(poolX+side*.737,.925,poolZ+dz),'#2c201b');
      }
    }
    for(const [dx,dz,color] of [[.11,-.56,'#f1eee0'],[-.26,.37,'#963f47'],[.35,.17,'#dd9d37'],[.33,-.82,'#272833'],[-.19,.83,'#32688c']]){
      add(new T.SphereGeometry(.047,10,7).translate(poolX+dx,.925,poolZ+dz),color);
    }
    door(-10.22,-1.15,'right');
    box(.06,1.27,.21,-10.25,1.25,-2.45,wood);
    for(const v of [-2.59,-2.45,-2.31])box(.035,1.30,.035,-10.16,1.28,v,'#a98552',0,.03);

    // Use the existing wall behind the table, leaving the path to Armstrong open.
    panel(3.15,1.25,-10.36,2.08,sitterStart+1.84,portraits,Math.PI/2);
    const sitterSolids=[];
    wallSitters({
      box:(w,h,d,u,y,v,color)=>box(w,h,d,sitterBack-v,y,sitterStart+u,color,0,-Math.PI/2),
      add:(geometry,color)=>add(geometry.rotateY(-Math.PI/2).translate(sitterBack,0,sitterStart),color),
    },sitterSolids);
    for(const [left,right,front,far] of sitterSolids)solids.push([sitterBack-far,sitterBack-front,sitterStart+left,sitterStart+right]);

    const galleryZ=5.64,galleryLeft=-10.36,galleryRight=-3.35;
    const galleryEntry=-8.79,halfDoor=.77;
    for(const [left,right] of [[galleryLeft,galleryEntry-halfDoor],[galleryEntry+halfDoor,galleryRight]]){
      const center=(left+right)/2,span=right-left;
      solid(span,.13,.13,center,.07,galleryZ,trim);
      box(span,.14,.13,center,2.47,galleryZ,trim);
      box(span,.06,.095,center,1.09,galleryZ,'#926b47');
      const panes=span>2.75?[left,center,right]:[left,right];
      for(const u of panes)box(.067,2.38,.105,u,1.24,galleryZ,wood);
      for(let i=1;i<panes.length;i++){
        const a=panes[i-1],b=panes[i];
        glass.push(new T.PlaneGeometry(b-a-.065,2.28).translate((a+b)/2,1.25,galleryZ));
      }
    }
    wall(.14,3.54,galleryRight,7.40);
    box(1.56,.18,.13,galleryEntry,2.47,galleryZ,trim);
    box(5.31,.016,2.17,-6.89,.029,7.40,'#4e555e');
    solid(2.12,.24,.52,-6.31,.94,8.63,wood);
    for(const du of [-.99,.99])for(const dv of [-.23,.23])box(.064,1.45,.064,-6.31+du,.75,8.63+dv,wood);
    box(2.14,.06,.54,-6.31,1.46,8.63,wood);
    panel(1.81,.50,-6.31,1.19,8.352,astronaut);
    panel(1.25,1.25,-6.24,2.22,9.02,astronaut);
    panel(.83,.89,-8.93,2.02,9.02,portraits);
    const studyX=7.12,studyZ=-3.78;
    box(4.9,.021,5.54,studyX,.029,studyZ,'#7c4239');
    for(const side of [-1,1]){
      box(.05,.009,5.33,studyX+side*2.34,.045,studyZ,'#b7985f');
      box(4.63,.009,.05,studyX,.045,studyZ+side*2.65,'#b7985f');
    }
    solid(1.64,.12,3.42,studyX,.77,studyZ,'#774432');
    for(const dx of [-.67,.67])for(const dz of [-1.40,1.40])box(.15,.70,.15,studyX+dx,.35,studyZ+dz,trim);
    const tableSeats=[-1.30,-.43,.43,1.30];
    for(const dx of [-1.18,1.18])for(const dz of tableSeats)seat(studyX+dx,studyZ+dz,Math.sign(dx)*-Math.PI/2);
    seat(studyX,studyZ-2.11);
    seat(studyX,studyZ+2.11,Math.PI);
    const deskZ=.94;
    solid(2.20,.11,.70,studyX,.77,deskZ,'#65432f');
    for(const du of [-.99,.99])box(.11,.72,.59,studyX+du,.37,deskZ,trim);
    for(const du of [-.52,.52])seat(studyX+du,.19);
    const desktop=studyX-.52;
    box(.29,.04,.21,desktop,.85,1.10,steel);
    box(.067,.24,.06,desktop,.99,1.12,steel);
    box(.52,.34,.076,desktop,1.19,1.10,'#27313b');
    panel(.47,.29,desktop,1.19,1.057,ctx=>{
      ctx.fillStyle='#243745';ctx.fillRect(0,0,256,256);
      ctx.fillStyle='#b8d6dd';ctx.fillRect(13,20,230,17);
      ctx.fillStyle='#6ea1a5';
      for(let line=0;line<7;line++)ctx.fillRect(27,66+line*22,102+(line%3)*22,7);
    });
    box(.39,.026,.16,desktop,.84,.75,'#27313b');
    box(.075,.029,.11,desktop+.34,.84,.76,'#27313b');
    box(.18,.38,.35,studyX+.62,.251,.98,'#242b31');
    const studyPeople=[
      [studyX+1.18,studyZ-1.30,-Math.PI/2,'#685982','#9a674f',14],
      [studyX+1.18,studyZ+.43,-Math.PI/2,'#3d6369','#c88d69',18],
      [studyX-1.18,studyZ+1.30,Math.PI/2,'#8d5b44','#794f39',10],
      [desktop,.19,0,'#3c526c','#bd936d',6],
    ];
    for(const [u,v,angle,jacket,skin,style] of studyPeople){
      const worker=person(jacket,skin,style);
      worker.model.position.set(u,-.045,v);
      worker.model.rotation.y=angle;
      worker.model.name='Student studying';
      studying.push(worker);
      solids.push([u-.23,u+.23,v-.23,v+.23]);
    }
    for(const [dx,dz,color] of [[-.46,.66,'#395363'],[.42,-.80,'#aa9077'],[.40,1.16,'#b2a685']]){
      box(.33,.025,.46,studyX+dx,.85,studyZ+dz,color,0,.24);
    }
    for(const u of [5.22,8.89]){
      solid(1.48,2.41,.34,u,1.205,1.30,trim);
      for(const y of [.43,.97,1.53,2.10]){
        box(1.39,.062,.37,u,y,1.06,wood);
        for(let slot=0;slot<11;slot++)box(.085,.16+(slot%4)*.055,.21,u-.61+slot*.115,y+.15,1.08,['#8e5543','#4a5146','#415666','#ad9071'][slot%4]);
      }
    }
    wall(.15,3.25,1.17,2.19,'#d7c6aa',false);
    lights.push(light(0,-3.98,36),light(-6.12,-1,37),light(7,-3.85,38),light(-5.3,6.8,30),light(2.15,3.10,28),light(-7.63,7.27,18));
  }else if(id==='upper'){
    for(const u of [-10.32,10.32])for(const v of [-5.08,-1.62,2.43,6.33])window(u,v);
    const [stairLeft,stairRight,stairFront,stairBack]=floorOpenings.upper;
    const railLength=stairBack-stairFront,railCenter=(stairFront+stairBack)/2;
    for(const u of [stairLeft,stairRight]){
      box(.10,.09,railLength,u,.98,railCenter,wood);
      for(let i=0;i<=6;i++)box(.062,.96,.062,u,.48,stairFront+railLength*i/6,trim);
    }
    box(stairRight-stairLeft,.09,.10,0,.98,stairFront,wood);
    for(const u of [-.45,0,.45])box(.063,.96,.063,u,.48,stairFront,trim);
    const hallEdge=2.16,roomSplit=-2.72,roomEnd=2.60;
    const roomDoors=[[-5.55,.79],[-.12,.79]];
    for(const side of [-1,1]){
      partition(side*hallEdge,-8.04,roomEnd,roomDoors);
      const wing=(10.39+hallEdge)/2*side;
      for(const v of [roomSplit,roomEnd])wall(10.39-hallEdge,.19,wing,v);
    }
    box(2.34,.021,8.08,0,.021,-3.55,'#73504d');
    box(2.34,.021,4.60,0,.021,5.60,'#73504d');
    for(const [v,upholstery] of [[-5.49,['#587485','#76534c']],[-.11,['#687153','#77637e']]]){
      for(const [i,side] of [-1,1].entries()){
        const u=side*6.45,couchV=v+1.62,tvV=v-1.94,color=upholstery[i];
        box(4.52,.018,3.74,u,.022,v,'#a99273');
        solid(3.54,.36,.99,u,.24,couchV,color);
        box(3.52,.68,.23,u,.72,couchV+.39,color);
        for(const du of [-1.61,1.61]){
          box(.31,.41,1.00,u+du,.52,couchV,color);
          for(const dv of [-.36,.36])box(.11,.13,.12,u+du,.065,couchV+dv,trim);
        }
        for(const du of [-1.03,0,1.03]){
          box(.99,.14,.70,u+du,.48,couchV-.085,color);
          box(.97,.48,.15,u+du,.77,couchV+.235,color);
        }
        solid(2.36,.48,.55,u,.29,tvV,wood);
        for(const du of [-.78,0,.78])box(.69,.29,.045,u+du,.29,tvV+.28,'#654735');
        box(.37,.045,.27,u,.55,tvV,steel);
        box(.12,.28,.06,u,.69,tvV,steel);
        box(1.93,1.10,.092,u,1.36,tvV,'#282c32');
        box(1.83,1.00,.018,u,1.37,tvV+.05,'#39434b');
        box(.023,.014,.009,u+.84,.842,tvV+.051,'#85998c');
        const closetU=side*9.35,closetV=v+1.61;
        solid(1.19,2.18,.62,closetU,1.09,closetV,'#766048');
        for(const dx of [-.29,.29]){
          box(.48,2.02,.055,closetU+dx,1.11,closetV-.34,'#8b7155');
          box(.072,.13,.06,closetU+dx*.31,1.02,closetV-.38,brass);
        }
        lights.push(light(side*6.14,v,20,3.29,6.7));
      }
    }
    partition(5.66,roomEnd,6.25,[[4.19,.78]],'#b4b5ad');
    wall(4.74,.18,8.03,6.25,'#b4b5ad');
    box(4.49,.022,3.44,8.03,.022,4.42,'#707f7a');
    for(let i=0;i<6;i++){
      box(.021,.005,3.40,6.1+i*.74,.037,4.42,'#566a65');
      box(4.46,.005,.021,8.03,.037,2.92+i*.57,'#566a65');
    }
    solid(1.43,.82,.59,7.23,.41,5.86,wood);
    box(1.48,.085,.62,7.23,.845,5.86,'#e3e0d4');
    add(new T.CylinderGeometry(.20,.14,.047,14).scale(1,1,.69).translate(7.23,.895,5.84),'#adb9b7');
    box(1.21,.71,.04,7.23,1.54,6.035,'#a2bcc0');
    solid(.82,.45,.69,9.71,.25,3.33,'#e3ded0');
    box(.24,.42,.69,9.99,.65,3.33,'#e3ded0');
    add(new T.CylinderGeometry(.255,.245,.06,14).scale(1.13,1,1).translate(9.56,.493,3.33),'#f0eadc');
    box(1.48,.075,1.52,9.42,.048,5.20,'#acb4a8');
    solid(.09,1.94,1.55,8.68,.97,5.28,'#8fa8a4');
    lights.push(light(8.0,4.35,24,3.29,6),light(0,-4.8,23),light(0,5.7,33));
  }else{
    // From the stair landing, the diagram's left wing is in the positive X direction.
    const {right,brickRight,wingJoint,wingLeft,roomsFront:front,hallFront,wingFront,back}=basement;
    const gymDoor=6.02,doorHalf=.80;
    function doorFrameAcross(center,v,half,color=wallPaint){
      box(half*2,.89,.17,center,2.93,v,color);
      for(const side of [-1,1])box(.11,2.50,.24,center+side*half,1.25,v,trim);
    }
    for(const [a,b] of splitAt(right,brickRight,-7.36,.91))wall(b-a,.17,(a+b)/2,front);
    doorFrameAcross(-7.36,front,.91);

    const cafeteriaEntry=-6.55,boilerEntry=-3.09;
    for(const [a,b] of splitAt(wingFront,front,cafeteriaEntry,.95))wall(.18,b-a,wingJoint,(a+b)/2,'#9f8f80');
    box(.18,.89,1.90,wingJoint,2.93,cafeteriaEntry,'#9f8f80');
    for(const side of [-1,1])box(.24,2.50,.11,wingJoint,1.25,cafeteriaEntry+side*.95,trim);
    for(const [a,b] of splitAt(brickRight,wingJoint,boilerEntry,.78))wall(b-a,.18,(a+b)/2,hallFront,'#403a36');
    doorFrameAcross(boilerEntry,hallFront,.78,'#403a36');

    panel(back-front-.12,3.28,wingJoint-.111,1.65,(front+back)/2,brickArt(31),-Math.PI/2);
    for(const [a,b] of splitAt(front,back-.18,gymDoor,doorHalf)){
      const depth=b-a,v=(a+b)/2;
      wall(.18,depth,brickRight,v,'#7e5547');
      panel(depth,3.28,brickRight+.098,1.65,v,brickArt(Math.max(2,Math.ceil(depth*2.3))),Math.PI/2);
    }
    box(.18,.89,1.61,brickRight,2.93,gymDoor,'#754138');
    for(const side of [-1,1])box(.25,2.50,.10,brickRight,1.25,gymDoor+side*.81,trim);
    box(1.26,2.30,.078,brickRight-.64,1.15,gymDoor+.81,wood);
    box(.11,.075,.11,brickRight-1.14,1.08,gymDoor+.75,brass);

    const pokerDoor=-6.97,pokerDoorHalf=.96,divider=-.35;
    for(const [a,b] of splitAt(right,brickRight,pokerDoor,pokerDoorHalf))wall(b-a,.19,(a+b)/2,divider,'#6e6664');
    doorFrameAcross(pokerDoor,divider,pokerDoorHalf,'#6e6664');
    const hinge=pokerDoor+pokerDoorHalf;
    box(.087,2.30,1.34,hinge,1.15,divider+.67,wood);
    box(.13,.075,.09,hinge,1.08,divider+1.17,brass);
    solids.push([hinge-.043,hinge+.043,divider+.03,divider+1.33]);

    panel(4.89,3.28,-3.19,1.65,9.06,brickArt(12));
    box(4.70,.024,13.91,-3.19,.024,1.97,'#493532');
    for(let row=0;row<23;row++)box(4.68,.008,.019,-3.19,.040,-4.75+row*.62,'#302524');

    // The back of the brick room houses the raised DJ booth.
    solid(4.32,.26,1.66,-3.19,.13,8.12,'#322827');
    solid(2.46,.98,.61,-3.19,.75,7.83,'#29252b');
    box(2.53,.069,.68,-3.19,1.254,7.83,'#52414a');
    for(const du of [-.76,.76]){
      box(.53,.064,.46,-3.19+du,1.32,7.82,'#282830');
      add(new T.CylinderGeometry(.172,.172,.021,18).translate(-3.19+du,1.366,7.82),'#50515c');
      add(new T.CylinderGeometry(.063,.063,.026,12).translate(-3.19+du,1.375,7.82),'#ac6975');
    }
    for(let row=0;row<3;row++)for(let i=0;i<5;i++){
      box(.037,.022,.037,-3.45+i*.112,1.318,7.69+row*.104,['#d7a4aa','#97a4cd','#e9c48c'][row]);
    }
    for(const du of [-1.73,1.73]){
      solid(.43,1.04,.47,-3.19+du,.78,8.48,'#25252b');
      for(const y of [.54,1.01]){
        add(new T.CylinderGeometry(.14,.14,.017,14).rotateX(Math.PI/2).translate(-3.19+du,y,8.236),'#4f4c58');
      }
    }

    // The separate cafeteria wing uses the dining room's honey-toned paneling and long tables.
    const kitchenWall=9.99,kitchenDoor=-7.18;
    const cafeteriaDepth=front-wingFront,cafeteriaWidth=kitchenWall-wingJoint;
    const cafeteriaMiddle=(wingJoint+kitchenWall)/2,cafeteriaZ=(front+wingFront)/2;
    box(cafeteriaWidth-.23,.023,cafeteriaDepth-.21,cafeteriaMiddle,.018,cafeteriaZ,'#b3a18c');
    box(cafeteriaWidth-.12,.10,cafeteriaDepth-.11,cafeteriaMiddle,3.00,cafeteriaZ,'#cfc6b7');
    for(let u=wingJoint+.14;u<kitchenWall-.12;u+=.24){
      for(const v of [front-.131,wingFront+.131])box(.217,1.04,.052,u,.55,v,'#9e724c');
    }
    for(const v of [front-.14,wingFront+.14])box(cafeteriaWidth-.24,.083,.12,cafeteriaMiddle,1.095,v,'#7e5436');
    for(const u of [2.42,6.72])for(const v of [-7.74,-10.52]){
      solid(2.90,.10,1.09,u,.78,v,'#a5754d');
      for(const du of [-1.25,1.25])for(const dv of [-.36,.36])box(.085,.72,.085,u+du,.36,v+dv,trim);
      for(const du of [-1.05,-.35,.35,1.05])for(const side of [-1,1]){
        seat(u+du,v+side*.86,side>0?Math.PI:0,'#987149');
      }
    }
    const buffetU=7.33,buffetV=-13.20;
    solid(4.95,.90,.80,buffetU,.45,buffetV,'#755b4a');
    box(5.01,.075,.86,buffetU,.927,buffetV,steel);
    for(const [slot,food] of ['#b58852','#b16346','#637b4c','#d2b782'].entries()){
      const trayU=buffetU-1.40+slot*.83;
      box(.68,.052,.61,trayU,.988,buffetV,'#c4c6bb');
      box(.55,.034,.47,trayU,1.017,buffetV,'#373a3b');
      for(const du of [-.155,0,.155])for(const dv of [-.132,.035,.157]){
        box(.12,.057,.105,trayU+du,1.04,buffetV+dv,food,0,du+dv);
      }
    }
    for(let i=0;i<6;i++)add(new T.CylinderGeometry(.16,.16,.023,14).translate(buffetU+1.98,1+i*.024,buffetV),'#eee4d5');
    const guardV=buffetV-.24;
    for(const u of [4.98,7.34,9.53])box(.046,.51,.046,u,1.20,guardV,steel);
    box(4.61,.040,.055,7.25,1.445,guardV,steel);
    glass.push(new T.PlaneGeometry(4.56,.29).translate(7.25,1.287,guardV));

    partition(kitchenWall,wingFront,front,[[kitchenDoor,.82]],'#adada0');
    const kitchenWidth=wingLeft-kitchenWall,kitchenU=(wingLeft+kitchenWall)/2;
    box(kitchenWidth-.20,.024,cafeteriaDepth-.20,kitchenU,.016,cafeteriaZ,'#747e7c');
    for(let v=wingFront+.38;v<front-.17;v+=.49)box(kitchenWidth-.22,.005,.018,kitchenU,.030,v,'#a0a49a');
    for(let u=kitchenWall+.47;u<wingLeft-.19;u+=.49)box(.018,.005,cafeteriaDepth-.22,u,.030,cafeteriaZ,'#a0a49a');
    const counterU=13.00,rangeV=-11.81;
    for(const [a,b] of [[-12.73,rangeV-.47],[rangeV+.47,-7.98]]){
      solid(.92,.91,b-a,counterU,.455,(a+b)/2,'#747e81');
      box(.98,.086,b-a,counterU,.95,(a+b)/2,'#b0b8b7');
    }
    for(const v of [-10.83,-10.02,-9.21,-8.40]){
      box(.045,.67,.71,counterU-.48,.49,v,'#8e9697');
      box(.067,.047,.29,counterU-.53,.72,v,'#585f64');
    }
    for(const v of [-8.79,-9.38]){
      box(.63,.019,.49,counterU,1.002,v,'#485559');
      box(.52,.021,.40,counterU,1.012,v,'#758588');
    }
    box(.060,.38,.063,counterU+.27,1.17,-9.08,steel);
    box(.26,.063,.060,counterU+.16,1.34,-9.08,steel);
    solid(.91,.92,.93,counterU,.46,rangeV,'#565c61');
    box(.96,.085,.939,counterU,.95,rangeV,'#3b4245');
    for(const du of [-.218,.218])for(const dv of [-.22,.22]){
      add(new T.CylinderGeometry(.15,.15,.026,14).translate(counterU+du,1.01,rangeV+dv),'#171b20');
    }
    box(.038,.49,.70,12.53,.49,rangeV,'#292f37');
    box(.07,.060,.61,12.49,.76,rangeV,'#c0c5bf');
    box(.74,.24,1.18,13.16,2.38,rangeV,'#a3aaa8');
    box(.40,.75,.47,13.27,2.83,rangeV,'#868e8f');
    solid(.92,2.29,1.37,12.97,1.145,-6.31,'#9ca9ab');
    for(const y of [.87,1.79]){
      box(.045,.78,1.26,12.496,y,-6.31,'#aeb9ba');
      box(.077,.37,.053,12.43,y,-6.70,'#596669');
    }
    solid(1.30,.93,.72,11.00,.465,-13.16,'#a4a6a1');
    box(1.38,.08,.77,11.00,.965,-13.16,'#c0c5bc');
    box(.46,.042,.29,11.04,1.029,-13.11,'#946f48');
    lights.push(light(kitchenU,-7.94,27,3.21,6.4),light(kitchenU,-11.58,28,3.21,6.9),light(buffetU,-12.38,24,2.84,5.5));

    // The boiler room is entered opposite the red-brick opening, behind the hall.
    const boilerWidth=wingJoint-brickRight,boilerX=(wingJoint+brickRight)/2;
    box(boilerWidth-.18,.024,hallFront-wingFront-.2,boilerX,.018,(wingFront+hallFront)/2,'#353537');
    const cylinder=(radius,height,u,y,v,color)=>add(new T.CylinderGeometry(radius,radius,height,16).translate(u,y,v),color);
    const pipe=(start,end,radius,color)=>{
      const a=new T.Vector3(...start),b=new T.Vector3(...end),direction=b.clone().sub(a);
      const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.clone().normalize());
      add(new T.CylinderGeometry(radius,radius,direction.length(),12)
        .applyQuaternion(rotation).translate(...a.lerp(b,.5)),color);
    };
    const tankX=-4.23,tankZ=-12.06;
    cylinder(.72,1.90,tankX,1.12,tankZ,'#555651');
    add(new T.SphereGeometry(.72,16,8).scale(1,.24,1).translate(tankX,2.05,tankZ),'#555651');
    solids.push([tankX-.73,tankX+.73,tankZ-.73,tankZ+.73]);
    cylinder(.76,.09,tankX,.29,tankZ,'#272b2d');
    cylinder(.75,.05,tankX,1.78,tankZ,'#333839');
    solid(1.18,1.23,1.40,-1.80,.68,-11.85,'#45484a');
    box(1.20,.09,1.42,-1.80,1.34,-11.85,'#6d6860');
    box(.87,.45,.057,-1.80,.88,-11.116,'#292d33');
    for(const du of [-.22,0,.22])box(.054,.050,.043,-1.80+du,.89,-11.074,'#ad7953');
    for(const [i,y] of [2.74,2.43,2.14].entries()){
      const color=['#987f63','#596166','#855641'][i],u=-1.16-i*.22;
      pipe([u,y,-8.60],[u,y,-13.49],.071,color);
      pipe([u,y,-13.49],[-4.72,y,-13.49],.071,color);
      for(const v of [-9.24,-11.47,-13.14]){
        box(.17,.026,.12,u,y+.078,v,'#75685f');
        box(.05,3.37-y,.05,u,(3.37+y)/2,v,'#514b49');
      }
    }
    pipe([tankX,2.11,tankZ],[tankX,2.67,tankZ],.09,'#987f63');
    pipe([tankX,2.67,tankZ],[tankX,2.67,-13.49],.09,'#987f63');
    pipe([-1.80,1.34,-11.85],[-1.80,2.43,-11.85],.084,'#596166');
    pipe([-1.80,2.43,-11.85],[-1.38,2.43,-11.85],.084,'#596166');
    const boilerLamp=new T.PointLight('#ecaa71',7,5.0,2);
    boilerLamp.position.set(-2.20,2.39,-10.53);
    lights.push(boilerLamp);
    box(.24,.11,.14,-2.20,2.62,-10.53,'#bc8f5d');

    const pokerX=-8.42,pokerZ=-2.65;
    box(4.52,.018,4.36,-8.04,.025,pokerZ,'#61534c');
    add(new T.CylinderGeometry(1.15,1.15,.16,8).translate(pokerX,.752,pokerZ),'#56332a');
    add(new T.CylinderGeometry(.99,.99,.024,8).translate(pokerX,.843,pokerZ),'#355b47');
    add(new T.CylinderGeometry(.24,.36,.70,8).translate(pokerX,.35,pokerZ),trim);
    solids.push([pokerX-1.15,pokerX+1.15,pokerZ-1.15,pokerZ+1.15]);
    for(let index=0;index<6;index++){
      const angle=index*Math.PI/3,du=Math.sin(angle),dv=Math.cos(angle);
      seat(pokerX+du*1.54,pokerZ+dv*1.54,angle+Math.PI,'#604237');
      for(let stack=0;stack<3;stack++){
        add(new T.CylinderGeometry(.038,.038,.021*(stack+1),9).translate(pokerX+du*.7+stack*.082,.868,pokerZ+dv*.7),['#c8cfca','#90514f','#4b6577'][stack]);
      }
      box(.083,.006,.115,pokerX+du*.49,.863,pokerZ+dv*.49,'#eee6ce',0,angle+.24);
    }

    const rackX=-8.02,rackZ=3.32;
    box(4.54,.026,8.68,-8.04,.027,4.34,'#323235');
    for(let row=0;row<12;row++)box(4.51,.008,.012,-8.04,.045,.39+row*.70,'#4b4848');
    for(const du of [-.89,.89])for(const dv of [-1.04,1.04]){
      const u=rackX+du,v=rackZ+dv;
      box(.11,2.67,.115,u,1.335,v,steel);
      for(let hole=0;hole<14;hole++)box(.031,.035,.008,u,.48+hole*.139,v-.061,'#b0aa9e');
      box(.24,.08,.34,u,.06,v,steel);
      solids.push([u-.085,u+.085,v-.09,v+.09]);
    }
    for(const du of [-.89,.89])box(.085,.13,2.16,rackX+du,2.62,rackZ,steel);
    for(const dv of [-1.04,1.04])box(1.91,.12,.12,rackX,2.62,rackZ+dv,steel);
    add(new T.CylinderGeometry(.031,.031,2.65,11).rotateZ(Math.PI/2).translate(rackX,1.21,rackZ-1.03),'#a6a4a0');
    for(const side of [-1,1])for(const offset of [1.05,1.15]){
      add(new T.CylinderGeometry(.29,.29,.072,16).rotateZ(Math.PI/2).translate(rackX+side*offset,1.21,rackZ-1.03),'#292a30');
    }
    solid(.64,.16,1.74,rackX,.46,rackZ,'#26252b');
    box(.07,.39,1.48,rackX,.23,rackZ,steel);
    for(const y of [.41,.82]){
      box(.58,.09,3.23,-9.96,y,6.91,steel);
      for(let i=0;i<9;i++){
        const v=5.57+i*.334;
        add(new T.CylinderGeometry(.024,.024,.37,8).rotateZ(Math.PI/2).translate(-9.95,y+.12,v),'#77747a');
        for(const u of [-10.11,-9.79])add(new T.CylinderGeometry(.091+i*.002,.091+i*.002,.078,6).rotateZ(Math.PI/2).translate(u,y+.12,v),'#29292e');
      }
    }
    solid(.08,.92,3.25,-10.02,.46,6.91,steel);

    // The bathroom opens off the short hall beside the stairs.
    for(const [a,b] of splitAt(-8.04,front,-6.46,.61))wall(.15,b-a,-8.60,(a+b)/2,'#c4b599');
    box(.15,.92,1.22,-8.60,2.92,-6.46,'#c4b599');
    box(1.63,.019,2.72,-9.51,.015,-6.65,'#a7a0a1');
    solid(.58,.75,.42,-9.64,.39,-5.47,'#776356');
    box(.62,.105,.45,-9.64,.806,-5.47,'#e4dfd2');
    add(new T.CylinderGeometry(.14,.115,.055,16).scale(1,1,.68).translate(-9.64,.867,-5.47),'#b9bebc');
    box(.60,.63,.034,-9.64,1.51,-5.305,'#9eaeb0');
    box(.45,.43,.48,-9.78,.25,-7.45,'#e2e0da');
    box(.50,.39,.21,-9.78,.64,-7.70,'#e5dfd5');
    add(new T.CylinderGeometry(.224,.212,.07,16).scale(1,1,1.17).translate(-9.78,.482,-7.36),'#f4eadd');
    for(const u of [2.7,8.0])for(const v of [-7.55,-11.38])lights.push(light(u,v,32,2.87,8));
    lights.push(light(-3.15,.13,36),light(-3.15,7.10,31),light(-7.82,-2.57,33),
      light(-8.02,4.60,43),light(-4.37,-6.47,24,3.29,4.8));
  }
  const model=complete('Phi Delta Theta · '+levelLabels[id]);
  model.children[0].castShadow=model.children[0].receiveShadow=false;
  model.add(...lights,...studying.map(worker=>worker.model));
  if(glass.length){
    const material=new T.MeshStandardMaterial({color:'#a7c9d4',metalness:.10,roughness:.15,transparent:true,
      opacity:.23,depthWrite:false,side:T.DoubleSide});
    model.add(new T.Mesh(mergeGeometries(glass),material));
    for(const pane of glass)pane.dispose();
  }
  finishArt(model,art);
  let elliot;
  if(id==='main'){
    const torso=landmarkBuilder(model,{x:1.44,y:.27,z:-3.98},finish);
    torso.box(.39,.46,.23,0,.27,0,'#343b50');
    torso.box(.20,.31,.026,0,.30,.125,'#dfdbd2');
    torso.box(.047,.22,.038,0,.31,.148,'#007fff');
    torso.add(new T.IcosahedronGeometry(.147,2).translate(0,.655,.087),'#79523c');
    torso.add(new T.SphereGeometry(.148,9,6).scale(1,.37,.99).translate(0,.755,.074),'#30272b');
    torso.box(.057,.036,.063,0,.620,.219,'#754638');
    for(const side of [-1,1]){
      torso.box(.098,.32,.10,side*.24,.28,.11,'#343b50',0,side*.17);
      torso.box(.087,.24,.089,side*.205,.166,.184,'#343b50');
      torso.box(.095,.079,.13,side*.205,.092,.229,'#79523c');
    }
    elliot=torso.finish('Elliot');
    elliot.rotation.order='YXZ';
    elliot.rotation.y=-Math.PI/2;
  }
  function update(time){
    if(elliot)elliot.rotation.x=1.07+.45*Math.cos(time*2.1);
    for(const [index,worker] of studying.entries()){
      const phase=time+index*.82;
      worker.pose(0,false,false,1,0,phase);
      worker.gesture(-1.28+.07*Math.sin(phase*9),-1.22+.07*Math.cos(phase*11),.05,-.05);
    }
  }
  update(0);
  return {model,solids,update};
}

const stairs={
  main:[
    {point:[0,-.22],treads:[0,.22,1,1.12],title:'Go up to the second floor',target:'upper',arrival:[0,3.89],look:[0,7.8]},
    {point:[3.02,4.86],treads:[3.02,4.25,-1,-.78],title:'Go down to the basement',target:'basement',arrival:[-7.37,-6.02],look:[-7.37,-1.48]},
  ],
  upper:[{point:[0,3.23],treads:[0,3.0,-1,-.75],title:'Go down to the first floor',target:'main',arrival:[0,-1.10],look:[0,-5]}],
  basement:[{point:[-7.37,-6.04],treads:[-7.37,-6.18,-1,1.12],title:'Go up to the first floor',target:'main',arrival:[3.02,5.84],look:[1.29,6.98]}],
};

export function buildPhiInterior(scene,material){
  const finish=material.clone();
  finish.emissive.set('#4b372b');finish.emissiveIntensity=.37;
  const floorHeight={main:ground,upper:ground+3.60,basement:ground-3.60};
  const floors=new Map(),model=new T.Group();
  model.name='Phi Delta Theta interior';model.visible=false;scene.add(model);
  let active='main';
  function show(id){
    const previous=floors.get(active);
    if(!floors.has(id))floors.set(id,buildLevel(model,finish,id,floorHeight[id]));
    if(previous)previous.model.visible=false;
    active=id;
    model.visible=true;
    floors.get(id).model.visible=true;
  }
  return {
    model,spawn:absolute([0,-6.1]),exit:absolute([0,-7.50]),lookAt:absolute([0,1.66]),
    get floor(){return floorHeight[active];},
    get level(){return active;},
    get label(){return levelLabels[active];},
    enter(){show('main');},
    update(time){floors.get(active)?.update(time);},
    hide(){model.visible=false;},
    surfaceAt(px,pz){
      for(const {treads:[u,start,direction,height]} of stairs[active]){
        const step=Math.floor(((pz-z-start)*direction+.185)/.37);
        if(Math.abs(px-x-u)<.82&&step>=0&&step<7)return floorHeight[active]+(step+1)*height/7;
      }
      return floorHeight[active];
    },
    stairAt(position){
      return stairs[active].find(({treads:[u,start,direction]})=>{
        const distance=(position.z-z-start)*direction;
        return Math.abs(position.x-x-u)<.76&&distance>1.38&&distance<2.22;
      });
    },
    nearbyResident(position){
      const u=position.x-x,v=position.z-z;
      if(active!=='main'||u<sitterBack+.35)return null;
      let closest=null,range=1.44;
      for(const resident of sitterPositions){
        const distance=Math.hypot(u-resident.u,v-resident.v);
        if(distance<range){closest=resident;range=distance;}
      }
      return closest;
    },
    nearbyStair(position){
      return stairs[active].find(({point:[u,v]})=>Math.hypot(position.x-x-u,position.z-z-v)<1.45);
    },
    useStair(stair){
      show(stair.target);
      return {at:absolute(stair.arrival),look:absolute(stair.look)};
    },
    blocked(px,pz){
      const u=px-x,v=pz-z,radius=.23;
      if(active==='basement'){
        if(!basementFootprint.some(([left,right,front,back])=>u>=left&&u<=right&&v>=front&&v<=back))return true;
      }else if(Math.abs(u)>10.16||v<-7.93||v>8.94)return true;
      const opening=floorOpenings[active];
      if(opening){
        const [left,right,front,back]=opening;
        if(v>front-.10&&v<back-.15&&((u>left-.17&&u<left+.19)||(u>right-.19&&u<right+.17)))return true;
        if(u>left-.16&&u<right+.16&&v>front-.20&&v<front+.18)return true;
      }
      return floors.get(active).solids.some(([left,right,front,back])=>
        u>left-radius&&u<right+radius&&v>front-radius&&v<back+radius);
    },
  };
}
