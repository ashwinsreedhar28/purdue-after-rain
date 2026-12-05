import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { isChaunceyPodiumZone } from './landmarks/chauncey-podiums.js';
import { isStewartPmuHardscape } from './landmarks/stewart-pmu-courtyard.js';

const tau=Math.PI*2;
// Rich Purdue Indiana campus palette: lush summer/early-autumn greens, golden honey-locust, amber-gold maples, russet oak accents.
const deciduousColors=[
  '#3f5e35','#4c6c3d','#5b7a44','#365331','#456438','#4e6f3f',
  '#3b5933','#557441','#426036','#4a6a3c','#395632',
  '#b89b48','#ae9244','#c48e3c','#bc8738','#8d5336',
];
const ornamentalColors=['#b89b48','#c48e3c','#5b7a44','#9c5d3a'];
const coniferColors=['#2e4b3a','#355441','#294434'];
const shrubColors=['#3f5d37','#4a693f','#365231','#537041','#45643b','#7a6c3b'];
const grassColors=['#466437','#52723f','#3d5a32'];

// Iconic Purdue campus buildings that receive foundation hedges & ornamental shrub beds.
const hedgeBuildings=new Set([
  75498146,   // Hovde Hall
  117146484,  // Stewart Center
  117146490,  // Purdue Memorial Union
  117146481,  // Neil Armstrong Hall
  508846031,  // WALC
  158307900,  // Hicks Undergraduate Library
  158307862,  // Mechanical Engineering
  158307860,  // BHEE
  117146489,  // Wetherill Chemistry
  117146480,  // Brown Chemistry
  117146497,  // Forney Hall
  3759822,    // Stanley Coulter Hall
  158307901,  // University Hall
  117147176,  // Beering Hall
  117146483,  // Union Club Hotel
]);

// Satellite-verified towering old-growth oaks, maples & FarmHouse-side evergreen pine screen
// for the Windsor South / Fowler Memorial House / Mitch Daniels Blvd wooded grove (+0 draw calls).
const WINDSOR_FOWLER_GROVE_TREES=[
  [-527.2,384,1], [-527.2,391,1], [-527.2,398,1], [-527.2,405,1], [-527.2,412,1], [-527.2,419,1],
  [-527.2,426,1], [-527.2,433,1], [-527.2,440,1], [-527.2,447,1], [-527.2,461,1], [-614.3,405.9,0],
  [-613.2,427.4,1], [-611.7,452.8,0], [-605.8,383.8,0], [-600.9,392.2,0], [-602.8,427.5,0], [-604.1,446.7,0],
  [-600.7,453.6,0], [-596.5,381.2,0], [-594.2,424.3,0], [-591.7,437.0,0], [-594.9,444.0,0], [-592.5,456.6,0],
  [-585.7,381.8,0], [-581.1,396.7,0], [-584.2,403.7,0], [-582.0,416.1,1], [-580.9,437.6,0], [-583.8,444.8,0],
  [-581.6,457.3,0], [-572.5,396.7,0], [-575.1,404.3,1], [-572.6,417.0,0], [-574.4,425.3,0], [-574.7,445.5,0],
  [-572.3,458.1,0], [-565.9,382.8,1], [-561.8,397.1,1], [-563.7,425.9,0], [-564.0,446.0,1], [-561.8,458.4,0],
  [-551.8,466.7,0], [-692.7,405.4,1], [-661.5,381.0,0], [-662.6,391.4,0], [-659.5,405.9,1], [-648.0,449.4,0],
  [-640.8,426.3,0], [-676.6,282.1,1], [-674.9,342.8,0], [-659.4,303.6,0], [-662.6,331.7,0], [-648.1,320.9,0],
  [-641.6,354.2,0], [-625.8,356.5,1], [-618.6,304.9,0], [-601.3,354.1,0], [-566.4,268.5,0], [-559.8,275.1,0],
  [-544.5,306.5,1], [-543.7,330.9,0], [-545.5,352.7,0], [-537.0,271.9,0], [-535.3,285.4,0], [-532.0,304.6,0],
  [-532.6,315.9,0], [-518.6,286.7,0], [-518.2,298.9,0], [-523.0,305.8,1], [-523.6,340.7,0], [-512.3,281.4,0],
  [-511.7,293.8,1], [-508.7,320.4,0], [-508.1,332.8,1], [-730.7,565.0,0], [-706.9,506.3,0], [-647.8,532.4,0],
  [-642.4,499.3,0], [-634.8,511.5,0], [-639.4,519.9,0], [-623.9,496.4,0], [-622.1,537.2,1], [-630.2,563.5,0],
  [-615.8,499.7,0], [-611.4,508.6,1], [-614.6,531.4,0], [-613.3,545.7,0], [-610.1,562.0,0], [-597.8,496.2,0],
  [-601.1,505.9,0], [-595.9,537.2,0], [-603.0,551.4,0], [-583.5,499.4,0], [-571.8,500.2,1], [-575.3,509.7,0],
  [-573.5,524.4,0], [-576.0,548.0,0], [-562.3,498.5,0], [-558.3,533.2,0], [-564.7,561.1,1], [-547.5,550.2,0],
  [-536.8,498.8,1], [-525.2,499.6,1], [-518.2,511.1,1], [-508.2,509.9,0], [-508.9,522.2,0], [-496.6,545.4,0],
];

