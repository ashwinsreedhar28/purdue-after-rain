import * as T from 'three';

const styles={
  brick:{walls:['#94695a','#a67764','#866457'],roof:'#625854',floors:3.55,bay:2.55,type:0},
  limestone:{walls:['#b9ada0','#ad9f8e','#a89a8a'],roof:'#605b54',floors:3.85,bay:2.95,type:1},
  modern:{walls:['#92979b','#9c9691','#a6a8a7'],roof:'#595d60',floors:3.8,bay:2.15,type:2},
  house:{walls:['#a59d90','#a2a7a4','#a79b91'],roof:'#4d5052',floors:2.85,bay:2.5,type:3},
  rise:{walls:['#bbbdbb'],roof:'#53595b',floors:3.68,bay:3.2,type:2},
  service:{walls:['#8d8e89','#96948d','#807f7e'],roof:'#696863',floors:3.45,bay:3.4,type:4},
};

// Academic façades use teaching- and lab-sized bays. The mapped building IDs
// override the campus defaults where Purdue's reference photos show a different rhythm.
const campusStyles={
  historic:{walls:['#896055','#86584a','#946255'],roof:'#624741',floors:4.55,bay:3.35,type:10},
  institutional:{walls:['#925f51','#865a4d','#895d52'],roof:'#575653',floors:4.32,bay:3.15,type:11},
  research:{walls:['#926457','#9b6856','#80665d'],roof:'#555855',floors:4.4,bay:3.96,type:12},
};
const academicStyles={
  74340895:{...campusStyles.historic,walls:['#866458'],roof:'#8c5141',hip:true,roofRise:1.6,bay:3.42},
  117146495:{...campusStyles.institutional,walls:['#784c42'],bay:3.1},
  117147170:{...campusStyles.institutional,walls:['#8b5f4a'],bay:2.75},
  158307860:{...campusStyles.historic,walls:['#8d584c'],roof:'#784338',hip:true,roofRise:1.15,bay:3.57},
  158307862:{...campusStyles.historic,walls:['#93594a'],roof:'#684a40',bay:3.5},
  158307858:{...campusStyles.research,walls:['#947267'],bay:4.45},
  283274991:{...campusStyles.research,walls:['#996d59'],bay:4.58},
  520127811:{...campusStyles.research,walls:['#986052'],bay:4.35},
};

export function facadeStyle(id,name,type,box){
  const width=box[2]-box[0],depth=box[3]-box[1];
  if(id===604071163)return styles.rise;
  if(academicStyles[id])return academicStyles[id];
  if(/^(house|detached|semidetached_house|bungalow|terrace)$/.test(type)||type==='yes'&&Math.max(width,depth)<16)return styles.house;
  if(/garage|shed|warehouse|industrial|parking|service/.test(type+' '+name.toLowerCase()))return styles.service;
  if(/library|memorial|union|ell(i|io)tt|administration/.test(name.toLowerCase()))return styles.limestone;
  if(type==='university'||type==='college'){
    if(/laborator|science|research|biolog|chemistr|pharmac|drug discovery/.test(name.toLowerCase()))return campusStyles.research;
    if(/agricultur|engineering|technology/.test(name.toLowerCase()))return campusStyles.institutional;
    return campusStyles.historic;
  }
  if(/innovation|research|engineering|laborator|center/.test(name.toLowerCase())||id%11<2)return styles.modern;
  return styles.brick;
}

