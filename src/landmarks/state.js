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

const cream = '#c1b4a3';
const wood = '#4c3930';
const brick = '#86635a';
const glass = '#617b86';
const warmGlass = '#d99e4e';
const warmGlassDeep = '#cf9246';
const black = '#242a30';
const red = '#d42237';

function kit(scene, name, surfaces) {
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
    texture.anisotropy = 4;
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

function buildHarrys(scene,b,surfaces) {
  const m = kit(scene, "Harry’s Chocolate Shop and Von’s", surfaces);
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
    const upperWarm = u === 12 || u === 15 || u === -12;
    window(front,u,5.9,1.13,2.4,upperWarm ? warmGlassDeep : '#56666a');
    front.box(u+1.5,6.11,.19,.21,3.38,.31,wood);
    front.box(u+1.5,1.62,.17,.22,2.88,.24,wood);
    window(front,u,1.68,2.62,2.44,u >= 3 ? (u % 6 ? warmGlass : warmGlassDeep) : (u % 6 ? '#6b5c50' : warmGlassDeep));
  }
  // Grounded tavern wainscot kickplate, recessed Harry's doorway surround, warm brass lanterns & limestone belt trim
  front.box(0,.26,.16,43.8,.52,.22,'#362720');
  front.box(0,4.28,.15,43.8,.16,.24,'#a99c8c');
  front.box(14,1.52,.24,2.35,2.72,.26,'#2d1d17');
  front.box(14,1.38,.36,1.62,2.34,.10,'#4c2f22');
  front.box(14,1.72,.42,1.18,1.12,.06,warmGlass);
  front.box(14.54,1.22,.44,.06,.34,.06,'#e4c37a'); // brass door handle
  for (const lu of [12.55, 15.45]) {
    front.box(lu, 2.32, .30, .14, .26, .18, '#23201e');
    front.box(lu, 2.30, .36, .10, .18, .12, '#f5c76e');
  }
  for(let u=-8;u<=8;u+=3.1) window(side,u,5.08,.97,1.97,u === -1.8 ? warmGlassDeep : '#64767b');
  for(const u of [-5.5,-2,2,6]) window(side,u,1.44,1.01,1.76,u < 3 ? warmGlass : warmGlassDeep);
  side.box(0,.26,.14,20.6,.52,.18,'#362720');
  // Front State Street awning, fascia lip & deep under-awning shadow soffit
  front.box(0,3.48,.84,43.9,.19,1.9,'#634235',.42);
  front.box(0,3.05,1.64,43.9,.16,.12,wood);
  front.box(0,3.02,.88,43.8,.08,1.58,'#2b1c17');
  // Pierce Street side awning cleanly trimmed flush to the north corner, clear of the painted mural
  side.box(-6.6,3.48,.88,5.4,.19,1.9,'#634235',.42);
  side.box(-6.6,3.05,1.64,5.4,.16,.12,wood);
  side.box(-6.6,3.02,.88,5.35,.08,1.56,'#2b1c17');
  // Harry's oval sign mounted cleanly above & proud of the awning lip on iron brackets (zero clipping!)
  for (const bu of [11.2, 16.8]) front.box(bu, 3.45, 1.74, .10, .72, .08, black);
  front.box(14, 3.74, 1.76, 6.2, .09, .07, black);
  front.sign(14,3.92,1.84,9.6,1.34,ctx=>{
    const grad=ctx.createLinearGradient(0,6,0,154);
    grad.addColorStop(0,'#244954');grad.addColorStop(.5,'#1b3842');grad.addColorStop(1,'#142b33');
    ctx.fillStyle=grad;
    ctx.beginPath();ctx.ellipse(384,80,362,74,0,0,Math.PI*2);ctx.fill();
    ctx.lineWidth=8;ctx.strokeStyle='#e5c478';ctx.stroke();
    ctx.lineWidth=2.5;ctx.strokeStyle='#a2884f';
    ctx.beginPath();ctx.ellipse(384,80,348,62,0,0,Math.PI*2);ctx.stroke();
    ctx.shadowColor='rgba(0,0,0,0.45)';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
    label(ctx,'Harry’s',384,63,92,'#f6d996','Georgia','italic bold');
    label(ctx,'CHOCOLATE SHOP',384,121,35,'#faf0da');
    ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  });
  // Von's signboard mounted cleanly above the awning lip with crisp backing panel
  for (const bu of [-15.8, -10.2]) front.box(bu, 3.44, 1.74, .10, .68, .08, black);
  front.box(-13,3.88,1.78,8.8,1.24,.08,'#492622');
  front.sign(-13,3.88,1.84,8.5,1.18,ctx=>{
    ctx.fillStyle='#492622';ctx.fillRect(0,0,768,160);
    ctx.strokeStyle='#dec07e';ctx.lineWidth=5;ctx.strokeRect(18,12,732,136);
    ctx.strokeStyle='#967846';ctx.lineWidth=2;ctx.strokeRect(28,22,712,116);
    ctx.shadowColor='rgba(0,0,0,0.42)';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
    label(ctx,'Von’s',384,80,108,'#faf0d4','Georgia','italic bold');
    ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  });
  // Pierce Street painted wall mural seated cleanly flush on the brick band between windows, clear of side awning
  side.sign(2.8,3.20,.12,9.2,1.62,ctx=>{
    for(const x of [92,676]) {
      ctx.fillStyle='#b23d3e';
      ctx.beginPath();ctx.arc(x,38,24,0,Math.PI*2);ctx.fill();
    }
    label(ctx,'CHOCOLATE SHOP',384,39,46,'#2a8f96');
    label(ctx,'Harry’s Chocolate Shop',384,98,52,'#2c2724','Georgia','italic bold');
    label(ctx,'SINCE 1919',384,144,24,'#51433c');
  });
  m.finish();
}

