import * as T from 'three';

export const materialNames=['brick','limestone','concrete','slate','asphalt','pavers','turf','bark','hedge','leaf-spray','conifer-needles'];

export function materialLibrary(renderer){
  const loader=new T.TextureLoader();
  const opaque=materialNames.slice(0,-2);
  let maxAniso=Math.max(1,renderer?.capabilities?.getMaxAnisotropy?.()??1);
  const maxTextureSize=renderer?.capabilities?.maxTextureSize??4096;
  let anisotropy=Math.min(4,maxAniso), pending=null, disposed=false;
  const color=new T.DataTexture(new Uint8Array([171,171,171,255]),1,1);
  const alpha=new T.DataTexture(new Uint8Array([171,171,171,0]),1,1);
  for(const texture of [color,alpha]){
    texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;
  }
  const maps=Object.fromEntries(materialNames.map(name=>[name,{value:opaque.includes(name)?color:alpha}]));
  const loaded=new Set();
  const listeners=[];
  const tier={value:1};

  function applyAnisotropy(force=false){
    const next=Math.min(tier.value===2?8:tier.value===1?4:1,maxAniso);
    if(!force&&next===anisotropy)return;
    anisotropy=next;
    for(const {value} of Object.values(maps)){
      if(!value)continue;
      value.anisotropy=anisotropy;
      value.needsUpdate=true;
    }
  }

  function quality(mode){
    tier.value=mode==='Low'?0:mode==='High'?2:1;
    applyAnisotropy(false);
  }

  function refreshAnisotropy(){
    maxAniso=Math.max(1,renderer?.capabilities?.getMaxAnisotropy?.()??1);
    applyAnisotropy(true);
  }

  function onContextRestored(){
    if(disposed)return;
    maxAniso=Math.max(1,renderer?.capabilities?.getMaxAnisotropy?.()??1);
    anisotropy=Math.min(tier.value===2?8:tier.value===1?4:1,maxAniso);
    color.needsUpdate=true;
    alpha.needsUpdate=true;
    for(const {value} of Object.values(maps)){
      if(!value)continue;
      value.anisotropy=anisotropy;
      value.needsUpdate=true;
    }
  }

  function load(){
    pending??=Promise.all(materialNames.map(async name=>{
      const file=import.meta.env?.MATERIALS?.[name]??name+'.webp';
      try{
        const texture=await loader.loadAsync('./assets/materials/'+file);
        if(disposed){texture.dispose();return;}
        texture.colorSpace=T.SRGBColorSpace;
        texture.wrapS=texture.wrapT=T.RepeatWrapping;
        texture.minFilter=T.LinearMipmapLinearFilter;
        texture.magFilter=T.LinearFilter;
        texture.generateMipmaps=true;
        texture.anisotropy=anisotropy;
        texture.needsUpdate=true;
        loaded.add(texture);
        maps[name].value=texture;
        for(const use of listeners)use(name,texture);
      }catch{
        // The neutral tile keeps the scene usable if an asset cannot load.
      }
    }));
    return pending;
  }

  function bind(shader,names){
    shader.uniforms.materialTier=tier;
    for(const name of names)shader.uniforms[name+'Tile']=maps[name];
    return 'uniform float materialTier;\n'+names.map(name=>'uniform sampler2D '+name+'Tile;').join('\n')+`
      float surfaceDetail(sampler2D tex,vec2 st){
        return clamp(texture2D(tex,st).r/.407,.64,1.30);
      }
    `;
  }

  function map(name,onLoad){
    listeners.push((key,texture)=>{if(name===key)onLoad(texture);});
    return maps[name].value;
  }

  function dispose(){
    disposed=true;
    for(const texture of loaded)texture.dispose();
    loaded.clear();
    color.dispose();
    alpha.dispose();
    listeners.length=0;
    pending=null;
  }

  return {quality,load,bind,map,tier,maxTextureSize,refreshAnisotropy,onContextRestored,dispose};
}