export function facadeAttributes(geometry,style,id,origin,base,wallTop){
  const p=geometry.attributes.position, normal=geometry.attributes.normal;
  const colors=new Float32Array(p.count*3);
  const coordinates=new Float32Array(p.count*3);
  const details=new Float32Array(p.count*4);
  const wall=new T.Color(style.walls[Math.abs(id)%style.walls.length]), roof=new T.Color(style.roof);
  const wallHeight=Math.max(1,wallTop-base);
  const floorHeight=wallHeight/Math.max(1,Math.round(wallHeight/style.floors));
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)-origin[0], z=p.getZ(i)-origin[1];
    const nx=normal.getX(i), ny=normal.getY(i), nz=normal.getZ(i);
    const isWall=Math.abs(ny)<.32;
    (isWall?wall:roof).toArray(colors,i*3);
    coordinates.set([x*nz-z*nx,p.getY(i)-base,wallTop-p.getY(i)],i*3);
    details.set([floorHeight,style.bay,style.type,(Math.abs(id)%1021)/13],i*4);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  geometry.setAttribute('facadeUV',new T.BufferAttribute(coordinates,3));
  geometry.setAttribute('facadeStyle',new T.BufferAttribute(details,4));
  return geometry;
}

// Four-corner footprints can carry a ridge without changing the mapped walls.
export function gable(ring,y,top){
  if(ring.length!==4)return null;
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const edge=ring.map((p,i)=>distance(p,ring[(i+1)%4]));
  if(Math.min(...edge)<2||Math.abs(edge[0]-edge[2])>.8||Math.abs(edge[1]-edge[3])>.8)return null;
  const start=edge[0]>edge[1]?0:1;
  const [a,b,c,d]=Array.from({length:4},(_,i)=>{
    const p=ring[(start+i)%4];return [p[0],y,p[1]];
  });
  const ridge=(u,v)=>[(u[0]+v[0])/2,top,(u[2]+v[2])/2];
  const left=ridge(a,d), right=ridge(b,c);
  const center=[(left[0]+right[0])/2,y-.01,(left[2]+right[2])/2];
  const positions=[];
  function face(a,b,c){
    const ab=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const ac=new T.Vector3().fromArray(c).sub(new T.Vector3().fromArray(a));
    if(ab.cross(ac).dot(new T.Vector3().fromArray(a).sub(new T.Vector3().fromArray(center)))<0)positions.push(...a,...c,...b);
    else positions.push(...a,...b,...c);
  }
  face(a,b,right);face(a,right,left);
  face(d,left,right);face(d,right,c);
  face(a,left,d);face(b,c,right);
  const mesh=new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  mesh.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
  mesh.computeVertexNormals();
  return mesh;
}