function buildTarget(scene,b,surfaces) {
  const m=kit(scene,'Target at 300 West State',surfaces);
  const y=b.y;
  m.slab(b.ring,y-1,18.9,brick);
  m.slab(b.ring,y+17.55,.71,cream);
  m.slab(b.ring,y+18.26,.62,'#e4d6bf');
  const front=wall(m,474,y,504.1,-.098);
  const avenue=wall(m,488.86,y,482.4,Math.PI/2);
  const north=wall(m,476.0,y,462.3,Math.PI-.03);
  const corner=wall(m,487.21,y,503.04,.61);
  // Ground-floor podium limestone belt course & dark retail kickplate plinth
  front.box(-2,3.58,.15,19.4,.28,.24,cream);
  front.box(-2,.20,.14,19.4,.42,.20,black);
  avenue.box(1.5,3.58,.15,40.4,.28,.24,cream);
  avenue.box(1.5,.20,.14,40.4,.42,.20,black);
  north.box(0,3.58,.15,25.6,.28,.22,cream);
  north.box(0,.20,.14,25.6,.42,.18,black);
  for (const u of [-9.5,-5,-0.5,4,8.5]) {
    for (let level=0;level<4;level++) {
      const height=5.3+level*3.15;
      const lit=((Math.abs(Math.round(u))*3+level*5)%9)===0;
      window(north,u,height,1.72,1.82,lit ? warmGlassDeep : '#627984');
    }
  }
  for (const [face,slots] of [[front,[-9,-5,0,5]],[avenue,[-16,-11,-6,-1,4,9,14,19]]]) {
    for (const u of slots) {
      window(face,u,1.68,2.52,2.84,u % 2 === 0 ? warmGlass : '#537374');
      for(let level=0;level<4;level++){
        const height=5.3+level*3.15;
        const lit = ((Math.abs(u) * 3 + level * 5) % 7) === 0;
        window(face,u,height,1.86,1.86,lit ? warmGlassDeep : '#657d88');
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
      bay.box(0,height,.71,1.55,2.53,.09,level === 1 ? warmGlassDeep : '#6c8998');
      bay.box(0,height-.71,.79,1.56,.049,.04,black);
      bay.box(0,height+1.44,.53,1.8,.25,.40,cream);
    }
  }
  // Crisp Target red corner canopy with white trim fascia & warm backlit retail glass
  corner.box(0,3.68,1.03,8.9,1.76,.80,red);
  corner.box(0,4.58,1.06,9.0,.10,.86,'#f6f0e6');
  corner.box(0,2.78,1.06,9.0,.09,.86,'#f6f0e6');
  corner.sign(0,3.68,1.46,8.6,1.66,ctx=>{
    for (const [size,color] of [[58,'#fff8ee'],[40,red],[22,'#fff8ee']]){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(164,80,size,0,Math.PI*2);ctx.fill();
    }
    label(ctx,'target',458,85,108,'#fff8ee');
  });
  corner.box(0,17.09,.50,5.4,1.4,1.05,cream);
  corner.sign(0,17.09,1.04,5,1.2,ctx=>label(ctx,'MUINZER',384,83,100,'#41352b','Georgia'));
  window(corner,0,1.58,5.2,2.67,warmGlass);
  front.box(-6,3.74,.38,5.4,1.22,.10,'#36241e');
  front.sign(-6,3.74,.46,5.2,1.15,ctx=>label(ctx,'BROTHERS',384,82,96,'#f0cfa0','Georgia'));
  // Iconic red square Target wall plaque along W State St (aspect-compensated for 768x160 sign atlas row)
  front.box(4.8,3.62,.28,1.54,1.54,.14,red);
  front.sign(4.8,3.62,.37,1.44,1.44,ctx=>{
    ctx.fillStyle=red;ctx.fillRect(0,0,768,160);
    ctx.save();ctx.translate(384,64);ctx.scale(4.8,1);
    for(const [size,color] of [[50,'#fff8ee'],[33,red],[18,'#fff8ee']]){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,size,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    ctx.save();ctx.translate(384,136);ctx.scale(3.6,1);
    label(ctx,'target',0,0,34,'#fff8ee');
    ctx.restore();
  });
  m.finish();
}

function buildNeon(scene,b,surfaces) {
  const m=kit(scene,'Neon Cactus',surfaces);
  const y=b.y;
  m.slab(b.ring,y-1,8.4,'#7f796f');
  const front=wall(m,1129,y,592,0);
  front.box(0,5.7,.23,41.4,.37,.55,'#a69c8a');
  front.box(0,1.94,.77,23,3.62,1.38,'#544a46');
  front.box(0,4.15,1.50,25.2,.38,3,'#443647');
  // Glowing neon purple upper strip + neon green underside accent bar
  front.box(0,4.20,3.01,25.2,.16,.08,'#b35ef0');
  front.box(0,3.99,3.01,25.2,.10,.08,'#57e87a');
  const entrance = wall(m,1129,y,593.48,0);
  entrance.box(0,.22,.14,23.2,.44,.20,'#2b2528');
  for (const u of [-10,-6.6,-3.3,0,3.3,6.6,10]) window(entrance,u,1.68,2.76,2.56,u%2 ? '#a256dc' : warmGlass);
  for(const u of [-12,12]) front.box(u,2.09,2.68,.43,4.13,.46,'#a39a8d');
  // Marquee backing cabinet + glowing neon border trim
  front.box(0,5.72,.48,13.9,3.02,.18,'#21192d');
  front.box(0,7.26,.54,14.0,.10,.10,'#b35ef0');
  front.box(0,4.22,.54,14.0,.10,.10,'#57e87a');
  front.sign(0,5.72,.60,13.5,2.81,ctx=>{
    ctx.fillStyle='#20172e';
    ctx.fillRect(0,2,768,156);
    ctx.shadowColor='#d67eff';ctx.shadowBlur=12;
    ctx.strokeStyle='#d48aff';ctx.lineWidth=6;ctx.strokeRect(10,11,748,136);
    ctx.shadowColor='#5bf588';ctx.shadowBlur=14;
    ctx.strokeStyle='#7ef59b';ctx.lineWidth=12;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(109,118);ctx.lineTo(109,36);ctx.moveTo(109,89);ctx.lineTo(68,89);ctx.lineTo(68,62);
    ctx.moveTo(109,75);ctx.lineTo(146,75);ctx.lineTo(146,55);ctx.stroke();
    ctx.shadowColor='#d986ff';ctx.shadowBlur=14;
    label(ctx,'NEON CACTUS',458,69,70,'#f4dfff','system-ui','900');
    ctx.shadowColor='#68f091';ctx.shadowBlur=8;
    label(ctx,'THE LEVEE',458,120,30,'#9ef5b4');
    ctx.shadowBlur=0;
  });
  m.finish();
}

function buildChaunceyRoofs(scene, world, surfaces) {
  // Photo-referenced 1-story mansard roof caps for 117 Northwestern Ave (Hyderabad House / Potbelly)
  // and 360 W State St (University Book Store), merged into one lightweight mesh.
  const m = kit(scene, 'Chauncey Streetscape Mansards', surfaces);
  const potbelly = world.buildings.find(b => b.id === 107141384);
  if (potbelly) {
    const y = potbelly.y;
    const cx = 467.3, cz = 446.9, w = 31.6, d = 11.4;
    const greenFascia = '#285b42';
    const mansardBrown = '#6c5547';
    const darkMetal = '#32383b';
    // Continuous dark-green vertical metal fascia wrapping the 1-story strip perimeter
    m.box(cx, y + 3.68, cz + d / 2 + 0.14, w + 0.45, 0.56, 0.24, greenFascia);
    m.box(cx + w / 2 + 0.14, y + 3.68, cz, 0.24, 0.56, d + 0.45, greenFascia);
    m.box(cx - w / 2 - 0.12, y + 3.68, cz, 0.20, 0.56, d + 0.35, '#d6cfc2');
    m.box(cx, y + 3.68, cz - d / 2 - 0.12, w + 0.35, 0.56, 0.20, '#d6cfc2');
    // Subtle dark drip-edge trim under fascia
    m.box(cx, y + 3.38, cz + d / 2 + 0.18, w + 0.5, 0.08, 0.30, darkMetal);
    m.box(cx + w / 2 + 0.18, y + 3.38, cz, 0.30, 0.08, d + 0.5, darkMetal);
    // Sloped brown asphalt-shingle mansard roof panels (4 inward-leaning faces + flat deck)
    const tilt = 0.52;
    m.box(cx, y + 4.46, cz + d / 2 - 0.46, w + 0.15, 0.16, 1.85, mansardBrown, 0, tilt);
    m.box(cx, y + 4.46, cz - d / 2 + 0.46, w + 0.15, 0.16, 1.85, mansardBrown, 0, -tilt);
    m.box(cx + w / 2 - 0.46, y + 4.46, cz, d + 0.15, 0.16, 1.85, mansardBrown, Math.PI / 2, tilt);
    m.box(cx - w / 2 + 0.46, y + 4.46, cz, d + 0.15, 0.16, 1.85, mansardBrown, Math.PI / 2, -tilt);
    m.box(cx, y + 4.92, cz, w - 2.6, 0.18, d - 2.6, '#584a42');
    // Signature open steel wire-frame pyramid cupola above Potbelly's east roof bay
    const ux = 478.2, uz = 446.6, uy = y + 5.02, cr = 2.05, ch = 1.48;
    for (const s of [-1, 1]) {
      m.box(ux, uy + 0.06, uz + s * cr, cr * 2 + 0.12, 0.09, 0.09, darkMetal);
      m.box(ux + s * cr, uy + 0.06, uz, 0.09, 0.09, cr * 2 + 0.12, darkMetal);
      m.box(ux, uy + 0.62, uz + s * (cr * 0.64), cr * 1.32, 0.07, 0.07, darkMetal);
      m.box(ux + s * (cr * 0.64), uy + 0.62, uz, 0.07, 0.07, cr * 1.32, darkMetal);
    }
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const len = Math.hypot(cr, cr, ch);
      const rib = new T.BoxGeometry(0.08, len, 0.08);
      const dir = new T.Vector3(-sx * cr, ch, -sz * cr).normalize();
      rib.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir));
      rib.translate(ux + sx * cr * 0.5, uy + ch * 0.5, uz + sz * cr * 0.5);
      m.add(rib, darkMetal);
    }
    m.box(ux, uy + ch + 0.18, uz, 0.08, 0.42, 0.08, darkMetal);
  }
  const ubs = world.buildings.find(b => b.id === 117396621);
  if (ubs) {
    const y = ubs.y;
    const tanMetal = '#b8a58c';
    const tanTrim = '#8f7d67';
    // Signature sloped tan standing-seam metal mansard canopy along W State St & Grant St corner
    m.box(318.8, y + 4.42, 499.6, 31.2, 0.16, 2.35, tanMetal, 0, 0.66);
    m.box(318.8, y + 3.55, 500.45, 31.4, 0.22, 0.18, tanTrim);
    m.box(300.6, y + 4.42, 479.0, 35.2, 0.16, 2.25, tanMetal, Math.PI / 2, -0.66);
    m.box(299.75, y + 3.55, 479.0, 0.18, 0.22, 35.4, tanTrim);
    // Low-pitched corner parapet cap at Grant & State
    m.box(309.5, y + 6.42, 490.2, 18.4, 0.52, 17.6, '#c7b8a3');
  }
  // Street-View-referenced Pierce St house porches & 128 Pierce cornice directly behind Harry's
  const p114 = world.buildings.find(b => b.id === 1040689754);
  if (p114) {
    const y = p114.y;
    // Small dark-brown entry stoop canopy, posts, light-blue door & low brick yard wall (114 Pierce St)
    m.box(399.38, y + 2.74, 565.0, 2.38, 0.12, 1.24, '#3e3530', Math.PI / 2, -0.24);
    m.box(398.90, y + 1.32, 564.05, 0.11, 2.64, 0.11, '#4b3e36');
    m.box(398.90, y + 1.32, 565.95, 0.11, 2.64, 0.11, '#4b3e36');
    m.box(399.45, y + 0.34, 565.0, 0.95, 0.68, 2.1, '#7c6b5a');
    m.box(399.84, y + 1.62, 565.0, 0.12, 2.08, 0.96, '#6aa0c6');
    m.box(398.95, y + 0.38, 561.35, 0.30, 0.76, 4.9, '#7a493c');
  }
  const p120 = world.buildings.find(b => b.id === 1040689752);
  if (p120) {
    const y = p120.y;
    const deckWood = '#7b6552', railWood = '#8c745e', blueDoor = '#6aa0c6';
    // Raised wooden front deck, railings, central steps, 3 light-blue doors & brick chimney (120 Pierce St)
    m.box(400.48, y + 0.56, 575.2, 2.15, 0.22, 7.1, deckWood);
    m.box(400.48, y + 0.22, 575.2, 2.02, 0.44, 6.95, '#59493b');
    m.box(399.46, y + 1.32, 572.78, 0.10, 0.09, 2.18, railWood);
    m.box(399.46, y + 1.32, 577.62, 0.10, 0.09, 2.18, railWood);
    for (const rz of [571.75, 573.85, 576.55, 578.65]) m.box(399.46, y + 0.98, rz, 0.11, 0.84, 0.11, railWood);
    for (const rz of [571.75, 578.65]) m.box(400.52, y + 1.32, rz, 2.12, 0.09, 0.10, railWood);
    m.box(399.18, y + 0.38, 575.2, 0.45, 0.34, 2.45, deckWood);
    m.box(398.88, y + 0.16, 575.2, 0.42, 0.22, 2.45, deckWood);
    for (const [dx, dz] of [[401.76, 572.65], [401.64, 574.38], [401.56, 575.56]]) {
      m.box(dx - 0.02, y + 1.58, dz, 0.10, 1.98, 0.96, '#ebe7dd');
      m.box(dx - 0.05, y + 1.56, dz, 0.10, 1.88, 0.82, blueDoor);
    }
    m.box(407.6, y + 6.95, 573.1, 0.54, 1.15, 0.54, '#7d4b3f');
  }
  const p124 = world.buildings.find(b => b.id === 1040689751);
  if (p124) {
    const y = p124.y;
    const blockStone = '#d2cfc7', blockRail = '#b5b0a5';
    // Full-width covered front porch w/ 4 concrete-block piers, railings, hipped porch roof & brick chimney (124 Pierce St)
    m.box(400.62, y + 0.46, 594.1, 2.65, 0.92, 10.6, '#a9a499');
    for (const pz of [589.15, 592.45, 595.75, 599.05]) m.box(399.55, y + 2.02, pz, 0.46, 2.28, 0.46, blockStone);
    m.box(399.58, y + 1.24, 590.8, 0.24, 0.68, 2.86, blockRail);
    m.box(399.58, y + 1.24, 597.4, 0.24, 0.68, 2.86, blockRail);
    m.box(399.60, y + 3.12, 594.1, 0.30, 0.34, 10.65, '#e0e2df');
    m.box(400.78, y + 3.42, 594.1, 10.85, 0.16, 3.15, '#686d70', Math.PI / 2, -0.22);
    m.box(406.0, y + 3.95, 588.45, 0.78, 7.9, 0.48, '#7e4a3d');
  }
  const p128 = world.buildings.find(b => b.id === 1040689750);
  if (p128) {
    const y = p128.y;
    const stucco = '#cfc3aa', greenCornice = '#3b6d55';
    // 128 Pierce St (Red Wok) sloped green standing-seam roofline cornice & upper cream stucco pilasters
    m.box(399.85, y + 8.42, 606.1, 10.1, 0.14, 1.05, greenCornice, Math.PI / 2, -0.52);
    m.box(399.42, y + 8.08, 606.1, 0.32, 0.30, 10.25, stucco);
    for (const pz of [601.35, 604.25, 607.95, 610.85]) m.box(399.48, y + 5.85, pz, 0.26, 4.35, 0.42, stucco);
  }
  m.finish();
}

export function buildState(scene, world) {
  const surfaces = landmarkMaterial(world.evening);
  for (const [id, builder] of [[harrysId,buildHarrys],[targetId,buildTarget],[neonId,buildNeon]]) {
    const record=world.buildings.find(b=>b.id===id);
    if (record) builder(scene,record,surfaces);
  }
  buildChaunceyRoofs(scene, world, surfaces);
}
