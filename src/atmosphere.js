import * as T from 'three';
const keys=[
  [0,'#151c2a','#3a4557',.53,.12,1],[5,'#273247','#5e6876',.65,.16,.85],
  [7,'#617080','#a0a4a5',.97,.26,.24],[12,'#73828e','#b0bac1',1.15,.58,.07],
  [16,'#596772','#a4adb1',.98,.43,.22],[19,'#343c4a','#7f8897',.67,.28,.81],
  [22,'#1d2635','#525d70',.50,.14,.96],[24,'#151c2a','#3a4557',.53,.12,1],
].map(([h,a,b,...rest])=>[h,new T.Color(a),new T.Color(b),...rest]);
export function atmosphere(scene,renderer,tier){
  const top={value:new T.Color()}, horizon={value:new T.Color()};
  const dome=new T.Mesh(new T.SphereGeometry(2100,32,14),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{top,horizon},
    vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 top,horizon;varying vec3 ray;
    void main(){vec3 d=normalize(ray);float h=smoothstep(-.14,.73,d.y);
      float n=sin(d.x*13.+d.z*7.)*sin(d.z*8.-d.y*10.)*.03;
      gl_FragColor=vec4(mix(horizon,top,h)+n*max(d.y,0.),1.);
      #include <colorspace_fragment>
    }`,
  }));
  dome.renderOrder=-1;scene.add(dome);
  scene.fog=new T.FogExp2('#77818e',.0033);
  const grey=new T.Color('#a0aab7');
  const fill=new T.HemisphereLight('#d6e2f1','#655d48',1);
  const sun=new T.DirectionalLight('#e2dad0',.2);
  scene.add(fill,sun,sun.target);
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const {shadow}=sun;
  Object.assign(shadow.camera,{left:-80,right:80,top:80,bottom:-80,near:10,far:210});
  shadow.camera.updateProjectionMatrix();
  shadow.autoUpdate=false;
  shadow.bias=-.0003;
  shadow.normalBias=.24;
  shadow.radius=2.1;
  let quality=-1, snappedX=Infinity,snappedZ=Infinity,snappedTime=-1;
  function updateShadow(hour,position,world){
    if(quality!==tier.value){
      quality=tier.value;
      renderer.shadowMap.enabled=sun.castShadow=quality>0;
      const size=quality===2?2048:1024;
      if(shadow.mapSize.x!==size){
        shadow.map?.dispose();shadow.map=null;shadow.mapSize.set(size,size);
      }
      snappedX=Infinity;
    }
    const x=Math.round(position.x/24)*24,z=Math.round(position.z/24)*24,time=Math.floor(hour*3);
    if(x===snappedX&&z===snappedZ&&time===snappedTime&&!world.shadowNeedsRefresh)return;
    snappedX=x;snappedZ=z;snappedTime=time;world.shadowNeedsRefresh=false;
    const y=world.ground(x,z);
    const elevation=58+46*Math.max(0,1-Math.abs(time/3-12)/9);
    sun.target.position.set(x,y,z);
    sun.position.set(x-83,y+elevation,z+49);
    if(sun.castShadow)shadow.needsUpdate=renderer.shadowMap.needsUpdate=true;
  }
  return (hour,camera,world,weather,position)=>{
    const i=keys.findIndex(key=>key[0]>hour);
    const a=keys[Math.max(0,i-1)],b=keys[i<0?keys.length-1:i];
    const p=(hour-a[0])/Math.max(.1,b[0]-a[0]);
    top.value.copy(a[1]).lerp(b[1],p);horizon.value.copy(a[2]).lerp(b[2],p);
    const snowfall=weather.kind==='snow'?weather.strength:0;
    const rainfall=weather.kind==='rain'?weather.strength:0;
    top.value.lerp(grey,.16*snowfall).multiplyScalar(1-.27*rainfall);
    horizon.value.lerp(grey,.13*snowfall).multiplyScalar(1-.21*rainfall);
    scene.fog.color.copy(horizon.value);
    world.groundFX.wetHorizon.value.copy(horizon.value);
    world.groundFX.wetSky.value.copy(top.value);
    const evening=T.MathUtils.lerp(a[5],b[5],p);
    world.groundFX.uniforms.groundWetness.value=.58+.20*evening+.22*rainfall;
    scene.fog.density=.0033+.0025*snowfall+.0012*rainfall;
    fill.intensity=T.MathUtils.lerp(a[3],b[3],p);sun.intensity=T.MathUtils.lerp(a[4],b[4],p)*(1-.47*weather.strength);
    world.evening.value=evening;
    shadow.intensity=.74-.21*evening;
    updateShadow(hour,position,world);
    dome.position.copy(camera.position);
  };
}
