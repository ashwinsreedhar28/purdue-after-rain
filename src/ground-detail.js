import * as T from 'three';

const pavingTypes=new Set(['pedestrian','living_street']);
const pathTypes=new Set(['footway','path','steps','cycleway']);
const hash=(x,z)=>((Math.imul(Math.round(x*89)^Math.imul(Math.round(z*89),1103515245),1664525)>>>0)%1009)/1009;

function canvasMap(w,h){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const context=canvas.getContext('2d',{alpha:false});
  const texture=new T.CanvasTexture(canvas);
  texture.flipY=false;
  texture.generateMipmaps=false;
  texture.minFilter=T.LinearFilter;
  return {context,texture};
}

export function groundDetail(materials,side,snow,features){
  const material=new T.MeshStandardMaterial({vertexColors:true,side,roughness:.98,metalness:0});
  material.onBeforeCompile=shader=>{
    const detail=materials.bind(shader,['turf','asphalt','concrete','pavers']);
    shader.uniforms.snowCover=snow;
    Object.assign(shader.uniforms,features.uniforms);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 floorPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nfloorPosition=position;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 floorPosition;
        uniform float snowCover, groundReady, groundWetness;
        uniform vec4 groundBounds;
        uniform sampler2D groundSurface, groundShade;
        uniform vec3 wetHorizon,wetSky;
        ${detail}
      `)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 floorColor=diffuseColor.rgb;
        float grass=smoothstep(-.012,.032,floorColor.g-floorColor.b);
        float coat=0., puddle=0., tone=1., shadow=1.;
        vec2 xz=floorPosition.xz;
        if(materialTier>.5&&groundReady>.5){
          vec2 st=(xz-groundBounds.xy)*groundBounds.zw;
          if(all(greaterThanEqual(st,vec2(0.)))&&all(lessThanEqual(st,vec2(1.)))){
            vec3 zone=texture2D(groundSurface,st).rgb;
            vec2 relief=texture2D(groundShade,st).rg;
            float paving=max(zone.b,zone.r);
            float water=step(.5,zone.r*zone.g);
            grass=(1.-max(paving,zone.g))*grass;
            tone=surfaceDetail(turfTile,xz/4.);
            if(zone.r>zone.b&&zone.r>zone.g)tone=surfaceDetail(asphaltTile,xz/3.4);
            else if(zone.g>zone.b&&zone.g>.30)tone=surfaceDetail(concreteTile,xz/3.1);
            else if(zone.b>.30){
              vec2 tile=xz*vec2(2.8,3.2);
              tile.x+=mod(floor(tile.y),2.)*.50;
              vec2 edge=abs(fract(tile)-.5);
              float grout=smoothstep(.45,.49,max(edge.x,edge.y));
              grout*=1.-smoothstep(.22,.72,length(fwidth(tile)));
              tone=surfaceDetail(paversTile,xz/4.3)*(1.-.30*grout);
            }
            coat=(1.-water)*paving*groundWetness*(1.-snowCover);
            puddle=(1.-water)*relief.g*paving*(1.-snowCover);
            shadow=mix(.65,1.,relief.r);
            tone=mix(tone,1.,water);
          }else tone=mix(1.,surfaceDetail(turfTile,xz/4.),grass*.65);
        }else tone=mix(1.,surfaceDetail(turfTile,xz/4.),grass*.65);
        floorColor*=mix(1.,tone,.82)*shadow*(1.-coat*.285);
        diffuseColor.rgb=mix(floorColor,vec3(.61,.68,.74),snowCover*(.05+.28*grass));
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.28,clamp(coat*.64+puddle*.63,0.,1.));
      `)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float gleam=1.-abs(normalize(cameraPosition-floorPosition).y);
        float polish=gleam*gleam*gleam;
        vec3 reflected=mix(wetSky,wetHorizon,gleam);
        totalEmissiveRadiance+=reflected*polish*(.10*coat+puddle*.52)*shadow;
      `);
  };
  return material;
}

export function groundFeatures(){
  const sample=new T.DataTexture(new Uint8Array([255,0,0,255]),1,1);
  sample.needsUpdate=true;
  const wetHorizon={value:new T.Color('#6c7680')},wetSky={value:new T.Color('#363f4d')};
  const uniforms={
    wetHorizon,wetSky,groundWetness:{value:.73},groundReady:{value:0},
    groundSurface:{value:sample},groundShade:{value:sample},groundBounds:{value:new T.Vector4()},
  };
  function bake(bounds,roads,areas,buildings,trees,ground){
    const [w,n,e,s]=bounds, sx=e-w, sz=s-n;
    const limit=matchMedia('(pointer:coarse)').matches?4096:5120;
    const scale=Math.min(1.85,limit/Math.max(sx,sz));
    const {context:mask,texture:surface}=canvasMap(Math.ceil(sx*scale),Math.ceil(sz*scale));
    const {context:shade,texture:relief}=canvasMap(Math.ceil(sx/1.4),Math.ceil(sz/1.4));
    const transform=ctx=>ctx.setTransform(ctx.canvas.width/sx,0,0,ctx.canvas.height/sz,
      -w*ctx.canvas.width/sx,-n*ctx.canvas.height/sz);
    const trace=(ctx,points,closed=false)=>{
      ctx.beginPath();ctx.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
      if(closed)ctx.closePath();
    };
    transform(mask);
    for(const [type,ring] of areas){
      if(type!=='water'&&type!=='parking')continue;
      trace(mask,ring,true);mask.fillStyle=type==='water'?'#ffff00':'#ff0000';mask.fill();
    }
    const lines=[[],[],[]];
    for(const [type,name,width,points] of roads){
      const group=pavingTypes.has(type)||/mall|memorial plaza/i.test(name)&&pathTypes.has(type)?2:pathTypes.has(type)?1:0;
      lines[group].push({width,points});
    }
    mask.lineJoin=mask.lineCap='round';
    for(let i=0;i<lines.length;i++){
      mask.strokeStyle=['#ff0000','#00ff00','#0000ff'][i];
      for(const {width,points} of lines[i]){
        trace(mask,points);mask.lineWidth=width;mask.stroke();
      }
    }
    transform(shade);
    shade.fillStyle='#ff0000';shade.fillRect(w,n,sx,sz);
    shade.lineWidth=4.2;shade.lineJoin='round';shade.strokeStyle='rgba(22,0,0,.39)';
    for(const building of buildings){trace(shade,building.ring,true);shade.stroke();}
    for(const [x,z] of trees){
      const radius=3+hash(x,z)*3.6;
      const gradient=shade.createRadialGradient(x,z,.6,x,z,radius);
      gradient.addColorStop(0,'rgba(12,0,0,.78)');gradient.addColorStop(1,'rgba(12,0,0,0)');
      shade.fillStyle=gradient;
      shade.fillRect(x-radius,z-radius,radius*2,radius*2);
    }
    shade.globalCompositeOperation='lighter';
    for(const {width,points} of [...lines[0],...lines[2]]){
      for(let i=1;i<points.length;i++){
        const [ax,az]=points[i-1],[bx,bz]=points[i], dx=bx-ax,dz=bz-az;
        const d=Math.hypot(dx,dz);
        for(let step=3.7;step<d;step+=7.3){
          const x=ax+dx*step/d,z=az+dz*step/d;
          const y=ground(x,z), rim=[ground(x-3,z),ground(x+3,z),ground(x,z-3),ground(x,z+3)];
          if(Math.max(...rim)-Math.min(...rim)>.23||rim.reduce((a,b)=>a+b,0)/4-y<.013||hash(x,z)>.65)continue;
          const radius=Math.min(width*.35,1.2+hash(z,x)*1.3);
          const pool=shade.createRadialGradient(x,z,radius*.32,x,z,radius);
          pool.addColorStop(0,'rgba(0,255,0,.78)');pool.addColorStop(1,'rgba(0,255,0,0)');
          shade.fillStyle=pool;shade.fillRect(x-radius,z-radius,radius*2,radius*2);
        }
      }
    }
    uniforms.groundBounds.value.set(w,n,1/sx,1/sz);
    uniforms.groundSurface.value=surface;uniforms.groundShade.value=relief;uniforms.groundReady.value=1;
  }
  return {uniforms,bake,wetHorizon,wetSky};
}
