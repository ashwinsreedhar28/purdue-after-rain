import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';
import { person } from '../people.js';

const x=108.8,z=530,ground=-35;
const wood='#764a30',trim='#442a20',brass='#b18b55',cream='#ded3be',felt='#2c7961',steel='#3a4147';
const plankColors=['#764f3c','#7b533e','#8b5e46','#805640','#895b43'];
const levelLabels={main:'First Floor',upper:'Second Floor',basement:'Basement'};
const floorOpenings={main:[2.12,3.92,1.84,4.44],upper:[-.90,.90,.58,3.19]};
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

const residentNames=['Owen','Miles','Elliot','Nathan','Drew'];
const sitterWall={left:-8.08,right:-3.23,v:2.78};
const sitterPositions=residentNames.map((name,index)=>({name,u:-3.79-index*.92,v:sitterWall.v+.43}));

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
  function seat(u,v,angle=0,color='#4d3028'){
    box(.49,.10,.47,u,.47,v,color,0,angle);
    const sin=Math.sin(angle),cos=Math.cos(angle);
    box(.49,.51,.075,u-sin*.22,.73,v-cos*.22,color,0,angle);
    for(const dx of [-.17,.17])for(const dz of [-.17,.17]){
      box(.065,.45,.065,u+dx*cos+dz*sin,.225,v-dx*sin+dz*cos,trim);
    }
  }
  function light(u,v,intensity=22){
    box(.76,.075,.39,u,3.29,v,'#f6dba5');
    const bulb=new T.PointLight('#ffe5c2',intensity,12,2);
    bulb.position.set(u,2.99,v);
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
  if(opening){
    const [left,right,front,back]=opening;
    slab(-10.50,left,-8.17,9.23);slab(right,10.50,-8.17,9.23);
    slab(left,right,-8.17,front);slab(left,right,back,9.23);
    box(right-left,.13,back-front,(left+right)/2,-1.08,(front+back)/2,'#4c372c');
    for(const u of [left,right])box(.13,1.21,back-front,u,-.58,(front+back)/2,'#664839');
    box(right-left,1.21,.13,(left+right)/2,-.58,front,'#664839');
  }else slab(-10.50,10.50,-8.17,9.23);
  box(21,.20,17.4,0,3.48,.53,id==='basement'?'#4a4b50':'#d5c8b4');
  const wallPaint=id==='basement'?'#777170':cream;
  wall(21,.21,0,-8.14,wallPaint);wall(21,.21,0,9.20,wallPaint);
  wall(.21,17.4,-10.49,.53,wallPaint);wall(.21,17.4,10.49,.53,wallPaint);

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
    wall(.20,3.10,3.6,-6.38);wall(.20,4.00,3.6,-.33);
    wall(6.85,.20,7.0,1.65);
    for(const v of [-5.08,-1.62,2.43])window(10.32,v);
    for(const v of [-5.08,2.43])window(-10.32,v);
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

    // The wall sitters face the gallery across the corridor beyond the pool table.
    wall(sitterWall.right-sitterWall.left,.20,(sitterWall.left+sitterWall.right)/2,sitterWall.v);
    panel(3.15,1.25,-5.65,2.08,sitterWall.v+.119,portraits,0);
    const sitterSolids=[],firstSitter=sitterPositions[0].u,back=sitterWall.v+.27;
    wallSitters({
      box:(w,h,d,u,y,v,color)=>box(w,h,d,firstSitter-u,y,back-v,color,0,Math.PI),
      add:(geometry,color)=>add(geometry.rotateY(Math.PI).translate(firstSitter,0,back),color),
    },sitterSolids);
    for(const [left,right,front,far] of sitterSolids)solids.push([firstSitter-right,firstSitter-left,back-far,back-front]);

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
    lights.push(light(-4.1,-2.4,36),light(4.1,3.7,36));
  }else{
    // From the stair landing the diagram's left side is +X.
    const front=-5.18,brickLeft=-.74,brickRight=-5.65,gymDoor=6.02,doorHalf=.80;
    const parts=(a,b,center,half)=>[[a,center-half],[center+half,b]];
    function alongHall(left,right,entry,bricks=false){
      for(const [a,b] of parts(left,right,entry,.91)){
        const width=b-a,u=(a+b)/2;
        wall(width,.17,u,front,bricks?'#79473d':wallPaint);
        if(bricks)panel(width,3.28,u,1.65,front+.093,brickArt(Math.ceil(width*2.5)),0);
      }
      box(1.83,.90,.17,entry,2.93,front,bricks?'#754138':wallPaint);
      for(const side of [-1,1])box(.11,2.50,.23,entry+side*.92,1.25,front,trim);
    }
    alongHall(brickLeft,10.37,6.33);
    alongHall(brickRight,brickLeft,-3.15,true);
    alongHall(-10.37,brickRight,-7.36);
    wall(.18,14.22,brickLeft,1.91);
    panel(14.19,3.28,brickLeft-.098,1.65,1.91,brickArt(31),-Math.PI/2);
    for(const [a,b] of parts(front,9.02,gymDoor,doorHalf)){
      const depth=b-a,v=(a+b)/2;
      wall(.18,depth,brickRight,v,'#7e5547');
      panel(depth,3.28,brickRight+.098,1.65,v,brickArt(Math.max(2,Math.ceil(depth*2.3))),Math.PI/2);
    }
    box(.18,.89,1.61,brickRight,2.93,gymDoor,'#754138');
    for(const side of [-1,1])box(.25,2.50,.10,brickRight,1.25,gymDoor+side*.81,trim);
    // An open door leaf marks the diagram's connection from the brick room into the gym.
    box(1.26,2.30,.078,brickRight-.64,1.15,gymDoor+.81,wood);
    box(.11,.075,.11,brickRight-1.14,1.08,gymDoor+.75,brass);
    wall(4.68,.19,-8.03,-.35,'#6e6664');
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

    // Cafeteria tables and chairs, with a dish return counter at the rear.
    for(const u of [2.00,7.07])for(const v of [-2.52,1.81,5.57]){
      solid(2.86,.10,1.13,u,.78,v,'#9a6c49');
      for(const du of [-1.20,1.20])for(const dv of [-.39,.39])box(.085,.72,.085,u+du,.36,v+dv,trim);
      for(const du of [-.94,0,.94])for(const side of [-1,1])seat(u+du,v+side*.93,side>0?Math.PI:0,'#79523a');
    }
    solid(4.04,.92,.63,7.71,.46,8.50,'#755b4a');
    box(4.14,.07,.68,7.71,.953,8.50,steel);
    for(const u of [6.64,7.70,8.77]){
      box(.74,.018,.42,u,.998,8.44,'#282c32');
      for(let i=0;i<4;i++)add(new T.CylinderGeometry(.14,.15,.023,12).translate(u,1.01+i*.026,8.45),'#e2d9c8');
    }

    const pokerX=-8.04,pokerZ=-2.65;
    box(4.52,.018,4.36,pokerX,.025,pokerZ,'#61534c');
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
    for(const [a,b] of parts(-8.04,front,-6.46,.61))wall(.15,b-a,-8.60,(a+b)/2,'#c4b599');
    box(.15,.92,1.22,-8.60,2.92,-6.46,'#c4b599');
    box(1.63,.019,2.72,-9.51,.015,-6.65,'#a7a0a1');
    solid(.58,.75,.42,-9.64,.39,-5.47,'#776356');
    box(.62,.105,.45,-9.64,.806,-5.47,'#e4dfd2');
    add(new T.CylinderGeometry(.14,.115,.055,16).scale(1,1,.68).translate(-9.64,.867,-5.47),'#b9bebc');
    box(.60,.63,.034,-9.64,1.51,-5.305,'#9eaeb0');
    box(.45,.43,.48,-9.78,.25,-7.45,'#e2e0da');
    box(.50,.39,.21,-9.78,.64,-7.70,'#e5dfd5');
    add(new T.CylinderGeometry(.224,.212,.07,16).scale(1,1,1.17).translate(-9.78,.482,-7.36),'#f4eadd');
    lights.push(light(4.13,-1.43,44),light(5.23,5.02,44),light(-3.15,.13,36),light(-3.15,7.10,31),light(-7.82,-2.57,33),light(-8.02,4.60,43),light(-4.37,-6.47,34));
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
  function update(time){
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
      if(active!=='main'||v<=sitterWall.v+.18||v>=sitterWall.v+1.92)return null;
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
      if(Math.abs(u)>10.16||v<-7.93||v>8.94)return true;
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
