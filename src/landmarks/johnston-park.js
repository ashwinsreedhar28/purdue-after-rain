import * as T from 'three';
import { landmarkBuilder } from '../landmark-builder.js';

export const parkShelterId=860808220;
export const parkShelterHeight=4.1;
const bounds={left:471.9,right:498.5,north:753,south:769.3};
const post='#69503c',roof='#695044', trim='#97806a';

function parkSign(b,x,z){
  for(const side of [-1,1])b.box(.16,1.35,.18,x+side*1.03,.70,z,post);
  b.box(2.38,.58,.15,x,1.26,z,'#5b4335');
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=138;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#584034';ctx.fillRect(0,0,512,138);
  ctx.strokeStyle='#cfb78d';ctx.lineWidth=3;ctx.strokeRect(7,7,498,124);
  ctx.fillStyle='#eee0be';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 33px Georgia';ctx.fillText('TOMMY JOHNSTON',256,46);
  ctx.font='bold 24px Georgia';ctx.fillText('NEIGHBORHOOD PARK',256,83);
  ctx.font='15px system-ui';ctx.fillText('WEST LAFAYETTE PARKS AND RECREATION',256,113);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const plaque=new T.Mesh(new T.PlaneGeometry(2.31,.55),new T.MeshLambertMaterial({map}));
  plaque.position.set(x,1.26,z-.080);plaque.rotation.y=Math.PI;
  b.model.add(plaque);
}

