import * as T from 'three';
import { person } from '../people.js';
import { landmarkBuilder } from '../landmark-builder.js';

export const ampmDoorPoint=[553.9,509.5];
const centerX=554,centerZ=509,floor=-35;

export function buildAmpmInterior(scene,material){
  const finish=material.clone();
  finish.emissive.set('#575e56');
  finish.emissiveIntensity=.34;
  const b=landmarkBuilder(scene,{x:centerX,y:floor,z:centerZ},finish);
  const solids=[];
  function solid(w,h,d,x,y,z,color){
    b.box(w,h,d,x,y,z,color);
    solids.push([x-w/2,x+w/2,z-d/2,z+d/2]);
  }

  b.box(12,.23,13.4,0,-.10,.15,'#9c9a90',4);
  b.box(12,.20,13.4,0,3.72,.15,'#c6c6b7',4);
  for(const side of [-1,1]){
    b.box(.2,3.65,13.4,side*5.92,1.82,.15,'#d1cebb',4);
    b.box(.23,.13,13.4,side*5.81,.115,.15,'#626a65',4);
  }
  b.box(12,3.66,.21,0,1.82,-6.44,'#d7d2c0',4);
  b.box(12,3.66,.21,0,1.82,6.68,'#d7d2c0',4);
  for(let x=-5.55;x<6;x+=.66)b.box(.012,.008,13.40,x,.019,.15,'#8b8e83');
  for(let z=-6.11;z<6.66;z+=.66)b.box(11.80,.008,.012,0,.019,z,'#8b8e83');

  b.box(4.55,2.72,.16,0,1.39,6.52,'#435156');
  b.box(4.26,2.52,.040,0,1.38,6.425,'#71888d');
  for(const x of [-2.14,-1.09,0,1.09,2.14])b.box(.077,2.56,.080,x,1.37,6.391,'#b1b8af');
  for(const x of [-.20,.20])b.box(.059,.29,.065,x,1.15,6.35,'#ccc7aa');
  b.box(4.94,.029,1.58,0,.025,5.65,'#3b4445');

  const packs=['#bc6049','#baa660','#4e7994','#8b9863','#896773','#d0b38d'];
  for(const [row,x] of [-3.7,-1.35,1.10].entries()){
    const z=-.8;
    solid(.92,1.65,5.45,x,.825,z,'#56625f');
    b.box(.077,1.57,5.36,x,1.02,z,'#697572');
    for(const height of [.31,.78,1.22,1.67]){
      b.box(1.03,.062,5.51,x,height,z,'#c7c7b8');
      for(const side of [-1,1]){
        b.box(.060,.066,5.48,x+side*.507,height+.026,z,'#b7b595');
        for(let i=0;i<17;i++){
          const code=(i*7+Math.round(height*17)+row*3+side+12)%packs.length;
          const h=.175+.075*((i+row)%3);
          const at=z-2.52+i*.31;
          b.box(.30,h,.232,x+side*.322,height+h/2+.036,at,packs[code]);
          b.box(.016,.036,.173,x+side*.477,height+.094,at,'#dfd2ad');
        }
      }
    }
  }

  solid(10.3,2.37,.84,0,1.185,-5.94,'#454d4d');
  for(let door=0;door<9;door++){
    const x=(door-4)*1.12;
    b.box(1.07,1.84,.079,x,1.25,-5.48,'#71858b');
    for(const y of [.53,.90,1.29,1.70]){
      b.box(.96,.041,.059,x,y,-5.395,'#3f5255');
      for(let bottle=0;bottle<5;bottle++){
        const color=packs[(door+bottle*2+Math.round(y*4))%packs.length];
        b.box(.105,.183,.036,x+(bottle-2)*.18,y+.111,-5.405,color);
      }
    }
    for(const side of [-.53,.53])b.box(.045,1.93,.123,x+side,1.25,-5.43,'#c8c7b5');
    b.box(.047,.31,.082,x+.44,1.18,-5.351,'#d8d5c4');
  }

  solid(2.50,.92,.99,3.98,.45,2.98,'#7b8174');
  b.box(2.58,.101,1.10,3.98,.968,2.98,'#b9b59c');
  b.box(.59,.071,.38,4.67,1.06,2.92,'#363f3e');
  b.box(.43,.29,.072,4.65,1.225,2.78,'#3b4649');
  b.box(.33,.19,.02,4.65,1.25,2.827,'#7c928b');
  for(let i=0;i<5;i++)b.box(.142,.29,.19,3.06+i*.19,1.16,3.00,packs[i]);
  b.box(1.76,.14,.44,4.32,1.61,1.38,'#47504d');
  for(let i=0;i<8;i++)b.box(.149,.195,.19,3.62+i*.19,1.77,1.40,packs[(i+1)%packs.length]);

  const lights=[];
  for(const [x,z] of [[-3.6,3],[3.7,3],[-3.6,-2.3],[3.7,-2.3]]){
    b.box(2.61,.125,.29,x,3.43,z,'#65716d');
    b.box(2.55,.045,.247,x,3.35,z,'#e3e4c7');
    const light=new T.PointLight('#f2f2d9',13,11,2);
    light.position.set(x,3.26,z);
    lights.push(light);
  }

  const model=b.finish('AM:PM general store');
  model.children[0].castShadow=model.children[0].receiveShadow=false;
  model.add(...lights);
  const cashier=person('#6b6963','#a97c60');
  cashier.model.position.set(4.22,.06,2.12);
  cashier.pose(0,false);
  model.add(cashier.model);
  const atlas=document.createElement('canvas');atlas.width=512;atlas.height=128;
  const canvas=atlas.getContext('2d');
  canvas.fillStyle='#323e40';canvas.fillRect(0,0,512,128);
  canvas.fillStyle='#f2e6ba';canvas.textAlign='center';canvas.textBaseline='middle';
  canvas.font='bold 27px system-ui';canvas.fillText('CHECKOUT',256,35);
  canvas.font='600 17px system-ui';canvas.fillText('SNACKS   ·   BEER   ·   VAPES',256,84);
  const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(2.60,.65),
    new T.MeshBasicMaterial({map,side:T.DoubleSide}));
  sign.position.set(4.04,2.71,2.90);model.add(sign);
  model.visible=false;
  function blocked(x,z){
    const u=x-centerX,v=z-centerZ,gap=.23;
    return Math.abs(u)>5.57||v<-6.02||v>6.24||solids.some(([l,r,n,s])=>u>l-gap&&u<r+gap&&v>n-gap&&v<s+gap);
  }
  return {model,floor,spawn:[centerX,centerZ+5.15],exit:[centerX,centerZ+5.75],
    lookAt:[centerX+.8,centerZ-.7],checkout:[centerX+3.1,centerZ+4.0],blocked};
}
