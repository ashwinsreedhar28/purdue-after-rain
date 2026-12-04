import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tau=Math.PI*2, colors=['#7b8055','#85926c','#657950','#aa9a62','#8b8557'];
const hash=(x,z,s)=>((Math.imul(Math.round(x*131)^(Math.round(z*73)<<7)^s,1597334677)>>>0)%8191)/8190;
const up=new T.Vector3(0,1,0);
const pose=new T.Object3D(), tint=new T.Color();

function cylinder(from,to,base,tip){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),d=b.clone().sub(a);
  return new T.CylinderGeometry(tip,base,d.length(),5).toNonIndexed()
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize())).translate(...a.lerp(b,.5).toArray());
}

function woodGeometry(){
  const parts=[cylinder([0,0,0],[.09,5.32,-.04],.28,.08)];
  for(let i=0;i<5;i++){
    const angle=i*2.399963;
    const a=[0,2.3+i*.4,0],b=[Math.cos(angle)*(1.6-i*.12),4.68+i*.37,Math.sin(angle)*(1.6-i*.12)];
    parts.push(cylinder(a,b,.12-i*.014,.036));
    parts.push(cylinder(b,[b[0]*1.30,b[1]+.6,b[2]*1.30],.043,.019));
  }
  const result=mergeGeometries(parts);parts.forEach(item=>item.dispose());return result;
}

function foliageMaterial(materials){
  const material=new T.MeshLambertMaterial({color:'#ffffff',side:T.DoubleSide,alphaTest:.48});
  material.onBeforeCompile=shader=>{
    shader.uniforms.deciduousTile=materials.foliage[0];
    shader.uniforms.needleTile=materials.foliage[1];
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute float leafKind; varying vec2 leafUV; varying float variety;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nleafUV=uv; variety=leafKind;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform sampler2D deciduousTile,needleTile; varying vec2 leafUV; varying float variety;')
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec4 sampleLeaf=mod(variety,2.)>.5?texture2D(needleTile,leafUV):texture2D(deciduousTile,leafUV);
        float stem=step(1.5,variety)*(1.-smoothstep(.009,.021,abs(leafUV.x-.5)))*step(leafUV.y,.57);
        if(stem>.48&&sampleLeaf.a<.52)sampleLeaf=vec4(.14,.115,.087,stem);
        diffuseColor.rgb*=clamp(sampleLeaf.r*2.03,.63,1.27);
        diffuseColor.a*=sampleLeaf.a;
      `);
  };
  return material;
}

function textured(material,library,name){
  material.onBeforeCompile=shader=>{
    const detail=library.bind(shader,[name]);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 plantUV;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nplantUV=uv;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec2 plantUV;\n'+detail)
      .replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb*=mix(1.,surfaceDetail(${name}Tile,plantUV*vec2(1.5,3.)),.74);
      `);
  };
  return material;
}