function shelter(scene,world,material){
  const building=world.buildings.find(b=>b.id===parkShelterId);
  if(!building)return;
  const b=landmarkBuilder(scene,building,material);
  const {x,z,ring}=building;
  b.footprint(.10,'#8d867d',4,.29);
  const cap=[];
  for(const [px,pz] of ring){
    const bx=(px-x)*1.10,bz=(pz-z)*1.10;
    b.box(.21,2.8,.21,(px-x)*.90,1.78,(pz-z)*.90,post);
    b.box(.32,.39,.32,(px-x)*.90,.54,(pz-z)*.90,'#a58e79',3);
    cap.push([bx,3.15,bz]);
  }
  const points=[];
  for(let i=0;i<cap.length;i++){
    const a=cap[i],c=cap[(i+1)%cap.length];
    points.push(...a,0,4.11,0,...c);
    const dx=c[0]-a[0],dz=c[2]-a[2];
    b.box(Math.hypot(dx,dz)+.08,.20,.17,(a[0]+c[0])/2,3.14,(a[2]+c[2])/2,trim,2,Math.atan2(-dz,dx));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.computeVertexNormals();
  // Match the mapped ring's winding so the roof is visible from above.
  if(g.attributes.normal.getY(0)<0){
    for(let i=0;i<points.length;i+=9){
      const a=points.slice(i+3,i+6),c=points.slice(i+6,i+9);
      points.splice(i+3,6,...c,...a);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.computeVertexNormals();
  }
  b.add(g,roof,2);
  const underside=[];
  for(let i=0;i<points.length;i+=9){
    for(const corner of [i,i+6,i+3])underside.push(points[corner],points[corner+1]-.05,points[corner+2]);
  }
  const ceiling=new T.BufferGeometry();
  ceiling.setAttribute('position',new T.Float32BufferAttribute(underside,3));
  ceiling.computeVertexNormals();
  b.add(ceiling,post,2);
  b.box(1.1,.08,1.1,0,3.18,0,'#efd293',5);
  b.add(new T.ConeGeometry(.22,.42,8).translate(0,4.11,0),trim,2);
  b.finish('Tommy Johnston Park picnic shelter');
}

function parkGround(scene,world,material){
  const b=landmarkBuilder(scene,{x:0,y:0,z:0},material);
  function strip(a,c,w,rise,color,finish=0){
    const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);
    const sx=-dz/length*w/2,sz=dx/length*w/2;
    const vertices=[];
    for(let i=0;i<Math.ceil(length/2);i++){
      const n=Math.ceil(length/2);
      const at=(i,sign)=>{
        const x=a[0]+dx*i/n+sign*sx,z=a[1]+dz*i/n+sign*sz;
        return [x,world.ground(x,z)+rise,z];
      };
      vertices.push(...at(i,-1),...at(i,1),...at(i+1,1),...at(i,-1),...at(i+1,1),...at(i+1,-1));
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.computeVertexNormals();b.add(g,color,finish);
  }
  const {left:l,right:r,north:n,south:s}=bounds,middle=(l+r)/2,midZ=(n+s)/2;
  strip([l,midZ],[r,midZ],s-n,.340,'#596261',4);
  const ink='#c9c5a9';
  for(const [a,c] of [
    [[l+.28,n+.29],[r-.28,n+.29]],[[l+.28,s-.29],[r-.28,s-.29]],
    [[l+.28,n+.29],[l+.28,s-.29]],[[r-.28,n+.29],[r-.28,s-.29]],
    [[middle,n+.29],[middle,s-.29]],
  ])strip(a,c,.08,.352,ink);
  const arc=(x,z,r,start,end)=>{
    const points=Array.from({length:17},(_,i)=>[x+Math.cos(start+(end-start)*i/16)*r,z+Math.sin(start+(end-start)*i/16)*r]);
    for(let i=1;i<points.length;i++)strip(points[i-1],points[i],.076,.357,ink);
  };
  arc(middle,midZ,1.64,0,Math.PI*2);
  for(const side of [-1,1]){
    const edge=side<0?l+.29:r-.29,free=edge-side*4.3;
    for(const z of [midZ-1.7,midZ+1.7])strip([edge,z],[free,z],.08,.352,ink);
    strip([free,midZ-1.7],[free,midZ+1.7],.08,.352,ink);
    arc(free,midZ,1.7,side<0?-Math.PI/2:Math.PI/2,side<0?Math.PI/2:3*Math.PI/2);
    const x=edge+side*1.1,y=world.ground(x,midZ)+.30;
    b.box(.12,3.50,.12,x,y+1.75,midZ,'#5f6766');
    b.box(1.10,.09,.12,x-side*.50,y+3.40,midZ,'#626b6a');
    b.box(.085,1.09,1.83,x-side*1.05,y+3.34,midZ,'#d8d6c4');
    const rim=new T.TorusGeometry(.24,.019,8,16).rotateX(Math.PI/2)
      .translate(x-side*1.36,y+3.05,midZ);
    b.add(rim,'#a85b34');
  }
  for(const [a,c] of [
    [[503.1,731.7],[492.9,740.8]],
    [[492.9,740.8],[484.3,741.6]],
    [[492.9,740.8],[500.9,757.1]],
    [[500.9,757.1],[498.5,766.9]],
  ])strip(a,c,1.55,.331,'#898982',4);

  // --- Satellite-verified Tommy Johnston Park amenities (merged into same batch -> +0 draw calls) ---
  const gy=(x,z)=>world.ground(x,z)+.30;
  const parkGreen='#2f5a3e', steel='#3c4348', galv='#98a2a8', woodSlat='#8b6343', slideGold='#d49b35';

  // 1. Wood-chip mulch fitness & playground pad (west of basketball court, x=458.4..469.4, z=755.6..767.4)
  strip([458.4,761.5],[469.4,761.5],11.8,.322,'#6c5239',4);
  for(const [cx,cz,w,d] of [
    [463.9,755.55,11.2,.24],[463.9,767.45,11.2,.24],
    [458.35,761.5,.24,12.1],[469.45,761.5,.24,12.1],
  ])b.box(w,.20,d,cx,gy(cx,cz)+.08,cz,'#8d8376',4);

  // Outdoor bodyweight fitness station (north half of mulch pad: 3-tier pull-up bars, dip bars, step bench)
  {
    const fx=462.6, fz=758.4, fy=gy(fx,fz)+.02;
    for(const [dx,h] of [[-1.5,2.25],[0,2.55],[1.5,1.95],[3.0,1.45]])b.box(.09,h,.09,fx+dx,fy+h/2,fz,parkGreen);
    b.box(1.5,.05,.05,fx-.75,fy+2.18,fz,galv);
    b.box(1.5,.05,.05,fx+.75,fy+1.88,fz,galv);
    b.box(1.5,.05,.05,fx+2.25,fy+1.38,fz,galv);
    // Parallel dip bars
    for(const dz of [-.34,.34]){
      for(const dx of [-.75,.75])b.box(.07,1.22,.07,fx+3.6+dx,fy+.61,fz+2.1+dz,parkGreen);
      b.box(1.6,.055,.055,fx+3.6,fy+1.22,fz+2.1+dz,galv);
    }
    // Sit-up / step-up bench
    b.box(.52,.10,1.45,fx-.5,fy+.48,fz+2.2,woodSlat);
    for(const dz of [-.5,.5])b.box(.10,.46,.10,fx-.5,fy+.23,fz+2.2+dz,steel);
  }

  // Compact neighborhood climbing frame & slide (south half of mulch pad)
  {
    const px=463.6, pz=764.4, py=gy(px,pz)+.02;
    for(const dx of [-1.05,1.05])for(const dz of [-.95,.95])b.box(.12,2.75,.12,px+dx,py+1.375,pz+dz,parkGreen);
    b.box(2.26,.14,2.06,px,py+1.32,pz,woodSlat);
    b.box(2.45,.12,2.28,px,py+2.76,pz,slideGold);
    b.box(1.95,.28,1.82,px,py+2.94,pz,slideGold);
    // Safety rails around platform
    for(const dz of [-.95,.95])b.box(2.1,.07,.07,px,py+2.02,pz+dz,parkGreen);
    b.box(.07,.07,1.9,px-1.05,py+2.02,pz,parkGreen);
    // Access ladder (west side)
    for(const dz of [-.32,.32])b.box(.06,1.35,.06,px-1.18,py+.67,pz+dz,steel);
    for(const ry of [.32,.62,.92,1.20])b.box(.06,.05,.64,px-1.18,py+ry,pz,galv);
    // Sloped slide chute (east side)
    const sg=new T.BoxGeometry(2.18,.12,.66).rotateZ(-.52).translate(px+1.96,py+.70,pz);
    b.add(sg,slideGold);
    for(const dz of [-.33,.33]){
      b.add(new T.BoxGeometry(2.18,.20,.05).rotateZ(-.52).translate(px+1.96,py+.79,pz+dz),parkGreen);
    }
  }

  // 2. 2-Bay A-Frame Swing Set (north of mulch pad, matching satellite A-frame shadow at x=464.6..469.4, z=749.2)
  {
    const sx=467.0, sz=749.2, sy=gy(sx,sz);
    b.box(4.7,.10,.10,sx,sy+2.68,sz,parkGreen);
    for(const dx of [-2.2,0,2.2]){
      for(const s of [-1,1]){
        b.add(new T.BoxGeometry(.08,2.82,.08).rotateX(s*.31).translate(sx+dx,sy+1.34,sz+s*.43),parkGreen);
      }
    }
    for(const seatX of [sx-1.1,sx+1.1]){
      for(const cdx of [-.24,.24])b.box(.025,2.08,.025,seatX+cdx,sy+1.62,sz,galv);
      b.box(.54,.05,.20,seatX,sy+.58,sz,'#232629');
    }
  }

  // 3. Park benches (wood slats on black steel frames facing court & walks)
  function addBench(bx,bz,yaw){
    const by=gy(bx,bz);
    const parts=[
      [new T.BoxGeometry(1.78,.07,.44),0,.45,0,woodSlat],
      [new T.BoxGeometry(1.78,.34,.06),0,.76,-.20,woodSlat],
      [new T.BoxGeometry(.09,.44,.40),-.74,.22,0,steel],
      [new T.BoxGeometry(.09,.44,.40),.74,.22,0,steel],
      [new T.BoxGeometry(.07,.38,.07),-.74,.62,-.20,steel],
      [new T.BoxGeometry(.07,.38,.07),.74,.62,-.20,steel],
    ];
    for(const [geo,ox,oy,oz,col] of parts){
      geo.translate(ox,oy,oz).rotateY(yaw).translate(bx,by,bz);
      b.add(geo,col);
    }
  }
  addBench(484.8,751.3,0);            // North of court facing basketball game
  addBench(502.3,761.2,-Math.PI/2);   // East walk facing court
  addBench(494.6,742.6,-2.35);        // Shelter walk facing park lawn

  // 4. 4-hoop inverted-U park bike rack beside NE entrance walk
  {
    const rx=501.6, rz=738.2, ry=gy(rx,rz);
    b.box(.14,.05,2.4,rx,ry+.025,rz,steel);
    for(let i=0;i<4;i++){
      const hz=rz-.9+i*.6;
      b.box(.045,.78,.045,rx-.30,ry+.39,hz,steel);
      b.box(.045,.78,.045,rx+.30,ry+.39,hz,steel);
      b.box(.64,.045,.045,rx,ry+.78,hz,steel);
    }
  }

  // 5. Park drinking fountain beside shelter walk + 2 dark-green hooded trash bins + park lamp post
  {
    const wx=490.8, wz=745.4, wy=gy(wx,wz);
    b.box(.26,.96,.26,wx,wy+.48,wz,parkGreen);
    b.box(.38,.09,.38,wx,wy+.98,wz,galv);
    b.box(.22,.05,.22,wx+.14,wy+.62,wz,galv);
    for(const [tx,tz] of [[500.4,752.3],[491.7,739.6]]){
      const ty=gy(tx,tz);
      b.box(.54,.92,.54,tx,ty+.46,tz,parkGreen);
      b.box(.60,.16,.60,tx,ty+.98,tz,'#243d2c');
    }
    const lx=495.6, lz=748.4, ly=gy(lx,lz);
    b.box(.28,.34,.28,lx,ly+.17,lz,'#262b30');
    b.box(.11,3.55,.11,lx,ly+1.95,lz,'#22262b');
    b.box(.32,.46,.32,lx,ly+3.92,lz,'#f5d288',5);
    b.box(.42,.10,.42,lx,ly+4.18,lz,'#22262b');
  }
  b.finish('Tommy Johnston Park court and walks');

  const sx=504.3,sz=735.1;
  const sign=landmarkBuilder(scene,{x:sx,y:world.ground(sx,sz)+.30,z:sz},material);
  parkSign(sign,0,0);
  sign.finish('Tommy Johnston Neighborhood Park entrance sign');
}

export function buildJohnstonPark(scene,world,material){
  shelter(scene,world,material);
  parkGround(scene,world,material);
}
