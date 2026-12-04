import { landmarkMaterial } from '../facades.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const harrysId = 116427236;
const neonId = 230052563;
const targetId = -3001;
export const stateLandmarkIds = new Set([harrysId, neonId, targetId]);

// The Target POI is mapped, but its host building is absent from the OSM bake.
// Approximate the block from the adjacent footprints and KJG's corner photos.
export function addStateFootprints(data) {
  const targetRing = [[4629,4619],[4891,4627],[4889,4982],[4881,5020],[4863,5040],[4829,5052],[4629,5028]];
  if (!data.buildings.some(([id]) => id === targetId)) {
    data.buildings.push([targetId, 'Muinzer Building', 'retail', 19, targetRing, [], 'flat']);
  }
  for (const record of data.buildings) {
    if (record[0] === harrysId) record[3] = 11.4;
    if (record[0] === neonId) record[3] = 7.7;
  }
}

const surfaces = landmarkMaterial();
const cream = '#c1b4a3';
const wood = '#4c3930';
const brick = '#86635a';
const glass = '#617b86';
const black = '#242a30';
const red = '#ce2538';

function kit(scene, name) {
  const parts = [];
  const signs = [];
  function add(shape, color) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    if (geo !== shape) shape.dispose();
    geo.deleteAttribute('uv');
    const c = new T.Color(color);
    const attr = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < attr.length; i += 3) c.toArray(attr, i);
    geo.setAttribute('color', new T.BufferAttribute(attr, 3));
    parts.push(geo);
  }
  function slab(ring, y, height, color) {
    const outline = new T.Shape(ring.map(([x,z]) => new T.Vector2(x, -z)));
    add(new T.ExtrudeGeometry(outline, {depth:height, bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,y,0), color);
  }
  function box(x,y,z,w,h,d,color,yaw=0,tilt=0) {
    add(new T.BoxGeometry(w,h,d).rotateX(tilt).rotateY(yaw).translate(x,y,z),color);
  }
  function sign(x,y,z,w,h,yaw,painter) {
    signs.push([x,y,z,w,h,yaw,painter]);
  }
  function finish() {
    const body = new T.Mesh(mergeGeometries(parts), surfaces);
    body.name = name;
    scene.add(body);
    for (const geo of parts) geo.dispose();
    if (!signs.length) return;
    const canvas = document.createElement('canvas');
    const row = 160;
    canvas.width = 768;
    canvas.height = row * signs.length;
    const ctx = canvas.getContext('2d');
    const geometry = signs.map(([x,y,z,w,h,yaw,paint],i) => {
      ctx.save();
      ctx.translate(0, i*row);
      paint(ctx);
      ctx.restore();
      const plane = new T.PlaneGeometry(w,h).rotateY(yaw).translate(x,y,z);
      const uv = plane.attributes.uv;
      for (let v = 0; v < uv.count; v++) uv.setY(v, 1 - (i + (1 - uv.getY(v)))/signs.length);
      return plane;
    });
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    const graphics = new T.Mesh(mergeGeometries(geometry), new T.MeshBasicMaterial({map:texture, transparent:true, alphaTest:.12}));
    graphics.name = name + ' signage';
    scene.add(graphics);
    for (const geo of geometry) geo.dispose();
  }
  return {add,slab,box,sign,finish};
}

function wall(model, x, y, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const point = (u,v,d) => [x+c*u+s*d,y+v,z-s*u+c*d];
  return {
    box(u,v,d,w,h,depth,color,tilt=0) {
      model.box(...point(u,v,d),w,h,depth,color,yaw,tilt);
    },
    sign(u,v,d,w,h,painter) {
      model.sign(...point(u,v,d),w,h,yaw,painter);
    }
  };
}
function window(frame,u,v,w,h,glazing=glass) {
  frame.box(u,v,.11,w+.15,h+.15,.13,black);
  frame.box(u,v,.19,w,h,.06,glazing);
  frame.box(u,v,.24,.065,h,.05,black);
  frame.box(u,v+h*.19,.24,w,.065,.05,black);
}

function label(ctx, text, x, y, size, color, family='system-ui', weight='bold') {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px ' + family;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text,x,y);
}

