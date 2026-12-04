import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

export const saintTomsId=117396617;
export const saintTomsHeight=21.33;

const brick='#835346', towerBrick='#8f5b49', darkBrick='#674339';
const stone='#b7a48d', roof='#73473a', coping='#68584c';
const charcoal='#414547', blue='#526c77', darkGlass='#314552';

function extrude(b,outline,bottom,top,color,finish){
  const plan=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
  b.add(new T.ExtrudeGeometry(plan,{depth:top-bottom,bevelEnabled:false})
    .rotateX(-Math.PI/2).translate(0,bottom,0),color,finish);
}

function facet(b,vertices,color,finish=0){
  const position=[];
  for(let i=1;i<vertices.length-1;i++)position.push(...vertices[0],...vertices[i],...vertices[i+1]);
  const surface=new T.BufferGeometry();
  surface.setAttribute('position',new T.Float32BufferAttribute(position,3));
  surface.computeVertexNormals();
  b.add(surface,color,finish);
}

function face(b,x,z,yaw){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return (w,h,d,u,y,v,color,finish=0)=>{
    b.box(w,h,d,x+u*c+v*s,y,z-u*s+v*c,color,finish,yaw);
  };
}

function pane(on,u,y,w,h,{bands=3,stained=false}={}){
  on(w+.15,h+.16,.14,u,y,.048,stone,3);
  on(w,h,.052,u,y,.129,darkGlass);
  if(stained){
    const colors=['#769496','#897c56','#76667e','#5e748d'];
    for(let row=0;row<bands;row++)for(let col=0;col<2;col++){
      on(w/2-.07,h/bands-.075,.025,u+(col-.5)*w/2,
        y+(row+.5-bands/2)*h/bands,.158,colors[(row*3+col)%colors.length]);
    }
  }
  for(let row=1;row<bands;row++){
    on(w,.072,.065,u,y+(row/bands-.5)*h,.166,stone,3);
  }
  on(.067,h,.064,u,y,.170,stone,3);
  on(w+.19,.115,.22,u,y-h/2-.066,.097,coping,3);
}

function canopy(b,x,z,w,y){
  b.box(w,.34,1.97,x,y,z,charcoal);
  b.box(w-.14,.061,1.87,x,y-.185,z,stone,3);
  for(const offset of [-w*.44,w*.44]){
    b.box(.16,y-.1,.17,x+offset,y/2,z-.79,charcoal);
  }
  b.box(.37,.06,.20,x,y-.197,z-.35,'#e0b794');
}

function originalChurch(b){
  // The gable faces State Street. The lower walls below it follow the original nave.
  const left=13.35,right=30.66,mid=22.35,north=511.98,south=551.32;
  const eave=9.58,ridge=13.10;
  extrude(b,[[13.35,514.3],[15.44,514.3],[15.44,511.97],[30.68,512.10],
    [30.70,550.7],[15.50,550.5],[15.50,549.00],[10.22,549.00],
    [10.27,538.94],[13.07,538.94]],-.42,eave,brick,1);
  facet(b,[[left,eave,north],[mid,ridge,north],[right,eave,north]],brick,1);
  facet(b,[[right,eave,south],[mid,ridge,south],[left,eave,south]],brick,1);
  facet(b,[[left-.19,eave,north-.13],[left-.19,eave,south+.17],[mid,ridge+.13,south+.17],[mid,ridge+.13,north-.13]],roof,2);
  facet(b,[[mid,ridge+.13,north-.13],[mid,ridge+.13,south+.17],[right+.20,eave,south+.17],[right+.20,eave,north-.13]],roof,2);
  for(const [x0,x1] of [[left,mid],[mid,right]]){
    const angle=Math.atan2((x0===left?1:-1)*(ridge-eave),x1-x0);
    const length=Math.hypot(x1-x0,ridge-eave);
    for(const z of [north-.11,south+.15]){
      b.add(new T.BoxGeometry(length+.22,.13,.28).rotateZ(angle)
        .translate((x0+x1)/2,(eave+ridge)/2+.07,z),coping,2);
    }
  }
  for(let i=0;i<25;i++){
    const z=north+i*1.62;
    for(const side of [-1,1]){
      b.add(new T.BoxGeometry(9.15,.041,.040).rotateZ(side*-.373)
        .translate(mid+side*4.48,11.39,z),coping,2);
    }
  }
  const front=face(b,22.9,511.98,Math.PI);
  front(12.15,.20,.33,0,.31,.12,stone,3);
  const west=face(b,13.27,529.67,-Math.PI/2);
  for(const u of [-6.52,-1.46,3.38]){
    pane(west,u,5.85,1.46,3.68,{bands:5,stained:true});
    pane(west,u,1.41,1.15,1.58,{bands:2});
  }
  const naveAnnex=face(b,10.16,544.05,-Math.PI/2);
  for(const u of [-2.9,0,2.9])pane(naveAnnex,u,2.97,1.14,2.51,{bands:4,stained:true});
}

