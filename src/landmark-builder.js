import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function landmarkFinish(value){
  const {r,g,b}=new T.Color(value);
  if(r>.09&&r-g>.065&&g-b>.018)return 1;
  if(r<.11&&g<.11&&b<.115&&Math.abs(r-b)<.032)return 2;
  if(r>.22&&g>.17&&r>=b&&r-b<.23)return 3;
  return 0;
}

export function landmarkMaterialLibrary(materials){
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
  material.onBeforeCompile=shader=>{
    const detail=materials.bind(shader,['brick','slate','limestone','concrete']);
    const varyings='varying vec3 landmarkPosition,landmarkNormal; varying float materialFinish;';
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute float finish;\n'+varyings)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        landmarkPosition=(modelMatrix*vec4(position,1.)).xyz;
        landmarkNormal=normalize(mat3(modelMatrix)*normal); materialFinish=finish;
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\n'+varyings+'\n'+detail)
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(materialTier>.5&&materialFinish>.5){
          vec3 p=landmarkPosition,n=normalize(landmarkNormal);
          vec2 st=abs(n.y)>.56?p.xz:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
          float coated;
          if(materialFinish<1.5)coated=surfaceDetail(brickTile,st/1.83);
          else if(materialFinish<2.5)coated=surfaceDetail(slateTile,st/4.8);
          else if(materialFinish<3.5){
            vec2 joint=st*vec2(1.54,3.03);
            joint.x+=mod(floor(joint.y),2.)*.5;
            float line=1.-smoothstep(.012,.062,min(fract(joint.x),fract(joint.y)));
            line*=1.-smoothstep(.1,.62,length(fwidth(joint)));
            coated=surfaceDetail(limestoneTile,st/4.1)*(1.-line*.17);
          }else coated=surfaceDetail(concreteTile,st/3.3);
          diffuseColor.rgb*=mix(1.,coated,.78);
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
