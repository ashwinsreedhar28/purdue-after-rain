import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { landmarkMaterial } from '../facades.js';

export const VERVE_ID = 1424680532;
export const VERVE_HEIGHT = 23.1;

const brick = '#ba7653';
const charcoal = '#4a4546';
const slate = '#555a60';
const gray = '#8b8e8f';
const silver = '#a6aaac';
const glass = '#485961';
const steel = '#292d2e';
const stone = '#b4afa0';
const windows = ['#5a737d', '#495a63', '#8c928e', '#56656c', '#d8a056'];

function batch(evening) {
  const parts = [];
  function add(source, color, roomSeed = 0) {
    const geometry = source.index ? source.toNonIndexed() : source;
    if (geometry !== source) source.dispose();
    geometry.deleteAttribute('uv');
    const count = geometry.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const tint = new T.Color(color);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    geometry.setAttribute('roomSeed', new T.BufferAttribute(new Float32Array(count).fill(roomSeed), 1));
    parts.push(geometry);
  }
  const toPath = ring => ring.map(([x, z]) => new T.Vector2(x, -z));
  function slab(ring, y, h, color) {
    const outline = new T.Shape(toPath(ring));
    add(new T.ExtrudeGeometry(outline, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), color, 0);
  }
  function box(w, h, d, x, y, z, color, angle = 0, roomSeed = 0) {
    add(new T.BoxGeometry(w, h, d).rotateY(angle).translate(x, y, z), color, roomSeed);
  }
  function plane(w,h,x,y,z,color,angle,roomSeed = 0) {
    add(new T.PlaneGeometry(w,h).rotateY(angle).translate(x,y,z),color,roomSeed);
  }
  function finish(scene) {
    const mesh = new T.Mesh(mergeGeometries(parts), landmarkMaterial(evening, { perPane: true }));
    mesh.name = 'VERVE West Lafayette';
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
    for (const part of parts) part.dispose();
    return mesh;
  }
  return { slab, box, plane, finish };
}

function wall(model, a, b, ox, oz) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tx = (b[0] - a[0]) / length;
  const tz = (b[1] - a[1]) / length;
  const side = Math.sign(ox * tz - oz * tx);
  const nx = side * tz;
  const nz = -side * tx;
  const angle = Math.atan2(-tz, tx);
  function position(u, y, depth) {
    return [a[0] + tx * u + nx * depth, y, a[1] + tz * u + nz * depth];
  }
  function box(u, y, width, height, depth, color, offset = 0, roomSeed = 0) {
    model.box(width, height, depth, ...position(u, y, offset), color, angle, roomSeed);
  }
  const facing = Math.atan2(nx, nz);
  function plane(u,y,width,height,color,offset,roomSeed = 0) {
    model.plane(width,height,...position(u,y,offset),color,facing,roomSeed);
  }
  return { length, box, plane, position, facing };
}

