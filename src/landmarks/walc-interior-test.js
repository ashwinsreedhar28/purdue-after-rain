import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { landmarkBuilder } from '../landmark-builder.js';
import { person } from '../people.js';

const base=-62, basement=-4.80, rise=5.10, third=11.85, ceiling=15.8;
const left=23, right=72, front=114, back=150;
const exitZ=135, exitHalfWidth=1.62;
const opening={left:40.12,right:54,front:125,back:140};
const stair={left:46,right:50,front:125,back:140};
const flights=[
  [
    {from:140,to:133.55,low:basement,high:basement/2,count:13},
    {from:133.55,to:131.45,low:basement/2,high:basement/2,count:1},
    {from:131.45,to:125,low:basement/2,high:0,count:13},
  ],
  [{from:stair.back,to:stair.front,low:0,high:rise,count:30}],
  [{from:stair.back,to:stair.front,low:rise,high:third,count:36}],
];
const elevator={x:48,z:149.37,halfWidth:1.52,halfDepth:.45};
const vending={x:69.7,z:148.05,width:1.43,depth:.83,height:2.08};
const palette={concrete:'#afa69a',brick:'#925a47',floor:'#c1b9aa',steel:'#383c40',wood:'#8d633f',rail:'#526064',light:'#fff1d1'};
const basementRooms=[
  {outerX:23.16,hallX:40.1,near:114.16,far:130.75},
  {outerX:23.16,hallX:40.1,near:130.75,far:149.84},
  {outerX:71.84,hallX:55.65,near:114.16,far:130.75},
  {outerX:71.84,hallX:55.65,near:130.75,far:149.84},
];
const classroomRows=4, classroomSeatsPerRow=3;
const basementStudyTables=[[42.45,123.8],[53.3,123.8],[42.45,146.7],[53.3,146.7]];
const firstFloorRooms=[
  [23.16,31.8,142.75,149.84],[63.15,71.84,142.75,149.84],
];
const studentProfiles=[
  ['#6f3745','#a27358','#322523'],
  ['#c7b793','#754b38','#211e20'],
  ['#456473','#bd8f72','#594032'],
  ['#938da4','#965f47','#271e1d'],
  ['#69745c','#cf9f80','#50372d'],
  ['#94744f','#634430','#282022'],
];
const muralUrl=import.meta.env?.WALC_MURAL
  ?? new URL('../../assets/walc/quiet-room-mural.webp',import.meta.url).href;