// Satellite-verified street trees along North Grant Street (Union Club Hotel east lawn,
// Grant Street Parking Garage west lawn north gap, University Church, Pi Kappa Phi & Bailey Hall; +0 draw calls).
const GRANT_ST_AVENUE_TREES=[
  // West side: Union Club Hotel east lawn (planted cleanly in lawn clear of wall, bench & sidewalk)
  [278.5,315.5,0], [277.2,326.0,0], [276.8,336.5,0], [276.8,347.0,0], [276.8,357.5,0], [277.0,366.5,0],
  // West side: Grissom Hall SE lawn toward Union Club north drive
  [278.2,258.5,0], [276.8,268.5,0],
  // East side: Grant Street Parking Garage NW lawn gap (continuing OSM row z=351.8..405.5 northward)
  [303.6,336.5,0], [303.6,344.2,0],
  // East side: University Church west lawn along N Grant St (clear of SW monument sign & nave wall)
  [301.8,258.0,0], [301.8,270.0,0], [301.8,282.5,0],
  // East side: Pi Kappa Phi / north Grant St lawn
  [303.4,203.0,0], [303.4,214.0,0], [303.4,225.5,0], [303.4,236.5,0], [303.4,246.5,0],
  // East side: Bailey Hall west curb
  [301.9,152.0,0], [302.1,165.0,0],
];

// Satellite-verified mature trees & central evergreen pine in Tommy Johnston Neighborhood Park
// (area#1130 had 0 OSM trees; every tree cleared >=2m from court, shelter, mulch pad, swings, walks & fences; +0 draw calls).
const TOMMY_JOHNSTON_PARK_TREES=[
  [493.5,746.6,1], // Prominent evergreen pine ENE of hexagonal picnic shelter
  [475.2,745.8,0], // Mature deciduous shade tree west of shelter
  [460.2,744.8,0], // NW lawn along west cedar fence
  [462.8,734.8,0], // NW corner along W Wood St
  [471.5,734.6,0], // North W Wood St lawn (west of shelter walk)
  [488.5,733.8,0], // North lawn between shelter & W Wood St
  [510.2,736.2,0], // NE corner lawn (east of NE diagonal walk)
  [511.2,744.2,0], // East S Chauncey Ave edge
  [506.4,761.8,0], // SE lawn between basketball court & S Chauncey Ave
  [502.8,767.8,0], // SE corner inside park fence
  [459.4,751.8,0], // West lawn north of mulch fitness/playground pad
];

const hash=(x,z,s)=>((Math.imul(Math.round(x*131)^(Math.round(z*73)<<7)^s,1597334677)>>>0)%8191)/8190;
const up=new T.Vector3(0,1,0);
const pose=new T.Object3D(), tint=new T.Color(), dirTmp=new T.Vector3();
const colA=new T.Color(), colB=new T.Color(), colMix=new T.Color();

function paintVertical(geo,bottomHex,topHex,minY,maxY){
  const pos=geo.attributes.position;
  const cols=new Float32Array(pos.count*3);
  colA.set(bottomHex);colB.set(topHex);
  const span=Math.max(.001,maxY-minY);
  for(let i=0;i<pos.count;i++){
    const t=T.MathUtils.clamp((pos.getY(i)-minY)/span,0,1);
    colMix.copy(colA).lerp(colB,t).toArray(cols,i*3);
  }
  geo.setAttribute('color',new T.BufferAttribute(cols,3));
  return geo;
}

function cylinder(from,to,base,tip,segs=5,bottomHex='#665549',topHex='#756355',openEnded=true){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),d=b.clone().sub(a);
  const len=d.length();
  const geo=new T.CylinderGeometry(tip,base,len,segs,1,openEnded).toNonIndexed();
  paintVertical(geo,bottomHex,topHex,-len*.5,len*.5);
  return geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize())).translate(...a.lerp(b,.5).toArray());
}

function woodGeometry(){
  const parts=[];
  // Grounded dark soil/mulch mound disc (y = -0.12..0.04, r ~0.85m) so every tree sits planted even on gentle slopes.
  const mulch=new T.CylinderGeometry(.66,.90,.16,6,1,false).toNonIndexed();
  paintVertical(mulch,'#281e17','#3a2c21',-.08,.08);
  mulch.translate(0,-.04,0);
  parts.push(mulch);

  // Flared root collar sunk cleanly into soil/mulch (y = -0.34..0.52)
  parts.push(cylinder([0,-.34,0],[0,.52,0],.42,.255,5,'#44372f','#68574a',true));
  // Lower & upper trunk with organic taper (strictly capped below crown apex)
  parts.push(cylinder([0,.48,0],[.06,2.28,-.03],.255,.185,5,'#68574a','#766456',true));
  parts.push(cylinder([.06,2.28,-.03],[.10,3.68,-.05],.185,.102,4,'#766456','#5e4f44',true));

  // 5 primary forked limbs + secondary forks tucked cleanly inside lower/mid canopy (all y <= 4.24m)
  for(let i=0;i<5;i++){
    const angle=i*2.399963+.25;
    const ca=Math.cos(angle),sa=Math.sin(angle);
    const startY=2.05+i*.28;
    const reach=1.28-i*.09;
    const endY=Math.min(4.12,3.40+i*.17);
    const a=[.04,startY,-.02], b=[ca*reach,endY,sa*reach];
    parts.push(cylinder(a,b,.115-i*.012,.040,4,'#6a594c','#55483d',true));
    const subA=angle+(i%2?.42:-.42);
    const c=[b[0]+Math.cos(subA)*.34,Math.min(4.24,b[1]+.15),b[2]+Math.sin(subA)*.34];
    parts.push(cylinder(b,c,.042,.018,3,'#55483d','#493e35',true));
  }
  const result=mergeGeometries(parts);
  parts.forEach(item=>item.dispose());
  return result;
}