function apartmentWindows(edge, start, end, base, roof, color, variant, skipSign = false) {
  const width = end - start;
  if (width < .3) return;
  const columns = Math.max(1, Math.round(width / (variant === 'gray' ? 3.1 : 4.2)));
  const step = width / columns;
  const floorHeight = (roof - base - .7) / 5;
  const y = (roof + base) / 2;
  edge.box(start + width / 2, y, width, roof - base, .19, color, .07);
  for (let i = 0; i < columns; i++) {
    const x = start + (i + .5) * step;
    const isDarkBay = variant === 'gray' ? i % 4 < 2 : i % 4 === 0 || skipSign && x < 11;
    if (isDarkBay && (variant !== 'gray' || i % 4 === 0)) {
      const pair = variant === 'gray' && i+1<columns;
      const panel = pair ? step * 1.95 : step * .96;
      const center = pair ? x + step/2 : x;
      edge.box(center, y - .25, panel, roof - base - .5, .31, variant === 'gray' ? slate : charcoal, .22);
      if (variant === 'gray') edge.box(center, roof - 3.25, panel + .21, .24, .62, steel, .22);
    }
    for (let floor = 0; floor < 5; floor++) {
      if (skipSign && x > 4.2 && x < 8.2) continue;
      const at = base + (.5 + floor) * floorHeight + .16;
      const tall = variant !== 'gray' && isDarkBay;
      const w = Math.min(step * .66, tall ? 2.12 : 1.52);
      const h = tall ? 2.42 : 1.46;
      edge.box(x, at, w+.13, h+.14, .13, steel, .40);
      const suite = ((i + floor) % 3 !== 0) ? Math.floor((i + (floor & 1)) * .5) : i + 50;
      const [wx, wy, wz] = edge.position(suite * step, at, 0);
      const rSeed = .06 + (Math.abs(Math.sin(wx * 12.9898 + wy * 78.233 + wz * 37.719 + floor * 7.13) * 43758.5453) % 1) * .92;
      edge.plane(x, at, w, h, windows[(floor*7+i*3+(variant === 'gray' ? 1 : 0))%windows.length], .53, rSeed);
      if (isDarkBay || i % 3 === 0) {
        edge.plane(x+w*.14, at, .045, h, steel, .555);
      }
      if (tall) edge.plane(x, at-.55, w, .055, steel, .555);
    }
  }
  edge.box(start + width / 2, roof-.10, width+.08, .19, .33, variant === 'gray' ? slate : charcoal, .10);
}

function storefront(edge, start, end, ground, ceiling, coloredBase = false) {
  const length = end - start;
  if (length < .3) return;
  const height = ceiling - ground;
  edge.box((start+end)/2, (ground+ceiling)/2, length, height, .23, steel, .105);
  const count = Math.ceil(length/2.45);
  const bay = length/count;
  for (let i=0;i<count;i++) {
    const x=start+(i+.5)*bay;
    const gSeed = -(.10 + (Math.abs(Math.sin((start + i * 3.17) * 43.13 + ground * 7.7) * 43758.5453) % 1) * .85);
    edge.box(x, ground+height*.51, bay-.15, height-.53, .075, i%3===1?'#d9a258':glass, .26, gSeed);
    edge.box(x, ground+height*.39, bay-.15, .075, .13, steel, .31);
    if(i%3===0)edge.box(x+bay*.36, ground+height*.46, .16, height-.22, .40, coloredBase ? charcoal : stone, .30);
  }
  edge.box((start+end)/2, ceiling+.06, length+.08, .32, 1.34, coloredBase ? charcoal : steel, .64);
}

function sign(scene, edge, base, top) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 768;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fbf7f1';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 98px Georgia, serif';
  [...'verve'].forEach((letter, i) => c.fillText(letter, 64, 110 + i * 133));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(1.7, 13.2), new T.MeshBasicMaterial({ map, transparent: true, alphaTest: .1 }));
  mesh.name = 'VERVE corner letters';
  mesh.position.set(...edge.position(6.2, (base + top) / 2 + .85, .55));
  mesh.rotation.y = edge.facing;
  scene.add(mesh);
}