function buildHarrys(scene,b) {
  const m = kit(scene, "Harry’s Chocolate Shop and Von’s");
  const y=b.y;
  m.slab(b.ring,y-1.5,10.1,cream);
  const front = wall(m,420,y,521.1,Math.PI-.035);
  const side = wall(m,398.2,y,530.4,-Math.PI/2);
  front.box(0,8.62,.24,43.8,.48,.65,wood);
  front.box(0,7.85,.16,43.7,.19,.28,wood);
  side.box(0,8.73,.18,20.7,.30,.33,wood);
  // West gable, on the painted Pierce Street elevation.
  const outline = new T.Shape([new T.Vector2(-10.1,0),new T.Vector2(10.1,0),new T.Vector2(0,2.8)]);
  m.add(new T.ExtrudeGeometry(outline,{depth:20.2,bevelEnabled:false}).rotateY(-Math.PI/2).translate(418.2,y+8.6,530.4),cream);
  const slope = Math.atan2(2.8,10.1);
  const cap = new T.BoxGeometry(10.8,.19,20.8);
  m.add(cap.clone().rotateZ(slope).rotateY(-Math.PI/2).translate(408.2,y+10.09,525.35),wood);
  m.add(cap.rotateZ(-slope).rotateY(-Math.PI/2).translate(408.2,y+10.09,535.45),wood);
  for(let u=-18;u<=18;u+=3) {
    window(front,u,5.9,1.13,2.4,'#56666a');
    front.box(u+1.5,6.11,.19,.21,3.38,.31,wood);
    window(front,u,1.64,2.68,2.56,u%6 ? '#5d534c':'#7d6a51');
  }
  for(let u=-8;u<=8;u+=3.1) window(side,u,5.08,.97,1.97,'#64767b');
  for(const u of [-5.5,-2,2,6]) window(side,u,1.41,1.01,1.8,'#6b5447');
  front.box(0,3.48,.84,43.9,.19,1.9,'#634235',.42);
  front.box(0,3.05,1.64,43.9,.16,.12,wood);
  side.box(-7.3,3.48,.88,6.8,.19,2,'#634235',.42);
  front.sign(14,3.46,1.7,10.3,1.42,ctx=>{
    ctx.fillStyle='#26434b';
    ctx.beginPath();ctx.ellipse(384,80,361,74,0,0,Math.PI*2);ctx.fill();
    ctx.lineWidth=8;ctx.strokeStyle='#c5ac6f';ctx.stroke();
    label(ctx,'Harry’s',384,65,91,'#e9c785','Georgia','italic bold');
    label(ctx,'CHOCOLATE SHOP',384,121,36,'#eee0b9');
  });
  front.sign(-13,3.44,1.7,9,1.28,ctx=>{
    label(ctx,'Von’s',384,77,112,'#f3e0ba','Georgia','italic bold');
  });
  side.sign(1.05,3.46,.36,10.3,2.5,ctx=>{
    for(const x of [92,676]) {
      ctx.fillStyle='#aa3b3c';
      ctx.beginPath();ctx.arc(x,38,25,0,Math.PI*2);ctx.fill();
    }
    label(ctx,'CHOCOLATE SHOP',384,39,46,'#2e8d94');
    label(ctx,'Harry’s Chocolate Shop',384,98,52,'#302b28','Georgia','italic bold');
    label(ctx,'SINCE 1919',384,146,24,'#51433c');
  });
  m.finish();
}

