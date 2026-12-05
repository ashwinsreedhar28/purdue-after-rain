import * as T from 'three';

const pavingTypes=new Set(['pedestrian','living_street']);
const pathTypes=new Set(['footway','path','steps','cycleway']);
const hash=(x,z)=>((Math.imul(Math.round(x*89)^Math.imul(Math.round(z*89),1103515245),1664525)>>>0)%1009)/1009;
const landcoverLut=new Int32Array(256);
landcoverLut[1]=1;
landcoverLut[2]=256;
landcoverLut[3]=65536;

function buildLandcoverTexture(landcover,halfRes=false){
  if(!landcover)return null;
  const bytes=landcover instanceof Uint8Array?landcover
    :ArrayBuffer.isView(landcover)?new Uint8Array(landcover.buffer,landcover.byteOffset,landcover.byteLength)
    :landcover instanceof ArrayBuffer?new Uint8Array(landcover)
    :null;
  if(!bytes||bytes.byteLength<4)return null;
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const lw=view.getUint16(0,true);
  const lh=view.getUint16(2,true);
  if(lw<1||lh<1||bytes.byteLength<4+lw*lh)return null;

  const src=bytes.subarray(4,4+lw*lh);
  if(halfRes&&lw>=4&&lh>=4){
    const ow=Math.ceil(lw/2), oh=Math.ceil(lh/2);
    const rgba=new Uint8Array(ow*oh*4);
    let dst=0;
    for(let oy=0;oy<oh;oy++){
      const y0=oy*2, y1=Math.min(lh-1,y0+1);
      const r0=y0*lw, r1=y1*lw;
      for(let ox=0;ox<ow;ox++){
        const x0=ox*2, x1=Math.min(lw-1,x0+1);
        const sum=landcoverLut[src[r0+x0]]+landcoverLut[src[r0+x1]]+landcoverLut[src[r1+x0]]+landcoverLut[src[r1+x1]];
        rgba[dst]=Math.round(((sum&255)*255)/4);
        rgba[dst+1]=Math.round((((sum>>8)&255)*255)/4);
        rgba[dst+2]=Math.round((((sum>>16)&255)*255)/4);
        rgba[dst+3]=255;
        dst+=4;
      }
    }
    const texture=new T.DataTexture(rgba,ow,oh,T.RGBAFormat);
    texture.flipY=false;
    texture.generateMipmaps=false;
    texture.minFilter=T.LinearFilter;
    texture.magFilter=T.LinearFilter;
    texture.wrapS=T.ClampToEdgeWrapping;
    texture.wrapT=T.ClampToEdgeWrapping;
    texture.needsUpdate=true;
    return texture;
  }
  const rgba=new Uint8Array(lw*lh*4);
  // Crisp center-weighted 3x3 cross kernel [0,1,0; 1,12,1; 0,1,0]/16 across concrete (R), asphalt (G), campus paver (B).
  for(let y=0;y<lh;y++){
    const r0=(y>0?y-1:0)*lw;
    const r1=y*lw;
    const r2=(y<lh-1?y+1:lh-1)*lw;
    let dst=r1*4;
    for(let x=0;x<lw;x++){
      const x0=x>0?x-1:0;
      const x1=x<lw-1?x+1:lw-1;
      const c=landcoverLut[src[r1+x]];
      const sum=
        landcoverLut[src[r0+x]]+
        landcoverLut[src[r1+x0]]+(c<<3)+(c<<2)+landcoverLut[src[r1+x1]]+
        landcoverLut[src[r2+x]];
      rgba[dst]=Math.round(((sum&255)*255)/16);
      rgba[dst+1]=Math.round((((sum>>8)&255)*255)/16);
      rgba[dst+2]=Math.round((((sum>>16)&255)*255)/16);
      rgba[dst+3]=255;
      dst+=4;
    }
  }
  const texture=new T.DataTexture(rgba,lw,lh,T.RGBAFormat);
  texture.flipY=false;
  texture.generateMipmaps=false;
  texture.minFilter=T.LinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.wrapS=T.ClampToEdgeWrapping;
  texture.wrapT=T.ClampToEdgeWrapping;
  texture.needsUpdate=true;
  return texture;
}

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