export function facadeMaterial(evening,materials,sky){
  const material=new T.MeshLambertMaterial({vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.evening=evening;
    shader.uniforms.facadeSky=sky;
    const detail=materials.bind(shader,['brick','limestone','concrete','slate']);
    const varyings='varying vec3 fUV, fNormal, fWorld, fWorldPos, fWorldNormal; varying vec4 fStyle;';
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      attribute vec3 facadeUV; attribute vec4 facadeStyle;
      ${varyings}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        fUV=facadeUV; fStyle=facadeStyle; fNormal=normal; fWorld=position;
        fWorldPos=(modelMatrix*vec4(position,1.0)).xyz;
        fWorldNormal=normalize(mat3(modelMatrix)*normal);
      `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      ${varyings}
      uniform float evening;
      uniform vec3 facadeSky;
      ${detail}
      float hashTile(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      float rect(vec2 fromCenter,vec2 extents,vec2 edge){
        vec2 hit=1.0-smoothstep(extents-edge,extents+edge,abs(fromCenter)); return hit.x*hit.y;
      }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      float glow=0.0;
      float duskGlow=smoothstep(.18,.72,evening);
      vec3 roomEmission=vec3(.56,.33,.14);
      if(abs(fNormal.y)<.32&&(fStyle.z<8.5||fStyle.z>9.5)){
        float height=fUV.y;
        float kind=fStyle.z;
        float modern=step(1.5,kind)*(1.0-step(2.5,kind));
        float service=step(3.5,kind)*(1.0-step(4.5,kind));
        float siding=step(2.5,kind)*(1.0-step(3.5,kind));
        float dorm=step(4.5,kind)*(1.0-step(6.5,kind));
        float classic=step(4.5,kind)*(1.0-step(5.5,kind));
        float historic=step(6.5,kind)*(1.-step(8.5,kind));
        float oldCampus=1.-step(.4,abs(kind-10.));
        float teaching=1.-step(.4,abs(kind-11.));
        float lab=1.-step(.4,abs(kind-12.));
        float newer=dorm-classic;
        vec2 grid=vec2(fUV.x/fStyle.y, height/fStyle.x);
        vec2 tile=floor(grid);
        vec2 local=fract(grid)-vec2(.5,.54);
        vec2 aa=clamp(fwidth(grid)*.65,vec2(.005),vec2(.105));
        float lobby=(1.0-step(1.0,grid.y))*modern;
        vec2 extents=vec2(mix(.25,.40,modern),mix(.31,.40,lobby))*mix(1.0,.65,service);
        extents=mix(extents,vec2(.22,.33),classic);
        extents=mix(extents,vec2(.31,.32),newer);
        extents=mix(extents,vec2(.19,.34),historic);
        extents=mix(extents,vec2(.28,.36),oldCampus);
        extents=mix(extents,vec2(.36,.38),teaching);
        extents=mix(extents,vec2(.44,.32),lab);
        float facadeHeight=step(.58,height)*step(.48,fUV.z)*step(0.0,fUV.z);
        float frame=rect(local,extents+vec2(.043,.031),aa)*facadeHeight;
        float recess=rect(local,extents,aa)*facadeHeight;
        float sill=rect(local+vec2(0.,extents.y+.036),vec2(extents.x+.062,.026),aa)*facadeHeight*(1.-modern*.82);
        float lintel=rect(local-vec2(0.,extents.y+.032),vec2(extents.x+.054,.024),aa)*facadeHeight*(1.-modern*.85)*(1.-service*.75);
        float hasKeystone=clamp(oldCampus+historic+classic*.7+(1.-modern-service-siding-teaching-lab)*.65,0.,1.);
        float keystone=rect(local-vec2(0.,extents.y+.038),vec2(.035,.036),aa)*facadeHeight*hasKeystone;
        float panes=(1.0-smoothstep(.008+aa.x,.029+aa.x,abs(local.x)));
        panes=max(panes,(1.0-smoothstep(.006+aa.y,.022+aa.y,abs(local.y+.10)))*(1.0-modern));
        float academicPanes=oldCampus+teaching+lab;
        if(academicPanes>.5){
          float bars=1.-smoothstep(.007+aa.x,.021+aa.x,abs(abs(local.x)-mix(.104,.146,lab)));
          float transom=1.-smoothstep(.008+aa.y,.024+aa.y,abs(local.y-.153));
          panes=max(bars,transom*(1.-lab*.72));
        }
        float unit=mix(.086,.34,step(.5,kind)*(1.0-step(2.5,kind)));
        vec2 masonry=vec2(fUV.x/(unit*2.35),height/unit);
        masonry.x+=floor(masonry.y)*.5;
        float mFade=1.0-smoothstep(.23,.6,length(fwidth(masonry)));
        float mortar=(1.0-smoothstep(.035,.12,min(fract(masonry.y),fract(masonry.x))))*mFade;
        float courseTop=smoothstep(.84,.96,fract(masonry.y))*(1.-mortar)*mFade;
        float grain=hashTile(floor(masonry));
        float kiln=hashTile(floor(masonry)*1.73+9.4);
        grain=mix(grain,.5,smoothstep(.22,.65,length(fwidth(masonry))));
        float isBrick=(1.-modern)*(1.-service)*(1.-siding)*(1.-historic)*step(.4,abs(kind-1.));
        float finish=1.;
        float relief=1.;
        if(materialTier>.5){
          if(modern>.5||service>.5){
            vec2 tuv=fUV.xy/3.;
            finish=surfaceDetail(concreteTile,tuv);
            float rf=1.-smoothstep(.16,.56,length(fwidth(tuv)));
            if(rf>.01){
              float hU=surfaceDetail(concreteTile,tuv+vec2(.012,0.));
              float hV=surfaceDetail(concreteTile,tuv+vec2(0.,.012));
              relief=clamp(1.+((finish-hV)*.32+(finish-hU)*.18)*rf,.88,1.12);
            }
          }else if(abs(kind-1.)<.4||historic>.5){
            vec2 tuv=fUV.xy/4.;
            finish=surfaceDetail(limestoneTile,tuv);
            float rf=1.-smoothstep(.16,.56,length(fwidth(tuv)));
            if(rf>.01){
              float hU=surfaceDetail(limestoneTile,tuv+vec2(.011,0.));
              float hV=surfaceDetail(limestoneTile,tuv+vec2(0.,.011));
              relief=clamp(1.+((finish-hV)*.36+(finish-hU)*.20)*rf,.86,1.15);
            }
          }else{
            vec2 tuv=fUV.xy/1.9;
            finish=surfaceDetail(brickTile,tuv);
            float rf=1.-smoothstep(.16,.56,length(fwidth(tuv)));
            if(rf>.01){
              float hU=surfaceDetail(brickTile,tuv+vec2(.012,0.));
              float hV=surfaceDetail(brickTile,tuv+vec2(0.,.012));
              relief=clamp(1.+((finish-hV)*.40+(finish-hU)*.22)*rf,.85,1.16);
            }
          }
        }
        vec3 wallColor=diffuseColor.rgb*(.89+grain*.22)*mix(1.,finish,.78)*relief;
        // Kiln-fired Purdue brick variation (terracotta, toasted umber, rare darker clinker bricks)
        vec3 brickTone=mix(vec3(.92,.88,.84),vec3(1.07,.97,.92),kiln)*(1.-step(.91,kiln)*.16*mFade);
        wallColor*=mix(vec3(1.),brickTone,isBrick*mFade*.75);
        // Recessed pale-tan mortar joints on brick vs shaded stone joints + micro course catchlight
        vec3 mortarTone=mix(wallColor*.66,mix(wallColor*.74,vec3(.49,.45,.40),.38),isBrick);
        wallColor=mix(wallColor,mortarTone,mortar*(1.0-modern)*(.32+siding*.08));
        wallColor*=1.+courseTop*(1.-modern)*.045;
        // Grounded granite/limestone foundation plinth + crisp water-table cap
        float plinth=(1.0-smoothstep(.48,.66,height))*step(0.,fUV.z);
        float plinthCap=(1.0-smoothstep(.02,.07,abs(height-.60)))*step(0.,fUV.z);
        wallColor=mix(wallColor,vec3(.26,.245,.222),plinth*.54);
        wallColor=mix(wallColor,vec3(.44,.405,.355),plinthCap*.52*(1.-modern*.6));
        // Subtle architectural AO, rain staining beneath window sills & roof parapets, and lower dampness.
        float sillDrip=rect(local+vec2(0.,extents.y+.11),vec2(extents.x+.02,.07),aa+vec2(.03,.05))*facadeHeight*(1.-recess);
        float parapetStain=(1.0-smoothstep(.15,.98,max(0.0,fUV.z)))*(.5+.5*sin(fUV.x*1.85+fStyle.w*4.2));
        float baseAO=mix(.81,1.0,smoothstep(0.0,1.25,height));
        float dampBase=1.0-smoothstep(0.0,.90,height);
        float corniceAO=mix(.85,1.0,smoothstep(0.0,.78,max(0.0,fUV.z)));
        wallColor*=baseAO*corniceAO*mix(1.0,.87,dampBase*step(0.0,fUV.z))*(1.-sillDrip*.085)*(1.-parapetStain*.065);
        float cap=1.0-smoothstep(.12,.36,abs(fUV.z));
        wallColor=mix(wallColor,wallColor*.58,cap);
        vec3 trim=mix(vec3(.38,.34,.28),vec3(.24,.25,.27),modern);
        vec3 limestoneTrim=vec3(.52,.475,.405);
        float pier=1.0-smoothstep(.22,.30,abs(local.x));
        float spandrel=(1.0-recess)*pier*facadeHeight*classic;
        wallColor=mix(wallColor,vec3(.31,.30,.28),spandrel*.72);
        float cornice=1.0-smoothstep(.06,.15,abs(fUV.z-.47));
        wallColor=mix(wallColor,vec3(.44,.39,.32),cornice*historic*.78);
        trim=mix(trim,limestoneTrim,historic*.82);
        if(academicPanes>.5){
          vec3 stone=vec3(.52,.47,.395);
          float sillLine=(1.-smoothstep(.035,.065,abs(fract(grid.y)-.17)))*step(1.5,height);
          float topBand=(1.-smoothstep(.08,.14,abs(fUV.z-.58)))*oldCampus;
          float stacked=(1.-smoothstep(.38,.47,abs(local.x)))*facadeHeight;
          float pilaster=(1.-smoothstep(.022,.052,abs(abs(local.x)-.425)))*facadeHeight;
          wallColor=mix(wallColor,stone,clamp(topBand*.86+sillLine*(.52*oldCampus+.22*lab)+stacked*teaching*.82+pilaster*oldCampus*.16,0.,1.));
          trim=mix(trim,stone,.64*teaching+.28*oldCampus+.18*lab);
        }
        float variation=hashTile(tile+fStyle.w);
        vec3 viewDir=normalize(cameraPosition-fWorldPos);
        vec3 wn=normalize(fWorldNormal);
        float fresnel=pow(1.0-max(dot(viewDir,wn),0.0),3.0);
        vec3 reflDir=reflect(-viewDir,wn);
        float skyGrad=smoothstep(-.22,.65,reflDir.y);
        float reflection=smoothstep(-.28,.30,local.y+local.x*.22);
        float diagGlare=smoothstep(.42,.94,sin(local.x*4.4+local.y*3.8+variation*6.28))*.16;
        vec3 skySheen=mix(vec3(.18,.25,.32),facadeSky*1.18,clamp(.42+skyGrad*.42,0.,1.))*mix(1.,.42,duskGlow);
        vec3 glass=mix(vec3(.024,.035,.048),skySheen,clamp(reflection*.54+fresnel*.58+diagGlare,0.0,.88));
        glass*=mix(.72,1.20,variation);
        float blindHeight=mix(-.13,.24,hashTile(tile+7.));
        float blinds=smoothstep(blindHeight,blindHeight+.024,local.y)*step(.66,variation)*(1.-lab*.74-teaching*.45);
        float slats=.86+.14*smoothstep(.25,.65,fract(local.y*29.));
        slats=mix(slats,1.,smoothstep(.12,.28,aa.y*29.));
        glass=mix(glass,vec3(.17,.165,.15)*slats*mix(1.,.55,duskGlow),blinds*.64);
        vec2 boundary=extents-abs(local);
        float upper=step(.0,local.y)*(1.-smoothstep(.024,.078,boundary.y));
        float jamb=step(local.x,.0)*(1.-smoothstep(.014,.064,boundary.x));
        float rJamb=step(.0,local.x)*(1.-smoothstep(.008,.034,boundary.x));
        glass*=1.-.62*max(upper,max(jamb,rJamb*.55));
        float roomSeed=hashTile(tile*1.37+fStyle.w*2.13);
        float roomBright=mix(.58,1.20,hashTile(tile*.79+fStyle.w+5.1));
        float occupied=step(.66,variation)*(1.-.44*blinds);
        float roomGrad=mix(.64,1.18,smoothstep(-extents.y,extents.y,local.y));
        vec3 warmTone=roomSeed<.36?vec3(.68,.40,.16):roomSeed<.72?vec3(.80,.61,.32):vec3(.64,.34,.14);
        float allowCool=step(.5,academicPanes+modern+dorm)*step(.83,roomSeed);
        roomEmission=mix(warmTone,vec3(.34,.50,.68),allowCool)*roomGrad*roomBright;
        glow=recess*(1.0-panes)*occupied;
        glass=mix(glass,roomEmission*.52,glow*duskGlow*.58);
        diffuseColor.rgb=mix(wallColor,trim,frame*.85);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(trim,limestoneTrim,.62),clamp(max(sill,max(lintel,keystone)),0.,1.)*.90);
        diffuseColor.rgb=mix(diffuseColor.rgb,glass,recess*(1.0-panes*.76));
      }else{
        vec2 roofST=abs(fStyle.z-9.)<.4&&abs(fNormal.y)<.32?vec2(fUV.x,fWorld.y):fWorld.xz;
        float seamCoord=fract(roofST.x*.56+roofST.y*.32);
        float seamLo=1.0-smoothstep(.02,.075,seamCoord);
        float seamHi=smoothstep(.075,.14,seamCoord)*(1.-smoothstep(.14,.21,seamCoord));
        float materialDetail=hashTile(floor(roofST*.65));
        float finish=1.;
        float roofRelief=1.;
        if(materialTier>.5){
          vec2 ruv=roofST/5.;
          finish=surfaceDetail(slateTile,ruv);
          float rf=1.-smoothstep(.16,.56,length(fwidth(ruv)));
          if(rf>.01){
            float hU=surfaceDetail(slateTile,ruv+vec2(.012,0.));
            float hV=surfaceDetail(slateTile,ruv+vec2(0.,.012));
            roofRelief=clamp(1.+((finish-hV)*.34+(finish-hU)*.20)*rf,.88,1.14);
          }
        }
        float roofEdgeAO=mix(.88,1.,smoothstep(0.,.55,abs(fUV.z)));
        diffuseColor.rgb*=(.88+materialDetail*.14-seamLo*.08+seamHi*.045)*mix(1.,finish,.58)*roofRelief*roofEdgeAO;
      }`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=roomEmission*glow*duskGlow*(1.05+evening*.22);`);
  };
  return material;
}

export function landmarkMaterial(evening=null){
  const eveningUniform=evening||{value:.5};
  const material=new T.MeshLambertMaterial({vertexColors:true});
  material.userData.evening=eveningUniform;
  material.onBeforeCompile=shader=>{
    shader.uniforms.landmarkEvening=eveningUniform;
    const varyings='varying vec3 masonryPosition, masonryNormal, masonryWorld, masonryWorldNormal;';
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\n'+varyings)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        masonryPosition=position; masonryNormal=normal;
        masonryWorld=(modelMatrix*vec4(position,1.0)).xyz;
        masonryWorldNormal=normalize(mat3(modelMatrix)*normal);
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform float landmarkEvening;\n'+varyings)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 baseCol=diffuseColor.rgb;
        vec3 color=baseCol;
        vec3 wn=normalize(masonryWorldNormal);
        float duskGlow=smoothstep(.18,.72,landmarkEvening);
        float vertical=step(abs(masonryNormal.y),.35);
        float warmGlass=vertical*step(.22,color.g)*smoothstep(.14,.21,color.g-color.b)*smoothstep(.11,.19,color.r-color.g)*(1.0-smoothstep(2.1,2.5,color.r/max(color.g,.01)));
        float neonGlow=vertical*(step(.25,color.b)*step(.18,color.r)*step(color.g*1.6,color.b)+step(.42,color.g)*step(color.r*1.45,color.g));
        float coolGlass=vertical*step(.06,color.b)*step(color.r*1.16,color.b)*step(color.r*1.08,color.g)*(1.0-neonGlow);
        float warm=step(.022,color.r-color.b)*smoothstep(.07,.19,color.r)*(1.0-warmGlass)*(1.0-neonGlow);
        if(abs(masonryNormal.y)<.32&&warm>0.0){
          float brick=step(.08,color.r-color.b)*(1.0-smoothstep(.43,.58,color.r));
          float along=dot(masonryPosition.xz,vec2(masonryNormal.z,-masonryNormal.x));
          vec2 tile=vec2(along,masonryPosition.y)/mix(vec2(.63,.32),vec2(.213,.082),brick);
          tile.x+=floor(tile.y)*.5;
          float line=1.0-smoothstep(.032,.115,min(fract(tile.y),fract(tile.x)));
          float detail=1.0-smoothstep(.23,.64,length(fwidth(tile)));
          float variation=fract(52.9829189*fract(dot(floor(tile),vec2(.06711056,.00583715))));
          float kiln=fract(52.9829189*fract(dot(floor(tile)*1.67+4.1,vec2(.06711056,.00583715))));
          float topEdge=smoothstep(.84,.96,fract(tile.y))*(1.-line);
          float botEdge=1.-smoothstep(.02,.15,fract(tile.y));
          float relief=1.+warm*detail*((variation-.5)*.16-line*.26+topEdge*.07-botEdge*.065);
          vec3 kilnTint=mix(vec3(.94,.90,.86),vec3(1.06,.98,.93),kiln)*(1.-step(.92,kiln)*.14);
          diffuseColor.rgb*=relief*mix(vec3(1.),kilnTint,brick*warm*detail*.68);
        }
        if(warmGlass>.01){
          vec3 vDir=normalize(cameraPosition-masonryWorld);
          float fr=pow(1.0-max(dot(vDir,wn),0.0),3.0);
          vec3 reflDir=reflect(-vDir,wn);
          float skyGrad=smoothstep(-.22,.65,reflDir.y);
          float diagSheen=smoothstep(.34,.92,sin((masonryWorld.x+masonryWorld.z)*.66+masonryWorld.y*.98)*.5+.5)*.15;
          float depthBand=.82+.18*sin(masonryWorld.y*3.0+masonryWorld.x*.4);
          vec3 skyCol=mix(vec3(.24,.31,.38),vec3(.50,.61,.72),skyGrad)*mix(1.0,.38,duskGlow);
          vec3 dayGlass=mix(vec3(.046,.060,.074)*depthBand,skyCol,clamp(.18+fr*.62+diagSheen,0.0,.86))+baseCol*.05;
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(dayGlass,baseCol*.90,duskGlow*.84),warmGlass);
        }else if(coolGlass>.5){
          vec3 vDir=normalize(cameraPosition-masonryWorld);
          float fr=pow(1.0-max(dot(vDir,wn),0.0),3.0);
          vec3 reflDir=reflect(-vDir,wn);
          float skyGrad=smoothstep(-.22,.68,reflDir.y);
          float diagSheen=smoothstep(.36,.92,sin((masonryWorld.x-masonryWorld.z)*.58+masonryWorld.y*.92)*.5+.5)*.16;
          vec3 skyRefl=mix(vec3(.24,.32,.39),vec3(.52,.64,.76),skyGrad)*mix(1.0,.42,duskGlow);
          vec3 darkGlass=baseCol*.44;
          diffuseColor.rgb=mix(darkGlass,skyRefl,clamp(.22+fr*.66+diagSheen,0.0,.88));
        }
        if(warmGlass<.5&&coolGlass<.5&&neonGlow<.5){
          float dampBase=step(masonryPosition.y,100.)*(1.-smoothstep(-.15,1.10,masonryPosition.y))*vertical;
          diffuseColor.rgb*=mix(1.,.88,dampBase)*mix(.91,1.04,wn.y*.5+.5);
        }
      `)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if(warmGlass>.01){
          float paneWave=.84+.16*sin(masonryWorld.x*.9+masonryWorld.z*.7)*cos(masonryWorld.y*1.2);
          totalEmissiveRadiance+=mix(baseCol,vec3(1.0,.72,.34),.38)*warmGlass*paneWave*duskGlow*(1.02+landmarkEvening*.36);
        }
        if(neonGlow>.01){
          totalEmissiveRadiance+=baseCol*neonGlow*(.32+duskGlow*1.55);
        }
      `);
  };
  return material;
}