export function buildWalcInteriorTest(scene,exteriorMaterial){
  const material=exteriorMaterial.clone();
  material.emissive.set('#544f49');
  material.emissiveIntensity=.53;
  const root=new T.Group();
  root.name='WALC local walkthrough';
  root.position.y=base;
  root.visible=false;
  scene.add(root);
  let shell, studyRoom, elevation=0;
  const basementCollision=[], shellCollision=[], studyCollision=[], galleryCollision=[];
  let workstations,couchNpc,couchBlur,administrator;
  let couchReported=false, couchBlurred=false, couchDismissed=false, couchEncountered=false;
  const couchSpot={x:59.99,z:137.1};

  function shellGeometry(){
    const b=landmarkBuilder(root,{x:0,y:0,z:0},material);
    const {box}=b;
    const p=palette;
    const glazing=[];
    const slab=(x0,x1,z0,z1,y,color=p.floor)=>box(x1-x0,.26,z1-z0,(x0+x1)/2,y-.13,(z0+z1)/2,color);
    slab(left,right,front,back,basement,'#a48b73');
    for(const y of [0,rise,third]){
      slab(left,opening.left,front,back,y);
      slab(opening.right,right,front,back,y);
      slab(opening.left,opening.right,front,opening.front,y);
      slab(opening.left,opening.right,opening.back,back,y);
    }
    slab(left,right,front,back,ceiling,'#a29b8f');

    for(const z of [front,back]){
      box(right-left,ceiling,.34,(left+right)/2,ceiling/2,z,p.brick);
      for(const y of [rise,third])box(right-left,.40,.49,(left+right)/2,y,z,p.concrete);
    }
    box(.31,ceiling,back-front,right,ceiling/2,(front+back)/2,p.brick);
    box(.31,5.11,11,left,2.55,119.5,p.brick);
    box(.31,5.11,12.9,left,2.55,143.55,p.brick);
    box(.31,1.55,14.2,left,4.33,132.09,p.brick);
    buildEntrance(box,glazing);
    const upperWall=ceiling-rise,upperMid=rise+upperWall/2;
    for(const z of [125,130,135,140,145])box(.31,upperWall,.35,left,upperMid,z,p.steel);
    box(.31,upperWall,11,left,upperMid,119.5,p.brick);
    box(.31,upperWall,5,left,upperMid,147.5,p.brick);
    box(.31,ceiling-third,25,left,(third+ceiling)/2,137.5,p.concrete);

    for(const x of [36.6,55.3])for(const z of [118,126,137,145.5]){
      box(.64,ceiling,.70,x,ceiling/2,z,p.concrete);
      shellCollision.push([x-.32,x+.32,z-.35,z+.35]);
    }
    for(const z of [118,126,137,145.5]){
      box(right-left,.75,.46,(right+left)/2,ceiling-.55,z,p.concrete);
      box(19,.06,.22,46,ceiling-.98,z,p.light);
    }
    for(const x of [29,33.5,63,67])for(const z of [120,144]){
      box(3.72,.06,.23,x,3.55,z,p.light);
      box(3.72,.06,.23,x,rise+3.4,z,p.light);
      box(3.72,.06,.23,x,third+3.5,z,p.light);
    }
    const width=stair.right-stair.left, stairX=(stair.right+stair.left)/2;
    for(const {from,to,low,high,count} of flights.flat()){
      const run=from-to;
      const step=run/count, ascent=high-low;
      for(let i=0;i<count;i++){
        const height=low+(i+1)*ascent/count;
        box(width,.19,step+.012,stairX,height-.095,from-(i+.5)*step,p.concrete);
        if(ascent)box(width,.075,.05,stairX,height-.045,from-(i+.06)*step,p.steel);
      }
      const length=Math.hypot(run,ascent), slope=Math.atan2(ascent,run), midZ=(from+to)/2;
      const midY=(low+high)/2;
      for(const x of [stair.left,stair.right]){
        b.add(new T.BoxGeometry(.11,.11,length).rotateX(slope)
          .translate(x,midY+1.04,midZ),p.steel);
        b.add(new T.BoxGeometry(.16,.24,length).rotateX(slope)
          .translate(x,midY-.12,midZ),p.steel);
        glazing.push(new T.BoxGeometry(.023,.83,length).rotateX(slope)
          .translate(x,midY+.53,midZ));
        const posts=Math.ceil(run/1.6);
        for(let i=0;i<=posts;i++)box(.08,1.06,.09,x,low+ascent*i/posts+.53,from-run*i/posts,p.rail);
      }
    }
    function deckRail(x0,z0,x1,z1,y){
      const across=z0===z1,length=Math.hypot(x1-x0,z1-z0),x=(x0+x1)/2,z=(z0+z1)/2;
      box(across?length:.10,.10,across?.10:length,x,y+1.04,z,p.steel);
      glazing.push(new T.BoxGeometry(across?length:.025,.84,across?.025:length).translate(x,y+.53,z));
      const count=Math.ceil(length/2.3);
      for(let i=0;i<=count;i++)box(.083,1.05,.083,
        T.MathUtils.lerp(x0,x1,i/count),y+.52,T.MathUtils.lerp(z0,z1,i/count),p.steel);
    }
    for(const y of [0,rise,third]){
      for(const x of [opening.left,opening.right])deckRail(x,opening.front,x,opening.back,y);
      for(const z of [opening.front,opening.back]){
        if(y===third&&z===opening.back)deckRail(opening.left,z,opening.right,z,y);
        else{
          deckRail(opening.left,z,stair.left,z,y);
          deckRail(stair.right,z,opening.right,z,y);
        }
      }
    }
    furnishBasement(b,glazing);
    box(5.45,.94,1.12,59.65,.47,141.65,p.wood);
    box(5.56,.11,1.22,59.65,.99,141.65,p.steel);
    shellCollision.push([56.87,62.43,141.04,142.26]);
    for(const bounds of firstFloorRooms)buildFirstFloorClassroom(b,...bounds);
    furnishFirstFloorLounge(b);
    buildCornerDoor(box);
    for(const y of [0,rise,third])buildElevator(box,y);
    furnishGallery(b);
    addClassroom(b,glazing,left,31.1,back-.12);
    addClassroom(b,glazing,71.7,64.15,141.5);
    buildVendingMachine(b,glazing);
    const group=b.finish('WALC atrium, stairs and public corridors');
    group.children[0].castShadow=false;
    addGlazing(group,glazing,.29);
    addElevatorSigns(group);
    addExitSign(group);
    addVendingHeader(group);
    if(!couchReported){
      couchNpc=person('#745351','#b18464',6);
      couchNpc.model.name='WALC couch NPC';
      couchNpc.model.visible=false;
      group.add(couchNpc.model);
    }
    addLight(group,43,7.9,130,68);
    addLight(group,46,10.6,140,75);
    addLight(group,29,3.5,136.8,23);
    addLight(group,65,3.65,144,30);
    addLight(group,48,ceiling-.9,119,64);
    addLight(group,49,ceiling-.9,146,58);
    addLight(group,34,basement+3.65,130,49);
    addLight(group,57,basement+3.65,139,54);
    return group;
  }

  function buildEntrance(box,glazing){
    const westFrameX=left+.10;
    for(const [from,to] of [[125,exitZ-exitHalfWidth],[exitZ+exitHalfWidth,137.1]]){
      box(.14,.10,to-from,westFrameX,.05,(from+to)/2,palette.steel);
      glazing.push(new T.BoxGeometry(.035,3.3,to-from).translate(westFrameX,1.77,(from+to)/2));
    }
    for(const z of [125,129.2,exitZ-exitHalfWidth,exitZ+exitHalfWidth,137.1]){
      box(.18,3.6,.15,westFrameX,1.8,z,palette.steel);
    }
    box(.43,.24,exitHalfWidth*2+.17,westFrameX,2.94,exitZ,palette.steel);
    box(2.45,.02,exitHalfWidth*2,24.16,.011,exitZ,'#454a49');
  }

  function addExitSign(group){
    const canvas=document.createElement('canvas');
    canvas.width=256;
    canvas.height=96;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#186544';
    ctx.fillRect(0,0,256,96);
    ctx.fillStyle='#f4fff7';
    ctx.font='bold 66px system-ui';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText('EXIT',128,48);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(1.16,.435),
      new T.MeshBasicMaterial({map}));
    sign.position.set(left+.35,3.18,exitZ);
    sign.rotation.y=Math.PI/2;
    group.add(sign);
  }

  function addGlazing(group,panes,opacity){
    group.add(new T.Mesh(mergeGeometries(panes),new T.MeshBasicMaterial({
      color:'#acd0d7',transparent:true,opacity,depthWrite:false,
    })));
    for(const pane of panes)pane.dispose();
  }

  function buildElevator(box,y){
    const {x,z,halfWidth,halfDepth}=elevator;
    box(halfWidth*2,3.06,halfDepth*2,x,y+1.53,z,'#494845');
    const face=z-halfDepth;
    for(const dx of [-.56,.56])box(1.10,2.43,.08,x+dx,y+1.25,face,'#888f93');
    for(const dx of [-1.20,1.20])box(.14,2.57,.14,x+dx,y+1.28,face-.04,'#60686c');
    box(2.54,.16,.14,x,y+2.55,face-.04,'#60686c');
    box(.46,.15,.10,x,y+2.76,face,'#242a2d');
    box(.15,.27,.06,x+1.36,y+1.22,face,'#72797b');
    box(.062,.06,.025,x+1.36,y+1.24,face-.04,'#2e3234');
  }

  function addElevatorSigns(group){
    const canvas=document.createElement('canvas');
    canvas.width=384;
    canvas.height=144;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff3da';
    ctx.fillRect(0,0,384,144);
    ctx.strokeStyle='#a82d24';
    ctx.lineWidth=12;
    ctx.strokeRect(9,9,366,126);
    ctx.fillStyle='#901c16';
    ctx.font='bold 73px sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText('Broken',192,74);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const signs=[0,rise,third].map(y=>new T.PlaneGeometry(.91,.34)
      .rotateY(Math.PI).translate(elevator.x,y+1.66,elevator.z-elevator.halfDepth-.05));
    const placards=new T.Mesh(mergeGeometries(signs),new T.MeshBasicMaterial({map}));
    placards.name='Broken elevator signs';
    group.add(placards);
    for(const sign of signs)sign.dispose();
  }

  function chair(b,x,y,z,frontFacing,color){
    b.box(.48,.095,.46,x,y+.48,z,color);
    b.box(.47,.54,.075,x,y+.74,z+(frontFacing?.20:-.20),color);
    for(const dx of [-.16,.16])for(const dz of [-.17,.17]){
      b.box(.065,.44,.065,x+dx,y+.23,z+dz,palette.steel);
    }
  }

  function furnishFirstFloorLounge(builder){
    const {box}=builder;
    couch(builder,0,shellCollision,58.6,117.5,0,'#657077');
    couch(builder,0,shellCollision,63,117.5,0,'#67655e');

    // Keep the aisle along the atrium clear and group the sofas on a carpet.
    box(3.7,.025,11.5,67.6,.013,133.1,'#777c79');
    for(const [index,z] of [128.3,130.7,132.95,135.35,137.75].entries()){
      box(3.7,.006,.16,67.6,.028,z,index%2?'#687d80':'#929088');
    }
    for(const [z,color] of [[129,'#5f686b'],[133.1,'#686e70'],[137.2,'#5b6669']]){
      couch(builder,0,shellCollision,68,z,-Math.PI/2,color);
    }
    box(3.3,.025,11.45,30.7,.013,124.45,'#777c79');
    for(const [index,z] of [120.4,124.45,128.5].entries()){
      box(3.3,.006,.16,30.7,.028,z+1.6,'#687d80');
      couch(builder,0,shellCollision,30.2,z,Math.PI/2,index===1?'#686e70':'#5f686b');
    }
    for(const z of [129,132.35,135.7]){
      commonChair(builder,39.50,z,-Math.PI/2);
      commonChair(builder,54.73,z,Math.PI/2);
    }
    studyTable(builder,33.8,123.0,false);
    for(const z of [130.85,135.55])studyTable(builder,63.7,z,false);
    for(const x of [34.6,38.2])studyTable(builder,x,148.1,true);
  }

  function commonChair(builder,x,z,yaw,highTop=false){
    const {block,solid}=furniture(builder,0,shellCollision,x,z,yaw);
    const seat=highTop?.73:.46, steel='#383e42';
    block(.48,.085,.44,0,seat,0,'#495258');
    block(.45,.33,.061,0,seat+.21,-.20,'#41494d');
    for(const dx of [-.18,.18])for(const dz of [-.16,.16]){
      block(.046,seat-.02,.047,dx,seat/2,dz,steel);
    }
    if(highTop)block(.38,.045,.045,0,.26,.14,steel);
    solid(0,0,.48,.48);
  }

  function studyTable(builder,x,z,highTop){
    const {box}=builder, height=highTop?1.04:.77;
    const halfWidth=highTop?.54:.78;
    box(halfWidth*2,.075,.99,x,height,z,highTop?'#999081':'#b39d81');
    box(.095,height,.10,x,height/2,z,'#3d4245');
    box(.62,.048,.58,x,.035,z,'#3d4245');
    shellCollision.push([x-halfWidth,x+halfWidth,z-.50,z+.50]);
    for(const side of [-1,1]){
      if(highTop)commonChair(builder,x+side*.85,z,-side*Math.PI/2,true);
      else for(const dx of [-.38,.38]){
        commonChair(builder,x+dx,z+side*.80,side<0?0:Math.PI);
      }
    }
  }

  function addWallPhoto(group,url,name,width,height,x,y,z,rotation=0){
    const map=new T.TextureLoader().load(url);
    map.colorSpace=T.SRGBColorSpace;
    const photo=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}));
    photo.name=name;
    photo.position.set(x,y,z);
    photo.rotation.y=rotation;
    group.add(photo);
  }

  function buildCornerDoor(box){
    const x=65.5,z=front+.20;
    box(1.49,2.51,.12,x,1.255,z,'#3a4346');
    box(1.26,2.29,.075,x,1.15,z+.063,'#8d6b4d');
    box(.29,.70,.035,x-.27,1.65,z+.105,'#38474c');
    box(.235,.64,.03,x-.27,1.65,z+.125,'#607276');
    box(.127,.065,.064,x+.44,1.03,z+.139,'#aaa9a2');
    box(1.19,.18,.033,x,.16,z+.11,'#878883');
    shellCollision.push([x-.745,x+.745,front,z+.17]);
  }

  function buildFirstFloorClassroom(builder,x0,x1,z0,z1){
    const {box}=builder, height=rise-.26, width=x1-x0, depth=z1-z0;
    const x=(x0+x1)/2,z=(z0+z1)/2, wall='#b9ab98', trim='#514b49';
    const onWest=x<stair.left, hallX=onWest?x1:x0, towardHall=onWest?1:-1;
    const doorZ=z,doorWidth=1.12,doorHeight=2.27;
    for(const end of [z0,z1])box(width,height,.20,x,height/2,end,wall);
    for(const [from,to] of [[z0,doorZ-doorWidth/2],[doorZ+doorWidth/2,z1]]){
      box(.20,height,to-from,hallX,height/2,(from+to)/2,wall);
    }
    box(.20,height-doorHeight,doorWidth,hallX,(height+doorHeight)/2,doorZ,wall);
    box(.096,doorHeight-.035,doorWidth,hallX,(doorHeight+.035)/2,doorZ,'#766150');
    for(const end of [doorZ-doorWidth/2,doorZ+doorWidth/2])box(.23,doorHeight,.087,hallX,doorHeight/2,end,trim);
    box(.23,.093,doorWidth+.13,hallX,doorHeight,doorZ,trim);
    box(.062,.13,.07,hallX+towardHall*.078,1.013,doorZ+.37,trim);
    box(.104,.038,.146,hallX+towardHall*.113,1.022,doorZ+.336,'#b9b6ac');
    box(.025,.17,doorWidth-.15,hallX+towardHall*.054,.14,doorZ,'#898783');
    box(width-.18,.024,depth-.18,x,.013,z,'#807c74');
    box(width-2.25,1.32,.07,x,1.73,z0+.16,trim);
    box(width-2.38,1.17,.031,x,1.73,z0+.208,'#dfdfda');
    for(const row of [z0+2.36,z0+4.16,z0+5.96])for(const dx of [-1.9,0,1.9]){
      box(1.29,.078,.66,x+dx,.75,row,'#b6a18a');
      for(const side of [-1,1])box(.055,.70,.50,x+dx+side*.54,.365,row,trim);
      chair(builder,x+dx,0,row+.70,true,'#575f65');
    }
    shellCollision.push([x0-.1,x1+.1,z0-.1,z1+.1]);
  }

  function addSeatedStudent(builder,{x,z,floor,yaw,index,hands}){
    const [shirt,skin,hair]=studentProfiles[index%studentProfiles.length];
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    const shape=(geometry,dx,y,dz,color)=>builder.add(geometry.rotateY(yaw)
      .translate(x+cos*dx+sin*dz,floor+y,z-sin*dx+cos*dz),color);
    const capsule=(a,b,r,color)=>{
      const start=new T.Vector3(...a), end=new T.Vector3(...b);
      const axis=end.clone().sub(start);
      const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize());
      const center=start.lerp(end,.5);
      shape(new T.CapsuleGeometry(r,Math.max(.01,axis.length()-r),2,7).applyQuaternion(rotation),...center.toArray(),color);
    };
    const pants=(index+1)%2?'#354452':'#302e31';
    shape(new T.CapsuleGeometry(.17,.24,3,9).scale(1.13,1,.78).rotateX(.12),0,.76,.025,shirt);
    shape(new T.SphereGeometry(.12,12,8).scale(.94,1.15,.98),0,1.15,.085,skin);
    shape(new T.SphereGeometry(.13,12,8).scale(.94,.78,.86),0,1.205,.05,hair);
    shape(new T.SphereGeometry(.028,7,5).scale(.76,1.08,1),0,1.145,.204,skin);
    for(const dx of [-.039,.039]){
      shape(new T.SphereGeometry(.011,6,4),dx,1.174,.192,'#353033');
    }
    if((index+1)%3===1)shape(new T.SphereGeometry(.13,10,7).scale(.93,1.55,.62),0,1.08,-.008,hair);
    for(const side of [-1,1]){
      const dx=side*.105, elbow=side*.19;
      capsule([dx,.53,0],[dx,.47,.30],.071,pants);
      capsule([dx,.47,.29],[dx,.13,.34],.059,pants);
      shape(new T.BoxGeometry(.12,.077,.23),dx,.07,.365,'#353334');
      capsule([elbow,.91,.041],[elbow,.72,.23],.054,shirt);
      capsule([elbow,.72,.23],[side*.105,.81,.43],.036,skin);
      if(hands){
        hands.push({x:x+cos*dx+sin*.46,y:floor+.815,z:z-sin*dx+cos*.46,skin});
      }else{
        shape(new T.SphereGeometry(.041,8,5).scale(.86,.52,1.31),dx,.815,.46,skin);
      }
    }
  }

  function furnishBasement(builder,glazing){
    const height=-basement, middle=basement/2;
    const {box}=builder, paint='#c5b9a8';
    for(const z of [front,back])box(right-left,height,.30,(left+right)/2,middle,z,paint);
    for(const x of [left,right]){
      box(.30,height,back-front,x,middle,(front+back)/2,paint);
      box(.15,.12,back-front,x+(x===left?.19:-.19),basement+.06,(front+back)/2,'#695947');
    }
    for(const [index,x] of [26,31,36,41,46,51,56,61,66,70].entries()){
      box(4.5,.012,back-front-.6,x,basement+.009,(front+back)/2,index%2?'#a68c72':'#a08972');
    }
    for(const x of [36.6,55.3])for(const z of [118,126,137,145.5]){
      box(.64,height,.70,x,middle,z,'#a79f91');
      basementCollision.push([x-.32,x+.32,z-.35,z+.35]);
    }
    for(const x of [31,39,56.5,64])for(const z of [119,128,139,147]){
      box(3.45,.085,.16,x,-.38,z,palette.steel);
      box(3.29,.035,.12,x,-.43,z,palette.light);
    }
    for(const [index,room] of basementRooms.entries()){
      buildBasementClassroom(builder,glazing,room,index);
    }
    for(const [table,[x,z]] of basementStudyTables.entries()){
      box(3.22,.027,3.05,x,basement+.025,z,'#837f73');
      for(let i=0;i<4;i++)box(2.84,.004,.11,x,basement+.04,z-1.24+i*.79,i%2?'#788980':'#988b6c');
      builder.add(new T.CylinderGeometry(1,1,.075,28).scale(1.03,1,.67)
        .translate(x,basement+.76,z),'#ddd5c6');
      box(.14,.69,.14,x,basement+.36,z,palette.steel);
      box(.80,.063,.51,x,basement+.065,z,palette.steel);
      for(const dz of [-.94,.94])for(const dx of [-.50,.50]){
        chair(builder,x+dx,basement,z+dz,dz>0,'#575f61');
        if(Math.sign(dx)*Math.sign(dz)!==(table%2?-1:1))continue;
        const index=table*2+Number(dz>0);
        addSeatedStudent(builder,{x:x+dx,z:z+dz,floor:basement,yaw:dz>0?Math.PI:0,index});
        box(.28,.022,.235,x+dx,basement+.811,z+Math.sign(dz)*.30,'#e4ddc9');
      }
      basementCollision.push([x-1.04,x+1.04,z-1.18,z+1.18]);
    }
  }

  function buildBasementClassroom(builder,glazing,{outerX,hallX,near,far},index){
    const west=Math.min(outerX,hallX), east=Math.max(outerX,hallX), centerX=(west+east)/2;
    const width=east-west, height=-basement-.24, wall='#bdb2a0', trim='#4f565a';
    const box=(w,h,d,x,y,z,color)=>builder.box(w,h,d,x,basement+y,z,color);
    const door=[near+2.1,near+4.15], window=[near+5.35,near+12.55];
    const wallBand=(from,to,bottom,top,color=wall,depth=.20)=>
      box(depth,top-bottom,to-from,hallX,(bottom+top)/2,(from+to)/2,color);
    if(near>front+.3){
      box(width,height,.19,centerX,height/2,near,wall);
      basementCollision.push([west,east,near-.095,near+.095]);
    }
    box(width-.20,.021,far-near-.28,centerX,.031,(near+far)/2,index%2?'#777a77':'#79766f');
    wallBand(near,door[0],0,height);
    wallBand(...door,2.52,height);
    wallBand(door[1],window[0],0,height);
    wallBand(...window,0,.95);
    wallBand(...window,2.77,height);
    wallBand(window[1],far,0,height);
    for(const [from,to] of [[near,door[0]],[door[1],far]]){
      basementCollision.push([hallX-.1,hallX+.1,from,to]);
    }
    for(const z of door)wallBand(z-.036,z+.036,0,2.52,trim,.24);
    wallBand(...door,2.46,2.56,trim,.24);
    for(const y of [.95,2.77])wallBand(...window,y-.035,y+.035,trim,.24);
    for(let i=0;i<=3;i++){
      const z=T.MathUtils.lerp(...window,i/3);
      wallBand(z-.033,z+.033,.95,2.77,trim,.24);
    }
    glazing.push(new T.BoxGeometry(.023,1.82,window[1]-window[0])
      .translate(hallX,basement+1.86,(window[0]+window[1])/2));

    const boardZ=near+.29;
    box(6.2,1.61,.075,centerX,1.97,boardZ,trim);
    box(6.05,1.45,.033,centerX,1.97,boardZ+.049,'#e3e5de');
    box(6.1,.045,.13,centerX,1.23,boardZ+.12,trim);
    box(.76,1.02,.57,centerX-3.83,.54,near+1.55,'#776451');
    box(.85,.084,.65,centerX-3.83,1.07,near+1.55,trim);
    basementCollision.push([centerX-4.26,centerX-3.40,near+1.20,near+1.88]);
    for(let row=0;row<classroomRows;row++){
      const z=near+5.0+row*2.45;
      box(width-2.1,.077,.17,centerX,height-.17,z,palette.light);
      for(let col=0;col<classroomSeatsPerRow;col++){
        const x=centerX+(col-1)*3.15;
        box(1.40,.08,.76,x,.76,z,'#b6a18a');
        for(const dx of [-.58,.58])box(.055,.70,.55,x+dx,.37,z,trim);
        chair(builder,x,basement,z+.76,true,'#575f65');
        basementCollision.push([x-.7,x+.7,z-.38,z+1.0]);
        if((row+col+index)%2)continue;
        const student=index*classroomRows*classroomSeatsPerRow+row*classroomSeatsPerRow+col;
        addSeatedStudent(builder,{x,z:z+.76,floor:basement,yaw:Math.PI,index:student});
        box(.28,.022,.235,x,.812,z+.19,student%3?'#e4ddc9':'#76828a');
        if(student%3===0)box(.28,.17,.026,x,.89,z+.08,'#6e7e84');
      }
    }
  }

  function furniture(builder,floor,collision,x,z,yaw){
    const sin=Math.sin(yaw), cos=Math.cos(yaw);
    function place(geometry,dx,y,dz,color){
      builder.add(geometry.rotateY(yaw).translate(x+dx*cos+dz*sin,floor+y,z-dx*sin+dz*cos),color);
    }
    const block=(w,h,d,dx,y,dz,color)=>place(new T.BoxGeometry(w,h,d),dx,y,dz,color);
    const cushion=(w,h,d,r,dx,y,dz,color)=>place(new RoundedBoxGeometry(w,h,d,1,r),dx,y,dz,color);
    function solid(dx,dz,width,depth){
      const cx=x+dx*cos+dz*sin,cz=z-dx*sin+dz*cos;
      const halfX=(width*Math.abs(cos)+depth*Math.abs(sin))/2;
      const halfZ=(width*Math.abs(sin)+depth*Math.abs(cos))/2;
      collision.push([cx-halfX,cx+halfX,cz-halfZ,cz+halfZ]);
    }
    return {place,block,cushion,solid};
  }

  function couch(builder,floor,collision,x,z,yaw,upholstery){
    const {block,cushion,solid}=furniture(builder,floor,collision,x,z,yaw);
    cushion(2.68,.27,.92,.08,0,.245,0,'#42484a');
    cushion(2.43,.59,.21,.08,0,.63,-.353,upholstery);
    for(const side of [-1,1]){
      cushion(.22,.46,.90,.08,side*1.225,.47,0,upholstery);
      for(const dz of [-.33,.33])block(.092,.13,.093,side*1.10,.07,dz,'#343538');
    }
    for(const dx of [-.72,0,.72]){
      cushion(.69,.16,.65,.052,dx,.44,.10,upholstery);
      cushion(.69,.42,.13,.052,dx,.685,-.235,upholstery);
    }
    solid(0,0,2.68,.94);
  }

  function furnishGallery(builder){
    function studySeat(x,z,yaw,index){
      const {place,block,cushion,solid}=furniture(builder,third,galleryCollision,x,z,yaw);
      const fabric=index%2?'#837c73':'#777269', shade=index%2?'#6e685f':'#655f57';
      cushion(.91,.99,.185,.065,0,.79,-.365,fabric);
      cushion(.78,.155,.70,.053,0,.435,.025,'#45484b');
      for(const side of [-1,1]){
        cushion(.13,.37,.75,.060,side*.399,.55,.002,shade);
        block(.055,.28,.071,side*.33,.145,-.26,'#33393b');
        block(.055,.28,.071,side*.33,.145,.28,'#33393b');
      }
      for(let i=0;i<22;i++){
        const y=.374+i*.038, color=i%4===1?'#a49a8c':shade;
        block(.795,.010,.004,0,y,-.459,color);
      }
      block(.044,.30,.05,.49,.575,.274,'#33383b');
      block(.152,.045,.056,.55,.708,.274,'#33383b');
      place(new T.CylinderGeometry(1,1,.049,24).scale(.273,1,.342),.586,.742,.315,'#e8e4da');
      solid(0,-.03,.91,.91);
      solid(.586,.315,.55,.69);
    }
    for(const [index,z] of [126.8,129.65,132.5,135.35,138.2].entries()){
      studySeat(opening.left-1.05,z,0,index);
      studySeat(opening.right+1.05,z,Math.PI,index);
    }
    for(const [z,color] of [[127.9,'#657077'],[132.5,'#67655e'],[137.1,'#657077']]){
      couch(builder,third,galleryCollision,34.2,z,Math.PI/2,color);
      couch(builder,third,galleryCollision,60.9,z,-Math.PI/2,color);
    }
  }

  function addClassroom(builder,glazing,outerX,hallX,farZ){
    const nearZ=124.1, doorZ=135.05, doorWidth=1.14;
    const width=Math.abs(hallX-outerX), centerX=(hallX+outerX)/2;
    const roomHeight=ceiling-third-.2, towardHall=Math.sign(hallX-outerX);
    const wall='#b5ada0', trim='#4c5052';
    const box=(w,h,d,x,y,z,color)=>builder.box(w,h,d,x,third+y,z,color);
    const endWall=(z)=>box(width,roomHeight,.19,centerX,roomHeight/2,z,wall);
    endWall(nearZ);
    endWall(farZ);
    box(width,.026,farZ-nearZ,centerX,.014,(nearZ+farZ)/2,'#777672');
    galleryCollision.push([Math.min(hallX,outerX)-.095,Math.max(hallX,outerX)+.095,nearZ-.095,farZ+.095]);

    function wallBand(from,to,bottom,top,color=wall,depth=.19){
      box(depth,top-bottom,to-from,hallX,(bottom+top)/2,(from+to)/2,color);
    }
    const windowStart=127.35,windowEnd=131.45,sill=.89,windowTop=2.64;
    const doorStart=doorZ-doorWidth/2,doorEnd=doorZ+doorWidth/2,doorTop=2.3;
    wallBand(nearZ,windowStart,0,roomHeight);
    wallBand(windowStart,windowEnd,0,sill);
    wallBand(windowStart,windowEnd,windowTop,roomHeight);
    wallBand(windowEnd,doorStart,0,roomHeight);
    wallBand(doorEnd,farZ,0,roomHeight);
    wallBand(doorStart,doorEnd,doorTop,roomHeight);
    for(const y of [sill,windowTop])wallBand(windowStart,windowEnd,y-.035,y+.035,trim,.23);
    const windowMiddle=(windowStart+windowEnd)/2;
    for(const z of [windowStart,windowMiddle,windowEnd]){
      wallBand(z-.034,z+.034,sill,windowTop,trim,.23);
    }
    glazing.push(new T.BoxGeometry(.024,windowTop-sill,windowEnd-windowStart)
      .translate(hallX,third+(sill+windowTop)/2,windowMiddle));

    const doorWood='#765d4b', doorGlassZ=doorZ-.14;
    const visionStart=doorGlassZ-.14,visionEnd=doorGlassZ+.14,visionBottom=1.43,visionTop=2.015;
    wallBand(doorStart,doorEnd,.025,visionBottom,doorWood,.10);
    wallBand(doorStart,doorEnd,visionTop,doorTop,doorWood,.10);
    wallBand(doorStart,visionStart,visionBottom,visionTop,doorWood,.10);
    wallBand(visionEnd,doorEnd,visionBottom,visionTop,doorWood,.10);
    glazing.push(new T.BoxGeometry(.022,visionTop-visionBottom,.28)
      .translate(hallX,third+(visionBottom+visionTop)/2,doorGlassZ));
    for(const z of [doorStart,doorEnd])wallBand(z-.045,z+.045,.015,doorTop,trim,.24);
    wallBand(doorStart-.045,doorEnd+.045,doorTop-.045,doorTop+.045,trim,.24);
    box(.025,.22,doorWidth-.14,hallX+towardHall*.056,.16,doorZ,'#787778');
    box(.05,.125,.075,hallX+towardHall*.07,1.03,doorZ+.39,trim);
    box(.105,.038,.155,hallX+towardHall*.11,1.04,doorZ+.335,'#bbb9b2');

    // Front teaching wall, lectern and rows of desks face the same direction.
    box(width-1.85,1.34,.08,centerX,1.77,nearZ+.137,'#53565a');
    box(width-2,1.19,.035,centerX,1.77,nearZ+.184,'#dddeda');
    box(width-1.9,.047,.13,centerX,1.10,nearZ+.185,'#71777a');
    box(.66,1.02,.51,centerX-1.65,.51,nearZ+1.22,'#60554b');
    box(.71,.08,.56,centerX-1.65,1.045,nearZ+1.22,'#444b50');
    for(let z=128.55;z<farZ-1.30;z+=2.25){
      box(width-1.7,.056,.15,centerX,roomHeight-.10,z,'#fff1d4');
      for(const x of [centerX-2.22,centerX-.74,centerX+.74,centerX+2.22]){
        box(1.26,.065,.58,x,.76,z,'#b9a285');
        for(const dx of [-.52,.52])box(.042,.72,.048,x+dx,.36,z+.18,trim);
        chair(builder,x,third,z+.69,true,'#565d61');
      }
    }
  }

  function buildVendingMachine(builder,glazing){
    const {x,z,width,depth,height}=vending;
    const edge=z-depth/2, shell='#29383b', frame='#333b3f';
    const box=(w,h,d,dx,y,dz,color)=>builder.box(w,h,d,x+dx,third+y,z+dz,color);
    box(width,height,.13,0,height/2,.35,shell);
    for(const side of [-1,1])box(.095,height,depth,side*(width-.095)/2,height/2,0,shell);
    box(width,.255,depth,0,height-.1275,0,'#34545a');
    box(width,.46,depth,0,.23,0,frame);
    box(.265,1.40,depth,.489,1.15,0,frame);
    box(.18,.105,.033,.489,1.54,-depth/2-.018,'#9ab8a0');
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      box(.036,.028,.023,.439+col*.05,1.42-row*.044,-depth/2-.014,'#b8c3bc');
    }
    box(.16,.046,.024,.489,1.19,-depth/2-.016,'#13191c');
    box(.72,.21,.026,-.12,.28,-depth/2-.014,'#15191a');
    const drinks=['#a85342','#cead56','#65869c','#688a68','#b76c48','#a7bcc0'];
    for(let row=0;row<4;row++){
      const y=.54+row*.31;
      box(1.015,.044,.59,-.11,y,-.072,'#77848a');
      for(let col=0;col<6;col++){
        const dx=-.526+col*.166;
        const can=new T.CylinderGeometry(.048,.048,.133,9);
        builder.add(can.translate(x+dx,third+y+.09,edge+.20),drinks[(row*2+col)%drinks.length]);
        builder.add(new T.CylinderGeometry(.043,.043,.01,9)
          .translate(x+dx,third+y+.161,edge+.20),'#b3b7b7');
      }
    }
    glazing.push(new T.BoxGeometry(1.015,1.36,.017).translate(x-.11,third+1.145,edge+.012));
    galleryCollision.push([x-width/2,x+width/2,z-depth/2,z+depth/2]);
  }

  function addVendingHeader(group){
    const canvas=document.createElement('canvas');
    canvas.width=256;
    canvas.height=48;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#34545a';
    ctx.fillRect(0,0,256,48);
    ctx.fillStyle='#e7eddf';
    ctx.font='bold 30px sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText('DRINKS',128,25);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const header=new T.Mesh(new T.PlaneGeometry(1.24,.213),new T.MeshBasicMaterial({map}));
    header.rotation.y=Math.PI;
    header.position.set(vending.x,third+vending.height-.1275,vending.z-vending.depth/2-.012);
    group.add(header);
  }

  function addLight(parent,x,y,z,intensity){
    const light=new T.PointLight('#fff1d4',intensity,25,2);
    light.position.set(x,y,z);
    parent.add(light);
  }

  function buildWorkstations(builder){
    const screenPanes=[], hands=[];
    const charcoal='#2b3035', desk='#e2dacf', steel='#53575a', top=rise+.77;
    let stationCount=0, studentCount=0;
    function bank(x,z,rows,occupied){
      const length=rows*1.28+.22;
      const box=(w,h,d,dx,y,dz,color)=>builder.box(w,h,d,x+dx,y,z+dz,color);
      box(2.98,.024,length+.64,0,rise+.013,0,'#79766e');
      for(let row=0;row<=rows;row++){
        const stripe=(row-rows/2)*1.28;
        box(2.95,.003,.44,.014,rise+.027,stripe,row%2?'#837d75':'#6a6762');
      }
      box(1.44,.08,length,0,top,0,desk);
      for(const side of [-1,1]){
        const end=side*(length/2-.11);
        for(const dx of [-.61,.61])box(.075,.75,.085,dx,rise+.38,end,steel);
        box(1.27,.052,.065,0,rise+.43,end,steel);
      }
      studyCollision.push([x-.72,x+.72,z-length/2,z+length/2]);
      for(let row=0;row<rows;row++)for(const side of [-1,1]){
        const dz=(row-(rows-1)/2)*1.28;
        const idx=row*2+Number(side>0);
        const seated=occupied.includes(idx);
        const seatX=side*(seated?1.015:1.19);
        box(.08,.32,.55,side*.115,top+.33,dz,charcoal);
        box(.065,.21,.06,side*.105,top+.18,dz+.01,steel);
        box(.21,.027,.28,side*.19,top+.056,dz+.01,charcoal);
        box(.18,.028,.36,side*.50,top+.062,dz,charcoal);
        for(const offset of [-.061,0,.061])box(.022,.006,.319,side*.50+offset,top+.078,dz,'#535961');
        box(.18,.012,.134,side*.51,top+.048,dz+side*.30,'#848079');
        builder.add(new T.SphereGeometry(.05,8,5).scale(1,.50,.62)
          .translate(x+side*.51,top+.065,z+dz+side*.30),charcoal);
        const screen=new T.PlaneGeometry(.498,.277).rotateY(side*Math.PI/2)
          .translate(x+side*.156,top+.33,z+dz);
        const tile=(stationCount++%4)/4, uv=screen.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setX(i,tile+(.004+uv.getX(i)*.992)/4);
        screenPanes.push(screen);
        box(.47,.085,.49,seatX,rise+.476,dz,'#45484b');
        builder.add(new T.SphereGeometry(1,10,7).scale(.083,.32,.247)
          .translate(x+seatX+side*.23,rise+.77,z+dz),'#44494e');
        box(.11,.37,.10,seatX,rise+.24,dz,steel);
        for(const [dx,dcz] of [[-.20,0],[.20,0],[0,-.20],[0,.20]]){
          box(.105,.055,.105,seatX+dx,rise+.05,dz+dcz,charcoal);
        }
        box(.44,.045,.067,seatX,rise+.073,dz,steel);
        box(.067,.045,.44,seatX,rise+.073,dz,steel);
        studyCollision.push([x+seatX-.25,x+seatX+.25,z+dz-.25,z+dz+.25]);
        if(!seated)continue;
        addSeatedStudent(builder,{x:x+seatX,z:z+dz,floor:rise,yaw:-side*Math.PI/2,index:studentCount++,hands});
      }
    }
    // The stair landing keeps its middle aisle open to the elevator and both galleries.
    bank(43.1,146.65,3,[0,3,4]);
    bank(52.55,146.65,3,[1,2,5]);
    bank(53.5,118.9,2,[0,3]);
    bank(32.7,147.63,2,[0,3]);
    return {screenPanes,hands,stationCount,studentCount};
  }

  function addWorkstationDetails(group,stations){
    const canvas=document.createElement('canvas');
    canvas.width=384;
    canvas.height=64;
    const ctx=canvas.getContext('2d');
    for(let tile=0;tile<4;tile++){
      ctx.save();
      ctx.translate(tile*96,0);
      ctx.fillStyle=['#c5d5df','#344551','#b7b89d','#7a9cac'][tile];
      ctx.fillRect(0,0,96,64);
      ctx.fillStyle='#273a4b';
      ctx.fillRect(0,0,96,7);
      ctx.fillStyle=tile===1?'#7bbcaa':'#eae6dc';
      ctx.fillRect(8+tile*2,13,73-tile*5,44);
      ctx.fillStyle=tile===1?'#3c695e':'#9ca7a9';
      for(let line=0;line<6;line++)ctx.fillRect(15+tile*2,18+line*5,23+(line*13+tile*7)%32,2);
      ctx.restore();
    }
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const screens=new T.Mesh(mergeGeometries(stations.screenPanes),new T.MeshBasicMaterial({map,toneMapped:false}));
    screens.name='WALC workstation displays';
    group.add(screens);
    for(const pane of stations.screenPanes)pane.dispose();
    const hands=new T.InstancedMesh(new T.SphereGeometry(1,8,5),
      new T.MeshLambertMaterial({color:'#fff'}),stations.hands.length);
    hands.name='WALC students typing';
    const hand=new T.Object3D(), color=new T.Color();
    hand.scale.set(.057,.022,.034);
    for(const [index,entry] of stations.hands.entries()){
      hands.setColorAt(index,color.set(entry.skin));
    }
    hands.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(hands);
    let lastTick=-1;
    function update(time){
      const tick=Math.floor(time*18);
      if(tick===lastTick)return;
      lastTick=tick;
      for(const [index,entry] of stations.hands.entries()){
        const tap=.5+.5*Math.sin(time*(8+index%3)+index*1.8);
        hand.position.set(entry.x,entry.y+tap*.024,entry.z);
        hand.updateMatrix();
        hands.setMatrixAt(index,hand.matrix);
      }
      hands.instanceMatrix.needsUpdate=true;
    }
    update(0);
    return {update,stationCount:stations.stationCount,studentCount:stations.studentCount};
  }

  function studyGeometry(){
    const b=landmarkBuilder(root,{x:0,y:0,z:0},material);
    const {box}=b,p=palette;
    const glazing=[];
    const stations=buildWorkstations(b);
    const front=125,back=145.5,east=37.77;
    const ceilingHeight=third-rise-.26;
    function glassPanel(x0,x1,z0,z1,transomHeight){
      const across=z0===z1, length=Math.hypot(x1-x0,z1-z0);
      const y=rise+ceilingHeight/2, x=(x0+x1)/2, z=(z0+z1)/2;
      studyCollision.push([x0-.06,x1+.06,z0-.06,z1+.06]);
      glazing.push(new T.BoxGeometry(across?length:.025,ceilingHeight-.12,across?.025:length).translate(x,y,z));
      for(const offset of [.055,transomHeight,ceilingHeight-.12]){
        box(across?length:.10,.09,across?.10:length,x,rise+offset,z,p.steel);
      }
      const bays=Math.ceil(length/2.3);
      for(let i=0;i<=bays;i++){
        const t=i/bays;
        box(.075,ceilingHeight,.075,T.MathUtils.lerp(x0,x1,t),y,T.MathUtils.lerp(z0,z1,t),p.steel);
      }
    }
    function glassDoor(x,[from,to],transomHeight){
      const top=ceilingHeight-.12, center=(from+to)/2, width=to-from;
      glazing.push(new T.BoxGeometry(.025,top-transomHeight,width)
        .translate(x,rise+(top+transomHeight)/2,center));
      for(const height of [transomHeight,top]){
        box(.12,.064,width,x,rise+height,center,p.steel);
      }
    }
    const quietDoor=[142.12,143.92], quietTransom=3.39;
    for(const [x0,x1,z0,z1] of [
      [23.15,east,front,front],[23.15,east,back,back],
      [east,east,front,quietDoor[0]],[east,east,quietDoor[1],back],
    ])glassPanel(x0,x1,z0,z1,quietTransom);
    glassDoor(east,quietDoor,quietTransom);
    const muralX=30.5,muralY=rise+4.25,muralWidth=6.1,muralHeight=muralWidth*2/3;
    box(10.7,ceilingHeight,.15,muralX,rise+ceilingHeight/2,front+.14,'#c3ab87');
    box(10.7,1.15,.09,muralX,rise+.575,front+.24,'#5f4938');
    box(10.77,.12,.16,muralX,rise+1.2,front+.24,'#705641');
    box(muralWidth+.30,muralHeight+.30,.15,muralX,muralY,front+.29,'#574331');
    box(muralWidth+.12,muralHeight+.12,.038,muralX,muralY,front+.373,'#a08051');
    // Keep the stair exit and desk on the same centerline.
    const deskX=(stair.left+stair.right)/2, deskZ=119.2;
    box(2.45,.92,.81,deskX,rise+.46,deskZ,p.wood);
    box(2.55,.10,.92,deskX,rise+.96,deskZ,'#363c40');
    box(2.12,.47,.035,deskX,rise+.56,deskZ+.418,'#a28668');
    box(.49,.32,.059,deskX-.46,rise+1.29,deskZ-.10,p.steel);
    box(.068,.15,.063,deskX-.46,rise+1.08,deskZ-.10,p.steel);
    box(.29,.024,.19,deskX-.46,rise+1.02,deskZ-.10,p.steel);
    box(.27,.025,.34,deskX+.74,rise+1.025,deskZ+.16,'#e2ded1');
    studyCollision.push([deskX-.28,deskX+.28,deskZ-1.08,deskZ-.62]);
    studyCollision.push([deskX-1.275,deskX+1.275,deskZ-.46,deskZ+.46]);
    box(14.73,.03,20.60,30.43,rise+.024,134.79,'#797a71');
    for(const z of [125,130,135,140,145]){
      box(.27,5.4,.33,23.14,rise+2.7,z,p.steel);
      box(.31,.18,4.85,23.17,rise+.74,z-2.44,p.wood);
      box(.13,.08,4.76,23.14,rise+3.64,z-2.48,p.steel);
    }
    for(const z of [126.2,131.5,137.2,143.2]){
      box(14.6,.30,.18,30.5,11.25,z,p.steel);
      for(const dx of [-5,-2.5,0,2.5,5]){
        b.add(new T.BoxGeometry(2.58,.12,.14).rotateZ(dx<0?.24:-.24).translate(30.5+dx,11.46,z),p.steel);
      }
      box(9,.053,.15,30.35,11.08,z,p.light);
    }
    // Wide, low reading tables and paired lamps seen in Purdue's Reading Room photos.
    for(const x of [26.2,30.7,35.15])for(const z of [128.2,134.2,140.5]){
      box(1.48,.12,3.62,x,rise+.79,z,p.wood);
      studyCollision.push([x-.74,x+.74,z-1.81,z+1.81]);
      for(const dz of [-1.48,1.48])box(1.23,.71,.13,x,rise+.36,z+dz,p.wood);
      for(const dz of [-1.26,0,1.26])for(const dx of [-1.05,1.05]){
        chair(b,x+dx,rise,z+dz,false,'#524843');
      }
      for(const dz of [-1.19,1.19]){
        box(.12,.39,.12,x,rise+1.04,z+dz,p.steel);
        box(.47,.11,.30,x,rise+1.27,z+dz,'#ded4b7');
      }
    }
    const stacksWallX=56.25, stacksFront=123, stacksBack=142.6;
    const stacksDoor=[139.9,141.8], stacksTransom=2.65;
    for(const [from,to] of [[stacksFront,stacksDoor[0]],[stacksDoor[1],stacksBack]]){
      glassPanel(stacksWallX,stacksWallX,from,to,stacksTransom);
    }
    for(const z of [stacksFront,stacksBack]){
      glassPanel(stacksWallX,right,z,z,stacksTransom);
    }
    glassDoor(stacksWallX,stacksDoor,stacksTransom);
    for(const x of [57.2,60.4,63.6,66.8])for(const z of [127.0,134.4]){
      box(.71,2.14,5.42,x,rise+1.07,z,'#725e4a');
      studyCollision.push([x-.36,x+.36,z-2.71,z+2.71]);
      for(let shelf=0;shelf<4;shelf++){
        for(let slot=0;slot<17;slot++){
          const colors=['#566779','#92734f','#856459','#4d6d65','#a39672'];
          box(.075,.21,.21+((slot*5)%4)*.015,x-.375,rise+.34+shelf*.43,z-2.43+slot*.30,colors[(slot+shelf*3)%colors.length]);
        }
      }
    }
    // Lightweight west-facing view beyond the glass line at the original tower bearing.
    box(107,.24,99,-30.5,-.14,136,'#777d6a');
    box(6.8,24.7,6.8,-22.7,12.25,146,'#815c50');
    box(7.09,.68,7.09,-22.7,24.80,146,p.concrete);
    box(5.4,5.6,5.4,-22.7,27.80,146,'#837670');
    const clock=new T.CylinderGeometry(1.30,1.30,.15,24).rotateZ(Math.PI/2)
      .translate(-19.92,27.8,146);
    b.add(clock,'#ece2bd');
    box(.19,1.18,.11,-19.82,27.75,146,p.steel);
    box(.19,.105,.83,-19.82,27.8,146.34,p.steel);
    b.add(new T.ConeGeometry(4.25,6.4,4).rotateY(Math.PI/4).translate(-22.7,33.5,146),'#61524e');
    const group=b.finish('WALC Reading Room, stacks and west view');
    group.children[0].castShadow=false;
    addGlazing(group,glazing,.24);
    workstations=addWorkstationDetails(group,stations);
    addWallPhoto(group,muralUrl,'WALC Reading Room mural',muralWidth,muralHeight,muralX,muralY,front+.40);
    administrator=person('#4d5e68','#a77a62',0,{backpack:false});
    administrator.model.name='WALC administrator';
    administrator.model.position.set(deskX,rise,deskZ-.85);
    administrator.pose(0,false);
    administrator.gesture(-.65,-.54,.09,-.09);
    group.add(administrator.model);
    const backdrop=new T.BoxGeometry(107,44,100).translate(-30.5,21,136);
    const points=backdrop.getAttribute('position');
    const colors=new Float32Array(points.count*3);
    const horizon=new T.Color('#bdc7c9'),zenith=new T.Color('#778d9f'),color=new T.Color();
    for(let i=0;i<points.count;i++){
      color.copy(horizon).lerp(zenith,Math.max(0,points.getY(i))/43).toArray(colors,i*3);
    }
    backdrop.setAttribute('color',new T.BufferAttribute(colors,3));
    group.add(new T.Mesh(backdrop,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
    addLight(group,29,rise+3.9,132,60);
    addLight(group,32,rise+3.9,141,50);
    addLight(group,62,rise+3.35,133,42);
    return group;
  }

  function free(group){
    if(!group)return;
    group.removeFromParent();
    group.traverse(mesh=>{
      if(!mesh.isMesh)return;
      if(mesh.isInstancedMesh)mesh.dispose();
      mesh.geometry.dispose();
      if(mesh.material!==material){
        mesh.material.map?.dispose();
        mesh.material.dispose();
      }
    });
  }
  function onStairs(x,z){
    return x>=stair.left+.22&&x<=stair.right-.22&&z>stair.front&&z<stair.back;
  }
  function stairSurface(z,height){
    let nearest=Infinity;
    for(const flight of flights){
      const {from,to,low,high}=flight.find(section=>z>section.to)??flight.at(-1);
      // Keep the walking surface continuous while the visible treads stay stepped.
      const surface=T.MathUtils.lerp(low,high,(from-z)/(from-to));
      if(Math.abs(surface-height)<Math.abs(nearest-height))nearest=surface;
    }
    return nearest;
  }
  function deckSurface(height){
    if(height>(rise+third)/2)return third;
    if(height>rise/2)return rise;
    return height<basement/2?basement:0;
  }
  function clearStudyRoom(){
    administrator?.model.removeFromParent();
    administrator?.dispose();
    administrator=null;
    free(studyRoom);studyRoom=null;studyCollision.length=0;workstations=null;
  }
  function addCouchBlur(){
    // Use a soft sprite in the 3D scene so the player and camera share the same view.
    const canvas=document.createElement('canvas');
    canvas.width=96;
    canvas.height=96;
    const ctx=canvas.getContext('2d');
    ctx.filter='blur(6px)';
    for(const [x,y,w,h,angle,color] of [
      [29,65,16,12,-.55,'#353b47'],
      [46,48,17,14,-.48,'#745351'],
      [65,35,10,11,0,'#b18464'],
    ]){
      ctx.fillStyle=color;
      ctx.beginPath();
      ctx.ellipse(x,y,w,h,angle,0,Math.PI*2);
      ctx.fill();
    }
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    couchBlur=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
    couchBlur.scale.set(1.94,1.94,1);
    couchBlur.name='Blurred WALC couch NPC';
    shell.add(couchBlur);
  }

  function clearCouchNpc(){
    couchNpc?.model.removeFromParent();
    couchNpc?.dispose();
    couchNpc=null;
    if(couchBlur){
      couchBlur.removeFromParent();
      couchBlur.material.map.dispose();
      couchBlur.material.dispose();
      couchBlur=null;
    }
  }

  function nearCouchNpc(position){
    const nearby=Boolean(couchNpc)&&elevation>=third&&
      Math.hypot(position.x-couchSpot.x,position.z-couchSpot.z)<3;
    if(nearby)couchEncountered=true;
    else if(couchEncountered){
      couchBlurred=true;
      couchDismissed=false;
      couchEncountered=false;
    }
    return nearby&&!couchDismissed;
  }

  function respondToCouchNpc(position,report){
    if(!nearCouchNpc(position))return false;
    if(report){
      couchReported=true;
      couchEncountered=false;
      clearCouchNpc();
    }else{
      couchDismissed=true;
      couchBlurred=true;
      couchNpc.model.visible=false;
    }
    return true;
  }

  function update(time){
    if(elevation>rise/2)workstations?.update(time);
    if(!couchNpc)return;
    const model=couchNpc.model;
    const visible=elevation>third-1.55;
    model.visible=visible&&!couchBlurred;
    if(couchBlur)couchBlur.visible=visible;
    if(!visible)return;
    const pulse=Math.sin(time*8.5);
    couchNpc.pose(0,false,false,.39,0,time);
    couchNpc.gesture(-1.02,-.95,-.06,.06);
    model.position.set(couchSpot.x+.17*pulse,third+.035,couchSpot.z);
    model.rotation.set(.38+.10*pulse,Math.PI/2,0,'YXZ');
    if(couchBlurred){
      if(!couchBlur)addCouchBlur();
      couchBlur.position.set(model.position.x,third+.88+.045*pulse,couchSpot.z);
      couchBlur.material.rotation=.075*pulse;
    }
  }
  return {
    exterior:[20.75,exitZ],spawn:[24.5,exitZ],exit:[23.9,exitZ],lookAt:[51,exitZ],
    exitHalfWidth,
    get floor(){return base+elevation;},
    get level(){return elevation>=third?'third':elevation>=rise?'upper':elevation<0?'basement':'main';},
    enter(){
      if(!shell){
        shell=shellGeometry();
        // Set up the study floor and its lights during the entrance transition.
        studyRoom=studyGeometry();
      }
      elevation=0;
      root.visible=true;
    },
    hide(){
      if(!root.visible)return;
      root.visible=false;
      clearStudyRoom();
      clearCouchNpc();
      if(couchEncountered)couchBlurred=true;
      couchDismissed=false;
      couchEncountered=false;
      free(shell);shell=null;basementCollision.length=0;shellCollision.length=0;galleryCollision.length=0;
    },
    update,
    nearCouchNpc,
    respondToCouchNpc,
    stairMotion(x,z,y,dz){
      if(!onStairs(x,z)||Math.abs(dz)<.001)return 0;
      const height=y-base-.30;
      const surface=stairSurface(z,height);
      if(Math.abs(height-surface)>.24)return 0;
      const ahead=T.MathUtils.clamp(z+Math.sign(dz)*.025,stair.front,stair.back);
      const change=stairSurface(ahead,surface)-surface;
      return Math.abs(change)>.001?Math.sign(change):0;
    },
    surfaceAt(x,z,y){
      const height=y-base-.30;
      elevation=onStairs(x,z)?stairSurface(z,height):deckSurface(height);
      return base+elevation;
    },
    blocked(x,z,y){
      if(x<left+.29||x>right-.29||z<front+.29||z>back-.29)return true;
      const height=y-base-.30, deck=deckSurface(height);
      if(deck>=0&&Math.abs(x-elevator.x)<elevator.halfWidth+.21&&z>elevator.z-elevator.halfDepth-.21)return true;
      const stairRail=z>stair.front&&z<stair.back&&
        (Math.abs(x-stair.left)<.22||Math.abs(x-stair.right)<.22);
      if(stairRail)return true;
      if(onStairs(x,z))return Math.abs(stairSurface(z,height)-height)>1.5;
      const inStairLane=x>=stair.left+.22&&x<=stair.right-.22;
      const hitsAtriumRail=x>opening.left-.15&&x<opening.right+.15&&z>opening.front-.15&&z<opening.back+.15;
      if(deck>=0&&hitsAtriumRail&&(!inStairLane||deck===third&&z>=stair.back))return true;
      const solids=deck===basement?basementCollision:deck===rise?studyCollision:deck===third?galleryCollision:shellCollision;
      return solids.some(([x0,x1,z0,z1])=>x>x0-.21&&x<x1+.21&&z>z0-.21&&z<z1+.21);
    },
    stats(){
      return {shell:Boolean(shell),studyRoom:Boolean(studyRoom),
        basementClassrooms:shell?basementRooms.length:0,
        basementSeats:shell?basementRooms.length*classroomRows*classroomSeatsPerRow:0,
        basementStudents:shell?basementRooms.length*classroomRows*classroomSeatsPerRow/2:0,
        basementStudyStudents:shell?basementStudyTables.length*2:0,firstFloorClassrooms:shell?firstFloorRooms.length:0,
        workstations:workstations?.stationCount??0,studyingStudents:workstations?.studentCount??0,
        couchNpcX:couchNpc?.model.visible?couchNpc.model.position.x:null,
        couchBlurX:couchBlur?.visible?couchBlur.position.x:null,couchReported};
    },
  };
}