export function groundDetail(materials,side,snow,features,evening){
  const eveningUniform=evening||{value:0};
  const material=new T.MeshStandardMaterial({vertexColors:true,side,roughness:.96,metalness:0});
  material.onBeforeCompile=shader=>{
    const detail=materials.bind(shader,['turf','asphalt','concrete','pavers']);
    shader.uniforms.snowCover=snow;
    shader.uniforms.groundEvening=eveningUniform;
    Object.assign(shader.uniforms,features.uniforms);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute float aSurface;\nattribute vec3 aPathUV;\nvarying vec3 floorPosition;\nvarying float vSurface;\nvarying vec3 vPathUV;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nfloorPosition=position;\nvSurface=aSurface;\nvPathUV=aPathUV;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 floorPosition;
        varying float vSurface;
        varying vec3 vPathUV;
        uniform float snowCover, groundEvening, groundReady, groundWetness, groundTime, rainStrength, warmAmount;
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
        float sId=floor(vSurface+.5);
        float grass=sId<.5?smoothstep(-.012,.032,floorColor.g-floorColor.b):0.;
        float coat=0., puddle=0., tone=1., groundAO=1., groundLight=0., asphaltMask=0., concreteMask=0., paverMask=0., curbEdge=0.;
        vec2 xz=floorPosition.xz;
        vec2 fwXZ=fwidth(xz);
        float hasPathUV=step(.01,vPathUV.z);
        float halfW=max(vPathUV.z,.5);
        float crossNorm=vPathUV.y;
        float crossM=crossNorm*halfW;
        float edgeDist=(1.-abs(crossNorm))*halfW;
        // Path-aligned coordinates (meters along & across path) for crisp perpendicular joints, borders & bike markings.
        vec2 puv=hasPathUV>.5?vec2(vPathUV.x,crossM):xz;
        if(materialTier>.5&&groundReady>.5){
          vec2 st=(xz-groundBounds.xy)*groundBounds.zw;
          bool inBounds=all(greaterThanEqual(st,vec2(0.)))&&all(lessThanEqual(st,vec2(1.)));
          vec3 relief=vec3(1.,0.,0.);
          if(inBounds){
            relief=texture2D(groundShade,st).rgb;
          }
          groundAO=mix(.64,1.,relief.r);
          groundLight=relief.b;
          float turfTone=surfaceDetail(turfTile,xz/4.);
          tone=turfTone;

          if(sId<.5){
            // -1: Protected Green Lawns / Terraces / Pitches / Golf | 0: Base terrain + GIS-baked landcover
            tone=mix(1.,turfTone,.78+.22*grass);
            if(sId>=-.5&&inBounds){
              vec3 lc=texture2D(groundSurface,st).rgb;
              float lcSum=lc.r+lc.g+lc.b;
              float pavedAmt=smoothstep(.44,.58,lcSum);
              if(pavedAmt>.005){
                vec3 w=lc/max(lcSum,.0001);
                float cpShare=w.r+w.b;
                if(cpShare>.35){
                  w.g*=1.-smoothstep(.35,.70,cpShare)*.85;
                  w/=max(w.r+w.g+w.b,.0001);
                }
                // 1 (R): Brushed Light-Gray Concrete Aprons & Urban Plazas
                vec2 slab=xz/1.75;
                vec2 se=abs(fract(slab)-.5);
                float joint=smoothstep(.468,.496,max(se.x,se.y));
                joint*=1.-smoothstep(.15,.52,length(fwXZ/1.75));
                float slabHash=fract(sin(dot(floor(slab),vec2(93.7,219.3)))*43758.5453);
                vec3 lcConcrete=mix(vec3(.292,.298,.286),vec3(.340,.344,.330),slabHash);
                float cTone=surfaceDetail(concreteTile,xz/2.8)*(1.-.20*joint);

                // 2 (G): Weathered Asphalt Parking Lots, Alleys & Service Yards
                float fineAgg=surfaceDetail(asphaltTile,xz/2.6);
                float macroWear=.94+.12*sin(xz.x*.14+sin(xz.y*.11)*1.7)*cos(xz.y*.13-sin(xz.x*.09)*1.5);
                float wheelPath=.5+.5*sin(xz.x*.42+sin(xz.y*.19)*1.3)*cos(xz.y*.38-sin(xz.x*.17)*1.2);
                vec3 lcAsphalt=vec3(.086,.093,.106)+vec3(.011,.012,.013)*wheelPath*(1.-groundWetness*.65);
                float aTone=fineAgg*macroWear;

                // 3 (B): Campus Architectural Unit / Brick Pavers
                vec2 tile=xz*vec2(2.6,3.4);
                tile.x+=mod(floor(tile.y),2.)*.50;
                vec2 pEdge=abs(fract(tile)-.5);
                float pGrout=smoothstep(.435,.49,max(pEdge.x,pEdge.y));
                pGrout*=1.-smoothstep(.18,.68,length(fwXZ*vec2(2.6,3.4)));
                float pHash=fract(sin(dot(floor(tile),vec2(127.1,311.7)))*43758.5453);
                vec3 lcPaver=mix(vec3(.248,.232,.212),vec3(.336,.312,.282),pHash);
                lcPaver=mix(lcPaver,vec3(.165,.158,.150),pGrout*.55);
                float pTone=surfaceDetail(paversTile,xz/3.6)*(1.-.18*pGrout);

                vec3 pavedCol=lcConcrete*w.r+lcAsphalt*w.g+lcPaver*w.b;
                float pavedTone=cTone*w.r+aTone*w.g+pTone*w.b;
                floorColor=mix(floorColor,pavedCol,pavedAmt);
                tone=mix(tone,pavedTone,pavedAmt);
                concreteMask=pavedAmt*w.r;
                asphaltMask=pavedAmt*w.g;
                paverMask=pavedAmt*w.b;
                grass*=(1.-pavedAmt);
              }
            }
          }else if(sId<1.5){
            // 1: Vehicle Asphalt Streets & Parking Lots
            asphaltMask=1.;
            float fineAgg=surfaceDetail(asphaltTile,xz/2.6);
            float macroWear=.94+.12*sin(xz.x*.14+sin(xz.y*.11)*1.7)*cos(xz.y*.13-sin(xz.x*.09)*1.5);
            float wheelPath=.5+.5*sin(xz.x*.42+sin(xz.y*.19)*1.3)*cos(xz.y*.38-sin(xz.x*.17)*1.2);
            tone=fineAgg*macroWear;
            floorColor=floorColor+vec3(.011,.012,.013)*wheelPath*(1.-groundWetness*.65);
            if(hasPathUV>.5)curbEdge=(1.-smoothstep(.08,.48,edgeDist))*.65;
          }else if(sId<2.5){
            // 2: Brushed Light-Gray Concrete Sidewalks & Engineering/3rd St Promenades
            concreteMask=1.;
            vec2 slab=hasPathUV>.5?vec2(puv.x/1.55,puv.y/max(1.5,min(halfW*2.,2.2))):xz/1.6;
            vec2 se=abs(fract(slab)-.5);
            float joint=smoothstep(.468,.496,max(se.x,se.y));
            joint*=1.-smoothstep(.15,.52,length(fwidth(slab)));
            float slabHash=fract(sin(dot(floor(slab),vec2(93.7,219.3)))*43758.5453);
            vec3 dryConcrete=mix(vec3(.305,.310,.296),vec3(.355,.358,.342),slabHash);
            // Subtle broom-finish curb border strip along outer 12cm of walkways
            float borderBand=hasPathUV>.5?(1.-smoothstep(.09,.15,edgeDist)):0.;
            dryConcrete=mix(dryConcrete,dryConcrete*.93,borderBand*.45);
            floorColor=mix(floorColor,dryConcrete,.74);
            tone=surfaceDetail(concreteTile,puv/2.8)*(1.-.22*joint);
            if(hasPathUV>.5)curbEdge=(1.-smoothstep(.02,.11,edgeDist))*.36;
          }else if(sId<3.5){
            // 3: Purdue Heritage Red-Clay Brick Pavers (Memorial Mall, Bell Tower, Loeb, State St Cycle Tracks)
            paverMask=1.;
            // Authentic clay brick dimensions (~21cm x 10.5cm running bond) with soldier-course edge border
            float soldier=hasPathUV>.5?(1.-smoothstep(.16,.21,edgeDist)):0.;
            vec2 bCoord=soldier>.5?vec2(puv.x*9.5,puv.y*4.6):vec2(puv.x*4.75,puv.y*9.4);
            if(soldier<.5)bCoord.x+=mod(floor(bCoord.y),2.)*.50;
            vec2 edge=abs(fract(bCoord)-.5);
            float grout=smoothstep(.42,.49,max(edge.x,edge.y));
            grout*=1.-smoothstep(.20,.72,length(fwidth(bCoord)));
            float bh=fract(sin(dot(floor(bCoord),vec2(127.1,311.7)))*43758.5453);
            vec3 clayBrick=mix(vec3(.230,.095,.070),vec3(.350,.158,.112),bh);
            // Slightly warmer soldier-course header bricks at path borders
            clayBrick=mix(clayBrick,vec3(.275,.122,.088),soldier*.35);
            clayBrick=mix(clayBrick,vec3(.172,.162,.152),grout*.60);
            floorColor=mix(floorColor,clayBrick,.84);
            tone=surfaceDetail(paversTile,puv/3.6)*(1.-.20*grout);
            if(hasPathUV>.5)curbEdge=(1.-smoothstep(.02,.10,edgeDist))*.34;
          }else if(sId<4.5){
            // 4: Dedicated Dark Slate-Asphalt Campus Bike Paths (3rd St, Stadium Mall, Jischke, Trails)
            asphaltMask=.92;
            float fineAgg=surfaceDetail(asphaltTile,puv/2.3);
            vec3 bikeSlate=vec3(.078,.085,.094);
            floorColor=mix(floorColor,bikeSlate,.78);
            tone=fineAgg*(.95+.08*sin(puv.x*.18));
            if(hasPathUV>.5){
              // Crisp 9cm white edge stripes inset 14cm from both bike-path edges
              float fwX=max(fwidth(crossM),.015);
              float edgeStripe=1.-smoothstep(.038,.038+fwX,abs(edgeDist-.14));
              // Dashed yellow centerline on two-way bike paths (width >= 2.3m -> halfW >= 1.15m)
              float dashCycle=fract(vPathUV.x/4.2);
              float dashMask=step(.0,dashCycle)*(1.-smoothstep(.44,.47,dashCycle))*step(1.12,halfW);
              float centerLine=(1.-smoothstep(.042,.042+fwX,abs(crossM)))*dashMask;
              vec3 paintW=vec3(.68,.67,.63);
              vec3 paintY=vec3(.64,.44,.08);
              floorColor=mix(floorColor,paintW,edgeStripe*.85);
              floorColor=mix(floorColor,paintY,centerLine*.88);
              tone=mix(tone,1.0,clamp(edgeStripe+centerLine,0.,1.)*.7);
              curbEdge=(1.-smoothstep(.02,.12,edgeDist))*.38;
            }
          }else if(sId<5.5){
            // 5: Architectural Concrete Unit Pavers (Centennial Mall / WALC, Engineering Fountain, Plazas)
            paverMask=.85;
            concreteMask=.35;
            vec2 tile=puv*vec2(2.6,3.4);
            tile.x+=mod(floor(tile.y),2.)*.50;
            vec2 edge=abs(fract(tile)-.5);
            float grout=smoothstep(.435,.49,max(edge.x,edge.y));
            grout*=1.-smoothstep(.18,.68,length(fwidth(tile)));
            float bh=fract(sin(dot(floor(tile),vec2(127.1,311.7)))*43758.5453);
            // Warm Indiana architectural unit pavers (warm limestone-gray, soft tan, charcoal accents)
            vec3 unitPaver=mix(vec3(.245,.236,.220),vec3(.338,.324,.298),bh);
            // Subtle darker charcoal accent bands every ~4.5m across Centennial/plaza promenades
            float bandAccent=hasPathUV>.5?(1.-smoothstep(.16,.24,edgeDist)):0.;
            float crossBand=step(.92,fract(puv.x/4.8));
            unitPaver=mix(unitPaver,vec3(.185,.176,.168),clamp(bandAccent*.55+crossBand*.22,0.,1.));
            unitPaver=mix(unitPaver,vec3(.165,.160,.152),grout*.55);
            floorColor=mix(floorColor,unitPaver,.80);
            tone=surfaceDetail(paversTile,puv/3.6)*(1.-.18*grout);
            if(hasPathUV>.5)curbEdge=(1.-smoothstep(.02,.12,edgeDist))*.30;
          }else if(sId<6.5){
            // 6: Natural Crushed Limestone / Gravel / Mulch Trails (McCormick Woods, unpaved paths)
            float grv=surfaceDetail(asphaltTile,xz/1.9);
            vec3 trailCol=mix(vec3(.210,.185,.148),vec3(.268,.235,.186),fract(sin(dot(floor(xz*1.8),vec2(71.3,193.7)))*43758.5453));
            floorColor=mix(floorColor,trailCol,.80);
            tone=grv;
          }else if(sId<7.5){
            // 7: Living Wabash River & Campus Ponds (flowing southward current, river depth & winter edge frost)
            vec2 flow=xz+vec2(0.09,-0.78)*groundTime;
            float wA=sin(flow.x*.34+sin(flow.y*.22+groundTime*.55)*1.4)*cos(flow.y*.28-groundTime*.42);
            float wB=sin(flow.x*.85-flow.y*.72+groundTime*1.35)*.5+.5;
            vec3 riverDeep=vec3(.105,.175,.185);
            vec3 riverMid=vec3(.165,.245,.242);
            vec3 riverTone=mix(riverDeep,riverMid,.42+.34*wA+.24*wB);
            // Subtle shoreline silting / bank darkening near edges
            riverTone*=mix(.84,1.06,clamp(groundAO,0.,1.));
            floorColor=mix(floorColor,riverTone,.86);
            tone=1.;
          }else{
            // 8: Campus Staircase Treads (0.32m limestone/concrete steps with crisp riser shadows & nosing)
            concreteMask=1.;
            float stepPhase=fract(puv.x/0.32);
            float fwS=max(fwidth(puv.x/0.32),.02);
            float riserShadow=1.-smoothstep(.0,.18+fwS,stepPhase);
            float nosingHi=smoothstep(.80,.92,stepPhase)*(1.-smoothstep(.94,.99,stepPhase));
            float cheekWall=hasPathUV>.5?(1.-smoothstep(.09,.15,edgeDist)):0.;
            vec3 stepCol=mix(vec3(.315,.308,.292),vec3(.375,.368,.350),nosingHi*.65);
            stepCol=mix(stepCol,vec3(.145,.140,.132),riserShadow*.58);
            stepCol=mix(stepCol,vec3(.345,.332,.306),cheekWall*.55);
            floorColor=mix(floorColor,stepCol,.84);
            tone=surfaceDetail(concreteTile,puv/2.4);
          }

          float water=step(6.5,sId)*step(sId,7.5);
          float paving=min(1.,asphaltMask+paverMask);
          float wetBase=min(1.,paving+concreteMask*.58)*groundWetness*(1.-snowCover);
          coat=(1.-water)*wetBase;
          puddle=(1.-water)*relief.g*max(paving,concreteMask*.42)*(1.-snowCover);
        }else{
          tone=mix(1.,surfaceDetail(turfTile,xz/4.),grass*.65);
          if(sId>3.5&&sId<4.5){
            asphaltMask=.92;
            floorColor=mix(floorColor,vec3(.078,.085,.094),.78);
            if(hasPathUV>.5){
              float fwX=max(fwidth(crossM),.015);
              float edgeStripe=1.-smoothstep(.038,.038+fwX,abs(edgeDist-.14));
              float dashCycle=fract(vPathUV.x/4.2);
              float dashMask=step(.0,dashCycle)*(1.-smoothstep(.44,.47,dashCycle))*step(1.12,halfW);
              float centerLine=(1.-smoothstep(.042,.042+fwX,abs(crossM)))*dashMask;
              floorColor=mix(floorColor,vec3(.68,.67,.63),edgeStripe*.85);
              floorColor=mix(floorColor,vec3(.64,.44,.08),centerLine*.88);
            }
          }
          if(groundReady>.5){
            vec2 st=(xz-groundBounds.xy)*groundBounds.zw;
            if(all(greaterThanEqual(st,vec2(0.)))&&all(lessThanEqual(st,vec2(1.)))){
              if(groundEvening>.08)groundLight=texture2D(groundShade,st).b;
              if(sId>=-.5&&sId<.5){
                vec3 lc=texture2D(groundSurface,st).rgb;
                float lcSum=lc.r+lc.g+lc.b;
                float pavedAmt=smoothstep(.44,.58,lcSum);
                if(pavedAmt>.005){
                  vec3 w=lc/max(lcSum,.0001);
                  float cpShare=w.r+w.b;
                  if(cpShare>.35){
                    w.g*=1.-smoothstep(.35,.70,cpShare)*.85;
                    w/=max(w.r+w.g+w.b,.0001);
                  }
                  vec3 pavedCol=vec3(.316,.321,.308)*w.r+vec3(.092,.099,.112)*w.g+vec3(.292,.272,.247)*w.b;
                  floorColor=mix(floorColor,pavedCol,pavedAmt);
                  concreteMask=pavedAmt*w.r;
                  asphaltMask=pavedAmt*w.g;
                  paverMask=pavedAmt*w.b;
                  grass*=(1.-pavedAmt);
                }
              }
            }
          }
        }
        float wetDarken=coat*(.20+.17*asphaltMask+.12*paverMask)+puddle*.19;
        float gutterDarken=curbEdge*(.14+.10*asphaltMask);
        floorColor*=mix(1.,tone,.86)*groundAO*(1.-wetDarken)*(1.-gutterDarken);
        // Clean snow accumulation: soft snowy blanket on turf, legible dusted paths/roads (keep rivers open w/ faint winter slush).
        float isWater=step(6.5,sId)*step(sId,7.5);
        float snowMask=snowCover*(1.-isWater*.82)*(.06+.32*grass+.04*concreteMask);
        vec3 snowTint=mix(vec3(.68,.75,.82),vec3(.78,.84,.90),grass);
        diffuseColor.rgb=mix(floorColor,snowTint,clamp(snowMask,0.,.52));
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        float isWaterR=step(6.5,sId)*step(sId,7.5);
        float wetSmooth=clamp(coat*(.56+.22*asphaltMask+.16*paverMask),0.,1.);
        roughnessFactor=mix(roughnessFactor,.22,wetSmooth);
        roughnessFactor=mix(roughnessFactor,.06,clamp(puddle*1.15,0.,1.));
        roughnessFactor=mix(roughnessFactor,.09,isWaterR);
      `)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        vec3 toCam=cameraPosition-floorPosition;
        float camDist=length(toCam);
        vec3 viewDir=toCam/max(camDist,.001);
        float ndotv=clamp(abs(viewDir.y),0.,1.);
        float gleam=1.-ndotv;
        float fresnel=gleam*gleam*gleam;
        float puddleFresnel=.14+.86*fresnel;
        float isWaterE=step(6.5,sId)*step(sId,7.5);
        float ripple=0.;
        if(rainStrength>.05&&(puddle>.03||isWaterE>.5)&&camDist<62.){
          float distFade=1.-smoothstep(16.,60.,camDist);
          ripple=rainRipples(floorPosition.xz,groundTime)*rainStrength*max(puddle,isWaterE*.75)*distFade;
        }
        vec3 reflected=mix(wetSky,wetHorizon,clamp(gleam*.88+.12+ripple*.22,0.,1.));
        // Warm amber dusk/streetlamp reflection bounce on wet pavement and puddles.
        if(warmAmount>.01&&(coat>.02||puddle>.02)){
          float warmPatch=.55+.45*sin(floorPosition.x*.095+sin(floorPosition.z*.085)*1.8)*cos(floorPosition.z*.095);
          reflected=mix(reflected,warmGlow,clamp(warmAmount*(.22+.28*warmPatch+.46*groundLight)*(.45+.55*fresnel),0.,.92));
        }
        float surfaceSheen=(.09+.06*asphaltMask+.04*paverMask)*coat*fresnel;
        float puddleSheen=puddle*puddleFresnel*(.64+.24*groundWetness);
        totalEmissiveRadiance+=reflected*(surfaceSheen+puddleSheen)*groundAO;
        // Baked lamppost, roadway streetlight & outward building-window light projection (groundShade.b)
        float lightFade=smoothstep(.10,.74,groundEvening);
        if(lightFade>.005&&groundLight>.005){
          float poolGlow=groundLight*lightFade*(1.-isWaterE*.72);
          vec3 lampTint=mix(vec3(1.,.68,.34),vec3(1.,.82,.54),smoothstep(.35,.95,groundLight));
          vec3 groundWash=(diffuseColor.rgb*.82+vec3(.045,.032,.016))*lampTint*poolGlow*(.62+.28*snowCover);
          float wetPoolBounce=poolGlow*(coat*(.24+.32*fresnel)+puddle*(.48+.52*puddleFresnel));
          totalEmissiveRadiance+=groundWash+lampTint*wetPoolBounce*.46;
        }
        // Ross-Ade Stadium inner field apron 5700K LED floodlight wash (seamless between Rohrman Field & inner brick wall)
        if(lightFade>.005&&floorPosition.x>-445.&&floorPosition.x<-338.&&floorPosition.z>-736.&&floorPosition.z<-574.){
          vec2 rd=floorPosition.xz-vec2(-391.05,-643.52);
          float re=rd.x*.9655-rd.y*.2603, rs=rd.x*.2603+rd.y*.9655;
          float edgeM=rs<-48.5?length(vec2(re+.7,rs+48.5)):abs(re+.7);
          float inField=smoothstep(35.0,29.5,edgeM)*smoothstep(63.0,56.5,rs);
          if(inField>.005){
            vec3 stadWhite=vec3(.93,.97,1.0);
            totalEmissiveRadiance+=(diffuseColor.rgb*.78+vec3(.018,.026,.018))*stadWhite*inField*lightFade*.84;
          }
        }
        if(isWaterE>.5){
          // Animated Wabash River flowing Fresnel sky reflection, sun glitter & evening bridge/city shimmer
          vec2 wf=floorPosition.xz+vec2(.10,-.82)*groundTime;
          float wWave=sin(wf.x*.52+sin(wf.y*.31+groundTime*.7)*1.3)*cos(wf.y*.44-groundTime*.58);
          float wFine=sin(wf.x*1.35-wf.y*1.12+groundTime*1.9)*cos(wf.x*.92+wf.y*1.45-groundTime*1.4);
          float riverF=clamp(.12+.84*pow(clamp(gleam+wWave*.09+wFine*.04,0.,1.),2.6),0.,1.);
          vec3 riverRefl=mix(wetSky,wetHorizon,clamp(gleam*.82+.18+wWave*.12,0.,1.));
          if(warmAmount>.01){
            float bridgeRibbon=.52+.48*sin(floorPosition.x*.045+sin(floorPosition.z*.028)*2.0+wWave*1.2);
            riverRefl=mix(riverRefl,warmGlow,warmAmount*(.28+.44*bridgeRibbon)*(.42+.58*riverF));
          }
          // Subtle sparkling daytime/golden-hour sun crests across the flowing water
          float sunGlint=pow(max(0.,wFine*.5+.5),7.)*smoothstep(.15,.78,gleam)*(1.-warmAmount*.45)*(1.-rainStrength*.7);
          totalEmissiveRadiance+=riverRefl*riverF*.72+mix(wetHorizon,vec3(1.,.96,.86),.65)*sunGlint*.28;
        }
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
  const blankSurface=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);
  blankSurface.needsUpdate=true;
  const wetHorizon={value:new T.Color('#6c7680')},wetSky={value:new T.Color('#363f4d')};
  const warmGlow={value:new T.Color('#e89c58')};
  const uniforms={
    wetHorizon,wetSky,warmGlow,
    groundWetness:{value:.73},groundReady:{value:0},
    groundTime:{value:0},rainStrength:{value:0},warmAmount:{value:0},
    groundSurface:{value:blankSurface},groundShade:{value:sample},groundBounds:{value:new T.Vector4()},
  };
  let surfaceTex=null, shadeTex=null;

  function disposeBaked(){
    if(surfaceTex){surfaceTex.dispose();surfaceTex=null;}
    if(shadeTex){shadeTex.dispose();shadeTex=null;}
  }

  function bake(bounds,roads,areas,buildings,trees,ground,maxSize=4096,lampLights=null,landcover=null,baseGroundFn=null){
    disposeBaked();
    const puddleGround=baseGroundFn||ground;
    const touch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
    surfaceTex=buildLandcoverTexture(landcover,touch);
    const [w,n,e,s]=bounds, sx=e-w, sz=s-n;
    const cap=Math.max(512,Math.min(maxSize||4096,touch?1024:3072));
    const shadeCap=Math.min(touch?1024:1800,cap);
    const shadeScale=Math.min(1/1.4,shadeCap/Math.max(sx,sz));
    const shadeW=Math.min(shadeCap,Math.max(1,Math.ceil(sx*shadeScale)));
    const shadeH=Math.min(shadeCap,Math.max(1,Math.ceil(sz*shadeScale)));

    const {context:shade,texture:relief}=canvasMap(shadeW,shadeH);
    relief.userData.noMobileCompact=true;
    shadeTex=relief;

    const transform=ctx=>ctx.setTransform(ctx.canvas.width/sx,0,0,ctx.canvas.height/sz,
      -w*ctx.canvas.width/sx,-n*ctx.canvas.height/sz);
    const trace=(ctx,points,closed=false)=>{
      ctx.beginPath();ctx.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
      if(closed)ctx.closePath();
    };
    const puddleLines=[];
    for(const [type,name,width,points] of roads){
      if(type==='corridor'||/tunnel/i.test(name))continue;
      if(!pathTypes.has(type)||type==='cycleway'||pavingTypes.has(type)||/mall|hello walk/i.test(name)){
        puddleLines.push({width,points});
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
    for(const {width,points} of puddleLines){
      for(let i=1;i<points.length;i++){
        const [ax,az]=points[i-1],[bx,bz]=points[i], dx=bx-ax,dz=bz-az;
        const d=Math.hypot(dx,dz);
        const puddleStep=touch?12.5:6.8;
        for(let step=3.5;step<d;step+=puddleStep){
          const x=ax+dx*step/d,z=az+dz*step/d;
          const y=puddleGround(x,z), rim=[puddleGround(x-3,z),puddleGround(x+3,z),puddleGround(x,z-3),puddleGround(x,z+3)];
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
    // Blue channel (groundShade.b): warm pedestrian lamppost (8.4m), roadway streetlight (13.5m) & building window (6-9m) light pools
    if(lampLights&&lampLights.length){
      for(let i=0;i<lampLights.length;i++){
        const item=lampLights[i];
        const lx=item[0], lz=item[1];
        const radius=item[2]??8.4;
        const intensity=item[3]??.85;
        if(lx+radius<w||lx-radius>e||lz+radius<n||lz-radius>s)continue;
        const pool=shade.createRadialGradient(lx,lz,radius*.12,lx,lz,radius);
        pool.addColorStop(0,`rgba(0,0,255,${(.78*intensity).toFixed(3)})`);
        pool.addColorStop(.38,`rgba(0,0,255,${(.46*intensity).toFixed(3)})`);
        pool.addColorStop(.72,`rgba(0,0,255,${(.15*intensity).toFixed(3)})`);
        pool.addColorStop(1,'rgba(0,0,255,0)');
        shade.fillStyle=pool;
        shade.fillRect(lx-radius,lz-radius,radius*2,radius*2);
      }
    }
    for(const building of buildings){
      const ring=building.ring;
      if(!ring||ring.length<3)continue;
      const bh=(building.top??0)-(building.y??0);
      if(bh<4.2||/parking|garage/i.test(building.name||''))continue;
      if(building.box&&Math.max(building.box[2]-building.box[0],building.box[3]-building.box[1])<5.5)continue;
      let area2=0;
      for(let i=0;i<ring.length;i++){
        const [x1,z1]=ring[i],[x2,z2]=ring[(i+1)%ring.length];
        area2+=x1*z2-x2*z1;
      }
      const sign=area2>0?1:-1;
      const step=bh>=12?9.5:11.5;
      const rad=bh>=12?8.2:6.4;
      const baseAlpha=bh>=12?.34:.24;
      for(let i=0;i<ring.length;i++){
        const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length];
        const dx=bx-ax, dz=bz-az, len=Math.hypot(dx,dz);
        if(len<5.5)continue;
        const nx=(dz/len)*sign, nz=(-dx/len)*sign;
        const count=Math.max(1,Math.floor(len/step));
        for(let k=0;k<count;k++){
          const f=(k+.5)/count;
          const wx=ax+dx*f, wz=az+dz*f;
          const px=wx+nx*2.6, pz=wz+nz*2.6;
          if(px+rad<w||px-rad>e||pz+rad<n||pz-rad>s)continue;
          const a=baseAlpha*(.45+.55*hash(wx,wz));
          const wash=shade.createRadialGradient(px,pz,rad*.14,px,pz,rad);
          wash.addColorStop(0,`rgba(0,0,255,${a.toFixed(3)})`);
          wash.addColorStop(.45,`rgba(0,0,255,${(a*.45).toFixed(3)})`);
          wash.addColorStop(1,'rgba(0,0,255,0)');
          shade.fillStyle=wash;
          shade.fillRect(px-rad,pz-rad,rad*2,rad*2);
        }
      }
    }
    uniforms.groundBounds.value.set(w,n,1/sx,1/sz);
    uniforms.groundSurface.value=surfaceTex||blankSurface;uniforms.groundShade.value=relief;uniforms.groundReady.value=1;
  }

  function dispose(){
    disposeBaked();
    uniforms.groundSurface.value=blankSurface;
    uniforms.groundShade.value=sample;
    uniforms.groundReady.value=0;
    sample.dispose();
    blankSurface.dispose();
  }

  function onContextRestored(){
    sample.needsUpdate=true;
    blankSurface.needsUpdate=true;
    if(surfaceTex)surfaceTex.needsUpdate=true;
    if(shadeTex)shadeTex.needsUpdate=true;
  }
  return {uniforms,bake,dispose,onContextRestored,wetHorizon,wetSky};
}