function buildTarget(scene,b) {
  const m=kit(scene,'Target at 300 West State');
  const y=b.y;
  m.slab(b.ring,y-1,18.9,brick);
  m.slab(b.ring,y+17.55,.71,cream);
  m.slab(b.ring,y+18.26,.62,'#e4d6bf');
  const front=wall(m,474,y,504.1,-.098);
  const avenue=wall(m,488.86,y,482.4,Math.PI/2);
  const corner=wall(m,487.21,y,503.04,.61);
  for (const [face,slots] of [[front,[-9,-5,0,5]],[avenue,[-16,-11,-6,-1,4,9,14,19]]]) {
    for (const u of slots) {
      window(face,u,1.68,2.52,2.84,'#537374');
      for(let level=0;level<4;level++){
        const height=5.3+level*3.15;
        window(face,u,height,1.86,1.86,'#657d88');
        if(u%2) {
          face.box(u,height-.94,.52,2.28,.17,.96,black);
          face.box(u,height-.52,.91,2.25,.09,.07,black);
          for(let bal=-.95;bal<=.96;bal+=.38)face.box(u+bal,height-.73,.91,.052,.46,.063,black);
        }
        else face.box(u,height-1.57,.14,2.2,1.04,.14,cream);
      }
    }
  }
  for (const [cx,cz,rotation] of [[488.5,500.5,1.28],[487.7,502.06,.70],[486.4,504,.48],[484.6,504.9,.20]]) {
    const bay=wall(m,cx,y,cz,rotation);
    for(let level=0;level<4;level++) {
      const height=5.3+level*3.15;
      bay.box(0,height,.56,1.75,2.72,.23,black);
      bay.box(0,height,.71,1.55,2.53,.09,'#6c8998');
      bay.box(0,height-.71,.79,1.56,.049,.04,black);
      bay.box(0,height+1.44,.53,1.8,.25,.40,cream);
    }
  }
  corner.box(0,3.68,1.03,8.8,1.74,.77,red);
  corner.sign(0,3.68,1.45,8.5,1.65,ctx=>{
    for (const [size,color] of [[56,'#fff2e4'],[39,red],[21,'#fff2e4']]){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(164,80,size,0,Math.PI*2);ctx.fill();
    }
    label(ctx,'target',453,85,106,'#fff2e4');
  });
  corner.box(0,17.09,.50,5.4,1.4,1.05,cream);
  corner.sign(0,17.09,1.04,5,1.2,ctx=>label(ctx,'MUINZER',384,83,100,'#41352b','Georgia'));
  window(corner,0,1.58,5.2,2.67,'#58727b');
  front.sign(-6,3.74,.45,5.2,1.15,ctx=>label(ctx,'BROTHERS',384,82,96,'#e5c395','Georgia'));
  m.finish();
}

function buildNeon(scene,b) {
  const m=kit(scene,'Neon Cactus');
  const y=b.y;
  m.slab(b.ring,y-1,8.4,'#7f796f');
  const front=wall(m,1129,y,592,0);
  front.box(0,5.7,.23,41.4,.37,.55,'#a69c8a');
  front.box(0,1.94,.77,23,3.62,1.38,'#544a46');
  front.box(0,4.15,1.50,25.2,.38,3,'#493d49');
  front.box(0,4.07,2.99,25.1,.19,.07,'#955cac');
  const entrance = wall(m,1129,y,593.48,0);
  for (const u of [-10,-6.6,-3.3,0,3.3,6.6,10]) window(entrance,u,1.64,2.8,2.68,u%2?'#594966':'#4b5861');
  for(const u of [-12,12]) front.box(u,2.09,2.68,.43,4.13,.46,'#a39a8d');
  front.sign(0,5.72,.58,13.5,2.81,ctx=>{
    ctx.fillStyle='#282034';
    ctx.fillRect(0,2,768,156);
    ctx.strokeStyle='#b87ade';ctx.lineWidth=5;ctx.strokeRect(9,11,750,136);
    ctx.strokeStyle='#8bda9f';ctx.lineWidth=11;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(109,116);ctx.lineTo(109,38);ctx.moveTo(109,89);ctx.lineTo(70,89);ctx.lineTo(70,64);
    ctx.moveTo(109,76);ctx.lineTo(144,76);ctx.lineTo(144,57);ctx.stroke();
    label(ctx,'NEON CACTUS',455,70,69,'#eacdff','system-ui','900');
    label(ctx,'THE LEVEE',455,120,29,'#a3d3b0');
  });
  m.finish();
}

export function buildState(scene, world) {
  for (const [id, builder] of [[harrysId,buildHarrys],[targetId,buildTarget],[neonId,buildNeon]]) {
    const record=world.buildings.find(b=>b.id===id);
    if (record) builder(scene,record);
  }
}
