import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkBuilder } from '../landmark-builder.js';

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

function signArt(title,subtitle=''){
  return ctx=>{
    ctx.fillStyle='#25323b';ctx.fillRect(0,0,256,256);
    ctx.strokeStyle='#bd955d';ctx.lineWidth=6;ctx.strokeRect(10,12,236,232);
    ctx.fillStyle='#f2dcb4';ctx.textAlign='center';
    ctx.font='bold 39px Georgia';ctx.fillText(title,128,subtitle?111:145,210);
    if(subtitle){ctx.font='22px system-ui';ctx.fillText(subtitle,128,165,205);}
  };
}

function finishArt(model,panels){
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
  const wall=7.73, azure='#007fff';
  for(const [i,[shirt,pants,skin]] of outfits.entries()){
    const px=.82+i*.895, hip=.49+(i%3)*.018;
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
  const solids=[],art=[];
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
  function door(u,v,title,subtitle){
    box(1.55,2.48,.22,u,1.24,v,trim);
    box(1.34,2.33,.07,u,1.16,v-.14,wood);
    for(const y of [.54,1.64])box(1.05,.84,.025,u,y,v-.19,'#593723');
    box(.11,.09,.07,u-.45,1.09,v-.24,brass);
    panel(1.55,.37,u,2.70,v-.21,signArt(title,subtitle));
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
    door(0,-7.90,'FOYER','STATE STREET');
    box(2.28,.034,2.32,0,.025,-3.98,trim);
    panel(2.14,2.14,0,.045,-3.98,crest,Math.PI,true);
    wall(.20,3.10,3.6,-6.38);wall(.20,4.00,3.6,-.33);
    wall(6.85,.20,7.0,1.65);
    panel(1.52,.37,3.48,2.68,-3.78,signArt('STUDY'),-Math.PI/2);
    for(const u of [-10.32,10.32])for(const v of [-5.08,-1.62,2.43])window(u,v);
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
    box(.04,.04,1.44,-9.99,1.43,-2.8,wood,0,.03);
    panel(3.15,1.63,-6.05,2.14,9.01,portraits);
    panel(1.21,.83,-10.35,2.00,6.57,portraits,Math.PI/2);
    panel(1.13,.95,-8.50,2.08,9.00,portraits);
    door(-8.84,8.94,'ROOMS','RESIDENTIAL HALL');
    // Keep the existing five wall sitters beneath the composite.
    const sitterSolids=[];
    wallSitters({
      box:(w,h,d,u,y,v,color)=>box(w,h,d,u-8.50,y,v+1.18,color),
      add:(geometry,color)=>add(geometry.translate(-8.50,0,1.18),color),
    },sitterSolids);
    for(const [left,right,front,back] of sitterSolids)solids.push([left-8.5,right-8.5,front+1.18,back+1.18]);
    solid(1.13,.20,.54,-2.01,1.03,.46,wood);
    for(const dx of [-.49,.49])for(const dz of [-.23,.23])box(.064,1.57,.064,-2.01+dx,.82,.46+dz,wood);
    box(1.13,.06,.55,-2.01,1.61,.46,wood);
    panel(1.04,.53,-2.01,1.34,.18,astronaut);
    const studyX=7.12,studyZ=-3.78;
    box(4.9,.021,5.54,studyX,.029,studyZ,'#7c4239');
    for(const side of [-1,1]){
      box(.05,.009,5.33,studyX+side*2.34,.045,studyZ,'#b7985f');
      box(4.63,.009,.05,studyX,.045,studyZ+side*2.65,'#b7985f');
    }
    solid(1.64,.12,3.42,studyX,.77,studyZ,'#774432');
    for(const dx of [-.67,.67])for(const dz of [-1.40,1.40])box(.15,.70,.15,studyX+dx,.35,studyZ+dz,trim);
    for(const dx of [-1.22,1.22])for(const dz of [-1.12,0,1.12])seat(studyX+dx,studyZ+dz,Math.sign(dx)*-Math.PI/2);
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
    panel(1.77,.40,0,2.93,.15,signArt('SECOND FLOOR'));
    panel(1.66,.42,3.02,2.47,4.30,signArt('BASEMENT'),0);
    lights.push(light(0,-3.98,36),light(-6.12,-1,37),light(7,-3.85,38),light(-5.3,6.8,30),light(2.15,3.10,28));
  }else if(id==='upper'){
    for(const u of [-10.32,10.32])for(const v of [-5.08,-1.62,2.43,6.33])window(u,v);
    panel(1.79,.39,0,2.45,3.04,signArt('FIRST FLOOR'),0);
    lights.push(light(-4.1,-2.4,36),light(4.1,3.7,36));
  }else{
    wall(.22,7.9,-.30,-3.89,'#53565c');
    wall(.22,6.35,-.30,5.84,'#4c4b50');
    panel(1.58,.45,3.02,2.76,-6.69,signArt('FIRST FLOOR'),0);
    panel(1.60,.36,3.65,2.85,8.98,signArt('POKER ROOM'));
    panel(1.78,.36,-5.41,2.85,8.98,signArt('WEIGHT ROOM'));
    // Table with six chairs, an inset felt top, chips, and cards.
    const tableX=4.55,tableZ=.31;
    solids.push([tableX-1.43,tableX+1.43,tableZ-1.43,tableZ+1.43]);
    add(new T.CylinderGeometry(1.42,1.42,.16,8).translate(tableX,.752,tableZ),'#56332a');
    add(new T.CylinderGeometry(1.22,1.22,.024,8).translate(tableX,.843,tableZ),'#355b47');
    add(new T.CylinderGeometry(.24,.36,.70,8).translate(tableX,.35,tableZ),trim);
    for(let seatIndex=0;seatIndex<6;seatIndex++){
      const angle=seatIndex*Math.PI/3;
      const du=Math.sin(angle),dv=Math.cos(angle);
      seat(tableX+du*1.8,tableZ+dv*1.8,angle+Math.PI,'#604237');
      for(let stack=0;stack<3;stack++){
        add(new T.CylinderGeometry(.04,.04,.021*(stack+1),9).translate(tableX+du*.94+stack*.092,.868,tableZ+dv*.94),['#c8cfca','#90514f','#4b6577'][stack]);
      }
      box(.083,.006,.115,tableX+du*.62,.863,tableZ+dv*.62,'#eee6ce',0,angle+.24);
    }
    solid(.50,.91,2.28,9.76,.46,.50,wood);
    box(10.1,.026,12.6,-5.28,.028,.62,'#323235');
    for(let row=0;row<15;row++)box(10,.008,.012,-5.3,.044,-5.10+row*.79,'#4b4848');
    for(const du of [-1.0,1.0])for(const dv of [-1.13,1.13]){
      const u=-6.29+du,v=3.42+dv;
      box(.11,2.67,.115,u,1.335,v,steel);
      for(let hole=0;hole<14;hole++)box(.031,.035,.008,u,.48+hole*.139,v-.061,'#b0aa9e');
      box(.24,.08,.34,u,.06,v,steel);
    }
    for(const du of [-1,1])box(.085,.13,2.34,-6.29+du,2.62,3.42,steel);
    for(const dv of [-1.13,1.13])box(2.11,.12,.12,-6.29,2.62,3.42+dv,steel);
    panel(1.83,.25,-6.29,2.56,2.27,signArt('Φ Δ Θ'));
    add(new T.CylinderGeometry(.031,.031,2.92,11).rotateZ(Math.PI/2).translate(-6.29,1.21,2.37),'#a6a4a0');
    for(const side of [-1,1])for(const offset of [1.11,1.20]){
      add(new T.CylinderGeometry(.29,.29,.072,16).rotateZ(Math.PI/2).translate(-6.29+side*offset,1.21,2.37),'#292a30');
    }
    solid(.64,.16,1.74,-6.28,.46,3.31,'#26252b');
    box(.07,.39,1.48,-6.28,.23,3.31,steel);
    for(const y of [.41,.82]){
      box(.62,.09,4.15,-9.79,y,-.23,steel);
      for(let i=0;i<12;i++){
        const v=-2.04+i*.323;
        add(new T.CylinderGeometry(.024,.024,.40,8).rotateZ(Math.PI/2).translate(-9.78,y+.12,v),'#77747a');
        for(const u of [-9.95,-9.61])add(new T.CylinderGeometry(.091+i*.002,.091+i*.002,.089,6).rotateZ(Math.PI/2).translate(u,y+.12,v),'#29292e');
      }
    }
    solid(.08,.92,4.21,-9.99,.46,-.23,steel);
    panel(2.66,1.49,-7.95,1.83,9.03,ctx=>{
      ctx.fillStyle='#5b4640';ctx.fillRect(0,0,256,256);
      ctx.strokeStyle='#392f32';ctx.lineWidth=3;
      for(let row=0;row<10;row++)for(let col=-1;col<7;col++)ctx.strokeRect(col*44+(row%2)*22,row*27,44,27);
      ctx.font='bold 42px sans-serif';ctx.fillStyle='#d8a981';ctx.rotate(-.11);
      ctx.fillText('INDIANA',19,105);ctx.fillStyle='#98b4b7';ctx.fillText('THETA',33,158);
      ctx.fillStyle='#ceb576';ctx.font='26px sans-serif';ctx.fillText('IRON PHI',69,216);
    });
    panel(1.04,.70,-4.87,2.0,9.02,signArt('IRON PHI','INDIANA THETA'));
    lights.push(light(4.55,.31,38),light(-6.28,2.48,36),light(-7.4,-3.55,27),light(1.5,-5.2,26));
  }
  const model=complete('Phi Delta Theta · '+levelLabels[id]);
  model.children[0].castShadow=model.children[0].receiveShadow=false;
  model.add(...lights);
  finishArt(model,art);
  return {model,solids};
}

const stairs={
  main:[
    {point:[0,-.22],treads:[0,.22,1,1.12],title:'Go up to the second floor',target:'upper',arrival:[0,3.89],look:[0,7.8]},
    {point:[3.02,4.86],treads:[3.02,4.25,-1,-.78],title:'Go down to the basement',target:'basement',arrival:[3.02,-4.08],look:[4.55,.31]},
  ],
  upper:[{point:[0,3.23],treads:[0,3.0,-1,-.75],title:'Go down to the first floor',target:'main',arrival:[0,-1.10],look:[0,-5]}],
  basement:[{point:[3.02,-4.83],treads:[3.02,-5.2,-1,1.12],title:'Go up to the first floor',target:'main',arrival:[3.02,5.84],look:[1.29,6.98]}],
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
    if(previous)previous.model.visible=false;
    active=id;
    if(!floors.has(id))floors.set(id,buildLevel(model,finish,id,floorHeight[id]));
    model.visible=true;
    floors.get(id).model.visible=true;
  }
  return {
    model,spawn:absolute([0,-6.1]),exit:absolute([0,-7.50]),lookAt:absolute([0,1.66]),
    get floor(){return floorHeight[active];},
    get level(){return active;},
    get label(){return levelLabels[active];},
    enter(){show('main');},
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