export function vegetation(scene,world,library){
  const trees=new Map(), cameraChunks=[];
  const trunk=textured(new T.MeshLambertMaterial({color:'#6a594c'}),library,'bark');
  const branch=woodGeometry();
  const foliage={foliage:['leaf-spray','conifer-needles'].map(name=>{
    const uniform={value:null};
    uniform.value=library.map(name,value=>uniform.value=value);
    return uniform;
  })};
  const leaf=foliageMaterial(foliage);
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,alphaTest:.48,side:T.DoubleSide});
  depth.map=library.map('leaf-spray',texture=>{depth.map=texture;depth.needsUpdate=true;});
  function collect(map,x,z,size,item){
    const a=Math.floor(x/size),b=Math.floor(z/size),key=a+','+b;
    if(!map.has(key))map.set(key,{x:(a+.5)*size,z:(b+.5)*size,list:[]});
    map.get(key).list.push(item);
  }
  for(const [x,z] of world.trees){
    const shape=hash(x,z,48), conifer=shape>.82, ornamental=shape<.12;
    const trimmed=(x>96&&x<123&&z>490&&z<523)||(x>-353&&x<-325&&z>-375&&z<-325)||(x>-14&&x<24&&z>105&&z<160);
    const r=(trimmed?.52:ornamental?.64:1)*(.74+hash(x,z,333)*.62);
    collect(trees,x,z,140,{x,z,y:world.ground(x,z)+.30,r,conifer,ornamental,spin:hash(x,z,27)*tau,
      color:conifer?'#567059':ornamental?'#a18e61':colors[Math.floor(hash(x,z,1777)*(colors.length-.01))]});
  }

  function cardBatch(list,close){
    const planes=new T.PlaneGeometry(1,1);
    const count=close?15:2;
    const kinds=new Float32Array(list.length*count);
    planes.setAttribute('leafKind',new T.InstancedBufferAttribute(kinds,1));
    const mesh=new T.InstancedMesh(planes,leaf,kinds.length);
    for(let group=0;group<list.length;group++){
      const {x,y,z,r,conifer,ornamental,spin,color}=list[group];
      for(let i=0;i<count;i++){
        const index=group*count+i, a=i*2.399963+spin, radius=close?(1.16+(i%4)*.42)*r:0;
        const lift=close?i/count:0;
        const height=conifer?(3.25+lift*5.2):ornamental?(3.5+lift*2.9):(4.2+lift*3.3);
        const width=close?(conifer?4.1-lift*2.0:3.9-lift*.45):(conifer?7.15:8.2);
        pose.position.set(x+Math.cos(a)*radius*(1-lift*.7),y+(close?height:4.4)*r,z+Math.sin(a)*radius*(1-lift*.7));
        pose.rotation.set(close?.38*Math.sin(a*1.17):0,close?a:spin+i*Math.PI/2,close?.2*Math.cos(a):0);
        pose.scale.set(width*r,(close?(conifer?3.5:3.64):(conifer?8.6:7.5))*r,1);
        pose.updateMatrix();mesh.setMatrixAt(index,pose.matrix);
        mesh.setColorAt(index,tint.set(color).multiplyScalar(.77+(i%6)*.075));
        kinds[index]=(conifer?1:0)+(close?0:2);
      }
    }
    mesh.castShadow=close;
    if(close)mesh.customDepthMaterial=depth;
    scene.add(mesh);
    return mesh;
  }
  for(const chunk of trees.values()){
    const {list}=chunk;
    const bark=new T.InstancedMesh(branch,trunk,list.length);
    for(let i=0;i<list.length;i++){
      const {x,y,z,r,spin,conifer}=list[i];
      pose.position.set(x,y,z);pose.rotation.set(0,spin,0);
      pose.scale.set(r,r*(conifer?1.40:1),r);pose.updateMatrix();bark.setMatrixAt(i,pose.matrix);
    }
    bark.castShadow=true;scene.add(bark);
    cameraChunks.push({...chunk,bark,near:cardBatch(list,true),far:cardBatch(list,false)});
  }

  const greenery=new Map();
  for(const building of world.buildings){
    if(![75498146,117146484,117146490,117146481].includes(building.id))continue;
    const [w,n,e,s]=building.box;
    for(let x=w+4;x<e-4;x+=3.2)for(const z of [n-1.6,s+1.6]){
      if(world.buildingAt(x,z))continue;
      let near=false;
      for(let dz=-3;dz<=3;dz+=.75)if(world.buildingAt(x,z+dz)?.id===building.id)near=true;
      if(near&&hash(x,z,14)>.31)collect(greenery,x,z,180,[x,z,hash(x,z,201)*.21+.76]);
    }
  }
  const hedges=[];
  const hedgeMaterial=textured(new T.MeshLambertMaterial({color:'#536549'}),library,'hedge');
  const hedgeGeometry=new T.CapsuleGeometry(.43,1.95,2,6).rotateZ(Math.PI/2);
  for(const chunk of greenery.values()){
    const mesh=new T.InstancedMesh(hedgeGeometry,hedgeMaterial,chunk.list.length);
    chunk.list.forEach(([x,z,h],i)=>{
      pose.position.set(x,world.ground(x,z)+.56,z);pose.rotation.set(0,0,0);
      pose.scale.set(1,h,1);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
    });
    scene.add(mesh);hedges.push({...chunk,mesh});
  }

  const grassSpots=new Map();
  for(const [type,,width,line] of world.roads){
    if(!['footway','path','pedestrian'].includes(type))continue;
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[ex,ez]=line[i],dx=ex-x,dz=ez-z,length=Math.hypot(dx,dz);
      for(let distance=2;distance<length;distance+=3.4){
        const sign=hash(x+distance,z,44)>.5?1:-1, off=sign*(width*.5+.39);
        const px=x+(dx*distance-dz*off)/length,pz=z+(dz*distance+dx*off)/length;
        if(!world.buildingAt(px,pz))collect(grassSpots,px,pz,140,[px,pz]);
      }
    }
  }
  const blades=new T.BufferGeometry();
  blades.setAttribute('position',new T.Float32BufferAttribute([
    -.075,0,0,.075,0,0,-.035,.32,.052, 0,0,-.065,0,0,.065,.08,.27,-.02,
    -.10,0,.04,0,0,.03,-.12,.24,.11,
  ],3));
  blades.computeVertexNormals();
  const grassMaterial=new T.MeshLambertMaterial({color:'#ffffff',side:T.DoubleSide});
  const grass=[];
  for(const chunk of grassSpots.values()){
    const mesh=new T.InstancedMesh(blades,grassMaterial,chunk.list.length);
    chunk.list.forEach(([x,z],i)=>{
      pose.position.set(x,world.ground(x,z)+.252,z);
      pose.rotation.set(0,hash(x,z,52)*tau,0);pose.scale.setScalar(.62+hash(x,z,125)*.68);
      pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,tint.set(colors[i%colors.length]).multiplyScalar(.79));
    });
    scene.add(mesh);grass.push({...chunk,mesh});
  }
  let lastX=Infinity,lastZ=Infinity,lastTier=-1;
  return camera=>{
    const {x,z}=camera.position,tier=library.tier.value;
    if(tier===lastTier&&Math.abs(x-lastX)+Math.abs(z-lastZ)<8)return;
    lastX=x;lastZ=z;lastTier=tier;
    for(const chunk of cameraChunks){
      const distance=Math.hypot(x-chunk.x,z-chunk.z);
      const detailed=tier>0&&distance<177;
      chunk.near.visible=detailed;chunk.bark.visible=detailed;
      chunk.far.visible=!detailed&&distance<570;
    }
    for(const chunk of hedges)chunk.mesh.visible=tier>0&&Math.hypot(x-chunk.x,z-chunk.z)<215;
    for(const chunk of grass){
      chunk.mesh.visible=tier>0&&Math.hypot(x-chunk.x,z-chunk.z)<(tier===2?152:108);
      chunk.mesh.count=tier===2?chunk.list.length:Math.ceil(chunk.list.length*.48);
    }
  };
}
