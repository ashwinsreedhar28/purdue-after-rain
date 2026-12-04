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
  texture.magFilter=T.LinearFilter;
  return {context,texture};
}

export function groundDetail(materials,side,snow,features){
  const material=new T.MeshStandardMaterial({vertexColors:true,side,roughness:.96,metalness:0});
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
        uniform float snowCover, groundReady, groundWetness, groundTime, rainStrength, warmAmount;
        uniform vec4 groundBounds;
        uniform sampler2D groundSurface, groundShade;
        uniform vec3 wetHorizon, wetSky, warmGlow;
        ${detail}
        float rainRipples(vec2 p,float t){
          vec2 cA=floor(p*1.12), fA=fract(p*1.12)-.5;
          float hA=fract(sin(dot(cA,vec2(127.1,311.7)))*43758.5453);
          vec2 oA=(vec2(fract(hA*17.3),fract(hA*31.7))-.5)*.46;
          float phA=fract(t*1.28+hA);
          float dA=length(fA-oA);
          float rA=exp(-pow((dA-phA*.43)*25.,2.))*(1.-phA)*smoothstep(0.,.08,phA);

          vec2 pB=p*1.58+vec2(3.7,7.1);
          vec2 cB=floor(pB), fB=fract(pB)-.5;
          float hB=fract(sin(dot(cB,vec2(269.5,183.3)))*43758.5453);
          vec2 oB=(vec2(fract(hB*23.1),fract(hB*41.3))-.5)*.46;
          float phB=fract(t*1.52+hB);
          float dB=length(fB-oB);
          float rB=exp(-pow((dB-phB*.41)*27.,2.))*(1.-phB)*smoothstep(0.,.08,phB);
          return clamp(rA+rB*.85,0.,1.);
        }
      `)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 floorColor=diffuseColor.rgb;
        float grass=smoothstep(-.012,.032,floorColor.g-floorColor.b);
        float coat=0., puddle=0., tone=1., groundAO=1., asphaltMask=0., concreteMask=0., paverMask=0., curbEdge=0.;
        vec2 xz=floorPosition.xz;
        if(materialTier>.5&&groundReady>.5){
          vec2 st=(xz-groundBounds.xy)*groundBounds.zw;
          if(all(greaterThanEqual(st,vec2(0.)))&&all(lessThanEqual(st,vec2(1.)))){
            vec3 zone=texture2D(groundSurface,st).rgb;
            vec2 relief=texture2D(groundShade,st).rg;
            float paving=max(zone.b,zone.r);
            float water=step(.5,zone.r*zone.g);
            grass=(1.-max(paving,zone.g))*grass;
            float turfTone=surfaceDetail(turfTile,xz/4.);
            tone=turfTone;
            if(zone.r>zone.b&&zone.r>zone.g&&zone.r>.26){
              asphaltMask=(1.-water)*smoothstep(.26,.58,zone.r);
              float fineAgg=surfaceDetail(asphaltTile,xz/2.6);
              float macroWear=.94+.12*sin(xz.x*.14+sin(xz.y*.11)*1.7)*cos(xz.y*.13-sin(xz.x*.09)*1.5);
              float wheelPath=.5+.5*sin(xz.x*.42+sin(xz.y*.19)*1.3)*cos(xz.y*.38-sin(xz.x*.17)*1.2);
              tone=mix(turfTone,fineAgg*macroWear,asphaltMask);
              // Subtle worn dry aggregate lift along wheel paths, fading out cleanly when rain-soaked.
              floorColor=mix(floorColor,floorColor+vec3(.011,.012,.013)*wheelPath*(1.-groundWetness*.65),asphaltMask);
            }else if(zone.g>zone.b&&zone.g>.30){
              concreteMask=(1.-water)*smoothstep(.28,.60,zone.g);
              vec2 slab=xz/1.6;
              vec2 se=abs(fract(slab)-.5);
              float joint=smoothstep(.465,.495,max(se.x,se.y));
              joint*=1.-smoothstep(.16,.54,length(fwidth(slab)));
              float slabHash=fract(sin(dot(floor(slab),vec2(93.7,219.3)))*43758.5453);
              vec3 dryConcrete=mix(vec3(.285,.290,.276),vec3(.338,.342,.326),slabHash);
              floorColor=mix(floorColor,dryConcrete,concreteMask*.56);
              float concTone=surfaceDetail(concreteTile,xz/2.8)*(1.-.24*joint);
              tone=mix(turfTone,concTone,concreteMask);
            }else if(zone.b>.30){
              paverMask=(1.-water)*smoothstep(.28,.60,zone.b);
              vec2 tile=xz*vec2(2.8,3.6);
              tile.x+=mod(floor(tile.y),2.)*.50;
              vec2 edge=abs(fract(tile)-.5);
              float grout=smoothstep(.435,.49,max(edge.x,edge.y));
              grout*=1.-smoothstep(.18,.66,length(fwidth(tile)));
              float bh=fract(sin(dot(floor(tile),vec2(127.1,311.7)))*43758.5453);
              // Warm Purdue terracotta-clay brick paver palette (linear space) with kiln variation & sandy mortar.
              vec3 clayBrick=mix(vec3(.235,.102,.076),vec3(.345,.168,.120),bh);
              clayBrick=mix(clayBrick,vec3(.168,.158,.148),grout*.66);
              floorColor=mix(floorColor,clayBrick,paverMask*.72);
              float pavTone=surfaceDetail(paversTile,xz/3.8)*(1.-.22*grout);
              tone=mix(turfTone,pavTone,paverMask);
            }
            // Crisp curb-gutter shadow & grime band where paved roads meet concrete walkways or lawn edges.
            float curbBand=smoothstep(.16,.44,zone.r)*(1.-smoothstep(.56,.86,zone.r));
            float walkEdge=smoothstep(.14,.42,zone.g)*(1.-smoothstep(.58,.86,zone.g));
            curbEdge=(1.-water)*clamp(curbBand*.78+walkEdge*.50,0.,1.);
            float wetBase=(paving+concreteMask*.58)*groundWetness*(1.-snowCover);
            coat=(1.-water)*wetBase;
            puddle=(1.-water)*relief.g*max(paving,concreteMask*.42)*(1.-snowCover);
            groundAO=mix(.62,1.,relief.r);
            tone=mix(tone,1.,water);
          }else tone=mix(1.,surfaceDetail(turfTile,xz/4.),grass*.65);
        }else tone=mix(1.,surfaceDetail(turfTile,xz/4.),grass*.65);
        float wetDarken=coat*(.20+.17*asphaltMask+.12*paverMask)+puddle*.19;
        float gutterDarken=curbEdge*(.14+.10*asphaltMask);
        floorColor*=mix(1.,tone,.86)*groundAO*(1.-wetDarken)*(1.-gutterDarken);
        // Clean snow accumulation: soft snowy blanket on turf, legible dusted paths/roads.
        float snowMask=snowCover*(.06+.32*grass+.04*concreteMask);
        vec3 snowTint=mix(vec3(.68,.75,.82),vec3(.78,.84,.90),grass);
        diffuseColor.rgb=mix(floorColor,snowTint,clamp(snowMask,0.,.52));
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        float wetSmooth=clamp(coat*(.56+.22*asphaltMask+.16*paverMask),0.,1.);
        roughnessFactor=mix(roughnessFactor,.22,wetSmooth);
        roughnessFactor=mix(roughnessFactor,.06,clamp(puddle*1.15,0.,1.));
      `)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        vec3 toCam=cameraPosition-floorPosition;
        float camDist=length(toCam);
        vec3 viewDir=toCam/max(camDist,.001);
        float ndotv=clamp(abs(viewDir.y),0.,1.);
        float gleam=1.-ndotv;
        float fresnel=gleam*gleam*gleam;
        float puddleFresnel=.14+.86*fresnel;
        float ripple=0.;
        if(rainStrength>.05&&puddle>.03&&camDist<54.){
          float distFade=1.-smoothstep(14.,52.,camDist);
          ripple=rainRipples(floorPosition.xz,groundTime)*rainStrength*puddle*distFade;
        }
        vec3 reflected=mix(wetSky,wetHorizon,clamp(gleam*.88+.12+ripple*.22,0.,1.));
        // Warm amber dusk/streetlamp reflection bounce on wet pavement and puddles.
        if(warmAmount>.01&&(coat>.02||puddle>.02)){
          float warmPatch=.55+.45*sin(floorPosition.x*.095+sin(floorPosition.z*.085)*1.8)*cos(floorPosition.z*.095);
          reflected=mix(reflected,warmGlow,warmAmount*(.26+.34*warmPatch)*(.45+.55*fresnel));
        }
        float surfaceSheen=(.09+.06*asphaltMask+.04*paverMask)*coat*fresnel;
        float puddleSheen=puddle*puddleFresnel*(.64+.24*groundWetness);
        totalEmissiveRadiance+=reflected*(surfaceSheen+puddleSheen)*groundAO;
        totalEmissiveRadiance+=mix(wetHorizon,vec3(.88,.93,1.),.45)*ripple*.26*groundAO;
        if(snowCover>.12&&camDist<34.){
          vec2 sp=floorPosition.xz*30.;
          vec2 sc=floor(sp);
          vec2 sf=fract(sp)-.5;
          float sh=fract(sin(dot(sc,vec2(127.1,311.7)))*43758.5453);
          float dotMask=smoothstep(.26,.04,length(sf));
          float gl=step(.90,sh)*dotMask*pow(max(0.,sin(sh*62.8+viewDir.x*11.+viewDir.z*11.)),4.);
          float sFade=(1.-smoothstep(6.,32.,camDist))*snowCover*(.20+.80*grass);
          totalEmissiveRadiance+=vec3(.82,.90,.98)*gl*sFade*.28;
        }
      `);
  };
  return material;
}

export function groundFeatures(){
  const sample=new T.DataTexture(new Uint8Array([255,0,0,255]),1,1);
  sample.needsUpdate=true;
  const wetHorizon={value:new T.Color('#6c7680')},wetSky={value:new T.Color('#363f4d')};
  const warmGlow={value:new T.Color('#e89c58')};
  const uniforms={
    wetHorizon,wetSky,warmGlow,
    groundWetness:{value:.73},groundReady:{value:0},
    groundTime:{value:0},rainStrength:{value:0},warmAmount:{value:0},
    groundSurface:{value:sample},groundShade:{value:sample},groundBounds:{value:new T.Vector4()},
  };
  let surfaceTex=null, shadeTex=null;

  function disposeBaked(){
    if(surfaceTex){surfaceTex.dispose();surfaceTex=null;}
    if(shadeTex){shadeTex.dispose();shadeTex=null;}
  }

  function bake(bounds,roads,areas,buildings,trees,ground,maxSize=4096){
    disposeBaked();
    const [w,n,e,s]=bounds, sx=e-w, sz=s-n;
    const touch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
    const cap=Math.max(512,Math.min(maxSize||4096,touch?2048:3072));
    const scale=Math.min(1.65,cap/Math.max(sx,sz));
    const surfW=Math.min(cap,Math.max(1,Math.ceil(sx*scale)));
    const surfH=Math.min(cap,Math.max(1,Math.ceil(sz*scale)));
    const shadeCap=Math.min(1800,cap);
    const shadeScale=Math.min(1/1.4,shadeCap/Math.max(sx,sz));
    const shadeW=Math.min(shadeCap,Math.max(1,Math.ceil(sx*shadeScale)));
    const shadeH=Math.min(shadeCap,Math.max(1,Math.ceil(sz*shadeScale)));

    const {context:mask,texture:surface}=canvasMap(surfW,surfH);
    const {context:shade,texture:relief}=canvasMap(shadeW,shadeH);
    surfaceTex=surface; shadeTex=relief;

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
      let brickPlaza=pavingTypes.has(type)||(/mall|memorial plaza|hello walk/i.test(name)&&pathTypes.has(type));
      if(!brickPlaza&&pathTypes.has(type)&&points.length){
        const mid=points[points.length>>1];
        const mx=mid[0], mz=mid[1];
        // Iconic Purdue red-brick plazas: Engineering Mall, Bell Tower & WALC / Centennial Mall core.
        if((mx>-50&&mx<50&&mz>-64&&mz<56)||(mx>-42&&mx<36&&mz>95&&mz<178))brickPlaza=true;
      }
      const group=brickPlaza?2:pathTypes.has(type)?1:0;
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
    shade.lineWidth=4.4;shade.lineJoin='round';shade.strokeStyle='rgba(18,0,0,.44)';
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
        for(let step=3.5;step<d;step+=6.8){
          const x=ax+dx*step/d,z=az+dz*step/d;
          const y=ground(x,z), rim=[ground(x-3,z),ground(x+3,z),ground(x,z-3),ground(x,z+3)];
          if(Math.max(...rim)-Math.min(...rim)>.24||rim.reduce((a,b)=>a+b,0)/4-y<.011||hash(x,z)>.68)continue;
          const radius=Math.min(width*.38,1.35+hash(z,x)*1.45);
          const pool=shade.createRadialGradient(x,z,radius*.26,x,z,radius);
          pool.addColorStop(0,'rgba(0,255,0,.86)');pool.addColorStop(.68,'rgba(0,255,0,.42)');pool.addColorStop(1,'rgba(0,255,0,0)');
          shade.fillStyle=pool;shade.fillRect(x-radius,z-radius,radius*2,radius*2);
          // Secondary offset lobe for organic rainwater puddle silhouettes.
          const ox=(hash(x+11,z)-.5)*radius*.85, oz=(hash(x,z+17)-.5)*radius*.85;
          const r2=radius*.68;
          const lobe=shade.createRadialGradient(x+ox,z+oz,r2*.2,x+ox,z+oz,r2);
          lobe.addColorStop(0,'rgba(0,255,0,.58)');lobe.addColorStop(1,'rgba(0,255,0,0)');
          shade.fillStyle=lobe;shade.fillRect(x+ox-r2,z+oz-r2,r2*2,r2*2);
        }
      }
    }
    uniforms.groundBounds.value.set(w,n,1/sx,1/sz);
    uniforms.groundSurface.value=surface;uniforms.groundShade.value=relief;uniforms.groundReady.value=1;
  }

  function dispose(){
    disposeBaked();
    uniforms.groundSurface.value=sample;
    uniforms.groundShade.value=sample;
    uniforms.groundReady.value=0;
    sample.dispose();
  }

  function onContextRestored(){
    sample.needsUpdate=true;
    if(surfaceTex)surfaceTex.needsUpdate=true;
    if(shadeTex)shadeTex.needsUpdate=true;
  }
  return {uniforms,bake,dispose,onContextRestored,wetHorizon,wetSky};
}