export function buildVerve(scene, world) {
  const building = world.buildings.find(entry => entry.id === VERVE_ID);
  if (!building || building.ring.length !== 4) return;
  const [north, east, south, corner] = building.ring;
  const point = (u,v) => [
    (corner[0]*(1-u)+south[0]*u)*(1-v)+(north[0]*(1-u)+east[0]*u)*v,
    (corner[1]*(1-u)+south[1]*u)*(1-v)+(north[1]*(1-u)+east[1]*u)*v,
  ];
  const model = batch(world.evening);
  const podium = building.y + 6.15;
  const roof = building.y + VERVE_HEIGHT;
  const streetLevel = world.ground(...corner);
  const bottom = Math.min(...building.ring.map(p=>world.ground(...p))) - .3;
  model.slab(building.ring,bottom,podium-bottom,charcoal);
  // The footprint is the overall podium. Upper volumes step back around two courts.
  const perimeter = [[0,0],[.55,0],[.55,.31],[.80,.31],[.80,0],[1,0],[1,1],[.55,1],[.55,.77],[.35,.77],[.35,1],[0,1]];
  model.slab(perimeter.map(p=>point(...p)),podium,roof-podium,slate);
  const wallBetween=(ax,ay,bx,by,nx,nz)=>wall(model,point(ax,ay),point(bx,by),nx,nz);
  const center=point(.5,.5);
  function outer(a,b) {
    const pa=point(...a),pb=point(...b);
    const length=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]);
    // The outward normal also points into courtyard breaks in the perimeter.
    return wall(model,pa,pb,-(pb[1]-pa[1])/length,(pb[0]-pa[0])/length);
  }
  // Begin the street-facing facade at the Chauncey/Wood corner for the sign.
  const front = wallBetween(0,0,0,1,corner[0]-center[0],corner[1]-center[1]);
  apartmentWindows(front,0,14.5,podium,roof,brick,'brick',true);
  apartmentWindows(front,14.5,front.length,podium,roof,gray,'gray');
  storefront(front,0,14.5,streetLevel+.15,podium-.12);
  const rowGround=Math.min(streetLevel,world.ground(...north))+.22;
  storefront(front,14.5,front.length,rowGround,rowGround+3.0,true);
  const rowBand = podium-(rowGround+3);
  if(rowBand>.1) {
    const h = rowBand-.1;
    front.box(14.5+(front.length-14.5)/2,rowGround+3.12+h/2,front.length-14.5,h,.22,slate,.15);
    for(let x=17;x<front.length-1;x+=3.35) {
      front.box(x,rowGround+3.12+h/2,1.9,h*.65,.11,glass,.30);
      front.box(x,rowGround+3.12+h/2,.07,h*.65,.10,steel,.38);
    }
  }

  const wood = outer([0,0],[1,0]);
  const woodNear = outer([0,0],[.55,0]);
  storefront(wood,0,woodNear.length,streetLevel+.16,podium-.13);
  const podiumEnd = wood.length;
  wood.box((woodNear.length+podiumEnd)/2,(podium+bottom)/2,podiumEnd-woodNear.length,podium-bottom,.24,brick,.11);
  for(let x=woodNear.length+2;x<podiumEnd-1;x+=3.6){
    const [px,,pz]=wood.position(x,0,.4);
    const gy=world.ground(px,pz);
    if(gy+2.4>podium) continue;
    wood.box(x,gy+1.55,1.36,1.57,.14,steel,.27);
    wood.box(x,gy+1.55,1.19,1.43,.088,glass,.36);
    wood.box(x+.25,gy+1.55,.055,1.43,.06,steel,.43);
  }
  // Tall corner bays, gray courtyard backs and orange brick projections.
  for(let i=0;i<perimeter.length-1;i++){
    const edge=outer(perimeter[i],perimeter[i+1]);
    const isGray=[2,5,7,8,10].includes(i);
    apartmentWindows(edge,0,edge.length,podium,roof,isGray?silver:brick,isGray?'gray':'brick');
  }
  // Courtyard pool and its near-edge fence are visible from street level downhill.
  const court=(u0,v0,u1,v1,y,h,color)=>model.slab([
    point(u0,v0),point(u1,v0),point(u1,v1),point(u0,v1),
  ],y,h,color);
  court(.553,.015,.797,.306,podium,.095,'#a4a093');
  court(.59,.08,.70,.253,podium+.095,.115,'#c7c2ad');
  court(.598,.09,.692,.243,podium+.205,.022,'#458791');
  court(.72,.022,.789,.29,podium+.10,.025,'#647352');
  court(.36,.775,.54,.98,podium,.09,'#737d64');
  const railing=outer([.55,0],[.8,0]);
  railing.box(railing.length*.5,podium+.93,railing.length,.075,.08,steel,.055);
  for(let x=.2;x<railing.length;x+=.91)railing.box(x,podium+.49,.055,.93,.065,steel,.055);
  // Low roof equipment sits back from the parapet.
  court(.19,.21,.245,.35,roof,.48,'#626769');
  court(.84,.68,.91,.83,roof,.45,'#626769');
  const mass = model.finish(scene);
  sign(scene,front,podium,roof);
  return mass;
}
