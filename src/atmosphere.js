import * as T from 'three';

// [hour, top, horizon, sunGlow, fillSky, fillGround, sunColor, fillIntensity, sunIntensity, evening, glowStrength]
const keys=[
  [0,    '#0b1120','#242f44','#485878','#485d80','#292e38','#98b2de',.68,.26,1.00,.12],
  [5,    '#162036','#474f66','#997776','#657896','#3c3c44','#d0bbb6',.76,.28,.86,.30],
  [6.5,  '#465872','#a69ea0','#e8b287','#a4b8cf','#645a51','#f2d1b4',.94,.54,.38,.68],
  [8.5,  '#6d8aa8','#bfd0de','#f0f4f8','#d8e7f6','#756e5e','#f7f1e6',1.24,.92,.10,.32],
  [12,   '#7798ba','#cedbe6','#fafcff','#e4effa','#7e7564','#fff9ee',1.38,1.16,.04,.30],
  [16,   '#637e9a','#bcc8d2','#f0dcba','#d4e2ee','#736858','#f8e7cc',1.22,.94,.16,.44],
  [18.5, '#2e3b54','#b58c79','#f4a862','#8ca5c6','#7a5e4a','#ffbe7e',1.04,.86,.62,.95],
  [19.25,'#1d2840','#7e6c78','#e0885a','#6982a8','#55453f','#eb9f72',.88,.46,.86,.65],
  [21,   '#111829','#323f56','#4e5d7a','#4e6386','#2d323c','#98b0dc',.72,.27,.96,.14],
  [24,   '#0b1120','#242f44','#485878','#485d80','#292e38','#98b2de',.68,.26,1.00,.12],
].map(([h,top,hor,glow,fSky,fGnd,sCol,...rest])=>[
  h,new T.Color(top),new T.Color(hor),new T.Color(glow),
  new T.Color(fSky),new T.Color(fGnd),new T.Color(sCol),...rest,
]);

const smoothstep=(e0,e1,x)=>{
  const t=T.MathUtils.clamp((x-e0)/(e1-e0),0,1);
  return t*t*(3-2*t);
};

// Hoisted scratch objects: zero per-frame heap allocations.
const moonDir=new T.Vector3(-.56,.72,.40).normalize();
const tmpDayDir=new T.Vector3();
const tmpShadowDir=new T.Vector3();
const snowGrey=new T.Color('#a8b3c0');
const rainSlate=new T.Color('#5a6776');
const warmStreet=new T.Color('#e8a35a');
const fogTmp=new T.Color();

function computeSunDir(hour,out){
  const h=((hour%24)+24)%24;
  const dayT=T.MathUtils.clamp((h-5.5)/14.0,0,1);
  const az=T.MathUtils.lerp(.18,Math.PI-.18,dayT);
  const elev=.24+.74*Math.sin(dayT*Math.PI);
  const ce=Math.cos(elev);
  tmpDayDir.set(Math.cos(az)*ce,Math.sin(elev),Math.sin(az)*ce*.78+.16*ce).normalize();
  const dayBlend=smoothstep(5.0,6.0,h)*(1-smoothstep(19.2,20.4,h));
  return out.copy(moonDir).lerp(tmpDayDir,dayBlend).normalize();
}

