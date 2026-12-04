import * as T from 'three';

export function lectureRoom(){
  const scene=new T.Scene();
  scene.background=new T.Color('#252c35');
  const camera=new T.PerspectiveCamera(56,1,.1,36);
  const materials={
    wall:new T.MeshStandardMaterial({color:'#535b65'}),
    floor:new T.MeshStandardMaterial({color:'#333943'}),
    trim:new T.MeshStandardMaterial({color:'#222932'}),
    wood:new T.MeshStandardMaterial({color:'#997853'}),
    fabric:new T.MeshStandardMaterial({color:'#323b46'}),
    light:new T.MeshBasicMaterial({color:'#dfecf9'}),
    window:new T.MeshBasicMaterial({color:'#677888'}),
  };
  function box(material,x,y,z,width,height,depth){
    const object=new T.Mesh(new T.BoxGeometry(width,height,depth),materials[material]);
    object.position.set(x,y,z);
    scene.add(object);
  }

  box('floor',0,-.12,0,13,.24,18);
  box('wall',0,2,-8,13,4,.35);
  box('wall',-6.4,2,0,.25,4,16);
  box('wall',6.4,2,0,.25,4,16);
  box('wall',0,4.05,0,13,.18,16);
  box('trim',0,.17,-7.78,12.8,.34,.12);
  box('wood',-3.9,.56,-5.55,1.4,1.12,.7);
  box('trim',-3.9,1.15,-5.55,1.53,.11,.78);
  box('trim',0,2.23,-7.76,6.5,2.68,.16);
  box('trim',-5.1,1.2,-7.78,1.05,2.4,.14);
  box('wood',-4.75,1.05,-7.66,.11,.1,.1);
  for(let z=-5;z<=4;z+=3){
    box('trim',-6.23,2.05,z,.14,1.75,2.55);
    box('window',-6.14,2.05,z,.10,1.51,2.32);
    box('trim',-6.06,2.05,z,.10,1.55,.055);
    box('trim',-6.06,2.05,z,.10,.055,2.32);
    box('light',-2.7,3.92,z,2.8,.07,.20);
    box('light',2.7,3.92,z,2.8,.07,.20);
  }
  for(let z=-3.9;z<=5;z+=2.1){
    for(const x of [-4.5,-2.25,1.1,3.35]){
      box('wood',x,.83,z,1.9,.12,.63);
      for(const offset of [-.75,.75])box('trim',x+offset,.43,z,.083,.86,.46);
      for(const offset of [-.47,.47]){
        const seat=x+offset;
        box('fabric',seat,.52,z+.78,.48,.11,.44);
        box('fabric',seat,.76,z+.98,.48,.46,.09);
        box('trim',seat,.27,z+.78,.10,.52,.23);
      }
    }
  }
  scene.add(new T.HemisphereLight('#d2e4ff','#baa289',2.05));
  const key=new T.DirectionalLight('#e6ecff',1.2);
  key.position.set(-5,4,3);scene.add(key);

  const board=document.createElement('canvas');
  board.width=1024;board.height=420;
  const ctx=board.getContext('2d');
  const display=new T.CanvasTexture(board);
  display.colorSpace=T.SRGBColorSpace;
  const projection=new T.Mesh(new T.PlaneGeometry(6.28,2.48),new T.MeshBasicMaterial({map:display}));
  projection.position.set(0,2.23,-7.66);
  scene.add(projection);
  let current=null;
  function slide(lesson){
    ctx.fillStyle='#e3e1d8';ctx.fillRect(0,0,1024,420);
    ctx.fillStyle='#b48943';ctx.fillRect(0,0,1024,15);
    ctx.fillStyle='#41474a';ctx.font='bold 23px system-ui';
    ctx.fillText(lesson.place.toUpperCase(),54,85,918);
    ctx.fillStyle='#222528';ctx.font='bold 57px system-ui';
    let row='', y=164;
    for(const word of lesson.title.split(' ')){
      const line=row?row+' '+word:word;
      if(ctx.measureText(line).width>916&&row){
        ctx.fillText(row,54,y,916);row=word;y+=67;
      }else row=line;
    }
    ctx.fillText(row,54,y,916);
    ctx.fillStyle='#525a62';ctx.font='27px system-ui';
    ctx.fillText('LECTURE  /  CHECK FOR UNDERSTANDING',54,362,916);
    display.needsUpdate=true;
  }
  return (renderer,lesson)=>{
    if(current!==lesson){current=lesson;slide(lesson);}
    camera.aspect=innerWidth/innerHeight;
    const portrait=camera.aspect<.8;
    camera.position.set(-.7,1.66,portrait?5.1:5.8);
    camera.lookAt(portrait?-.5:2.6,portrait?-1.7:1.9,-5.7);
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  };
}