function belfry(b){
  const x=12.69,z=518.27, width=4.67,depth=4.07,top=19.39;
  b.box(width,top+.42,depth,x,(top-.42)/2,z,towerBrick,1);
  b.box(width+.20,.16,depth+.20,x,6.48,z,stone,3);
  b.box(width+.19,.19,depth+.19,x,top-.12,z,darkBrick,1);
  b.box(width+.53,.24,depth+.47,x,top+.07,z,roof,2);
  b.box(width+.29,.08,depth+.27,x,top+.237,z,coping,2);
  for(const [fx,fz,yaw] of [
    [x,z-depth/2,Math.PI],[x-width/2,z,-Math.PI/2],[x,z+depth/2,0],[x+width/2,z,Math.PI/2],
  ]){
    const on=face(b,fx,fz,yaw);
    const center=16.22;
    on(1.70,4.18,.11,0,center,.049,stone,3);
    on(1.44,3.88,.11,0,center,.129,'#3f3b35');
    for(const u of [-.45,.45])on(.12,3.66,.08,u,center,.207,stone,3);
    for(const y of [14.47,15.07,17.36,17.95])on(1.30,.115,.08,0,y,.206,stone,3);
    on(.16,2.53,.079,0,16.20,.212,stone,3);
    on(.72,.145,.08,0,16.98,.221,stone,3);
    for(const u of [-.34,.34])for(const y of [14.78,17.66])on(.42,.105,.067,u,y,.217,stone,3);
  }
  b.box(.36,.16,.29,x,top+.32,z,coping,2);
  b.box(.15,1.64,.14,x,top+1.10,z,'#898b7f');
  b.box(.99,.145,.14,x,top+1.47,z,'#9c9a8d');
  b.box(.14,.145,.91,x,top+1.47,z,'#9c9a8d');
  // Small stone figure on the ledge beside the entrance.
  b.box(.84,.16,.51,x+1.68,4.32,z-2.07,stone,3);
  b.add(new T.CylinderGeometry(.16,.29,.86,9).translate(x+1.68,4.83,z-2.08),'#d2c3a9',3);
  b.add(new T.CapsuleGeometry(.10,.07,3,8).translate(x+1.68,5.37,z-2.13),'#d2c3a9',3);
  b.add(new T.CapsuleGeometry(.066,.24,3,8).rotateZ(.60).translate(x+1.49,5.00,z-2.11),'#cabc9f',3);
}

function modernChurch(b){
  const ring=[[30.57,514.45],[44.80,514.50],[46.91,522.43],[48.89,522.44],
    [52.79,532.99],[51.69,533.00],[48.91,542.23],[46.40,542.24],
    [44.33,549.52],[33.58,549.40],[33.54,558.86],[30.59,558.75]];
  extrude(b,ring,-.40,8.36,brick,1);
  extrude(b,ring,8.35,9.16,charcoal,2);
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i], [ex,ez]=ring[(i+1)%ring.length];
    const dx=ex-x,dz=ez-z,length=Math.hypot(dx,dz);
    if(length<2||i===ring.length-1)continue;
    const yaw=Math.atan2(-dz,dx)+Math.PI;
    const on=face(b,(x+ex)/2,(z+ez)/2,yaw);
    on(length+.055,.70,.068,0,8.73,.044,blue);
    on(length+.07,.147,.32,0,9.2,.079,charcoal);
    on(length+.04,.111,.12,0,8.34,.053,coping,2);
    const bays=Math.round(length/.56);
    for(let j=1;j<bays;j++)on(.066,.65,.071,(j/bays-.5)*length,8.72,.093,charcoal);
  }
  const north=face(b,36.4,514.52,Math.PI);
  north(3.15,4.39,.14,4.06,5.95,.093,stone,3);
  for(let row=0;row<9;row++)for(let col=0;col<2;col++){
    north(.23,.247,.074,4.06+(col-.5)*.38,4.57+row*.352,.187,(row+col)%3===0?blue:charcoal);
  }
  // The later side chapel's red roof rises away from its darker glass connector.
  const side=[[44.76,514.50],[46.88,522.42],[49.06,522.41],[52.80,532.98],[48.65,539.83],[45.80,534.23]];
  const base=10.57;
  const crest=x=>base+(x-44.76)*.365;
  extrude(b,side,8.59,base,brick,1);
  for(let i=0;i<side.length;i++){
    const [x,z]=side[i],[nx,nz]=side[(i+1)%side.length];
    facet(b,[[x,base,z],[x,crest(x),z],[nx,crest(nx),nz],[nx,base,nz]],brick,1);
  }
  const outline=new T.Shape(side.map(([x,z])=>new T.Vector2(x,-z)));
  const sloped=new T.ShapeGeometry(outline).rotateX(-Math.PI/2);
  const positions=sloped.attributes.position;
  for(let i=0;i<positions.count;i++)positions.setY(i,crest(positions.getX(i))+.026);
  sloped.computeVertexNormals();
  b.add(sloped,roof,2);
  const east=face(b,48.97,527.79,1.223);
  pane(east,-1.77,5.26,1.41,2.53,{bands:4,stained:true});
  pane(east,1.43,5.27,1.41,2.53,{bands:4,stained:true});
}

