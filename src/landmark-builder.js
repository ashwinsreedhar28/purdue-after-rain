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
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
  material.userData.evening=eveningUniform;
  material.onBeforeCompile=shader=>{
    shader.uniforms.landmarkEvening=eveningUniform;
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
        ${varyings}
        ${detail}
        float landmarkHash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      `)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 rawWarm=diffuseColor.rgb;
        vec3 ln=normalize(landmarkNormal);
        float duskGlow=smoothstep(.18,.72,landmarkEvening);
        float isWarmGlow=step(4.5,materialFinish)*(1.-step(5.5,materialFinish));
        float isCoolGlass=step(5.5,materialFinish)*(1.-step(6.5,materialFinish));
        float isClockDial=step(6.5,materialFinish)*(1.-step(7.5,materialFinish));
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
        if(isWarmGlow>.5){
          vec3 vDir=normalize(cameraPosition-landmarkPosition);
          float fr=pow(1.-max(dot(vDir,ln),0.),3.);
          vec3 reflDir=reflect(-vDir,ln);
          float skyGrad=smoothstep(-.22,.65,reflDir.y);
          float diagSheen=smoothstep(.34,.92,sin((landmarkPosition.x+landmarkPosition.z)*.62+landmarkPosition.y*.94)*.5+.5)*.15;
          float depthWave=.82+.18*sin(landmarkPosition.y*2.8+landmarkPosition.x*.35);
          vec3 skyRefl=mix(vec3(.24,.31,.38),vec3(.48,.59,.70),skyGrad)*mix(1.,.38,duskGlow);
          vec3 dayGlass=mix(vec3(.048,.062,.076)*depthWave,skyRefl,clamp(.18+fr*.62+diagSheen,0.,.86))+rawWarm*.05;
          diffuseColor.rgb=mix(dayGlass,rawWarm*.88,duskGlow*.84);
        }else if(isCoolGlass>.5){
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
        if(isWarmGlow>.5||isCoolGlass>.5)roughnessFactor*=mix(.17,.34,isWarmGlow*duskGlow);
        else if(isClockDial>.5)roughnessFactor=.72;
      `)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if(isWarmGlow>.5){
          float warmPattern=.84+.16*sin(landmarkPosition.x*1.15+landmarkPosition.z*.85)*cos(landmarkPosition.y*.85);
          vec3 glowTint=mix(rawWarm,vec3(1.0,.74,.36),.36);
          totalEmissiveRadiance+=glowTint*warmPattern*duskGlow*(1.05+landmarkEvening*.35);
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
    const count=geometry.attributes.position.count;
    const colors=new Float32Array(count*3), tags=new Uint8Array(count).fill(finish), rgb=new T.Color(color);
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
