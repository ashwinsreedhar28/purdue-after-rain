import * as T from 'three';
import { landmarkBuilder } from './landmark-builder.js';
import { person } from './people.js';

export const tacoPlace={
  name:'Taco truck outside Harry’s',x:405,z:518.15,arrival:[409.45,517.35,.08],
  approach:[409.45,517.35],lookAt:[405,518.15],
};
export const tacoMenu=['Carne asada tacos','Al pastor tacos','Roasted mushroom tacos'];
export function tacoTruckOpen(hour){return hour>=22||hour<2;}

export function createTacoTruck(scene,world,onOrder){
  const {x,z}=tacoPlace;
  const ground=world.ground(x,z)+.29;
  const material=new T.MeshLambertMaterial({vertexColors:true});
  const {box,add,finish}=landmarkBuilder(scene,{x,y:ground,z},material);
  const ivory='#f5e5c2', green='#247762', dark='#343f42';
  box(6.9,.42,2.26,0,.62,0,green);
  box(7,.09,2.22,0,.83,0,'#565252');
  box(4.56,2.13,.11,.85,1.79,1.075,ivory);
  box(.12,2.13,2.23,3.16,1.79,0,ivory);
  box(4.67,.16,2.29,.86,2.94,0,ivory);
  box(4.64,.72,.11,.85,1.13,-1.075,green);
  box(4.64,.33,.11,.85,2.74,-1.075,ivory);
  for(const side of [-1,1])box(.84,1.26,.11,.86+side*1.89,2.02,-1.075,ivory);
  box(2.96,.1,.49,.86,1.53,-1.24,'#b7c0bc');
  box(3.25,.085,.87,.86,2.61,-1.44,green);
  for(const edge of [-1,1])box(.028,1.13,.028,.86+edge*1.53,2.06,-1.60,'#9fa7a4');
  box(2.35,1.02,2.17,-2.27,1.35,0,green);
  box(2.12,.65,2.12,-2.24,2.19,0,dark);
  box(2.19,.12,2.23,-2.24,2.57,0,ivory);
  box(.07,.30,1.55,-3.48,1.1,0,'#b7c0bc');
  for(const wx of [-2.4,2.38])for(const side of [-1,1]){
    add(new T.CylinderGeometry(.48,.48,.26,14).rotateX(Math.PI/2).translate(wx,.48,side*1.04),'#202526');
    add(new T.CylinderGeometry(.245,.245,.29,12).rotateX(Math.PI/2).translate(wx,.48,side*1.04),'#a0a6a5');
  }
  const model=finish('Marisol’s Taco Truck');
  const cook=person('#b45343','#b77b56',14);
  cook.model.name='Marisol';
  cook.model.position.set(.94,.82,-.62);
  cook.model.rotation.y=Math.PI;
  cook.model.scale.set(1.24,.92,1.20);
  cook.pose(0,false);
  const apron=new T.Mesh(new T.BoxGeometry(.30,.42,.035),new T.MeshLambertMaterial({color:'#e3d4b8'}));
  apron.position.set(0,1.15,.16);
  cook.model.add(apron);
  model.add(cook.model);

  const board=document.createElement('canvas');
  board.width=512;board.height=96;
  const ink=board.getContext('2d');
  ink.fillStyle=green;ink.fillRect(0,0,512,96);
  ink.fillStyle=ivory;ink.font='bold 52px system-ui';ink.textAlign='center';ink.textBaseline='middle';
  ink.fillText('MARISOL’S TACOS',256,48,476);
  const texture=new T.CanvasTexture(board);
  texture.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(4.26,.69),new T.MeshBasicMaterial({map:texture}));
  sign.position.set(.83,3.18,-1.05);
  sign.rotation.y=Math.PI;
  model.add(sign);
  const serviceLight=new T.Mesh(new T.BoxGeometry(2.8,.085,.05),new T.MeshBasicMaterial({color:'#ffde98'}));
  serviceLight.position.set(.86,2.57,-1.15);
  model.add(serviceLight);
  model.visible=false;

  const tools=document.getElementById('world-tools');
  const orderBtn=document.createElement('button');
  orderBtn.id='taco-order';
  orderBtn.type='button';
  orderBtn.textContent='Order tacos';
  orderBtn.hidden=true;
  tools.append(orderBtn);
  const menu=document.createElement('section');
  menu.id='taco-menu';
  menu.setAttribute('aria-label','Marisol’s taco menu');
  menu.hidden=true;
  tools.append(menu);
  const greeting=document.createElement('p');
  greeting.textContent='Marisol: Buenas noches! What can I get you?';
  menu.append(greeting);
  function addChoice(label,handler){
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label;
    button.onclick=handler;
    menu.append(button);
  }
  for(const meal of tacoMenu)addChoice(meal,()=>{
    if(orderBtn.hidden)return;
    menu.hidden=true;
    orderBtn.setAttribute('aria-expanded','false');
    onOrder(meal);
  });
  orderBtn.setAttribute('aria-controls','taco-menu');
  orderBtn.setAttribute('aria-expanded','false');
  orderBtn.onclick=()=>{
    menu.hidden=!menu.hidden;
    orderBtn.setAttribute('aria-expanded',String(!menu.hidden));
  };
  return {
    update(hour,position,canOrder){
      model.visible=tacoTruckOpen(hour);
      orderBtn.hidden=!(model.visible&&canOrder&&Math.abs(position.y-ground)<2
        &&Math.hypot(position.x-x-.86,position.z-z+1.75)<4.3&&position.z<=z+.4);
      if(orderBtn.hidden&&!menu.hidden){
        menu.hidden=true;
        orderBtn.setAttribute('aria-expanded','false');
      }
    },
    blocks(px,pz,y){
      return model.visible&&y<ground+2.9&&y>ground-.7&&Math.abs(px-x)<3.55&&Math.abs(pz-z)<1.20;
    },
    get visible(){return model.visible;},
  };
}