function parishWing(b){
  const ring=[[15.51,549.04],[33.56,549.41],[33.53,558.84],[47.02,558.95],
    [46.88,576.69],[15.18,576.35]];
  extrude(b,ring,-.46,6.15,darkBrick,1);
  extrude(b,ring,6.15,6.41,coping,2);
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[ex,ez]=ring[(i+1)%ring.length];
    const dx=ex-x,dz=ez-z,length=Math.hypot(dx,dz);
    if(length<5||i===0)continue;
    const yaw=Math.atan2(-dz,dx)+Math.PI;
    const on=face(b,(x+ex)/2,(z+ez)/2,yaw);
    const bays=Math.max(2,Math.round(length/3.62));
    for(let bay=0;bay<bays;bay++){
      const u=(bay+.5-bays/2)*length/bays;
      for(const h of [1.53,4.19])pane(on,u,h,1.28,1.43,{bands:2});
    }
  }
  b.box(3.0,.45,2.12,27.3,6.58,565.92,charcoal);
}

function entrance(b,ground){
  const x=18.2,z=512.32;
  const on=face(b,x,z,Math.PI);
  on(5.05,2.27,.13,0,1.18,.16,darkBrick,1);
  on(3.66,1.99,.055,0,1.23,.271,blue);
  for(const u of [-1.84,-.92,0,.92,1.84])on(.083,2.05,.06,u,1.23,.331,charcoal);
  for(const y of [.39,1.05,1.98,2.24])on(3.67,.068,.053,0,y,.343,charcoal);
  canopy(b,x,511.75,5.56,2.40);
  const grade=ground(x,509.65);
  for(let i=0;i<3;i++){
    const height=.13*(i+1);
    b.box(5.37,height,.44,x,grade+height*.5,509.57+i*.40,stone,3);
  }
  for(const dx of [-1.96,1.96]){
    const y=grade+.74;
    for(const pz of [509.4,510.37])b.box(.048,.71,.048,x+dx,y-.32,pz,'#80817a');
    b.add(new T.BoxGeometry(.047,.049,1.19).rotateX(-.22).translate(x+dx,y,509.88),'#9b9b91');
  }
  b.box(4.65,.99,2.05,25.68,.50,511.07,brick,1);
  b.box(4.65,.11,2.11,25.68,1.04,511.07,coping,3);
  const plantColors=['#546243','#494f38','#5d6a47'];
  for(let i=0;i<11;i++){
    const leafX=25.61+i*1.18,pz=512.75+Math.sin(i*1.42)*.26;
    const y=ground(leafX,pz);
    b.add(new T.IcosahedronGeometry(1,1).scale(.63,.47+.24*(i%3),.48)
      .translate(leafX,y+.42,pz),plantColors[i%3]);
  }
}

function signage(model){
  const canvas=document.createElement('canvas');
  canvas.width=950;canvas.height=160;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#d8c498';
  ctx.fillRect(30,26,52,103);
  ctx.fillStyle='#87584d';
  ctx.fillRect(52,34,7,84);ctx.fillRect(39,55,33,8);
  ctx.fillStyle='#d8c498';
  ctx.font='700 52px Georgia';
  ctx.fillText('ST. THOMAS AQUINAS',103,74,813);
  ctx.font='600 29px Georgia';
  ctx.fillText('THE CATHOLIC CENTER AT PURDUE',104,116,810);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const sign=new T.Mesh(new T.PlaneGeometry(8.25,1.37),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.14}));
  sign.position.set(35.94,5.63,514.40);
  sign.rotation.y=Math.PI;
  model.add(sign);
}

export function buildSaintToms(scene,world,material){
  const building=world.buildings.find(({id})=>id===saintTomsId);
  if(!building)return;
  const builder=landmarkBuilder(scene,{...building,x:0,z:0},material);
  originalChurch(builder);
  belfry(builder);
  modernChurch(builder);
  parishWing(builder);
  entrance(builder,(x,z)=>world.ground(x,z)-building.y+.29);
  const model=builder.finish('St. Thomas Aquinas Catholic Center at Purdue');
  signage(model);
  return model;
}
