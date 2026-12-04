import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function landmarkFinish(value){
  const {r,g,b}=new T.Color(value);
  if(g>.18&&r>.30&&g-b>.115&&r-g>.10&&r<g*2.15)return 5;
  if(b>.045&&b>=r*1.12&&g>=r*1.04&&b<.34)return 6;
  if(r>.09&&r-g>.065&&g-b>.018)return 1;
  if(r<.11&&g<.11&&b<.115&&Math.abs(r-b)<.032)return 2;
  if(r>.22&&g>.17&&r>=b&&r-b<.23)return 3;
  return 0;
}

export function landmarkMaterialLibrary(materials,evening=null){
  const eveningUniform=evening||{value:.5};
  const clockUniform=evening?.clock||{value:new T.Vector3(21,0,eveningUniform.value)};
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
  material.userData.evening=eveningUniform;
  material.onBeforeCompile=shader=>{
    shader.uniforms.landmarkEvening=eveningUniform;
    shader.uniforms.landmarkClock=clockUniform;
    const detail=materials.bind(shader,['brick','slate','limestone','concrete']);
    const varyings='varying vec3 landmarkPosition,landmarkNormal; varying float materialFinish,landmarkLocalY;';
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute float finish;\n'+varyings)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        landmarkPosition=(modelMatrix*vec4(position,1.)).xyz;
        landmarkNormal=normalize(mat3(modelMatrix)*normal); materialFinish=finish;
        landmarkLocalY=position.y;
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform float landmarkEvening;
        uniform vec3 landmarkClock;
        ${varyings}
        ${detail}
        float landmarkHash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      `)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 rawWarm=diffuseColor.rgb;
        vec3 ln=normalize(landmarkNormal);
        float duskGlow=smoothstep(.18,.72,landmarkEvening);
        float isFixtureGlow=step(4.5,materialFinish)*(1.-step(5.5,materialFinish));
        float isBaseCool=step(5.5,materialFinish)*(1.-step(6.5,materialFinish));
        float isClockDial=step(6.5,materialFinish)*(1.-step(7.5,materialFinish));
        float isLobbyWarm=step(15.5,materialFinish)*(1.-step(31.5,materialFinish));
        float isUpperWarm=step(31.5,materialFinish)*(1.-step(63.5,materialFinish));
        float isUpperCool=step(63.5,materialFinish)*(1.-step(95.5,materialFinish));
        float isCurtainWarm=step(95.5,materialFinish)*(1.-step(111.5,materialFinish));
        float isWarmGlow=clamp(isFixtureGlow+isLobbyWarm+isUpperWarm+isCurtainWarm,0.,1.);
        float isCoolGlass=clamp(isBaseCool+isUpperCool,0.,1.);
        float windowLit=0.0;
        vec3 windowGlowCol=mix(rawWarm,vec3(1.0,.74,.36),.36);
        if(materialTier>.5&&materialFinish>.5&&materialFinish<4.5){
          vec3 p=landmarkPosition;
          vec2 st=abs(ln.y)>.56?p.xz:vec2(abs(ln.x)>abs(ln.z)?p.z:p.x,p.y);
          float coated=1.;
          float relief=1.;
          if(materialFinish<1.5){
            vec2 uv=st/1.83;
            coated=surfaceDetail(brickTile,uv);
            float rf=1.-smoothstep(.16,.56,length(fwidth(uv)));
            if(rf>.01){
              float hU=surfaceDetail(brickTile,uv+vec2(.012,0.));
              float hV=surfaceDetail(brickTile,uv+vec2(0.,.012));
              relief=clamp(1.+((coated-hV)*.42+(coated-hU)*.22)*rf,.85,1.17);
            }
            vec2 bg=vec2(st.x/.215,st.y/.084);
            bg.x+=mod(floor(bg.y),2.)*.5;
            float bFade=1.-smoothstep(.22,.62,length(fwidth(bg)));
            float kiln=landmarkHash(floor(bg));
            vec3 kilnTint=mix(vec3(.93,.90,.87),vec3(1.06,.98,.94),kiln);
            kilnTint*=1.-step(.92,kiln)*.12;
            diffuseColor.rgb*=mix(vec3(1.),kilnTint,bFade*.55);
          }else if(materialFinish<2.5){
            vec2 uv=st/4.8;
            coated=surfaceDetail(slateTile,uv);
            float rf=1.-smoothstep(.16,.56,length(fwidth(uv)));
            if(rf>.01){
              float hU=surfaceDetail(slateTile,uv+vec2(.010,0.));
              float hV=surfaceDetail(slateTile,uv+vec2(0.,.010));
              relief=clamp(1.+((coated-hV)*.34+(coated-hU)*.20)*rf,.88,1.13);
            }
          }else if(materialFinish<3.5){
            vec2 uv=st/4.1;
            vec2 joint=st*vec2(1.54,3.03);
            joint.x+=mod(floor(joint.y),2.)*.5;
            float jf=1.-smoothstep(.1,.62,length(fwidth(joint)));
            float line=(1.-smoothstep(.012,.062,min(fract(joint.x),fract(joint.y))))*jf;
            float topCatch=smoothstep(.86,.97,fract(joint.y))*(1.-line)*jf;
            float botShade=(1.-smoothstep(.02,.13,fract(joint.y)))*jf;
            coated=surfaceDetail(limestoneTile,uv)*(1.-line*.22);
            float rf=1.-smoothstep(.16,.56,length(fwidth(uv)));
            if(rf>.01){
              float hU=surfaceDetail(limestoneTile,uv+vec2(.011,0.));
              float hV=surfaceDetail(limestoneTile,uv+vec2(0.,.011));
              relief=clamp(1.+((coated-hV)*.36+(coated-hU)*.18)*rf+topCatch*.06-botShade*.06,.84,1.16);
            }else{
              relief=1.+topCatch*.05-botShade*.05;
            }
          }else{
            vec2 uv=st/3.3;
            coated=surfaceDetail(concreteTile,uv);
            float rf=1.-smoothstep(.16,.56,length(fwidth(uv)));
            if(rf>.01){
              float hU=surfaceDetail(concreteTile,uv+vec2(.012,0.));
              float hV=surfaceDetail(concreteTile,uv+vec2(0.,.012));
              relief=clamp(1.+((coated-hV)*.32+(coated-hU)*.18)*rf,.88,1.12);
            }
          }
          diffuseColor.rgb*=mix(1.,coated,.80)*relief;
        }
        if(isWarmGlow>.5||isUpperCool>.5){
          float verticalPane=step(abs(ln.y),.35);
          if(isFixtureGlow>.5){
            windowLit=duskGlow;
          }else if(isLobbyWarm>.5){
            float bSeed=(floor(materialFinish+.5)-16.)/16.;
            float onStart=.18+fract(bSeed*5.17+.11)*.26;
            windowLit=smoothstep(onStart,onStart+.045,landmarkEvening);
          }else if(isUpperWarm>.5||isUpperCool>.5){
            float baseTag=isUpperWarm>.5?32.:64.;
            float bIdx=floor(materialFinish+.5)-baseTag;
            float s=(bIdx+.5)/32.;
            float rOcc=fract(s*17.31+.13);
            float rOn=fract(s*29.71+.37);
            float rSleep=fract(s*43.19+.53);
            float rLive=fract(s*59.83+.21);
            float rTone=fract(s*13.47+.61);
            float eveRate=isUpperWarm>.5?.88:.28;
            float lateKeep=isUpperWarm>.5?.42:.10;
            float onStart=mix(.22,.84,rOn);
            float duskSwitch=smoothstep(onStart,onStart+.045,landmarkEvening);
            float isHome=step(1.-eveRate,rOcc);
            float after22=mod(landmarkClock.x-22.+24.,24.);
            float inNightWin=step(after22,8.2)*smoothstep(0.,.35,after22);
            float stayUp=step(1.-lateKeep,rOcc);
            float bedTime=mix(.9,4.6,rSleep);
            float asleep=inNightWin*(1.-stayUp)*smoothstep(bedTime,bedTime+.22,after22);
            float earlyRiser=step(.88,rSleep)*smoothstep(7.1+rOn*.75,7.28+rOn*.75,after22)*step(after22,8.8);
            float awake=clamp(isHome*(1.-asleep)+earlyRiser,0.,1.);
            float liveMask=step(.87,rLive)*smoothstep(.46,.72,landmarkEvening);
            if(liveMask>.5){
              float period=mix(95.,210.,fract(rLive*19.3));
              float phase=fract(landmarkClock.y/period+rOn*.97+rSleep*.53);
              float duty=mix(.35,.65,awake);
              float liveOn=smoothstep(0.,.008,phase)*(1.-smoothstep(duty,duty+.008,phase));
              awake=mix(awake,liveOn,1.-inNightWin*.55);
            }
            windowLit=duskSwitch*awake*(isUpperCool>.5?verticalPane:1.);
            vec3 warmVar=rTone<.34?vec3(.95,.60,.26):rTone<.72?vec3(1.0,.77,.44):vec3(.88,.52,.22);
            float coolStudy=step(.84,rTone)*step(rTone,.93);
            float tvRoom=step(.93,rTone);
            float tvFlick=.86+.14*sin(landmarkClock.y*3.7+rOn*40.)*sin(landmarkClock.y*1.43+rSleep*27.);
            vec3 dynTint=mix(warmVar,vec3(.76,.85,.95),coolStudy);
            dynTint=mix(dynTint,vec3(.48,.68,.94)*tvFlick,tvRoom);
            windowGlowCol=mix(isUpperWarm>.5?mix(rawWarm,dynTint,.58):dynTint,dynTint,.65)*mix(.82,1.14,fract(s*11.3));
          }else if(isCurtainWarm>.5){
            float bSeed=(floor(materialFinish+.5)-96.)/16.;
            float onStart=.18+fract(bSeed*5.17+.19)*.26;
            float duskSwitch=smoothstep(onStart,onStart+.05,landmarkEvening);
            float after22=mod(landmarkClock.x-22.+24.,24.);
            float inNightWin=step(after22,8.0)*smoothstep(0.,.5,after22);
            float lateDim=mix(1.,.74,inNightWin*smoothstep(1.5,3.5,after22));
            windowLit=duskSwitch*lateDim*verticalPane;
            float softWave=.90+.10*sin(landmarkPosition.x*.55+landmarkPosition.z*.45)*cos(landmarkPosition.y*.42);
            windowGlowCol=mix(rawWarm,vec3(1.0,.76,.42),.38)*softWave;
          }
          vec3 vDir=normalize(cameraPosition-landmarkPosition);
          float fr=pow(1.-max(dot(vDir,ln),0.),3.);
          vec3 reflDir=reflect(-vDir,ln);
          float skyGrad=smoothstep(-.22,.65,reflDir.y);
          float diagSheen=smoothstep(.34,.92,sin((landmarkPosition.x+landmarkPosition.z)*.62+landmarkPosition.y*.94)*.5+.5)*.15;
          float depthWave=.82+.18*sin(landmarkPosition.y*2.8+landmarkPosition.x*.35);
          vec3 skyRefl=mix(vec3(.24,.31,.38),vec3(.48,.59,.70),skyGrad)*mix(1.,.38,duskGlow);
          vec3 darkBase=isUpperCool>.5?rawWarm*.44:vec3(.048,.062,.076)*depthWave;
          vec3 dayGlass=mix(darkBase,skyRefl,clamp(.18+fr*.62+diagSheen,0.,.86))+rawWarm*(isUpperCool>.5?0.:.05);
          diffuseColor.rgb=mix(dayGlass,windowGlowCol*.88,windowLit*.84);
        }else if(isBaseCool>.5){
          vec3 vDir=normalize(cameraPosition-landmarkPosition);
          float fr=pow(1.-max(dot(vDir,ln),0.),3.);
          vec3 reflDir=reflect(-vDir,ln);
          float skyGrad=smoothstep(-.20,.68,reflDir.y);
          float diagSheen=smoothstep(.36,.92,sin((landmarkPosition.x-landmarkPosition.z)*.58+landmarkPosition.y*.92)*.5+.5)*.16;
          vec3 skyRefl=mix(vec3(.24,.32,.39),vec3(.52,.64,.76),skyGrad)*mix(1.,.40,duskGlow);
          vec3 darkGlass=diffuseColor.rgb*.44;
          diffuseColor.rgb=mix(darkGlass,skyRefl,clamp(.22+fr*.66+diagSheen,0.,.88));
        }else if(isClockDial<.5){
          float dampBase=step(landmarkLocalY,100.)*(1.-smoothstep(-.15,1.15,landmarkLocalY))*step(abs(ln.y),.4);
          diffuseColor.rgb*=mix(1.,.85,dampBase)*mix(.92,1.04,ln.y*.5+.5);
        }
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        if(isWarmGlow>.5||isCoolGlass>.5)roughnessFactor*=mix(.17,.34,windowLit);
        else if(isClockDial>.5)roughnessFactor=.72;
      `)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if(windowLit>.01){
          float warmPattern=.86+.14*sin(landmarkPosition.x*1.15+landmarkPosition.z*.85)*cos(landmarkPosition.y*.85);
          totalEmissiveRadiance+=windowGlowCol*warmPattern*windowLit*(1.04+landmarkEvening*.32);
        }else if(isClockDial>.5){
          totalEmissiveRadiance+=rawWarm*(.04+duskGlow*.90);
        }
      `);
  };
  return material;
}

export function landmarkBuilder(scene,building,material){
  const {x,y,z,ring=[],holes=[]}=building;
  const model=new T.Group(), parts=[];
  model.position.set(x,y,z);
  function add(source,color,finish=0){
    const geometry=source.index?source.toNonIndexed():source;
    if(geometry!==source)source.dispose();
    geometry.deleteAttribute('uv');
    const pos=geometry.attributes.position, count=pos.count;
    let tag=finish;
    if((finish===5||finish===6)&&y>=-5&&count>0){
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
      for(let i=0;i<count;i++){
        const px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i);
        if(px<minX)minX=px;if(px>maxX)maxX=px;
        if(py<minY)minY=py;if(py>maxY)maxY=py;
        if(pz<minZ)minZ=pz;if(pz>maxZ)maxZ=pz;
      }
      const sizeY=maxY-minY, horizSpan=Math.max(maxX-minX,maxZ-minZ);
      const cx=(minX+maxX)*.5, cy=(minY+maxY)*.5, cz=(minZ+maxZ)*.5;
      if(sizeY>=.75&&horizSpan>=.65){
        const wx=x+cx, wy=y+cy, wz=z+cz;
        const h=Math.abs(Math.sin(wx*12.9898+wy*78.233+wz*37.719)*43758.5453)%1;
        const isGroundLevel=cy<3.6||(y<10&&cy>80);
        if(finish===5){
          if(isGroundLevel)tag=16+Math.floor(h*16);
          else if(horizSpan>5.5||sizeY>5.0)tag=96+Math.floor(h*16);
          else tag=32+Math.floor(h*32);
        }else if(!isGroundLevel&&horizSpan<=5.5&&sizeY<=5.0){
          tag=64+Math.floor(h*32);
        }
      }
    }
    const colors=new Float32Array(count*3), tags=new Uint8Array(count).fill(tag), rgb=new T.Color(color);
    for(let i=0;i<count;i++)rgb.toArray(colors,i*3);
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    geometry.setAttribute('finish',new T.BufferAttribute(tags,1));
    parts.push(geometry);
  }
  function box(w,h,d,x,y,z,color,finish=0,yaw=0){
    add(new T.BoxGeometry(w,h,d).rotateY(yaw).translate(x,y,z),color,finish);
  }
  function footprint(height,color,finish=0,base=0){
    const path=points=>points.map(([px,pz])=>new T.Vector2(px-x,-(pz-z)));
    const shape=new T.Shape(path(ring));
    shape.holes=holes.map(hole=>new T.Path(path(hole)));
    add(new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,base,0),color,finish);
  }
  function finish(name){
    const geometry=mergeGeometries(parts);
    for(const part of parts)part.dispose();
    const mesh=new T.Mesh(geometry,material);
    mesh.castShadow=mesh.receiveShadow=true;
    model.name=name;model.add(mesh);scene.add(model);
    return model;
  }
  return {add,box,footprint,finish,model};
}