export function atmosphere(scene,renderer,tier){
  const top={value:new T.Color()}, horizon={value:new T.Color()}, sunGlow={value:new T.Color()};
  const sunDir={value:new T.Vector3(.4,.6,.5).normalize()};
  const skyState={value:new T.Vector4(0,0,0,0)};
  const starAmount={value:0};

  const domeGeometry=new T.SphereGeometry(2100,32,16);
  const domeMaterial=new T.ShaderMaterial({
    side:T.BackSide,
    depthWrite:false,
    uniforms:{top,horizon,sunGlow,sunDir,skyState,starAmount,skyTier:tier},
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 top,horizon,sunGlow,sunDir;
      uniform vec4 skyState;
      uniform float starAmount, skyTier;
      varying vec3 ray;

      float hash21(vec2 p){
        p=fract(p*vec2(234.34,435.345));
        p+=dot(p,p+34.23);
        return fract(p.x*p.y);
      }
      float vnoise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        float a=hash21(i), b=hash21(i+vec2(1.,0.));
        float c=hash21(i+vec2(0.,1.)), d=hash21(i+vec2(1.,1.));
        return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
      }
      float cloudFbm(vec2 p){
        float v=.54*vnoise(p);
        v+=.30*vnoise(p*2.07+vec2(4.3,1.7));
        v+=.16*vnoise(p*4.19+vec2(9.1,6.4));
        return v;
      }

      void main(){
        vec3 d=normalize(ray);
        float y=d.y;
        float hMid=smoothstep(-.12,.38,y);
        float hTop=smoothstep(.08,.82,y);
        vec3 sky=mix(horizon,mix(horizon,top,.56),hMid);
        sky=mix(sky,top,hTop);

        float sunDot=max(dot(d,sunDir),0.);
        float horizonBand=exp(-abs(y-.02)*5.2);
        float mieWide=pow(sunDot,3.)*(.42+.58*horizonBand);
        float mieCore=pow(sunDot,18.)*smoothstep(-.04,.18,y);
        float weatherDamp=1.-.52*skyState.y-.38*skyState.z;
        sky+=sunGlow*(mieWide*.46+mieCore*.36)*skyState.w*weatherDamp;

        float cloudMask=0.;
        if(y>-.02){
          float proj=1./(max(y,.06)+.16);
          vec2 wind=vec2(skyState.x*.0085,skyState.x*.0032);
          vec2 cp=d.xz*proj*.62+wind;
          float rawCloud, detail;
          if(skyTier<.5){
            // Low / mobile tier: 2-octave clouds (~65% less fragment ALU per sky pixel)
            float b=.64*vnoise(cp*vec2(1.,1.45))+.36*vnoise(cp*vec2(2.07,3.0)+vec2(4.3,1.7));
            rawCloud=b;
            detail=b;
          }else{
            float band=cloudFbm(cp*vec2(1.,1.45));
            detail=cloudFbm(cp*2.1-wind*.6);
            rawCloud=band*.72+detail*.28;
          }
          float cover=.36-.18*skyState.y-.14*skyState.z;
          cloudMask=smoothstep(cover,cover+.34,rawCloud)*smoothstep(-.02,.16,y);

          vec3 cloudBase=mix(top*.86,horizon*1.04,.48);
          vec3 cloudLit=mix(cloudBase*1.16,sunGlow*1.08,skyState.w*(.35+.45*pow(sunDot,2.)));
          float rim=smoothstep(.32,.78,detail)*(.45+.55*sunDot);
          vec3 cloudCol=mix(cloudBase,cloudLit,clamp(rim,0.,1.));
          cloudCol*=1.-.24*skyState.y;
          sky=mix(sky,cloudCol,cloudMask*(.58+.24*skyState.y+.18*skyState.z));
        }

        if(starAmount>.01&&y>.06){
          vec2 sp=d.xz/(y+.22)*58.;
          vec2 cell=floor(sp), f=fract(sp)-.5;
          float rnd=hash21(cell);
          if(rnd>.968){
            vec2 off=(vec2(hash21(cell+19.1),hash21(cell+47.7))-.5)*.58;
            float pt=smoothstep(.16,.02,length(f-off));
            float tw=.65+.35*sin(skyState.x*(1.8+rnd*3.5)+rnd*62.8);
            float gap=1.-cloudMask*.86;
            float elevFade=smoothstep(.06,.32,y);
            vec3 tint=mix(vec3(.82,.88,1.),vec3(1.,.92,.80),fract(rnd*97.3));
            sky+=tint*pt*tw*gap*elevFade*starAmount*.85;
          }
        }

        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  });

  const dome=new T.Mesh(domeGeometry,domeMaterial);
  dome.renderOrder=-1;
  scene.add(dome);
  scene.fog=new T.FogExp2('#77818e',.0031);

  const fill=new T.HemisphereLight('#d8e5f4','#6c6352',1.0);
  const sun=new T.DirectionalLight('#f7f2e8',.5);
  scene.add(fill,sun,sun.target);

  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const {shadow}=sun;
  Object.assign(shadow.camera,{left:-85,right:85,top:85,bottom:-85,near:10,far:240});
  shadow.camera.updateProjectionMatrix();
  shadow.autoUpdate=false;
  shadow.bias=-.00035;
  shadow.normalBias=.22;
  shadow.radius=2.0;

  let quality=-1, snappedX=Infinity, snappedZ=Infinity, snappedTime=-1;

  function updateShadow(hour,position,world){
    if(quality!==tier.value){
      quality=tier.value;
      renderer.shadowMap.enabled=sun.castShadow=quality>0;
      if(quality>0){
        const size=quality===2?2048:1024;
        if(shadow.mapSize.x!==size){
          shadow.map?.dispose();shadow.map=null;shadow.mapSize.set(size,size);
        }
      }else if(shadow.map){
        shadow.map.dispose();shadow.map=null;
      }
      snappedX=Infinity;
    }
    const x=Math.round(position.x/24)*24, z=Math.round(position.z/24)*24;
    const timeStep=Math.floor(hour*6);
    if(x===snappedX&&z===snappedZ&&timeStep===snappedTime&&!world.shadowNeedsRefresh)return;
    snappedX=x;snappedZ=z;snappedTime=timeStep;world.shadowNeedsRefresh=false;
    const y=world.ground(x,z);
    computeSunDir(timeStep/6,tmpShadowDir);
    sun.target.position.set(x,y,z);
    sun.position.set(
      x+tmpShadowDir.x*118,
      y+Math.max(28,tmpShadowDir.y*118),
      z+tmpShadowDir.z*118,
    );
    sun.target.updateMatrixWorld();
    if(sun.castShadow)shadow.needsUpdate=renderer.shadowMap.needsUpdate=true;
  }

  function update(hour,camera,world,weather,position,runtime=0,edgeProximity=0){
    const h=((hour%24)+24)%24;
    const i=keys.findIndex(key=>key[0]>h);
    const a=keys[Math.max(0,i-1)], b=keys[i<0?keys.length-1:i];
    const p=(h-a[0])/Math.max(.001,b[0]-a[0]);

    top.value.copy(a[1]).lerp(b[1],p);
    horizon.value.copy(a[2]).lerp(b[2],p);
    sunGlow.value.copy(a[3]).lerp(b[3],p);
    fill.color.copy(a[4]).lerp(b[4],p);
    fill.groundColor.copy(a[5]).lerp(b[5],p);
    sun.color.copy(a[6]).lerp(b[6],p);

    const snowfall=weather.kind==='snow'?weather.strength:0;
    const rainfall=weather.kind==='rain'?weather.strength:0;
    const evening=T.MathUtils.lerp(a[9],b[9],p);
    const glowStrength=T.MathUtils.lerp(a[10],b[10],p);

    top.value.lerp(snowGrey,.18*snowfall).lerp(rainSlate,.22*rainfall).multiplyScalar(1-.22*rainfall);
    horizon.value.lerp(snowGrey,.16*snowfall).lerp(rainSlate,.16*rainfall).multiplyScalar(1-.16*rainfall);
    fill.color.lerp(snowGrey,.15*snowfall).multiplyScalar(1-.16*rainfall);

    // Subtle warm horizon haze in fog during dawn & golden hour
    fogTmp.copy(horizon.value).lerp(sunGlow.value,glowStrength*.18*(1-.6*rainfall-.5*snowfall));
    scene.fog.color.copy(fogTmp);
    const edgeFog=edgeProximity*edgeProximity*.0042;
    scene.fog.density=.0029+.0005*evening+.0026*snowfall+.0015*rainfall+edgeFog;

    computeSunDir(h,sunDir.value);
    skyState.value.set(runtime,rainfall,snowfall,glowStrength);
    const nightClear=smoothstep(.76,.98,evening)*(1-.88*rainfall)*(1-.85*snowfall);
    starAmount.value=nightClear;

    fill.intensity=T.MathUtils.lerp(a[7],b[7],p)*(1-.14*rainfall);
    sun.intensity=T.MathUtils.lerp(a[8],b[8],p)*(1-.52*weather.strength);
    world.evening.value=evening;
    if(world.evening.clock)world.evening.clock.value.set(h,runtime,evening);
    shadow.intensity=.76-.24*evening;

    if(world.groundFX){
      world.groundFX.wetHorizon.value.copy(fogTmp);
      world.groundFX.wetSky.value.copy(top.value);
      const u=world.groundFX.uniforms;
      u.groundWetness.value=.60+.18*evening+.24*rainfall;
      if(u.groundTime)u.groundTime.value=runtime;
      if(u.rainStrength)u.rainStrength.value=rainfall;
      if(u.warmGlow)u.warmGlow.value.copy(sunGlow.value).lerp(warmStreet,.45*evening);
      if(u.warmAmount)u.warmAmount.value=clamp01(glowStrength*.62+evening*.48)*(1-.45*snowfall);
    }

    updateShadow(h,position,world);
    dome.position.copy(camera.position);
  }

  update.resetShadow=()=>{
    quality=-1;snappedX=Infinity;snappedZ=Infinity;snappedTime=-1;
    // After context loss, old FBO/texture handles no longer belong to the new GL context,
    // so clear references without calling gl.delete* on stale handles.
    shadow.map=null;
    if('mapPass' in shadow)shadow.mapPass=null;
  };

  update.dispose=()=>{
    domeGeometry.dispose();
    domeMaterial.dispose();
    if(shadow.map){shadow.map.dispose();shadow.map=null;}
    scene.remove(dome,fill,sun,sun.target);
  };

  return update;
}

function clamp01(v){return v<0?0:v>1?1:v;}