function shrubGeometry(){
  const parts=[];
  const lobes=[
    [0,.44,0,.56,.82,.56],
    [-.50,.37,.08,.45,.78,.45],
    [.50,.38,-.06,.46,.80,.46],
  ];
  for(const [x,y,z,rad,sy,sz] of lobes){
    const g=new T.SphereGeometry(rad,5,3).toNonIndexed();
    g.scale(1.12,sy,sz/rad);
    paintVertical(g,'#586454','#dce3d5',-rad*sy,rad*sy);
    g.translate(x,y,z);
    parts.push(g);
  }
  const result=mergeGeometries(parts);
  parts.forEach(p=>p.dispose());
  return result;
}

function foliageMaterial(materials,windTime){
  const material=new T.MeshLambertMaterial({color:'#ffffff',side:T.DoubleSide,alphaTest:.46});
  material.onBeforeCompile=shader=>{
    shader.uniforms.deciduousTile=materials.foliage[0];
    shader.uniforms.needleTile=materials.foliage[1];
    shader.uniforms.uTime=windTime;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>
        uniform float uTime;
        attribute float leafKind;
        attribute float leafLift;
        attribute vec3 leafDir;
        varying vec2 leafUV;
        varying float variety;
        varying float vCrown;
        varying vec3 vCrownNormal;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        leafUV=uv; variety=leafKind; vCrown=leafLift;
        #ifdef USE_INSTANCING
          vec3 instPos=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);
          vec3 instRight=normalize(vec3(instanceMatrix[0][0],instanceMatrix[0][1],instanceMatrix[0][2])+vec3(1e-5,0.0,0.0));
          vec3 instUp=normalize(vec3(instanceMatrix[1][0],instanceMatrix[1][1],instanceMatrix[1][2])+vec3(0.0,1e-5,0.0));
        #else
          vec3 instPos=vec3(0.0);
          vec3 instRight=vec3(1.0,0.0,0.0);
          vec3 instUp=vec3(0.0,1.0,0.0);
        #endif
        float gust=sin(uTime*1.32+instPos.x*.085+instPos.z*.068)+.42*cos(uTime*2.25+instPos.x*.18-instPos.z*.14);
        float swayAmp=mix(.05,.15,leafLift)*smoothstep(.10,1.0,uv.y)*(step(leafKind,1.5)*.68+.32);
        transformed.x+=gust*swayAmp;
        transformed.z+=cos(uTime*1.08+instPos.z*.105)*swayAmp*.62;
        // Spherical tree-crown normal with subtle per-card dome pillowing (eliminates flat-card lighting seams)
        vec3 domeWorld=normalize(leafDir+instRight*(uv.x-.5)*.38+instUp*(uv.y-.42)*.42+vec3(0.0,.08,0.0));
        vCrownNormal=(viewMatrix*vec4(domeWorld,0.0)).xyz;
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform sampler2D deciduousTile,needleTile;
        varying vec2 leafUV;
        varying float variety;
        varying float vCrown;
        varying vec3 vCrownNormal;`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        float isFar=step(1.5,variety);
        float isConifer=step(.5,mod(variety,2.));
        vec2 sampleUV=leafUV;
        if(isFar>.5&&isConifer<.5){
          // Lift far deciduous crown silhouette cleanly above the visible trunk stem
          sampleUV.y=clamp((leafUV.y-.20)/.80,0.0,1.0);
        }
        vec4 sampleLeaf=isConifer>.5?texture2D(needleTile,sampleUV):texture2D(deciduousTile,sampleUV);
        if(isFar>.5&&isConifer<.5&&leafUV.y<.20)sampleLeaf.a=0.0;
        float stemHalf=mix(.030,.013,clamp(leafUV.y*2.1,0.0,1.0));
        float stem=isFar*(1.-smoothstep(stemHalf*.7,stemHalf*1.2,abs(leafUV.x-.5)))*step(leafUV.y,isConifer>.5?.34:.48);
        float isStem=0.0;
        if(stem>.48&&sampleLeaf.a<.50){
          sampleLeaf=vec4(.28,.23,.18,stem);
          isStem=1.0;
        }
        // Multi-toned painterly crown shading: deep cool-olive inner core AO -> sunlit warm crown tips
        float crown=clamp(vCrown*.70+leafUV.y*.34,0.0,1.0);
        vec3 innerAO=mix(vec3(.44,.52,.50),vec3(.52,.58,.54),isConifer);
        vec3 outerSun=mix(vec3(1.18,1.14,.95),vec3(1.06,1.10,.98),isConifer);
        vec3 canopyGrad=mix(innerAO,outerSun,smoothstep(.04,.96,crown));
        float leafTone=mix(clamp(sampleLeaf.r*1.95,.54,1.26),1.0,isStem);
        diffuseColor.rgb=mix(diffuseColor.rgb*leafTone*canopyGrad,sampleLeaf.rgb,isStem);
        // Cool Indiana sky bounce on upper outer foliage
        diffuseColor.rgb+=vec3(.022,.038,.046)*crown*(1.-isStem)*(1.-isFar*.35);
        diffuseColor.a*=sampleLeaf.a;
      `)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        normal=normalize(vCrownNormal+vec3(0.0,.001,0.0));
      `)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          vec3 leafSunDir=directionalLights[0].direction;
          vec3 leafSunCol=directionalLights[0].color;
          float ndlWrap=clamp(dot(geometryNormal,leafSunDir)*.55+.45,0.0,1.0);
          float sunRim=pow(1.0-max(dot(geometryNormal,geometryViewDir),0.0),2.2)*max(dot(geometryNormal,leafSunDir)*.62+.38,0.0);
          // Translucent sunlit leaf-edge glow when looking toward the sun through the crown
          float backGlow=pow(max(dot(-geometryViewDir,leafSunDir),0.0),3.2)*(.32+.68*vCrown);
          vec3 transWarm=mix(vec3(.82,.94,.44),vec3(1.0,.86,.46),vCrown);
          float crownBoost=(1.0-isStem)*(1.0-isFar*.35);
          reflectedLight.directDiffuse+=diffuseColor.rgb*leafSunCol*crownBoost*(
            ndlWrap*.13*vCrown+
            sunRim*.15*(.28+.72*vCrown)+
            backGlow*.26*transWarm
          );
        #endif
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
  const windTime={value:0};
  const trunk=textured(new T.MeshLambertMaterial({color:'#ffffff',vertexColors:true}),library,'bark');
  const branch=woodGeometry();
  const foliage={foliage:['leaf-spray','conifer-needles'].map(name=>{
    const uniform={value:null};
    uniform.value=library.map(name,value=>uniform.value=value);
    return uniform;
  })};
  const leaf=foliageMaterial(foliage,windTime);
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,alphaTest:.46,side:T.DoubleSide});
  depth.map=library.map('leaf-spray',texture=>{depth.map=texture;depth.needsUpdate=true;});

  function collect(map,x,z,size,item){
    const a=Math.floor(x/size),b=Math.floor(z/size),key=a+','+b;
    if(!map.has(key))map.set(key,{x:(a+.5)*size,z:(b+.5)*size,list:[]});
    map.get(key).list.push(item);
  }

  function addTree(x,z,forcedConifer=null){
    const hox=x+54.30, hoz=z-40.05, hu=hox*.64475+hoz*.76439, hv=-hox*.76439+hoz*.64475;
    const hovdeElliottAlley=hu>-34&&hu<34&&hv>9&&hv<24;
    const bellGrove=!hovdeElliottAlley&&Math.hypot(x+22.7,z-145.9)<92;
    const centennialSpine=!hovdeElliottAlley&&x>-7&&x<24&&z>62&&z<235;
    const windsorGrove=x>-735&&x<-485&&z>265&&z<572;
    const stateBlvdCurb=windsorGrove&&z>=469&&z<=495;
    const windsorTall=windsorGrove&&!stateBlvdCurb;
    const grantStAvenue=x>=273&&x<=307&&z>=145&&z<=495;
    const shape=hash(x,z,48);
    const conifer=forcedConifer!==null?Boolean(forcedConifer):!hovdeElliottAlley&&!bellGrove&&!centennialSpine&&!grantStAvenue&&(windsorTall?shape>.82:shape>.84);
    const ornamental=!windsorGrove&&!grantStAvenue&&(hovdeElliottAlley||(!bellGrove&&shape<.11));
    const trimmed=(x>96&&x<123&&z>490&&z<523)||(x>-353&&x<-325&&z>-375&&z<-325);
    const urbanCurb=!grantStAvenue&&x>290&&x<630&&z>275&&z<565;
    const newChaunceyMature=x>120&&x<1240&&z>-1025&&z<195;
    const baseScale=hovdeElliottAlley?.44:trimmed?.56:grantStAvenue?.88:urbanCurb?.66:centennialSpine?.90:ornamental?.68:windsorTall?(conifer?1.36:1.32):stateBlvdCurb?1.10:bellGrove?1.18:newChaunceyMature?1.06:1.0;
    const r=hovdeElliottAlley?baseScale*(.88+hash(x,z,333)*.22)
      :grantStAvenue?baseScale*(.90+hash(x,z,333)*.22)
      :centennialSpine?baseScale*(.88+hash(x,z,333)*.24)
      :windsorTall?baseScale*(.92+hash(x,z,333)*.36)
      :bellGrove?baseScale*(.88+hash(x,z,333)*.34)
      :baseScale*(.80+hash(x,z,333)*.62);
    const tall=conifer?1.0:hovdeElliottAlley?1.0:grantStAvenue?1.15:windsorTall?1.38:stateBlvdCurb?1.24:bellGrove&&!centennialSpine?1.24:centennialSpine?1.16:ornamental?1.05:1.12;
    const spread=conifer?1.0:hovdeElliottAlley?1.0:grantStAvenue?1.02:windsorTall?1.18:stateBlvdCurb?1.06:bellGrove&&!centennialSpine?1.14:1.0;
    const palette=conifer?coniferColors:ornamental?ornamentalColors:deciduousColors;
    const color=palette[Math.floor(hash(x,z,1777)*(palette.length-.001))];
    collect(trees,x,z,130,{x,z,y:world.ground(x,z)+.30,r,tall,spread,conifer,ornamental,spin:hash(x,z,27)*tau,color});
  }
  for(const [x,z] of world.trees)addTree(x,z);
  for(const [x,z,isConifer] of WINDSOR_FOWLER_GROVE_TREES)addTree(x,z,isConifer);
  for(const [x,z,isConifer] of GRANT_ST_AVENUE_TREES)addTree(x,z,isConifer);
  for(const [x,z,isConifer] of TOMMY_JOHNSTON_PARK_TREES)addTree(x,z,isConifer);

  function cardBatch(list,close){
    const planes=new T.PlaneGeometry(1,1);
    const count=close?15:2;
    const total=list.length*count;
    const kinds=new Float32Array(total);
    const lifts=new Float32Array(total);
    const dirs=new Float32Array(total*3);
    planes.setAttribute('leafKind',new T.InstancedBufferAttribute(kinds,1));
    planes.setAttribute('leafLift',new T.InstancedBufferAttribute(lifts,1));
    planes.setAttribute('leafDir',new T.InstancedBufferAttribute(dirs,3));
    const mesh=new T.InstancedMesh(planes,leaf,total);

    for(let group=0;group<list.length;group++){
      const {x,y,z,r,tall=1,spread=1,conifer,ornamental,spin,color}=list[group];
      const crownCenterY=y+(conifer?4.8:ornamental?3.7*tall:5.1*tall)*r;

      for(let i=0;i<count;i++){
        const index=group*count+i;
        let px,py,pz,rx,ry,rz,cw,ch,lift,shade;

        if(!close){
          const a=spin+i*Math.PI*.5;
          cw=(conifer?7.6:ornamental?7.0:9.2*spread)*r;
          ch=(conifer?9.4:ornamental?6.8*tall:8.6*tall)*r;
          px=x; py=y+ch*.49; pz=z;
          rx=0; ry=a; rz=0;
          lift=.56;
          shade=.90+i*.06;
          dirTmp.set(Math.cos(a)*.35,.88,Math.sin(a)*.35).normalize();
        }else if(conifer){
          if(i<2){
            // Inner dark evergreen core spine
            const a=spin+i*Math.PI*.5;
            px=x+Math.cos(a)*.12*r; pz=z+Math.sin(a)*.12*r;
            py=y+(4.4+i*1.45)*r;
            rx=0; ry=a; rz=0;
            cw=4.2*r; ch=5.4*r;
            lift=.16+i*.10; shade=.62+i*.06;
          }else if(i<6){
            // Tier 1: broad lower evergreen skirt
            const k=i-2, a=spin+k*(tau/4)+.12;
            const rad=1.34*r;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(2.85+(k%2)*.34)*r;
            rx=.26; ry=a+Math.PI*.5; rz=.12*Math.cos(a);
            cw=4.7*r; ch=3.75*r;
            lift=.26+(k%2)*.08; shade=.78+(k%2)*.06;
          }else if(i<10){
            // Tier 2: mid-lower conifer whorl
            const k=i-6, a=spin+.42+k*(tau/4);
            const rad=1.02*r;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(4.65+(k%2)*.34)*r;
            rx=.22; ry=a+Math.PI*.5; rz=.10*Math.sin(a);
            cw=4.1*r; ch=3.55*r;
            lift=.48+(k%2)*.08; shade=.88+(k%2)*.06;
          }else if(i<13){
            // Tier 3: upper conifer whorl
            const k=i-10, a=spin+.85+k*(tau/3);
            const rad=.66*r;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(6.45+(k%2)*.30)*r;
            rx=.18; ry=a+Math.PI*.5; rz=.08*Math.cos(a);
            cw=3.25*r; ch=3.35*r;
            lift=.72+(k%2)*.08; shade=.96+(k%2)*.05;
          }else{
            // Tier 4: tapered evergreen spire apex
            const k=i-13, a=spin+k*Math.PI*.5;
            px=x+Math.cos(a)*.10*r; pz=z+Math.sin(a)*.10*r;
            py=y+8.25*r;
            rx=0; ry=a; rz=0;
            cw=2.45*r; ch=3.45*r;
            lift=.94+k*.05; shade=1.05;
          }
          dirTmp.set(px-x,(py-crownCenterY)*.9+.45*r,pz-z).normalize();
        }else{
          // Broad-crowned Indiana oak / maple / elm / ornamental volumetric dome
          const hScale=ornamental?.78:1.0, wScale=(ornamental?.85:1.0)*spread;
          const hLift=hScale*tall, cH=hScale*Math.sqrt(tall);
          if(i<3){
            // Inner self-shadowed core volume (prevents hollow center gaps from any viewing angle)
            const a=spin+i*(tau/3)+.30;
            const rad=(.26+(i%2)*.18)*r*wScale;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(4.50+i*.48)*hLift*r;
            rx=i===0?.84:.44*Math.sin(a); ry=a; rz=.24*Math.cos(a);
            cw=5.0*wScale*r; ch=4.35*cH*r;
            lift=.10+i*.07; shade=.60+i*.04;
          }else if(i<9){
            // Full spreading lower-mid bough skirt (6 layered cards, lifted for clean walk-under clearance)
            const k=i-3, a=spin+k*(tau/6)+(k%2?.15:-.12);
            const rad=(1.60+(k%3)*.24)*r*wScale;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(4.18+(k%2)*.38+(k%3)*.15)*hLift*r;
            rx=.42+(k%2)*.18; ry=a+Math.PI*.5; rz=.20*Math.cos(a);
            cw=(4.95+(k%2)*.36)*wScale*r; ch=(3.90+(k%3)*.16)*cH*r;
            lift=.38+(k%3)*.09; shade=.82+(k%3)*.05;
          }else if(i<14){
            // Sunlit upper-mid crown shoulder tufts (5 layered cards, broad rounded oak/maple shoulders)
            const k=i-9, a=spin+.42+k*(tau/5);
            const rad=(1.16+(k%2)*.34)*r*wScale;
            px=x+Math.cos(a)*rad; pz=z+Math.sin(a)*rad;
            py=y+(5.60+(k%3)*.34)*hLift*r;
            rx=-.34-(k%2)*.18; ry=a+Math.PI*.5; rz=.18*Math.sin(a);
            cw=(4.78+(k%2)*.32)*wScale*r; ch=(3.92+(k%2)*.22)*cH*r;
            lift=.70+(k%3)*.08; shade=.96+(k%3)*.05;
          }else{
            // Rounded sunlit crown dome cap
            const a=spin+1.1;
            px=x+Math.cos(a)*.18*r*wScale; pz=z+Math.sin(a)*.18*r*wScale;
            py=y+6.68*hLift*r;
            rx=.62; ry=a; rz=.15;
            cw=5.05*wScale*r; ch=3.85*cH*r;
            lift=.98; shade=1.08;
          }
          dirTmp.set(px-x,(py-crownCenterY)*1.15+.55*r,pz-z).normalize();
        }

        pose.position.set(px,py,pz);
        pose.rotation.set(rx,ry,rz);
        pose.scale.set(cw,ch,1);
        pose.updateMatrix();
        mesh.setMatrixAt(index,pose.matrix);
        mesh.setColorAt(index,tint.set(color).multiplyScalar(shade));
        kinds[index]=(conifer?1:0)+(close?0:2);
        lifts[index]=lift;
        dirs[index*3]=dirTmp.x;
        dirs[index*3+1]=dirTmp.y;
        dirs[index*3+2]=dirTmp.z;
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
      const {x,y,z,r,tall=1,spin,conifer}=list[i];
      pose.position.set(x,y,z);
      pose.rotation.set(0,spin,0);
      pose.scale.set(r*(conifer?.88:1),r*(conifer?1.15:tall),r*(conifer?.88:1));
      pose.updateMatrix();
      bark.setMatrixAt(i,pose.matrix);
    }
    bark.castShadow=true;
    scene.add(bark);
    cameraChunks.push({...chunk,bark,near:cardBatch(list,true),far:cardBatch(list,false)});
  }

  // Spatial helper to keep foundation hedges clear of building entrances & paved roads/walkways
  const entranceGrid=new Map();
  if(world.entrances){
    for(const e of world.entrances)collect(entranceGrid,e.x,e.z,12,e);
  }
  function nearEntrance(x,z,minDist=3.8){
    const cx=Math.floor(x/12),cz=Math.floor(z/12);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const bucket=entranceGrid.get((cx+dx)+','+(cz+dz));
      if(!bucket)continue;
      for(const e of bucket.list)if(Math.hypot(x-e.x,z-e.z)<minDist)return true;
    }
    return false;
  }
  const roadGrid=new Map();
  for(const [type,name,rawWidth,line] of world.roads){
    if(type==='corridor'||/tunnel/i.test(name||''))continue;
    let width=rawWidth;
    if(type==='pedestrian'&&line.length){
      const mid=line[line.length>>1];
      if(/3rd street/i.test(name||''))width=Math.max(width,5.6);
      else if(mid[0]>-20&&mid[0]<28&&mid[1]>50&&mid[1]<305)width=Math.max(width,8.4);
    }
    const pad=width*.5+.55;
    for(let i=1;i<line.length;i++){
      const [ax,az]=line[i-1],[bx,bz]=line[i],len=Math.hypot(bx-ax,bz-az);
      if(len<.2)continue;
      const seg=[ax,az,bx,bz,pad];
      for(let d=0;d<=len;d+=14)collect(roadGrid,ax+(bx-ax)*d/len,az+(bz-az)*d/len,18,seg);
    }
  }
  function onRoad(x,z){
    const cx=Math.floor(x/18),cz=Math.floor(z/18);
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
      const bucket=roadGrid.get((cx+dx)+','+(cz+dz));
      if(!bucket)continue;
      for(const [ax,az,bx,bz,pad] of bucket.list){
        const vx=bx-ax,vz=bz-az,l2=vx*vx+vz*vz||1;
        const t=T.MathUtils.clamp(((x-ax)*vx+(z-az)*vz)/l2,0,1);
        if(Math.hypot(x-(ax+vx*t),z-(az+vz*t))<pad)return true;
      }
    }
    return false;
  }

  // Foundation hedges & ornamental campus shrub clusters around iconic Purdue landmarks
  const greenery=new Map(), shrubOccupied=new Set();
  function addShrub(x,z,yaw,sx,sy,sz){
    const key=Math.round(x/2.2)+','+Math.round(z/2.2);
    if(shrubOccupied.has(key)||world.buildingAt(x,z)||nearEntrance(x,z)||onRoad(x,z)||isStewartPmuHardscape(x,z))return;
    shrubOccupied.add(key);
    const col=shrubColors[Math.floor(hash(x,z,409)*(shrubColors.length-.001))];
    collect(greenery,x,z,180,[x,z,yaw,sx,sy,sz,col]);
  }

  for(const building of world.buildings){
    if(!hedgeBuildings.has(building.id))continue;
    const [w,n,e,s]=building.box;
    // North & South facades
    for(let x=w+4.2;x<e-4.2;x+=3.4)for(const z of [n-1.55,s+1.55]){
      if(world.buildingAt(x,z))continue;
      let near=false;
      for(let dz=-2.8;dz<=2.8;dz+=.7)if(world.buildingAt(x,z+dz)?.id===building.id){near=true;break;}
      if(near&&hash(x,z,14)>.34){
        addShrub(x,z,(hash(x,z,91)-.5)*.3,.92+hash(x,z,201)*.36,.82+hash(x,z,205)*.34,.92+hash(x,z,209)*.26);
      }
    }
    // East & West facades
    for(let z=n+4.2;z<s-4.2;z+=3.6)for(const x of [w-1.55,e+1.55]){
      if(world.buildingAt(x,z))continue;
      let near=false;
      for(let dx=-2.8;dx<=2.8;dx+=.7)if(world.buildingAt(x+dx,z)?.id===building.id){near=true;break;}
      if(near&&hash(x,z,22)>.38){
        addShrub(x,z,Math.PI*.5+(hash(x,z,97)-.5)*.3,.92+hash(x,z,211)*.34,.82+hash(x,z,215)*.32,.92+hash(x,z,219)*.24);
      }
    }
  }

  // Ornamental landscaped shrub beds framing WALC west gardens, Engineering Mall corners, and State Street beds
  const ornamentalBeds=[
    // WALC west garden beds facing Bell Tower & Centennial Mall
    [18.2,140.2,1.57],[18.2,143.4,1.57],[18.2,146.2,1.57],
    [18.2,124.8,1.57],[18.2,128.0,1.57],[18.2,131.0,1.57],
    // Engineering Mall terrace corner accents
    [-11.5,-16.5,.6],[12.8,-16.2,-.6],[-12.4,8.6,-.5],[13.5,8.2,.5],
    // State Street landscaped pockets near PMU / Stewart / Chauncey
    [186,456,.05],[204,456,.05],[244,456,.05],[262,456,.05],
    [340,518,.04],[362,518,.04],[428,518,.04],[452,518,.04],
  ];
  for(const [x,z,yaw] of ornamentalBeds){
    addShrub(x,z,yaw,1.08+hash(x,z,301)*.30,.90+hash(x,z,305)*.28,1.05);
  }

  const hedges=[];
  const hedgeMaterial=textured(new T.MeshLambertMaterial({color:'#ffffff',vertexColors:true}),library,'hedge');
  const hedgeGeometry=shrubGeometry();
  for(const chunk of greenery.values()){
    const mesh=new T.InstancedMesh(hedgeGeometry,hedgeMaterial,chunk.list.length);
    chunk.list.forEach(([x,z,yaw,sx,sy,sz,col],i)=>{
      pose.position.set(x,world.ground(x,z)+.24,z);
      pose.rotation.set(0,yaw,0);
      pose.scale.set(sx,sy,sz);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,tint.set(col));
    });
    scene.add(mesh);
    hedges.push({...chunk,mesh});
  }

  // Stylized grass tufts along campus footpaths (strictly kept off roads, sidewalks, plazas, stairs & hardscapes)
  function onPlazaOrHardscape(x,z){
    if(Math.hypot(x-.8,z+4.7)<19.2)return true;          // Engineering Fountain Plaza
    if(Math.hypot(x+22.7,z-146)<11.2)return true;        // Bell Tower Plaza
    if(x>-2&&x<22&&z>108&&z<162)return true;             // WALC West Entry Plaza
    if(Math.hypot(x-162.8,z-310.7)<12.0)return true;     // Clapping Circle stone patio
    if(Math.hypot(x+173,z-397.1)<12.5)return true;       // Loeb Fountain / Founders Park Plaza
    if(Math.hypot(x+76.3,z-367.5)<6.8||Math.hypot(x+65.3,z-367.5)<5.8)return true; // John Purdue Fountain & Gravesite
    if(Math.hypot(x+237.2,z+294.2)<10.5)return true;     // Gateway to the Future Arch Plaza
    {
      const sx=x+237.2, sz=z+294.2, al=sx*.638+sz*.770, pe=-sx*.770+sz*.638;
      if(al>-4&&al<334&&Math.abs(pe)<3.1)return true;    // Stadium Mall split bike + pedestrian promenade
      for(const [cx,cz] of [[-202.9,-253.3],[-158.2,-198.9],[-117.1,-148.8],[-73.0,-95.4]]){
        const bx=x-cx, bz=z-cz, bu=bx*.638+bz*.770, bv=-bx*.770+bz*.638;
        if(Math.abs(bu)<3.3&&Math.abs(bv)<11.0)return true; // Stadium Mall 4 brick cross-intersections
      }
    }
    if(Math.hypot(x+4.8,z-395.5)<13.5)return true;       // Memorial Mall East / Stewart Plaza
    if(Math.hypot(x+224.2,z-126)<7.5)return true;        // Freedom Square
    if(x>65&&x<112&&z>-80&&z<-46)return true;            // MSEE SW atrium landing & stairs
    if(x>175&&x<288&&z>430&&z<468)return true;           // PMU South Terraces
    if(isStewartPmuHardscape(x,z))return true;           // 2025 Stewart-PMU Courtyard concrete & brick bike lane
    if(x>295&&x<720&&z>315&&z<675)return true;           // Chauncey Village urban sidewalks & plazas
    if(x>304&&x<319.4&&z>32.5&&z<45.5)return true;       // Delta Tau Delta purple/gold basketball court
    if(isChaunceyPodiumZone(x,z))return true;            // Rise on Chauncey & Hub on Campus retail terraces/colonnade
    {
      const ox=x+54.30, oz=z-40.05, hu=ox*.64475+oz*.76439, hv=-ox*.76439+oz*.64475;
      if(hu>-36&&hu<35&&hv>9&&hv<24.5)return true;       // Hovde-Elliott paved breezeway courtyard
    }
    return false;
  }
  const grassSpots=new Map();
  for(const [type,name,width,line] of world.roads){
    if(!['footway','path','pedestrian'].includes(type))continue;
    if(/tunnel/i.test(name||''))continue;
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[ex,ez]=line[i],dx=ex-x,dz=ez-z,length=Math.hypot(dx,dz);
      if(length<.2)continue;
      for(let distance=2;distance<length;distance+=3.4){
        const sign=hash(x+distance,z,44)>.5?1:-1, off=sign*(width*.5+.68);
        const px=x+(dx*distance-dz*off)/length,pz=z+(dz*distance+dx*off)/length;
        if(!world.buildingAt(px,pz)&&!onRoad(px,pz)&&!onPlazaOrHardscape(px,pz)&&!world.isPavedLandcover?.(px,pz))collect(grassSpots,px,pz,140,[px,pz]);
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
  grassMaterial.onBeforeCompile=shader=>{
    shader.uniforms.uTime=windTime;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef USE_INSTANCING
          float gp=instanceMatrix[3][0]*.23+instanceMatrix[3][2]*.17;
        #else
          float gp=0.0;
        #endif
        transformed.x+=sin(uTime*1.9+gp)*transformed.y*.16;
      `);
  };
  const grass=[];
  for(const chunk of grassSpots.values()){
    const mesh=new T.InstancedMesh(blades,grassMaterial,chunk.list.length);
    chunk.list.forEach(([x,z],i)=>{
      pose.position.set(x,world.ground(x,z)+.252,z);
      pose.rotation.set(0,hash(x,z,52)*tau,0);
      pose.scale.setScalar(.62+hash(x,z,125)*.68);
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,tint.set(grassColors[i%grassColors.length]).multiplyScalar(.88));
    });
    scene.add(mesh);
    grass.push({...chunk,mesh});
  }

  let lastX=Infinity,lastZ=Infinity,lastTier=-1,lastSnow=-1;
  return (camera,runtime)=>{
    windTime.value=typeof runtime==='number'?runtime:performance.now()*.001;
    const {x,z}=camera.position,tier=library.tier.value,snowy=world.snowCover.value>.35?1:0;
    if(tier===lastTier&&snowy===lastSnow&&Math.abs(x-lastX)+Math.abs(z-lastZ)<8)return;
    lastX=x;lastZ=z;lastTier=tier;lastSnow=snowy;
    const nearDist=tier===2?80:62;
    const farDist=tier===2?425:tier===1?355:340;
    const hedgeDist=tier===2?130:112;
    const grassDist=tier===2?62:55;
    for(const chunk of cameraChunks){
      const distance=Math.hypot(x-chunk.x,z-chunk.z);
      const detailed=tier>0&&distance<nearDist;
      chunk.near.visible=detailed;
      chunk.bark.visible=detailed;
      chunk.far.visible=!detailed&&distance<farDist;
    }
    for(const chunk of hedges){
      chunk.mesh.visible=tier>0&&Math.hypot(x-chunk.x,z-chunk.z)<hedgeDist;
    }
    for(const chunk of grass){
      const visible=tier>0&&!snowy&&Math.hypot(x-chunk.x,z-chunk.z)<grassDist;
      chunk.mesh.visible=visible;
      if(visible){
        chunk.mesh.count=Math.ceil(chunk.list.length*(tier===2?.68:.35));
      }
    }
  };
}
