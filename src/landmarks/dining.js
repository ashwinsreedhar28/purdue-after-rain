import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

export const mcdonaldBranches=[
  {id:256640455,branch:'Stadium Avenue',address:'605 W Stadium Ave.',arrival:[60,-294,.03],lookAt:[53,-273],sign:[78,-287]},
  {id:116427228,branch:'State Street',address:'124 E State St.',arrival:[756,642,.03],lookAt:[765,662],sign:[779,644]},
];

function drawGoldenArches(ctx,x,y,w,h){
  ctx.save();
  ctx.translate(x,y);ctx.scale(w/100,h/65);
  ctx.fillStyle='#ffcb26';
  ctx.beginPath();ctx.moveTo(3,64);
  ctx.bezierCurveTo(3,28,12,0,28,0);
  ctx.bezierCurveTo(40,0,47,15,50,31);
  ctx.bezierCurveTo(53,15,60,0,72,0);
  ctx.bezierCurveTo(88,0,97,28,97,64);
  ctx.lineTo(86,64);ctx.bezierCurveTo(86,28,79,5,72,5);
  ctx.bezierCurveTo(64,5,58,24,57,64);ctx.lineTo(43,64);
  ctx.bezierCurveTo(42,24,36,5,28,5);
  ctx.bezierCurveTo(21,5,14,28,14,64);
  ctx.closePath();ctx.fill();ctx.restore();
}

function signs(){
  function texture(w,h,draw){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d'));
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,alphaTest:.07});
  }
  const arches=texture(250,168,c=>drawGoldenArches(c,13,9,224,149));
  const wordmark=texture(512,135,c=>{
    drawGoldenArches(c,13,19,124,96);
    c.font='bold 63px Arial';c.textBaseline='middle';c.fillStyle='#fff3df';
    c.fillText('McDonald’s',160,71,338);
  });
  const direction=texture(320,110,c=>{
    c.fillStyle='#27292b';c.fillRect(0,0,320,110);
    c.fillStyle='#ffce37';c.font='bold 36px Arial';c.textBaseline='middle';c.textAlign='center';
    c.fillText('DRIVE THRU →',160,57);
  });
  return {arches,wordmark,direction};
}

export function buildMcDonalds(scene,world,material){
  const art=signs();
  for(const branch of mcdonaldBranches){
    const building=world.buildings.find(item=>item.id===branch.id);
    if(!building)continue;
    const builder=landmarkBuilder(scene,building,material);
    builder.footprint(4.02,'#9a836b',3,-.16);
    builder.footprint(.14,'#4d5050',2,3.83);
    const signage=[];
    const {ring,x,z}=building;
    const area=ring.reduce((total,[x,z],i)=>total+x*ring[(i+1)%ring.length][1]-z*ring[(i+1)%ring.length][0],0);
    let face=null;
    for(let i=0;i<ring.length;i++){
      const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length];
      const length=Math.hypot(c-a,d-b);
      if(length<1.1)continue;
      const tx=(c-a)/length,tz=(d-b)/length;
      const nx=tz*Math.sign(area),nz=-tx*Math.sign(area);
      const px=(a+c)/2-x,pz=(b+d)/2-z,angle=Math.atan2(-tz,tx);
      const frontScore=(branch.arrival[0]-px-x)*nx+(branch.arrival[1]-pz-z)*nz;
      const front=length>7&&frontScore>0;
      if(front&&(!face||frontScore*length>face.score))face={px,pz,nx,nz,score:frontScore*length};
      const wall=(w,h,deep,along,height,offset,color,finish=0)=>
        builder.box(w,h,deep,px+along*tx+nx*offset,height,pz+along*tz+nz*offset,color,finish,angle);
      wall(length+.07,.69,.19,0,3.87,.08,'#545453',4);
      wall(length+.11,.105,.24,0,4.24,.09,'#696967',2);
      if(length<3)continue;
      wall(length-.14,.61,.09,0,.27,.050,'#675849',1);
      if(front){
        const bays=Math.max(2,Math.floor(length/2.25)),width=length/bays;
        for(let j=0;j<bays;j++){
          const pos=(j+.5-bays/2)*width;
          wall(width-.17,2.02,.087,pos,1.58,.074,'#363b3c',0);
          wall(width-.29,1.81,.060,pos,1.58,.120,j%4===3?'#4d6065':'#dfb068',j%4===3?6:5);
          wall(width-.17,.055,.078,pos,1.36,.160,'#30383b',0);
          wall(.068,2.03,.082,pos,1.57,.159,'#343c3b',0);
        }
      }else if(length>5&&frontScore<-.5){
        wall(2.15,1.34,.16,0,1.63,.11,'#dfb068',5);
        wall(2.30,.14,.31,0,.91,.14,'#a19984',3);
        wall(2.95,.19,1.03,0,2.52,.43,'#4d4b42',2);
      }
    }
    if(face){
      const {px,pz,nx,nz}=face;
      signage.push({mat:art.wordmark,w:5.05,h:1.25,x:px+nx*.27,y:3.50,z:pz+nz*.27,angle:Math.atan2(nx,nz)});
    }
    const [sx,sz]=branch.sign;
    const base=world.ground(sx,sz)-building.y;
    builder.box(.18,4.5,.25,sx-x,base+2.25,sz-z,'#494748');
    builder.box(1.72,1.55,.26,sx-x,base+4.5,sz-z,'#383638');
    signage.push({mat:art.arches,w:1.60,h:1.39,x:sx-x,y:base+4.5,z:sz-z+.15,angle:0});
    signage.push({mat:art.direction,w:1.4,h:.48,x:sx-x,y:base+3.5,z:sz-z+.09,angle:0});
    const model=builder.finish('McDonald’s · '+branch.branch);
    for(const {mat,w,h,x,y,z,angle} of signage){
      const sign=new T.Mesh(new T.PlaneGeometry(w,h),mat);
      sign.position.set(x,y,z);sign.rotation.y=angle;model.add(sign);
    }
  }
}
