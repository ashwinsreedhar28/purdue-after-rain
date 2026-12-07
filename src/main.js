import { createTacoTruck } from './taco-truck.js';
import { ampmDoorPoint, buildAmpmInterior } from './landmarks/ampm-interior.js';
import { campusFires } from './bonfires.js';
import { paintEditor, sprayPaint } from './spray-paint.js';
import { buildPhiInterior } from './landmarks/phi-interior.js';
import { buildWalcInteriorTest } from './landmarks/walc-interior-test.js';
import { buildPhiGrounds } from './landmarks/phi-grounds.js';
import { crouchFlag, punchFlag, waveFlag, emoteDuration } from './emotes.js';
import { majors, majorById, undeclared } from './majors.js';
import { campusSquirrels, squirrelCount } from './squirrels.js';
import { deliveryRobots } from './delivery-robots.js';
import { roomChat } from './chat.js';
import { buildRiseSigns } from './landmarks/rise-sign.js';
import { buildEdge } from './landmarks/edge.js';
import { buildVerve } from './landmarks/verve.js';
import { buildWalc } from './landmarks/walc.js';
import * as T from 'three';
import { buildWorld, unpack } from './world.js';
import { bindCharacterLighting } from './character-lighting.js';
import { materialLibrary } from './materials.js';
import { vegetation } from './vegetation.js';
import { buildProps } from './campus-props.js';
import { scooterModel, streetLife } from './street-life.js';
import { buildTraffic } from './traffic.js';
import { atmosphere } from './atmosphere.js';
import { campusHour, campusWeather } from './climate.js';
import { precipitation } from './precipitation.js';
import { snowballContact, snowballs } from './snowballs.js';
import { onlineCampus } from './online.js';
import { peteEncounter, peteSound } from './pete.js';
import { jacketColors, students, campusBuses } from './people.js';
import { createCharacterCustomizer, customPerson, legacyCoatIndex, loadProfile, saveProfile } from './character-customizer.js';
import { campusMap, corridorShops } from './map.js';
import { distanceLabel, navigation } from './navigation.js';
import { buildStorefronts, storefrontIdentity } from './storefronts.js';
import { buildMall, isUnderBellTower } from './landmarks/mall.js';
import { buildUnionTerraces } from './landmarks/union-terraces.js';
import { buildUnionGateway, unionGatewayLandmarks } from './landmarks/union-gateway.js';
import { buildPmuEastPorteCochere } from './landmarks/pmu-east-portecochere.js';
import { buildHicksPit } from './landmarks/hicks-pit.js';
import { buildWlPublicLibrary } from './landmarks/wl-public-library.js';
import { buildKrachLawn } from './landmarks/krach-lawn.js';
import { buildStewartPmuHill } from './landmarks/stewart-pmu-hill.js';
import { buildStewartPmuCourtyard } from './landmarks/stewart-pmu-courtyard.js';
import { buildPmuEntrance } from './landmarks/pmu-entrance.js';
import { buildCentennialMall } from './landmarks/centennial-mall.js';
import { buildPotterPlaza } from './landmarks/potter-plaza.js';
import { buildGrissomPotterPlaza, gatewayLandmark } from './landmarks/grissom-potter-plaza.js';
import { buildFences } from './fences.js';
import { buildCampusRealProps } from './landmarks/campus-real-props.js';
import { buildChaunceyPodiums, chaunceyPodiumArrivals } from './landmarks/chauncey-podiums.js';
import { buildHiVine, hiVineLandmark } from './landmarks/hivine.js';
import { buildChaunceyBalconies } from './landmarks/chauncey-balconies.js';
import { buildCornerEntrances } from './landmarks/corner-entrances.js';
import { buildChaunceyPatios } from './landmarks/chauncey-patios.js';
import { buildGumballAlley } from './landmarks/gumball-alley.js';
import { buildGolfCourse, golfCourseLandmarks } from './landmarks/golf-course.js';
import { buildAcademic } from './landmarks/academic.js';
import { buildSaintToms } from './landmarks/saint-toms.js';
import { buildUniversityChurch, universityChurchLandmark } from './landmarks/university-church.js';
import { buildNwChapters, nwChapterLandmarks } from './landmarks/nw-chapters.js';
import { buildChemistry } from './landmarks/chemistry.js';
import { buildChaneyHale } from './landmarks/chaney-hale.js';
import { buildMonuments, monuments, monumentLandmarks } from './landmarks/monuments.js';
import { createLionFountainInteract } from './lion-fountain-interact.js';
import { buildChapters } from './landmarks/chapters.js';
import { buildGreekCoop, greekCoopLandmarks } from './landmarks/greek-coop.js';
import { buildMcDonalds, mcdonaldBranches } from './landmarks/dining.js';
import { neighborhoodScenes,parkCenter,ampmOfficerPoint,ampmOfferDistance,distanceToAmpmGuest } from './neighborhood.js';
import { fiveBrotherNames, fraternityGreeters } from './fraternity-greeters.js';
import { landmarkMaterialLibrary } from './landmark-builder.js';
import { buildHicks } from './landmarks/hicks.js';
import { buildStewart } from './landmarks/stewart.js';
import { buildCorec } from './landmarks/corec.js';
import { buildCampus } from './landmarks/campus.js';
import { addStateFootprints, buildState } from './landmarks/state.js';
import { addWoodStreetFootprints, buildWoodStreet, woodStreetLandmark } from './landmarks/wood-street.js';
import { buildWoodStreetFootball, woodStreetFootballLandmark } from './landmarks/wood-street-football.js';
import { buildSkybridges } from './landmarks/skybridges.js';
import { buildMseeEmbankments } from './landmarks/msee-embankments.js';
import { buildMath, mathLandmark } from './landmarks/math.js';
import { buildHaas, haasLandmark } from './landmarks/haas.js';
import { clappingCircleLandmark } from './landmarks/earthworks.js';
import { buildSinningerPond, sinningerPondLandmark } from './landmarks/sinninger-pond.js';
import { buildSlayterHill, slayterHillLandmark } from './landmarks/slayter-hill.js';
import { buildCentralCore, centralCoreLandmarks } from './landmarks/central-core.js';
import { buildEngineeringIcons, engineeringIconLandmarks } from './landmarks/engineering-icons.js';
import { buildNorthwesternStadium, northwesternStadiumLandmarks } from './landmarks/northwestern-stadium.js';
import { buildCampusLifeIcons, campusLifeLandmarks } from './landmarks/campus-life-icons.js';
import { buildAthletics, athleticsLandmarks } from './landmarks/athletics.js';
import { buildSportsFields, sportsFieldLandmarks } from './landmarks/sports-fields.js';
import { imCourts, imCourtNearby } from './im-rules.js';
import { imCourtUi } from './im-courts.js';
import { buildRiverfront, riverfrontLandmarks } from './landmarks/riverfront.js';
import { buildWabashRiver } from './landmarks/wabash-river.js';
import { buildWabashLanding, wabashLandingLandmarks } from './landmarks/wabash-landing.js';
import { buildLafayette, lafayetteLandmarks } from './landmarks/lafayette.js';
import { buildStateStreetTowers } from './landmarks/state-street-towers.js';
import { buildRiverMarket, riverMarketLandmarks } from './landmarks/river-market.js';
import { buildDiningCourts, diningCourtLandmarks } from './landmarks/dining-courts.js';
import { buildResidenceHalls, residenceHallLandmarks } from './landmarks/residence-halls.js';
import { buildLillyHall, lillyHallLandmarks } from './landmarks/lilly-hall.js';
import { buildMeExterior } from './landmarks/me-exterior.js';
import { buildHonorsThirdWest, honorsThirdWestLandmarks } from './landmarks/honors-third-west.js';
import { buildFireStationAndAquatic, fireStationAquaticLandmarks } from './landmarks/fire-station-aquatic.js';
import { buildChaunceyNorthwestern } from './landmarks/chauncey-northwestern.js';
import { buildNorthChauncey } from './landmarks/north-chauncey.js';
import { buildStateStreetCommons } from './landmarks/state-street-commons.js';
import { buildBechtel } from './landmarks/bechtel.js';
import { buildWileyTarkAndNorthStadium } from './landmarks/wiley-tark-stadium.js';
import { buildWinifredParker, winifredParkerLandmarks } from './landmarks/winifred-parker.js';
import { buildWangHall, wangHallLandmarks } from './landmarks/wang-hall.js';
import { buildDiscoveryPark, discoveryParkLandmarks } from './landmarks/discovery-park.js';
import { addEverFootprint, buildEver, everLandmark } from './landmarks/ever.js';
import { buildParkingLots } from './parking-lots.js';
import { buildAircraft } from './aircraft.js';
import { buildFlyableAircraft } from './flyable-aircraft.js';
import { buildParachute } from './parachute.js';
import { AIRPORT_BOUNDS, airportLandmarks, buildAirport, isInAirportZone } from './landmarks/airport.js';
import { buildAirportBuildings } from './landmarks/airport-buildings.js';
import { buildBoilermakerSpecial } from './boilermaker-special.js';
import { buildFireDepartment } from './fire-department.js';
import { buildWorldsLargestDrum } from './worlds-largest-drum.js';
import { buildMorphDudes } from './morph-dudes.js';
import { buildRoadMarkings } from './road-markings.js';
import { createCampusMusic } from './campus-music.js';
import { createFountainRun } from './fountain-run.js';
import { createPondInteract } from './pond-interact.js';
import { isTouchDevice, yieldFrame, compactMobileScene, compactStaticGeometries, createLazyRegistry, measureSceneMemory } from './mobile-profile.js';
import { createLiveWeather } from './live-weather.js';
import { createPhotoMode } from './photo-mode.js';
import { createCampusPassport } from './campus-passport.js';

const $=selector=>document.querySelector(selector);
const canvas=$('#scene'), play=$('#play'), playOnline=$('#play-online'), progress=$('progress'), status=$('#loading span');
const touch=isTouchDevice;
const landmarks=[
  ['Purdue Bell Tower','Purdue Bell Tower',-22.7,146],
  ['Phi Delta Theta','Phi Delta Theta',108.8,530,[108.8,502,.12]],
  ['Engineering Fountain','Engineering Fountain',.8,-4.7],
  ['Purdue Memorial Union','Purdue Student Union',220.2,412],
  ['Harry’s Chocolate Shop',"Harry's Chocolate Shop",401,529.5,[395,504,.05]],
  ['Von’s Shops',"Von's Shops",425,531,[425,512.0,.08],'315 W. State St.'],
  ['Mackey Arena','Mackey Arena',-196.9,-522.1],
  ...airportLandmarks,
  ['Shreve Hall','Shreve Hall',-947.8,204.5],
  ['Target','Target',479.3,499.2],
  ['Neon Cactus','Neon Cactus',1129,584.7],
  ['WALC','Wilmeth Active Learning Center (WALC)',48,130,[20.75,135,.12],null,null,[31,135]],
  ['Earhart Hall','Earhart Hall',-947.4,304.5,[-939,351,-.04]],
  ['Cary Quadrangle','Cary Quadrangle South (CQS)',-344,-363.5,[-349,-316,.10]],
  ['Windsor Halls','Windsor Halls',-607.2,220.5],
  ['South Hall','South Hall',-1091,291.8,[-1006,322,.14]],
  ['Waldron Street','Waldron Street',-350,77,[-350,87]],
  ['Tower Acres','Tower Acres',-1022,-570,[-1028,-535,.05]],
  ['VERVE West Lafayette','Verve',557,716,[535,731,.23],'150 S. Chauncey Ave.',[540,723]],
  ['Campus Edge on Pierce','Campus Edge',401,625,[389,581,.46],'134 Pierce St.',[397,646]],
  ['RISE on Chauncey','Rise on Chauncey',580,639,[541,634,.45],'100 S. Chauncey Ave.',[570,642]],
  ['Hicks Undergraduate Library','Hicks Undergraduate Library (HIKS)',96.8,450.2,[72,450.2,.01],null,null,[84,450.2]],
  ['West Lafayette Public Library','West Lafayette Public Library',529.3,381.4,[499.0,411.5,.06],'208 W. Columbia St.',null,[535.5,406.8]],
  ['Stewart Center','Stewart Center (STEW)',94.4,388.7,[10.1,395.6,.11],null,null,[28.5,396]],
  ['CoRec','France A. Córdova Recreational Sports Center',-735.9,15,[-642,15,.17],'355 N. Martin Jischke Drive',[-675.2,.4],[-686,19.62]],
  ['Neil Armstrong Statue','Neil Armstrong Statue',monuments.armstrong.x,monuments.armstrong.z,[-182.8,-272.2,.14]],
  ['John Purdue Statue','John Purdue Statue',monuments.john.x,monuments.john.z,[-67.9,384.9,-.11]],
  ['John Purdue Gravesite','John Purdue Gravesite',monuments.grave.x,monuments.grave.z,[-76.8,374.7,-.15]],
  ['Tommy Johnston Neighborhood Park','Tommy Johnston Park',parkCenter.x,parkCenter.z,[500,743,.02],'W Wood St. and S Chauncey Ave.'],
  ['Delta Tau Delta','Delta Tau Delta',330.55,51.25,[322.8,92.8,.05],'400 Northwestern Ave.',null,[332.8,71.25]],
  ['Kappa Sigma','Kappa Sigma',382.45,274.7,[384,306,.02],'308 North St.',null,[380.7,284.65]],
  ['Wetherill Laboratory of Chemistry','R. B. Wetherill Laboratory of Chemistry (WTHR)',59,236,[70,287,-.04],null,[59.1,272.4],[58.8,264]],
  ['Brown Laboratory of Chemistry','Brown Laboratory of Chemistry (BRWN)',159.7,224.3,[163,271,-.04],null,[162,245.1],[161.8,240]],
  ['Chaney-Hale Hall of Science','Chaney-Hale Hall of Science (CHAS)',-148.3,11.3,[-106,-12,.12],null,[-113,-9],[-120,-2]],
  ['Forney Hall of Chemical Engineering','Forney Hall of Chemical Engineering (FRNY)',-17.65,-101.6,[-64.1,-68.2,.12],null,[-42,-83],[-40,-84.9]],
  ['Grissom Hall','Grissom Hall',244.3,238.95,[283,235,.14],null,[267,240.3],[266,240.3]],
  gatewayLandmark,
  ['Physics Building','Physics Building (PHYS)',22.5,-165.1,[85,-183,.10],null,[64,-170],[61,-167]],
  ['Mechanical Engineering Building','Mechanical Engineering (ME)',83,51.4,[-3,61,.11],null,[22,47],[24.3,49.4]],
  ['Brown Family Hall of Electrical Engineering','Max W & Maileen Brown Family Hall of Electrical Engineering (BHEE)',151.7,8.1,[209,63,.1],null,[191,40],[189.3,38.2]],
  ['St. Thomas Aquinas Catholic Center','St. Thomas Aquinas',31,534.2,[23.5,493.8,.025],'535 Mitch Daniels Boulevard',[19,510.1],[25,517]],
  ['Purdue Memorial Union Terraces','Purdue Memorial Union Terraces',226.0,452.0,[214,470,.01],null,[211,460],[207,451]],
  ['Phi Delta Theta Basketball Court','Phi Delta Theta Basketball Court',59.7,557.8,[61,545,.035],null,[61,548],[59.7,561]],
  ['Martin C. Jischke Hall of Biomedical Engineering','Martin C. Jischke Hall of Biomedical Engineering',-613.1,715.4],
  ['Lawson Hall','Lawson Hall (LWSN)',-266.4,104.1,null,null,[-240,108]],
  ['Knoy Hall','Knoy Hall (KNOY)',230.5,77.9,null,null,[220,106]],
  ['Krannert','Krannert School of Management',248,544.6,null,null,[248,507]],
  ['Lyles-Porter Hall','Lyles-Porter Hall (LYLE)',-255.8,841.4],
  ['Zeta Tau Alpha','Zeta Tau Alpha',-312.8,325.6,null,null,[-348,325]],
  ['Pi Kappa Phi','Pi Kappa Phi',318.7,210.1,null,'330 North Grant Street',[298,208]],
  ['Historic Alpha Tau Omega House','Alpha Tau Omega Fraternity - Gamma Omicron',-488.6,-108.35,[-456.7,-99.9,.03],'314 Russell St.',null,[-476.2,-97.4]],
  woodStreetLandmark,
  woodStreetFootballLandmark,
  mathLandmark,
  haasLandmark,
  clappingCircleLandmark,
  sinningerPondLandmark,
  slayterHillLandmark,
  ...centralCoreLandmarks,
  ...engineeringIconLandmarks,
  ...northwesternStadiumLandmarks,
  ...campusLifeLandmarks,
  ...monumentLandmarks,
  ...athleticsLandmarks,
  ...sportsFieldLandmarks,
  ...Object.values(imCourts).map(court=>[court.name,court.name,court.x,court.z,court.arrival,null,null,[court.x,court.z]]),
  ...greekCoopLandmarks,
  ...riverfrontLandmarks,
  ...wabashLandingLandmarks,
  ...lafayetteLandmarks,
  ...riverMarketLandmarks,
  ...diningCourtLandmarks,
  ...residenceHallLandmarks,
  ...lillyHallLandmarks,
  honorsThirdWestLandmarks[2],
  ...fireStationAquaticLandmarks,
  ...winifredParkerLandmarks,
  ...wangHallLandmarks,
  ...discoveryParkLandmarks,
  ...unionGatewayLandmarks,
  ...golfCourseLandmarks,
  everLandmark,
  hiVineLandmark,
  universityChurchLandmark,
  ...nwChapterLandmarks,
];
const timeout=setTimeout(()=>status.textContent='Still preparing the campus…',12000);

async function boot(){
  if(!canvas.getContext('webgl2'))throw Error('This browser needs WebGL 2 to render the campus.');
  const renderer=new T.WebGLRenderer({canvas,antialias:!touch,powerPreference:touch?'low-power':'default'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  renderer.setClearColor('#6f7b88');
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(57,1,.18,2600);
  status.textContent='Loading streets and elevation…';progress.value=22;
  const [data,terrain,landcover]=await Promise.all([unpack('world.json','json'),unpack('terrain.bin','arrayBuffer'),unpack('landcover.bin','arrayBuffer').catch(()=>null)]);
  status.textContent='Building campus…';progress.value=73;
  await new Promise(requestAnimationFrame);
  addStateFootprints(data);
  addWoodStreetFootprints(data);
  addEverFootprint(data);
  const materials=materialLibrary(renderer);
  if(touch)materials.quality('Low');
  const world=buildWorld(scene,data,terrain,materials,landcover);
  bindCharacterLighting(world);
  const updateRoadMarkings=buildRoadMarkings(scene,world);
  const updateVegetation=vegetation(scene,world,materials);
  const updateProps=buildProps(scene,world);
  if(touch){
    compactMobileScene(scene);
    progress.value=78;status.textContent='Building campus landmarks…';
    await yieldFrame();
  }
  const poi=landmarks.map(([name,osm,x,z,arrival,address,approach,lookAt])=>({...world.places.find(p=>p.name===osm),name,x,z,arrival,address,approach,lookAt,osmName:osm}));
  const finishMaterial=landmarkMaterialLibrary(materials,world.evening);
  const lazy=createLazyRegistry(scene,{defer:true,radiusScale:touch?1:1.75});
  // Core Engineering Mall / Central Campus landmarks build eagerly everywhere
  const updateMall=buildMall(scene,finishMaterial,world);buildCampus(scene,world);buildWalc(scene,world);
  buildAcademic(scene,world,finishMaterial);buildChemistry(scene,world,finishMaterial);
  buildChaneyHale(scene,world,finishMaterial);
  const updateMonuments=buildMonuments(scene,world,finishMaterial);
  buildSkybridges(scene,world,finishMaterial);buildMseeEmbankments(scene,world,finishMaterial);buildMath(scene,world,finishMaterial);buildHaas(scene,world,finishMaterial);
  buildCentralCore(scene,world,finishMaterial);buildEngineeringIcons(scene,world,finishMaterial);buildCampusLifeIcons(scene,world,finishMaterial);
  const meExterior=buildMeExterior(scene,world,finishMaterial);
  const parkingLots=buildParkingLots(scene,world);
  const campusRealProps=buildCampusRealProps(scene,world);
  const updateFences=buildFences(scene,world);
  if(touch){
    compactMobileScene(scene);
    progress.value=84;status.textContent='Preparing campus districts…';
    await yieldFrame();
  }
  // Distant landmark packs build lazily by proximity (multi-point anchors ensure every building loads on phone & desktop)
  const lazyState=lazy.register({name:'state',points:[[480,520],[1130,570]],radius:360,build:s=>buildState(s,world)});
  const lazyHicks=lazy.register({name:'hicks',x:97,z:450,radius:310,build:s=>buildHicks(s,world,finishMaterial)});
  const lazyStewart=lazy.register({name:'stewart',x:94,z:389,radius:310,build:s=>buildStewart(s,world,finishMaterial)});
  const lazyCorec=lazy.register({name:'corec',x:-736,z:15,radius:420,build:s=>buildCorec(s,world)});
  const lazyChapters=lazy.register({name:'chapters',points:[[-340,-140],[355,165]],radius:300,build:s=>buildChapters(s,world,finishMaterial)});
  const lazyGreekCoop=lazy.register({name:'greekCoop',points:[[-960,-560],[-360,-140],[-385,350],[-44,-388],[440,180],[600,740],[850,420],[1005,52]],radius:340,build:s=>buildGreekCoop(s,world,finishMaterial)});
  const lazyGolfCourse=lazy.register({name:'golfCourse',points:[[-650,-1100],[-1150,-1050]],radius:560,build:s=>buildGolfCourse(s,world,finishMaterial)});
  const lazyMcDonalds=lazy.register({name:'mcdonalds',points:[[-40,-280],[500,515],[880,660]],radius:260,build:s=>buildMcDonalds(s,world,finishMaterial)});
  const lazyWoodStreet=lazy.register({name:'woodStreet',x:395,z:760,radius:360,build:s=>buildWoodStreet(s,world,finishMaterial)});
  const lazyNorthwesternStadium=lazy.register({name:'northwesternStadium',x:100,z:-340,radius:310,build:s=>buildNorthwesternStadium(s,world,finishMaterial)});
  const lazySinningerPond=lazy.register({name:'sinningerPond',x:-31.15,z:168.85,radius:220,build:s=>buildSinningerPond(s,world,finishMaterial)});
  const lazySlayterHill=lazy.register({name:'slayterHill',x:-768,z:-396,radius:360,build:s=>buildSlayterHill(s,world)});
  const slayterResult=()=>lazySlayterHill.result;
  const slayterSled=()=>slayterResult()?.playerSled;
  const lazyAthletics=lazy.register({name:'athletics',x:-220,z:-680,radius:460,build:s=>buildAthletics(s,world,finishMaterial)});
  const lazySportsFields=lazy.register({name:'sportsFields',points:[[-850,-450],[-420,-640],[-945,80],[-1340,-260]],radius:420,build:s=>buildSportsFields(s,world)});
  const lazyRiverfront=lazy.register({name:'riverfront',points:[[1220,720],[1350,960]],radius:440,build:s=>buildRiverfront(s,world,finishMaterial)});
  const lazyWabashRiver=lazy.register({name:'wabashRiver',points:[[1180,560],[1340,880],[1420,1080]],radius:440,build:s=>buildWabashRiver(s,world,finishMaterial)});
  const lazyWabashLanding=lazy.register({name:'wabashLanding',points:[[1080,620],[1140,880]],radius:400,build:s=>buildWabashLanding(s,world,finishMaterial)});
  const lazyLafayette=lazy.register({name:'lafayette',points:[[1480,960],[1540,1180]],radius:460,build:s=>buildLafayette(s,world,finishMaterial)});
  const lazyStateStreetTowers=lazy.register({name:'stateStreetTowers',x:748,z:755,radius:260,build:s=>buildStateStreetTowers(s,world,finishMaterial)});
  const lazyRiverMarket=lazy.register({name:'riverMarket',x:845,z:828,radius:360,build:s=>buildRiverMarket(s,world,finishMaterial)});
  const lazyDiningCourts=lazy.register({name:'diningCourts',points:[[-760,160],[-487,-385]],radius:420,build:s=>buildDiningCourts(s,world,finishMaterial)});
  const lazyResidenceHalls=lazy.register({name:'residenceHalls',points:[[-740,180],[-1200,260],[-560,-240],[-580,-640],[182,639]],radius:440,build:s=>buildResidenceHalls(s,world,finishMaterial)});
  const winifredParker=lazy.register({name:'winifredParker',x:-740,z:130,radius:400,build:s=>buildWinifredParker(s,world,finishMaterial)});
  const wangHall=lazy.register({name:'wangHall',x:255,z:-240,radius:310,build:s=>buildWangHall(s,world,finishMaterial)});
  const lazyDiscoveryPark=lazy.register({name:'discoveryPark',points:[[-520,740],[-1040,590]],radius:400,build:s=>buildDiscoveryPark(s,world,finishMaterial)});
  const lazyEver=lazy.register({name:'ever',points:[[920,600],[585,815]],radius:380,build:s=>buildEver(s,world,finishMaterial)});
  const lazyPhiGrounds=lazy.register({name:'phiGrounds',x:109,z:530,radius:310,build:s=>buildPhiGrounds(s,world,finishMaterial)});
  const lazyUnionTerraces=lazy.register({name:'unionTerraces',x:226,z:452,radius:310,build:s=>buildUnionTerraces(s,world,finishMaterial)});
  const lazyUnionGateway=lazy.register({name:'unionGateway',x:220,z:412,radius:310,build:s=>buildUnionGateway(s,world,finishMaterial)});
  const lazyPmuPorteCochere=lazy.register({name:'pmuPorteCochere',x:255,z:412,radius:310,build:s=>buildPmuEastPorteCochere(s,world,finishMaterial)});
  const lazyHicksPit=lazy.register({name:'hicksPit',x:97,z:450,radius:310,build:s=>buildHicksPit(s,world,finishMaterial)});
  const lazyWlPublicLibrary=lazy.register({name:'wlPublicLibrary',x:529,z:390,radius:310,build:s=>buildWlPublicLibrary(s,world,finishMaterial)});
  const lazyKrachLawn=lazy.register({name:'krachLawn',x:-610,z:65,radius:320,build:s=>buildKrachLawn(s,world,finishMaterial)});
  const lazyStewartPmuHill=lazy.register({name:'stewartPmuHill',x:155,z:415,radius:310,build:s=>buildStewartPmuHill(s,world,finishMaterial)});
  const lazyStewartPmuCourtyard=lazy.register({name:'stewartPmuCourtyard',x:155,z:405,radius:310,build:s=>buildStewartPmuCourtyard(s,world,finishMaterial)});
  const lazyPmuEntrance=lazy.register({name:'pmuEntrance',x:220,z:412,radius:310,build:s=>buildPmuEntrance(s,world,finishMaterial)});
  const lazyCentennialMall=lazy.register({name:'centennialMall',x:3,z:175,radius:310,build:s=>buildCentennialMall(s,world,finishMaterial)});
  const lazyPotterPlaza=lazy.register({name:'potterPlaza',x:145,z:170,radius:320,build:s=>buildPotterPlaza(s,world,finishMaterial)});
  const lazyGrissomPotterPlaza=lazy.register({name:'grissomPotterPlaza',x:224,z:185,radius:360,build:s=>buildGrissomPotterPlaza(s,world,finishMaterial)});
  const lazyChaunceyPodiums=lazy.register({name:'chaunceyPodiums',x:590,z:620,radius:360,build:s=>buildChaunceyPodiums(s,world,finishMaterial)});
  const lazyHiVine=lazy.register({name:'hiVine',x:610,z:480,radius:360,build:s=>buildHiVine(s,world,finishMaterial)});
  const lazyChaunceyBalconies=lazy.register({name:'chaunceyBalconies',points:[[520,610],[520,320],[740,750]],radius:340,build:s=>buildChaunceyBalconies(s,world,finishMaterial)});
  const lazyCornerEntrances=lazy.register({name:'cornerEntrances',x:480,z:560,radius:360,build:s=>buildCornerEntrances(s,world)});
  const lazyChaunceyPatios=lazy.register({name:'chaunceyPatios',x:480,z:550,radius:360,build:s=>buildChaunceyPatios(s,world)});
  const lazyGumballAlley=lazy.register({name:'gumballAlley',x:455,z:535,radius:340,build:s=>buildGumballAlley(s,world)});
  const lazySaintToms=lazy.register({name:'saintToms',x:31,z:534,radius:310,build:s=>buildSaintToms(s,world,finishMaterial)});
  const lazyUniversityChurch=lazy.register({name:'universityChurch',x:430,z:330,radius:310,build:s=>buildUniversityChurch(s,world,finishMaterial)});
  const lazyNwChapters=lazy.register({name:'nwChapters',x:360,z:150,radius:280,build:s=>buildNwChapters(s,world,finishMaterial)});
  const lazyChaunceyTowers=lazy.register({name:'chaunceyTowers',x:510,z:650,radius:360,build:s=>{buildVerve(s,world);buildEdge(s,world);buildRiseSigns(s,world);}});
  const lazyAirport=lazy.register({name:'airport',points:[[-1460,1420],[-1650,1540],[-1850,1620],[-2200,1800],[-2900,1660]],radius:560,build:s=>buildAirport(s,world,finishMaterial)});
  const lazyAirportBuildings=lazy.register({name:'airportBuildings',points:[[-1460,1420],[-1650,1540],[-1850,1620],[-2200,1800],[-2600,1380]],radius:560,build:s=>buildAirportBuildings(s,world,finishMaterial)});
  const lazyLillyHall=lazy.register({name:'lillyHall',x:-380,z:620,radius:360,build:s=>buildLillyHall(s,world,finishMaterial)});
  const lazyHonorsThirdWest=lazy.register({name:'honorsThirdWest',points:[[-495,255],[-1340,190]],radius:400,build:s=>buildHonorsThirdWest(s,world,finishMaterial)});
  const lazyWileyTarkStadium=lazy.register({name:'wileyTarkStadium',points:[[-586,-160],[-360,-322],[45,-318]],radius:380,build:s=>buildWileyTarkAndNorthStadium(s,world,finishMaterial)});
  const lazyFireStationAquatic=lazy.register({name:'fireStationAquatic',x:-825,z:105,radius:360,build:s=>buildFireStationAndAquatic(s,world,finishMaterial)});
  const lazyChaunceyNorthwestern=lazy.register({name:'chaunceyNorthwestern',x:475,z:405,radius:310,build:s=>buildChaunceyNorthwestern(s,world,finishMaterial)});
  const lazyNorthChauncey=lazy.register({name:'northChauncey',x:530,z:345,radius:290,build:s=>buildNorthChauncey(s,world,finishMaterial)});
  const lazyStateStreetCommons=lazy.register({name:'stateStreetCommons',x:411,z:472,radius:340,build:s=>buildStateStreetCommons(s,world,finishMaterial)});
  const lazyBechtel=lazy.register({name:'bechtel',x:-423,z:119,radius:300,build:s=>buildBechtel(s,world,finishMaterial)});
  const updateChapters=(...a)=>lazyChapters.update(...a);
  const updateGreekCoop=(...a)=>lazyGreekCoop.update(...a);
  const updateGolfCourse=(...a)=>lazyGolfCourse.update(...a);
  const updateNorthwesternStadium=(...a)=>lazyNorthwesternStadium.update(...a);
  const updateSinningerPond=(...a)=>lazySinningerPond.update(...a);
  const updateAthletics=(...a)=>lazyAthletics.update(...a);
  const updateSportsFields=(...a)=>lazySportsFields.update(...a);
  const updateRiverfront=(...a)=>lazyRiverfront.update(...a);
  const updateWabashRiver=(...a)=>lazyWabashRiver.update(...a);
  const updateWabashLanding=(...a)=>lazyWabashLanding.update(...a);
  const updateLafayette=(...a)=>lazyLafayette.update(...a);
  const updateStateStreetTowers=(...a)=>lazyStateStreetTowers.update(...a);
  const updateRiverMarket=(...a)=>lazyRiverMarket.update(...a);
  const updateDiningCourts=(...a)=>lazyDiningCourts.update(...a);
  const updateResidenceHalls=(...a)=>lazyResidenceHalls.update(...a);
  const updateDiscoveryPark=(...a)=>lazyDiscoveryPark.update(...a);
  const updateEver=(...a)=>lazyEver.update(...a);
  const updateUnionTerraces=(...a)=>lazyUnionTerraces.update(...a);
  const updateUnionGateway=(...a)=>lazyUnionGateway.update(...a);
  const updatePmuPorteCochere=(...a)=>lazyPmuPorteCochere.update(...a);
  const updateHicksPit=(...a)=>lazyHicksPit.update(...a);
  const updateStewartPmuHill=(...a)=>lazyStewartPmuHill.update(...a);
  const updateStewartPmuCourtyard=(...a)=>lazyStewartPmuCourtyard.update(...a);
  const updatePmuEntrance=(...a)=>lazyPmuEntrance.update(...a);
  const updateCentennialMall=(...a)=>lazyCentennialMall.update(...a);
  const updatePotterPlaza=(...a)=>lazyPotterPlaza.update(...a);
  const updateGrissomPotterPlaza=(...a)=>lazyGrissomPotterPlaza.update(...a);
  const updateChaunceyPodiums=(...a)=>lazyChaunceyPodiums.update(...a);
  const updateHiVine=(...a)=>lazyHiVine.update(...a);
  const updateChaunceyBalconies=(...a)=>lazyChaunceyBalconies.update(...a);
  const updateCornerEntrances=(...a)=>lazyCornerEntrances.update(...a);
  const updateChaunceyPatios=(...a)=>lazyChaunceyPatios.update(...a);
  const updateGumballAlley=(...a)=>lazyGumballAlley.update(...a);
  const updateUniversityChurch=(...a)=>lazyUniversityChurch.update(...a);
  const updateNwChapters=(...a)=>lazyNwChapters.update(...a);
  void lazyState;void lazyHicks;void lazyStewart;void lazyCorec;void lazyMcDonalds;void lazyWoodStreet;void lazyPhiGrounds;void lazySaintToms;void lazyChaunceyTowers;
  const fires=campusFires(scene,world);
  const paintable=scene.children.slice();
  const squirrels=campusSquirrels(scene,world);
  const deliveries=deliveryRobots(scene,world);
  const phi=buildPhiInterior(scene,finishMaterial);
  const walc=buildWalcInteriorTest(scene,finishMaterial);
  const store=buildAmpmInterior(scene,finishMaterial);
  const paint=sprayPaint(scene,paintable,[phi.model,store.model]);
  const fountainRun=createFountainRun(scene,world);
  const pondInteract=createPondInteract(world,fountainRun);
  const lionInteract=createLionFountainInteract(scene,world);
  const neighborhood=neighborhoodScenes(scene,world,finishMaterial);
  const tacoTruck=createTacoTruck(scene,world,meal=>{
    worldNotice('You picked up '+meal.toLowerCase()+' from the Taco Truck.');
  });
  const fraternity=fraternityGreeters(scene,world);
  const lazyWoodStreetFootball=lazy.register({name:'woodStreetFootball',x:395,z:760,radius:420,paintableGroup:false,build:s=>buildWoodStreetFootball(s,world)});
  const woodStreetFootball={
    update:(...a)=>lazyWoodStreetFootball.update(...a),
    nearby:(...a)=>lazyWoodStreetFootball.result?.nearby?.(...a)??null,
    status:(...a)=>lazyWoodStreetFootball.result?.status?.(...a)??{near:false,joined:false,hasBall:false,targetName:null,streak:0},
    toggleJoin:(...a)=>lazyWoodStreetFootball.result?.toggleJoin?.(...a)??false,
    throwFromPlayer:(...a)=>lazyWoodStreetFootball.result?.throwFromPlayer?.(...a)??false,
    dieTeammates:()=>lazyWoodStreetFootball.result?.dieTeammates?.()??[],
    dieStatus:(...a)=>lazyWoodStreetFootball.result?.dieStatus?.(...a)??{near:false,active:false,phase:'idle',youScore:0,oppScore:0,teammateName:'Colin',turnOwner:'player',turnLabel:'',actionLabel:'',canAct:false,meterType:'none',meterPos:0,callout:'',winner:null,isNight:false},
    startDieMatch:(...a)=>lazyWoodStreetFootball.result?.startDieMatch?.(...a)??{ok:false},
    dieAction:(...a)=>lazyWoodStreetFootball.result?.dieAction?.(...a)??{acted:false,type:null},
    leaveDieMatch:(...a)=>lazyWoodStreetFootball.result?.leaveDieMatch?.(...a)??false,
  };
  if(touch){
    compactMobileScene(scene);
    progress.value=90;status.textContent='Populating streets…';
    await yieldFrame();
  }

  const sky=atmosphere(scene,renderer,materials.tier), updatePrecipitation=precipitation(scene);
  const aircraft=buildAircraft(scene,world);
  const flyable=buildFlyableAircraft(scene,world);
  const parachute=buildParachute(scene,world);
  let flightCockpitPov=false, flightLookYaw=0, flightLookPitch=0;
  const scooter=scooterModel();scooter.visible=false;scene.add(scooter);
  let playerProfile=loadProfile();
  const avatar=customPerson(playerProfile);
  scene.add(avatar.model);
  const pedestrians=students(scene,world,poi), transit=campusBuses(scene,world,poi);
  const traffic=buildTraffic(scene,world), vehicles=streetLife(scene,world,traffic);
  const special=buildBoilermakerSpecial(scene,world,traffic);
  const fireDept=buildFireDepartment(scene,world);
  const bigDrum=buildWorldsLargestDrum(scene,world);
  const morphDudes=buildMorphDudes(scene,world);
  const guide=navigation(world);
  const shops=corridorShops(world,poi).filter(shop=>shop.name!=='The Pint');
  shops.push({name:'Red Wok',x:399.4,z:603.8,type:'restaurant',shop:true,buildingId:1040689750,address:'128 Pierce St.'});
  shops.push({name:'Where Else',x:448.3,z:501.2,type:'bar',shop:true,buildingId:116427249,address:'308 W. State St.',arrival:[448.3,505.8,0.02],lookAt:[448.3,502.0]});
  shops.push({name:'Poke Hibachi',x:403.0,z:464.3,type:'restaurant',shop:true,buildingId:116427224,address:'112 Andrew Pl.'});
  shops.push({name:'Amused Clothing',x:424.1,z:500.8,type:'clothes',shop:true,buildingId:116427226,address:'316½ W. State St.'});
  shops.push({name:'Garbanzo Mediterranean Fresh',x:430.5,z:501.0,type:'restaurant',shop:true,buildingId:116427226,address:'316 W. State St.'});
  shops.push({name:'Underground Printing',x:436.9,z:501.2,type:'clothes',shop:true,buildingId:116427226,address:'314 W. State St.'});
  shops.push({name:'Boiler Up Bar',x:268.0,z:410.0,type:'bar',shop:true,address:'201 N. Grant St.'});
  const brothers=shops.find(shop=>shop.name==="Brother's");
  if(brothers)Object.assign(brothers,{x:457.2,z:501.4,buildingId:116427249,address:'306 W. State St.',arrival:[457.2,506.0,0.02],lookAt:[457.2,502.2]});
  for(const shop of shops){
    const customArrival=chaunceyPodiumArrivals[shop.name];
    if(customArrival)Object.assign(shop,customArrival);
  }
  for(const branch of mcdonaldBranches){
    const place=shops.find(shop=>shop.name==="McDonald's"&&
      (branch.branch==='Stadium Avenue'?shop.z<0:shop.z>0));
    if(place)Object.assign(place,{...branch,buildingId:branch.id});
  }
  shops.sort((a,b)=>a.x-b.x);
  for(const place of poi){
    if(['Harry’s Chocolate Shop','Target','Neon Cactus','VERVE West Lafayette','Campus Edge on Pierce','RISE on Chauncey'].includes(place.name))place.storefront=storefrontIdentity(place);
    if(place.name==='Von’s Shops')place.storefront={background:'#2c4b6a',color:'#faf2df',name:'VON’S SHOPS',subtitle:'BOOKS · RECORDS · GIFTS · BEADS'};
  }
  const updateStorefronts=buildStorefronts(scene,world,shops);
  if(touch)compactMobileScene(scene);else compactStaticGeometries(scene);
  const ampm=shops.find(shop=>shop.name==='ampm');
  if(ampm)Object.assign(ampm,{name:'AM:PM General Store',address:'208 South St.',arrival:[548.7,514.7,.04],
    approach:[554.6,507.3],lookAt:[554.9,509.0]});
  const map=campusMap(world,poi,shops,guide,{walk:follow,visit:travel,onlinePositions:()=>online.mapPositions()});
  const position=avatar.model.position, velocity=new T.Vector3();
  const phiStairs=$('#phi-stairs'), phiDoor=$('#phi-door'), phiEntry=$('#phi-entry'), phiForm=$('#phi-entry-form');
  const walcDoor=$('#walc-test-door'), walcFade=$('#walc-crossing');
  const walcCouchActions=$('#walc-couch-actions');
  let walcCrossing=null;
  const fraternityDialog=$('#fraternity-challenge'), fraternityForm=$('#fraternity-answers');
  let challenger=null;
  const storeDoor=$('#ampm-door'), checkoutButton=$('#ampm-checkout'), shopDialog=$('#ampm-shop');
  const policeAlert=$('#police-alert'), ampmRun=$('#ampm-run');
  const phiAnswer=$('#phi-answer'), phiSubmit=$('#phi-submit'), phiFeedback=$('#phi-entry-feedback');
  const paintDialog=$('#paint-dialog'), igniteButton=$('#ignite-button');
  const paintSetting=$('#show-player-paint'), worldMessage=$('#world-message');
  const healthStatus=$('#health-status'), healthMeter=$('#health-meter');
  const phiExterior=[108.8,518.9];
  let indoors=false, indoorRoom=null, health=100, lastHeat=-Infinity, nextWorldMessage=0;
  let paintTarget=null, nextPaint=0, nextPaintCleanup=0;
  let queuedCleanup=localStorage.getItem('purdue-paint-cleanup')==='yes';
  const paintFeedback=$('#paint-feedback');
  paintSetting.checked=localStorage.getItem('purdue-show-paint')!=='off';
  paint.setVisible(paintSetting.checked);
  paintSetting.addEventListener('change',()=>{
    localStorage.setItem('purdue-show-paint',paintSetting.checked?'on':'off');
    paint.setVisible(paintSetting.checked);
  });
  const painter=paintEditor($('#paint-canvas'),$('#paint-colors'),$('#paint-brush'),
    $('#paint-clear'),$('#paint-save'),savePaint);

  const peteAlert=$('#pete-alert'), peteYell=$('#pete-yell'), peteImpact=$('#pete-impact'), caught=$('#pete-caught');
  const caughtTitle=$('#pete-caught-title'), caughtReason=$('#pete-caught-reason');
  let bellTowerCurse=false;
  const ampmPrompt=$('#ampm-offer'), ampmResult=$('#ampm-arrest');
  let ampmArrest=null, declinedAmpmOffer=false, policeChase=false, pendingPurchase=null;
  const shoppingBag={snack:0,beer:0,vape:0};
  const chaseSetting=$('#pete-enabled'), difficultySetting=$('#pete-difficulty'), soundSetting=$('#pete-sound');
  const sound=peteSound();
  const campusMusic=createCampusMusic(world);
  const phiMusic=import.meta.env?.PHI_ROOM_AUDIO?new Audio(import.meta.env.PHI_ROOM_AUDIO):null;
  if(phiMusic){
    phiMusic.preload='none';
    phiMusic.loop=true;
    phiMusic.volume=.35;
  }
  const onlineSetting=$('#network-enabled'), onlineStatus=$('#online-status');
  const timeResume=$('#time-resume'), throwButton=$('#touch-throw');
  const projectiles=snowballs(scene,world,(a,b,sender)=>{
    const find=target=>snowballContact(target,a,b);
    if(sender&&avatar.model.visible&&find(position)){
      snowHit=.7;showSnowMessage('You got hit by a snowball');return true;
    }
    const peteHit=!sender&&pete.snowHit(a,b);
    if(peteHit){
      if(peteHit===3){escapeUntil=runtime+3;sound.silence();}
      showSnowMessage(peteHit===3?'Purdue Pete backed off':'Purdue Pete staggered · '+peteHit+'/3');
      nextHud=0;
      return true;
    }
    if(online.hit(find,sender)||pedestrians.hit(find)){
      if(!sender)showSnowMessage('Snowball hit!');
      return true;
    }
    return false;
  });
  const chatDialog=$('#chat'), studentDialog=$('#student-dialog');
  const chatButton=$('#chat-button'), talkButton=$('#student-talk'), infoKioskButton=$('#info-kiosk'), pondSitButton=$('#pond-sit'), pondDiveButton=$('#pond-dive'), lionDrinkButton=$('#lion-drink'), studentReply=$('#student-reply');
  const titleMajor=$('#title-major'), settingsMajor=$('#settings-major'), hudMajor=$('#hud-major');
  let selectedMajor=majorById(localStorage.getItem('purdue-major'))??undeclared;
  for(const select of [titleMajor,settingsMajor]){
    for(const major of [undeclared,...majors])select.add(new Option(major.name,major.id));
    select.addEventListener('change',()=>{
      selectedMajor=majorById(select.value)??undeclared;
      localStorage.setItem('purdue-major',selectedMajor.id);
      syncMajor();
    });
  }
  function syncMajor(){
    titleMajor.value=settingsMajor.value=selectedMajor.id;
    hudMajor.hidden=selectedMajor===undeclared;
    hudMajor.textContent=selectedMajor.name;
  }
  syncMajor();
  let talking=null;
  const chat=roomChat({
    log:$('#chat-log'),form:$('#chat-form'),draft:$('#chat-draft'),status:$('#chat-status'),
    join:$('#chat-join'),unmute:$('#chat-unmute'),
  },draft=>online.chat(draft,selectedMajor.id),(id,mine)=>online.peerName(id,mine));
  const online=onlineCampus(scene,{
    status(label){
      onlineStatus.textContent=label;
      chat.connection(online.enabled,online.connected,label);
    },
    effects(packet){
      paint.receive(packet);fires.receive(packet);
      if(packet[0]==='effects'&&queuedCleanup)sendPaintCleanup();
    },
    chat:chat.append,
    chatWait:chat.wait,
    im(packet){imSports.receive(packet);},
    toss(...args){projectiles.toss(...args);},
  });
  const imDialog=$('#im-match'), imJoin=$('#im-join');
  const imSports=imCourtUi(imDialog,{
    get connected(){return online.connected;},
    now:online.whoseTime,
    send:online.sendIm,
  });
  online.setProfile(playerProfile);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  chaseSetting.checked=localStorage.getItem('purdue-pete')!=='off';
  difficultySetting.value=localStorage.getItem('purdue-pete-difficulty')==='hard'?'hard':'normal';
  soundSetting.checked=localStorage.getItem('purdue-pete-sound')!=='off';
  let impact=0, escapeUntil=0, yellUntil=0, leapRumble=0, sprinting=false;
  const pete=peteEncounter(scene,world,guide.plan,{
    horn(distance,pan){if(soundSetting.checked)sound.horn(distance,pan);},
    hit(){impact=1;if(soundSetting.checked)sound.impact();},
    leap(distance){
      yellUntil=runtime+1.75;
      peteYell.textContent='“A LEAP FOR MANKIND!”';
      if(soundSetting.checked)sound.yell?.(distance);
    },
    land(distance){
      if(distance<18&&!reducedMotion)leapRumble=Math.max(leapRumble,T.MathUtils.clamp((18-distance)/18,0.18,0.85));
    },
    caught(){
      closeConversations();resetEmotes();dismount();parachute.cancel();parachute.silence();clear();
      paint.clearOwn();
      if(online.enabled){
        queuedCleanup=true;sendPaintCleanup();
      }velocity.set(0,0,0);guide.clear();
      leapRumble=0;
      if(bellTowerCurse){
        yellUntil=runtime+2.4;
        peteYell.textContent='“YOU WALKED UNDER THE BELL TOWER!”';
        worldNotice('Bell Tower curse! You won’t graduate in 4 years — Pete caught you at Elliott.');
      }else{
        yellUntil=0;peteYell.textContent='';
      }
      document.exitPointerLock?.();nextHud=0;
    },
    down(){
      caughtTitle.textContent=bellTowerCurse?'Bell Tower Curse':'Pete caught you';
      caughtReason.hidden=!bellTowerCurse;
      caughtReason.textContent=bellTowerCurse?'You walked under the Bell Tower — Purdue Pete intercepted you outside Elliott Hall of Music. No graduating in 4 years!':'';
      caught.showModal();
    },
    escape(){bellTowerCurse=false;escapeUntil=runtime+3;nextHud=0;},
  });
  pete.setDifficulty?.(difficultySetting.value);
  const look=new T.Vector3(), aim=new T.Vector3(), camOffset=new T.Vector3(), temp=new T.Vector3(), webVector=new T.Vector3();
  const anchorCandidate=new T.Vector3(), activeAnchor=new T.Vector3(), smoothCam=new T.Vector3(), smoothLook=new T.Vector3();
  const ropeSegments=6, ropePositions=new Float32Array((ropeSegments+1)*3);
  const ropeGeometry=new T.BufferGeometry();
  ropeGeometry.setAttribute('position',new T.BufferAttribute(ropePositions,3).setUsage(T.DynamicDrawUsage));
  const rope=new T.Line(ropeGeometry,new T.LineBasicMaterial({color:'#eceee8',transparent:true,opacity:.92}));
  rope.frustumCulled=false;rope.visible=false;scene.add(rope);
  const pressed=new Set(), stick={x:0,z:0}, dialogMap=$('#map'), settings=$('#settings'), characterDialog=$('#character-dialog');
  const quality=$('#quality'), time=$('#time'), jacket=$('#jacket');
  const hudPlayer=$('#hud-player'), titleCharSummary=$('#title-character-summary');
  quality.value=localStorage.getItem('purdue-quality')||'Auto';
  function syncCharacterUI(profile){
    avatar.applyProfile(profile);
    online.setProfile(profile);
    hudPlayer.hidden=!profile.name;
    hudPlayer.textContent=profile.name;
    titleCharSummary.textContent=profile.name?'· '+profile.name:'';
    if(jacketColors.includes(profile.topColor))jacket.value=profile.topColor;
  }
  const characterStudio=createCharacterCustomizer({
    dialog:characterDialog,
    initialProfile:playerProfile,
    onChange(next){playerProfile=next;syncCharacterUI(next);},
  });
  syncCharacterUI(playerProfile);
  function openCharacterStudio(){
    if(contextLost||isCaught()||ampmArrest!==null||policeChase)return;
    if(settings.open)settings.close();
    document.exitPointerLock?.();
    clear();
    characterStudio.open();
  }
  $('#character-button').addEventListener('click',openCharacterStudio);
  $('#title-character').addEventListener('click',openCharacterStudio);
  $('#settings-character').addEventListener('click',openCharacterStudio);
  const savedTimeRaw=localStorage.getItem('purdue-time');
  const savedTime=savedTimeRaw!==null&&Number.isFinite(Number(savedTimeRaw))?T.MathUtils.clamp(Number(savedTimeRaw),0,23.99):null;
  const sessionClockShift=(12.5-campusHour(Date.now())+24)%24;
  const runningClock=wall=>online.enabled?campusHour(wall):(campusHour(wall)+sessionClockShift)%24;
  let playing=false,yaw=0,pitch=-.08,walking=0,clock=savedTime??runningClock(Date.now()),grounded=false,touchWebHeld=false,touchJumpHeld=false,touchThrUp=false,touchThrDn=false,touchParaSlow=false,touchParaFast=false,jump=false;
  let clockPreview=savedTime, weather=campusWeather(), weatherOverride=null, nextClimate=0;
  let riding=false, driveHeading=0, driveSpeed=0, scooterLean=0, snowHit=0, nextThrow=0, snowMessageUntil=0;
  let anchor=null, ropeLength=0, webAttachAt=-10, bus=null, focus=null, face=null, last=performance.now(), runtime=0, nextHud=0, nextAnchor=0;
  let busParty=0, snapCamera=true, contextLost=false, wasPlayingOnLoss=false;
  const crouchButton=$('#emote-crouch'), danceButton=$('#emote-dance'), morphDanceButton=$('#morph-dance'), emoteMenu=$('#emote-menu');
  let crouching=false,crouch=0,handAction=0,handAt=-Infinity,dancing=false;
  function setCrouching(value){
    crouching=value;
    crouchButton.setAttribute('aria-pressed',String(value));
  }
  function setDancing(value){
    if(dancing===value)return;
    dancing=value;
    danceButton?.setAttribute('aria-pressed',String(value));
    if(!value)avatar.relaxed();
    nextHud=0;
  }
  function resetEmotes(){
    setCrouching(false);
    setDancing(false);
    crouch=handAction=0;handAt=-Infinity;
    avatar.relaxed();
  }
  function emote(flag){
    if(!playing||!grounded||anchor||riding||bus||isCaught()||ampmArrest!==null)return;
    setDancing(false);
    if(flag===crouchFlag){setCrouching(!crouching);return;}
    if(runtime-handAt<emoteDuration(handAction)+.28)return;
    handAction=flag;
    handAt=runtime;
    if(Math.hypot(velocity.x,velocity.z)<.18)avatar.model.rotation.y=Math.PI-yaw;
  }
  function toggleDance(){
    if(!playing||indoors||!grounded||anchor||riding||bus||special.driving()||flyable.flying()||parachute.active()||isCaught()||ampmArrest!==null||policeChase)return false;
    if(dancing){
      setDancing(false);
      return true;
    }
    setCrouching(false);
    crouch=handAction=0;handAt=-Infinity;
    velocity.x=0;velocity.z=0;
    setDancing(true);
    if(soundSetting.checked)morphDudes.unlockAudio();
    if(morphDudes.canDanceWith(position)){
      const mp=morphDudes.pose();
      avatar.model.rotation.y=Math.atan2(mp.x-position.x,mp.z-position.z);
      worldNotice('🕺 Dancing with the Morph Suit Dudes! Move or press Y to stop.');
    }else{
      avatar.model.rotation.y=Math.PI-yaw;
      worldNotice('🕺 Dancing! Move or press Y to stop.');
    }
    return true;
  }
  const currentGesture=()=>runtime-handAt<emoteDuration(handAction)?handAction:0;
  crouchButton.addEventListener('click',()=>emote(crouchFlag));
  $('#emote-punch').addEventListener('click',()=>emote(punchFlag));
  $('#emote-wave').addEventListener('click',()=>emote(waveFlag));
  danceButton?.addEventListener('click',toggleDance);
  morphDanceButton?.addEventListener('click',toggleDance);
  let frameAvg=16, qualityScale=1, autoTierOffset=0, slowWindows=0, nextQuality=2.5, pointer=null;
  let lastCullX=Infinity, lastCullZ=Infinity, lastCullTier=-1, lastCullIndoors=null, cullFrame=0;
  const [west,north,east,south]=world.bounds;
  const clockText=h=>String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor((h%1)*60)).padStart(2,'0');
  const spawn={x:-9,z:18,name:'Engineering Mall'};
  const tierNames=['Low','Medium','High'];
  function resize(){
    const mode=quality.value;
    const baseIndex=mode==='Auto'?(touch?0:1):Math.max(0,tierNames.indexOf(mode));
    const effectiveIndex=mode==='Auto'?Math.max(0,baseIndex-autoTierOffset):baseIndex;
    const selected=tierNames[effectiveIndex];
    materials.quality(selected);
    lastCullTier=-1;
    const cap={Low:touch?640000:880000,Medium:touch?1150000:1650000,High:2850000}[selected];
    const maxDpr=selected==='Low'?(touch?1.25:1):(touch?1.5:2);
    const ratio=Math.min(devicePixelRatio,maxDpr,Math.sqrt(cap/Math.max(1,innerWidth*innerHeight)))*(mode==='Auto'?qualityScale:1);
    renderer.setPixelRatio(Math.max(.5,ratio));
    renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=innerWidth/Math.max(1,innerHeight);camera.fov=camera.aspect<.8?71:57;camera.updateProjectionMatrix();
    world.updateCulling(camera,materials.tier.value);
    updateAthletics(camera,materials.tier.value);
    updateSportsFields(camera,materials.tier.value);
    updateGreekCoop(camera,materials.tier.value);
    updateGolfCourse(camera,materials.tier.value);
    updateRiverfront(camera,materials.tier.value,0);
    updateWabashRiver(0,camera,materials.tier.value);
    updateWabashLanding(camera,materials.tier.value);
    updateLafayette(0,camera,materials.tier.value);
    updateStateStreetTowers(camera,materials.tier.value,world.evening.value);
    updateRiverMarket(camera,materials.tier.value);
    updateDiningCourts(camera,materials.tier.value);
    updateResidenceHalls(camera,materials.tier.value);
    winifredParker.update(camera.position.x,camera.position.z,true,materials.tier.value);
    wangHall.update(camera.position.x,camera.position.z,true);
    updateDiscoveryPark(0,camera,materials.tier.value);
    updateEver(camera,materials.tier.value);
    updateChapters(camera,materials.tier.value);
    updateUnionTerraces?.(camera.position,materials.tier.value);
    updateUnionGateway(camera,materials.tier.value);
    updatePmuPorteCochere?.(camera.position,materials.tier.value);
    updateHicksPit?.(camera.position,materials.tier.value);
    updateStewartPmuHill?.(camera.position,materials.tier.value);
    updateStewartPmuCourtyard?.(camera.position,materials.tier.value);
    updatePmuEntrance?.(camera.position,materials.tier.value);
    updateCentennialMall?.(camera.position,materials.tier.value);
    updatePotterPlaza?.(camera.position,materials.tier.value);
    updateGrissomPotterPlaza?.(camera.position,materials.tier.value);
    updateFences(camera,materials.tier.value);
    updateChaunceyPodiums(camera.position.x,camera.position.z,true,materials.tier.value);
    updateHiVine(camera.position.x,camera.position.z,true,materials.tier.value);
    updateChaunceyBalconies(camera.position.x,camera.position.z,true,materials.tier.value);
    updateNorthwesternStadium(camera.position.x,camera.position.z,true);
    updateCornerEntrances(camera.position.x,camera.position.z,materials.tier.value,true);
    updateChaunceyPatios(camera.position.x,camera.position.z,materials.tier.value,true,clockPreview??campusHour(),weatherOverride??weather);
    updateGumballAlley(camera.position.x,camera.position.z,materials.tier.value,true,clockPreview??campusHour());
    updateUniversityChurch(camera,materials.tier.value);
    updateNwChapters(camera,materials.tier.value,clockPreview??campusHour());
    parkingLots.update(camera,materials.tier.value,world.evening.value);
    campusRealProps.update(camera,materials.tier.value,world.evening.value);
    lazyAirport.update(0,runtime,camera,materials.tier.value,world.evening.value);
    lazyAirportBuildings.update(0,runtime,camera,materials.tier.value,world.evening.value);
  }
  function syncModeClasses(){
    document.body.classList.toggle('flying',flyable.flying());
    document.body.classList.toggle('parachuting',parachute.active());
    document.body.classList.toggle('driving-special',special.driving());
    document.body.classList.toggle('on-bus',Boolean(bus));
    const jBtn=$('#touch-jump');
    if(jBtn)jBtn.textContent=(riding||special.driving())?'Brake':'Jump';
  }
  function clear(){
    pressed.clear();stick.x=stick.z=0;sprinting=false;touchWebHeld=false;touchJumpHeld=false;touchThrUp=false;touchThrDn=false;touchParaSlow=false;touchParaFast=false;anchor=null;pointer=null;jump=false;
    for(const el of document.querySelectorAll('#touch .held'))el.classList.remove('held');
    special.setBoostHeld?.(false);
    $('#stick i').style.transform='';
  }
  function closeConversations(){
    story?.close();
    if(chatDialog.open)chatDialog.close();
    if(studentDialog.open)studentDialog.close();
    if(paintDialog.open)paintDialog.close();
    if(phiEntry.open)phiEntry.close();
    if(fraternityDialog.open){fraternityDialog.close();challenger=null;}
    if(imDialog.open)imDialog.close();
    if(shopDialog.open)shopDialog.close();
    if(characterDialog.open)characterStudio.close();
    if(passportDialog?.open)passportDialog.close();
    if(dieDialog?.open)dieDialog.close();
    photoMode?.exit();
    talking=null;
  }
  function syncPhiMusic(){
    if(!phiMusic)return;
    if(indoorRoom===phi&&soundSetting.checked&&!contextLost){
      phiMusic.play().catch(()=>{});
    }else{
      phiMusic.pause();
      if(indoorRoom!==phi&&phiMusic.currentTime>0)phiMusic.currentTime=0;
    }
  }
  function setIndoors(room){
    indoorRoom=room;
    indoors=room!==null;
    if(room===phi)phi.enter();
    else phi.hide();
    if(room===walc)walc.enter();
    else{
      walc.hide();
      walcCouchActions.hidden=true;
    }
    store.model.visible=room===store;
    document.body.classList.toggle('inside',indoors);
    document.body.classList.toggle('inside-phi',room===phi);
    snapCamera=true;
    syncPhiMusic();
  }
  function exterior(p){
    const arrival=p.arrival;
    const safe=([x,z])=>!blocked(x,z,world.ground(x,z)+.3);
    if(p===spawn)return [p.x,p.z];
    if(arrival&&safe(arrival))return arrival;
    for(const radius of [13,22,34,47,65]){
      for(let i=0;i<16;i++){
        const angle=(i/16)*Math.PI*2;
        const point=[p.x+Math.sin(angle)*radius,p.z+Math.cos(angle)*radius];
        if(safe(point))return point;
      }
    }
    return null;
  }
  function travel(p){
    finishWalcCrossing();
    setIndoors(null);
    neighborhood.ampm.resetChase();policeChase=false;
    health=100;lastHeat=-Infinity;
    closeConversations();resetEmotes();
    emoteMenu.open=false;
    if(!playing)start();
    if(dialogMap.open)dialogMap.close();
    if(settings.open)settings.close();
    if(caught.open)caught.close();
    bellTowerCurse=false;caughtTitle.textContent='Pete caught you';caughtReason.hidden=true;caughtReason.textContent='';
    if(ampmResult.open)ampmResult.close();
    ampmArrest=null;declinedAmpmOffer=false;ampmPrompt.hidden=true;
    pete.reset(true);sound.silence();impact=escapeUntil=yellUntil=leapRumble=0;peteYell.textContent='';
    dismount();if(special.driving())special.exitDrive();if(flyable.flying()){flyable.exitFlight();flightCockpitPov=false;flightLookYaw=0;flightLookPitch=0;camera.up.set(0,1,0);}parachute.cancel();parachute.silence();pondInteract.reset();lionInteract.reset();slayterSled()?.reset();bus=null;anchor=null;face=null;syncModeClasses();fountainRun.onFastTravel(worldNotice,guide);guide.clear();velocity.set(0,0,0);
    const direct=p===spawn;
    const candidate=exterior(p);
    const [x,z]=candidate||[spawn.x,spawn.z];
    position.set(x,Math.max(world.ground(x,z)+.3,fountainRun.floorAt(x,z)),z);
    lazy.updateProximity(x,z,{maxBuilds:12});
    lastCullX=Infinity;
    const [lookX,lookZ]=p.lookAt||[p.x,p.z];
    yaw=direct?.32:Math.atan2(lookX-x,z-lookZ);pitch=candidate&&candidate===p.arrival?p.arrival[2]??-.02:-.02;
    avatar.model.rotation.y=Math.PI-yaw;
    grounded=true;focus=p.name;nextHud=0;snapCamera=true;
  }
  function follow(place){
    if(!playing)start();
    if(!guide.start(position,place))return;
    fountainRun.clearGuideOwnership();
    dialogMap.close();
    nextHud=0;
  }
  $('#nav-stop').addEventListener('click',()=>{fountainRun.clearGuideOwnership();guide.clear();nextHud=0;});
  function blocked(x,z,y){
    if(indoorRoom)return indoorRoom.blocked(x,z,y);
    if(tacoTruck.blocks(x,z,y))return true;
    const b=world.buildingAt(x,z,y+1.58);
    return b&&y<b.top-.1;
  }
  function start(join=false){
    if(playing)return;
    playing=true;if(soundSetting.checked){sound.unlock();special.unlockAudio();fireDept.unlockAudio();flyable.unlockAudio();parachute.unlockAudio();bigDrum.unlockAudio();morphDudes.unlockAudio();campusMusic.unlock();fountainRun.unlockAudio();lionInteract.unlockAudio();}document.body.classList.add('playing');
    $('#title').hidden=true;$('#hud').hidden=false;chatButton.hidden=false;photoButton.hidden=false;passportButton.hidden=false;avatar.model.visible=!firstPerson;
    travel(spawn);
    if(join){onlineSetting.checked=true;online.setEnabled(true);}
  }
  play.addEventListener('click',()=>{if(!contextLost)start(onlineSetting.checked);});
  playOnline.addEventListener('click',()=>start(true));
  onlineSetting.checked=false;
  onlineSetting.addEventListener('change',()=>{
    if(playing&&!story?.active)online.setEnabled(onlineSetting.checked);
  });
  const peteToggle=$('#pete-toggle'), timeQuick=$('#time-quick'), timeReadout=$('#time-readout');
  const timePresetButtons=[...document.querySelectorAll('.time-presets [data-time]')];
  const boundaryNotice=$('#boundary-notice');
  function syncPeteUI(){
    const enabled=chaseSetting.checked;
    peteToggle.textContent=enabled?'Remove Purdue Pete':'Restore Purdue Pete';
    peteToggle.dataset.removed=String(!enabled);
    difficultySetting.disabled=!enabled;
  }
  function setPeteEnabled(enabled){
    chaseSetting.checked=enabled;
    localStorage.setItem('purdue-pete',enabled?'on':'off');
    pete.reset(true);sound.silence();impact=escapeUntil=yellUntil=leapRumble=nextHud=0;
    peteYell.textContent='';
    if(!enabled&&caught.open)caught.close();
    syncPeteUI();
  }
  function setPeteDifficulty(mode){
    const next=mode==='hard'?'hard':'normal';
    difficultySetting.value=next;
    localStorage.setItem('purdue-pete-difficulty',next);
    pete.setDifficulty?.(next);
    nextHud=0;
  }
  syncPeteUI();
  $('#reset').addEventListener('click',()=>travel(spawn));
  function worldNotice(label){
    worldMessage.textContent=label;nextWorldMessage=runtime+2.7;
  }
  const distanceTo=point=>Math.hypot(position.x-point[0],position.z-point[1]);
  const squirrelButton=$('#squirrel-collect'), squirrelScore=$('#squirrel-score');
  const footballJoinButton=$('#football-join'), footballThrowButton=$('#football-throw'), diePlayButton=$('#die-play');
  const dieDialog=$('#die-dialog'), dieTeammateGrid=$('#die-teammate-grid'), dieStartButton=$('#die-start');
  const dieHud=$('#die-hud'), dieYouLabel=$('#die-you-label'), dieYouScore=$('#die-you-score'), dieOppScore=$('#die-opp-score');
  const dieTurnBadge=$('#die-turn-badge'), dieCallout=$('#die-callout'), dieMeterWrap=$('#die-meter-wrap');
  const dieMeterTrack=$('#die-meter-track'), dieMeterPin=$('#die-meter-pin'), dieMeterHint=$('#die-meter-hint');
  const dieActionButton=$('#die-action'), dieSwitchButton=$('#die-switch'), dieLeaveButton=$('#die-leave');
  const sportsJoinButton=$('#sports-join'), sportsHud=$('#sports-hud'), sportsYouScore=$('#sports-you-score'), sportsOppScore=$('#sports-opp-score');
  const sportsTitleBadge=$('#sports-title-badge'), sportsCallout=$('#sports-callout'), sportsActionButton=$('#sports-action'), sportsLeaveButton=$('#sports-leave');
  let selectedDieTeammate='Colin';
  const specialDriveButton=$('#special-drive'), specialBoostButton=$('#special-boost'), flyPlaneButton=$('#fly-plane'), drumHitButton=$('#drum-hit'), photoButton=$('#photo-button'), passportButton=$('#passport-button');
  const passportDialog=$('#passport-dialog'), liveWeatherToggle=$('#live-weather-toggle'), firstPersonToggle=$('#first-person-toggle');
  let firstPerson=false;
  const liveWeather=createLiveWeather({onChange:()=>{nextClimate=-1;nextHud=0;}});
  liveWeatherToggle.checked=liveWeather.enabled;
  liveWeatherToggle.addEventListener('change',()=>{
    liveWeather.setEnabled(liveWeatherToggle.checked);
    if(liveWeather.enabled){clockPreview=null;weatherOverride=null;}
    nextClimate=-1;nextHud=0;
  });
  function setFirstPerson(next){
    firstPerson=Boolean(next);
    firstPersonToggle.checked=firstPerson;
    if(playing&&!bus&&!special.driving())avatar.model.visible=!firstPerson;
    snapCamera=true;
    if(firstPerson&&playing){passport.earn('first-person');worldNotice('First-person view (F to toggle)');}
    else if(playing)worldNotice('Third-person view');
    nextHud=0;
  }
  function toggleFirstPerson(){
    if(!playing||isCaught()||ampmArrest!==null)return;
    setFirstPerson(!firstPerson);
  }
  firstPersonToggle.addEventListener('change',()=>setFirstPerson(firstPersonToggle.checked));
  const photoMode=createPhotoMode({
    canvas,camera,overlay:$('#photo-overlay'),world,
    getPlayer:()=>position,
    getPlaceName:()=>$('#place').textContent||'Purdue Campus',
    getClockText:()=>clockText(clock)+' · '+($('#conditions').textContent||''),
    renderNow:()=>{photoMode.applyCamera();renderer.render(scene,camera);},
    onToggle:active=>{if(active){clear();passport.hideCard();}else snapCamera=true;},
    onSnap:()=>{passport.earn('photo-snap');},
  });
  photoButton.addEventListener('click',()=>{if(playing&&!isCaught()&&ampmArrest===null)photoMode.toggle(yaw);});
  function enterSpecialDrive(summon=false){
    if(!playing||indoors||isCaught()||ampmArrest!==null||policeChase)return false;
    if(flyable.flying()){flyable.exitFlight();flightCockpitPov=false;flightLookYaw=0;flightLookPitch=0;camera.up.set(0,1,0);}
    dismount();parachute.cancel();parachute.silence();pondInteract.reset();lionInteract.reset();slayterSled()?.reset();bus=null;anchor=null;resetEmotes();
    const ok=summon?special.summonNear(position.x,position.z,yaw):special.enterDrive();
    if(!ok)return false;
    fountainRun.onFastTravel(worldNotice,guide);
    const cab=special.cabPose();
    position.set(cab.x,cab.y+1.8,cab.z);
    yaw=Math.PI-cab.heading;pitch=0;velocity.set(0,0,0);
    avatar.model.visible=false;snapCamera=true;syncModeClasses();nextHud=0;
    passport.earn('boilermaker-drive');
    worldNotice(touch?'Driving the Boilermaker Special! Stick to drive · Hold Brake · Boost & Horn ready!':'Driving the Boilermaker Special! Shift/B or Boost button for flames · H horn · E exit');
    if(soundSetting.checked){special.unlockAudio();special.honk(position,yaw,true);}
    return true;
  }
  function exitSpecialDrive(){
    if(!special.driving())return;
    const cab=special.cabPose();
    special.exitDrive();
    const sideX=Math.cos(cab.heading)*2.8, sideZ=-Math.sin(cab.heading)*2.8;
    const ex=blocked(cab.x+sideX,cab.z+sideZ,world.ground(cab.x+sideX,cab.z+sideZ)+.4)?cab.x-sideX:cab.x+sideX;
    const ez=blocked(cab.x+sideX,cab.z+sideZ,world.ground(cab.x+sideX,cab.z+sideZ)+.4)?cab.z-sideZ:cab.z+sideZ;
    position.set(ex,world.ground(ex,ez)+.3,ez);
    velocity.set(0,0,0);grounded=true;avatar.model.visible=!firstPerson;snapCamera=true;syncModeClasses();nextHud=0;
    worldNotice('Handed the Boilermaker Special back to the Reamer Club.');
  }
  specialDriveButton.addEventListener('click',()=>{if(special.driving())exitSpecialDrive();else enterSpecialDrive(false);});
  if(specialBoostButton){
    const startBoostBtn=()=>{if(!special.driving())return;if(soundSetting.checked)special.unlockAudio();special.setBoostHeld(true,soundSetting.checked);special.triggerBoost(2.4,soundSetting.checked);nextHud=0;};
    const stopBoostBtn=()=>{special.setBoostHeld(false);};
    specialBoostButton.addEventListener('pointerdown',e=>{e.preventDefault();startBoostBtn();});
    specialBoostButton.addEventListener('pointerup',stopBoostBtn);
    specialBoostButton.addEventListener('pointercancel',stopBoostBtn);
    specialBoostButton.addEventListener('pointerleave',stopBoostBtn);
    specialBoostButton.addEventListener('click',()=>{if(!special.driving())return;if(soundSetting.checked)special.unlockAudio();special.triggerBoost(2.4,soundSetting.checked);nextHud=0;});
  }
  $('#settings-summon-special').addEventListener('click',()=>{settings.close();if(!playing)start();enterSpecialDrive(true);});
  function enterFlyable(index=0,opts={}){
    if(!playing||isCaught()||ampmArrest!==null||policeChase)return false;
    if(indoors)setIndoors(null);
    if(special.driving())exitSpecialDrive();
    dismount();parachute.cancel();parachute.silence();pondInteract.reset();lionInteract.reset();slayterSled()?.reset();bus=null;anchor=null;resetEmotes();
    const pose=flyable.enterFlight(index,opts);
    if(!pose)return false;
    fountainRun.onFastTravel(worldNotice,guide);guide.clear();
    lazy.updateProximity(pose.x,pose.z,{maxBuilds:12});
    lastCullX=Infinity;
    flightCockpitPov=false;flightLookYaw=0;flightLookPitch=0;
    camera.up.set(0,1,0);
    position.set(pose.x,pose.y,pose.z);
    velocity.set(0,0,0);
    avatar.model.visible=false;snapCamera=true;syncModeClasses();nextHud=0;
    if(soundSetting.checked)flyable.unlockAudio();
    worldNotice(touch
      ?(pose.tail+' '+pose.shortName+' ready! Hold Thr+ to roll · Stick steer & pull up to fly · Drag to look · POV / Rwy / Jump!')
      :(pose.tail+' '+pose.shortName+' ready! W/S throttle · Space/↑ climb · ↓/Q/Ctrl descend · A/D steer · Drag look · R runways · F cockpit · E jump/exit'));
    return true;
  }
  function exitFlyable(){
    if(!flyable.flying())return;
    const curPose=flyable.cockpitPose();
    if(curPose&&curPose.airborne&&curPose.altitudeFt>=15){
      const jumpData=flyable.bailOut();
      if(jumpData?.bailed){
        flightCockpitPov=false;flightLookYaw=0;flightLookPitch=0;
        camera.up.set(0,1,0);
        position.set(jumpData.x,jumpData.y,jumpData.z);
        velocity.set(jumpData.vx*.4,0,jumpData.vz*.4);
        yaw=Math.PI-jumpData.heading;pitch=-.18;
        grounded=false;avatar.model.visible=!firstPerson;snapCamera=true;
        parachute.deploy(jumpData,soundSetting.checked);
        syncModeClasses();nextHud=0;
        worldNotice(touch?'🪂 Jumped from '+jumpData.tail+'! Stick to steer · Hold Flare to slow · Hold Dive to drop fast!':'🪂 Jumped from '+jumpData.tail+'! WASD steer · Space slow/flare · Shift dive fast!');
        return;
      }
    }
    const drop=flyable.exitFlight();
    flightCockpitPov=false;flightLookYaw=0;flightLookPitch=0;
    camera.up.set(0,1,0);
    if(drop){
      lazy.updateProximity(drop.x,drop.z,{maxBuilds:12});
      lastCullX=Infinity;
      position.set(drop.x,Math.max(drop.y+.3,world.ground(drop.x,drop.z)+.3),drop.z);
      yaw=Math.PI-drop.heading;pitch=0;
      worldNotice(drop.returnedToApron?'Returned '+drop.tail+' to the KLAF ramp.':'Exited '+drop.tail+'.');
    }
    velocity.set(0,0,0);grounded=true;avatar.model.visible=!firstPerson;snapCamera=true;syncModeClasses();nextHud=0;
  }
  flyPlaneButton.addEventListener('click',()=>{
    if(flyable.flying())exitFlyable();
    else{const near=flyable.nearestParked(position);if(near)enterFlyable(near.index);}
  });
  $('#settings-fly-airport').addEventListener('click',()=>{settings.close();if(!playing)start();enterFlyable(0,{onRunway:true,runway:'05'});});
  function canHitBigDrum(){
    return playing&&!indoors&&!bus&&!riding&&!special.driving()&&!flyable.flying()&&!anchor&&!isCaught()&&ampmArrest===null&&!policeChase&&bigDrum.canHit(position);
  }
  function hitBigDrum(){
    if(!canHitBigDrum())return null;
    const res=bigDrum.strike(position,yaw,soundSetting.checked);
    if(!res)return null;
    if(grounded&&!crouching){
      handAction=punchFlag;
      handAt=runtime;
      avatar.model.rotation.y=Math.atan2(res.drumX-position.x,res.drumZ-position.z);
    }
    if(!reducedMotion)leapRumble=Math.max(leapRumble,res.triggeredSpin?.52:.30);
    if(res.triggeredSpin){
      worldNotice('🥁 BOOM ×'+res.combo+'! 360° World’s Largest Drum Spin — Boiler Up!');
    }else if(res.combo>1){
      worldNotice('🥁 BOOM ×'+res.combo+'! Keep hitting the drum!');
    }else{
      worldNotice(res.rehearsing?'🥁 BOOM! You struck the World’s Largest Drum on Hull Field!':'🥁 BOOM! World’s Largest Drum · Hit 3× for a 360° spin!');
    }
    nextHud=0;
    return res;
  }
  drumHitButton?.addEventListener('click',hitBigDrum);
  const passport=createCampusPassport({
    dialog:passportDialog,
    toastEl:$('#passport-toast'),
    cardEl:$('#landmark-card'),
    onSummonSpecial:()=>{if(!playing)start();enterSpecialDrive(true);},
  });
  passportButton.addEventListener('click',()=>{if(playing){passport.render();open(passportDialog);}});
  function canUseFootball(){
    return playing&&!indoors&&!bus&&!riding&&!anchor&&!isCaught()&&!policeChase&&ampmArrest===null&&
      !dialogMap.open&&!settings.open&&!chatDialog.open&&!studentDialog.open&&!paintDialog.open&&!characterDialog.open&&!dieDialog.open&&!story?.modal;
  }
  function toggleFootball(){
    if(!canUseFootball())return false;
    const acted=woodStreetFootball.toggleJoin(position,worldNotice);
    if(acted){if(woodStreetFootball.status(position).joined)passport.earn('west-wood');nextHud=0;}
    return acted;
  }
  function throwFootball(){
    if(!canUseFootball())return false;
    const acted=woodStreetFootball.throwFromPlayer(position,yaw,worldNotice);
    if(acted){emote(punchFlag);nextHud=0;}
    return acted;
  }
  function renderDieTeammates(){
    const mates=woodStreetFootball.dieTeammates();
    if(!mates.some(m=>m.name===selectedDieTeammate)&&mates.length)selectedDieTeammate=mates[0].name;
    dieTeammateGrid.innerHTML='';
    for(const m of mates){
      const btn=document.createElement('button');
      btn.type='button';
      btn.className='die-mate-card';
      btn.setAttribute('role','option');
      btn.setAttribute('aria-selected',String(m.name===selectedDieTeammate));
      btn.innerHTML=`<strong>${m.name}</strong><span>${m.major}</span><em>${m.tag}</em>`;
      btn.addEventListener('click',()=>{
        selectedDieTeammate=m.name;
        for(const el of dieTeammateGrid.children)el.setAttribute('aria-selected',String(el===btn));
      });
      btn.addEventListener('dblclick',()=>{
        selectedDieTeammate=m.name;
        beginDieMatch(selectedDieTeammate);
      });
      dieTeammateGrid.appendChild(btn);
    }
  }
  function openDieDialog(){
    if(!playing||indoors||bus||riding||anchor||isCaught()||policeChase||ampmArrest!==null||story?.modal)return false;
    const ds=woodStreetFootball.dieStatus(position);
    if(ds.isNight){worldNotice('Everyone from West Wood is in line under the Harry’s mural right now!');return false;}
    if(!ds.near&&!ds.active)return false;
    renderDieTeammates();
    open(dieDialog);
    return true;
  }
  function beginDieMatch(teammateName=selectedDieTeammate){
    if(dieDialog.open)dieDialog.close();
    const res=woodStreetFootball.startDieMatch(teammateName,position,worldNotice);
    if(!res?.ok)return false;
    position.set(res.spawnX,world.ground(res.spawnX,res.spawnZ)+.3,res.spawnZ);
    velocity.set(0,0,0);
    yaw=res.spawnYaw;pitch=-0.19;
    avatar.model.rotation.y=Math.PI-yaw;
    grounded=true;snapCamera=true;
    passport.earn('west-wood');
    nextHud=0;
    syncDieHud();
    return true;
  }
  function runDieAction(){
    if(!canUseFootball())return false;
    const res=woodStreetFootball.dieAction(position,yaw,worldNotice);
    if(res.acted){
      if(res.type==='toss'||res.type==='catch')emote(res.type==='catch'?waveFlag:punchFlag);
      nextHud=0;
      syncDieHud();
      return true;
    }
    return false;
  }
  function leaveDieGame(){
    const left=woodStreetFootball.leaveDieMatch(worldNotice,false);
    if(left){nextHud=0;syncDieHud();}
    return left;
  }
  function syncDieHud(){
    const ds=canUseFootball()?woodStreetFootball.dieStatus(position):{near:false,active:false,meterType:'none'};
    dieHud.hidden=!ds.active;
    if(!ds.active)return;
    const youText=`YOU & ${ds.teammateName.toUpperCase()}`;
    if(dieYouLabel.textContent!==youText)dieYouLabel.textContent=youText;
    if(dieYouScore.textContent!==String(ds.youScore))dieYouScore.textContent=String(ds.youScore);
    if(dieOppScore.textContent!==String(ds.oppScore))dieOppScore.textContent=String(ds.oppScore);
    if(dieTurnBadge.textContent!==ds.turnLabel)dieTurnBadge.textContent=ds.turnLabel;
    if(dieCallout.textContent!==ds.callout)dieCallout.textContent=ds.callout;
    const showMeter=ds.meterType==='aim'||ds.meterType==='catch';
    dieMeterWrap.hidden=!showMeter;
    if(showMeter){
      dieMeterTrack.dataset.mode=ds.meterType;
      const pct=ds.meterType==='aim'?((ds.meterPos+1)*50):(ds.meterPos*100);
      dieMeterPin.style.left=T.MathUtils.clamp(pct,2,98).toFixed(2)+'%';
      const hint=ds.meterType==='aim'?'Press X or Space in the gold center to plunk / sink!':'Press X or Space in the green/gold catch zone!';
      if(dieMeterHint.textContent!==hint)dieMeterHint.textContent=hint;
    }
    dieActionButton.hidden=!ds.canAct;
    if(ds.canAct){
      const lbl=ds.actionLabel+' ';
      if(dieActionButton.firstChild.textContent!==lbl)dieActionButton.firstChild.textContent=lbl;
    }
  }
  footballJoinButton.addEventListener('click',toggleFootball);
  footballThrowButton.addEventListener('click',throwFootball);
  diePlayButton.addEventListener('click',()=>woodStreetFootball.dieStatus(position).active?leaveDieGame():openDieDialog());
  dieStartButton.addEventListener('click',()=>beginDieMatch(selectedDieTeammate));
  dieActionButton.addEventListener('click',runDieAction);
  dieSwitchButton.addEventListener('click',openDieDialog);
  dieLeaveButton.addEventListener('click',leaveDieGame);
  function positionForSport(res){
    if(!res?.ok||res.spawnX===undefined)return;
    position.set(res.spawnX,world.ground(res.spawnX,res.spawnZ)+.3,res.spawnZ);
    velocity.set(0,0,0);
    yaw=res.spawnYaw;pitch=-0.08;
    avatar.model.rotation.y=Math.PI-yaw;
    grounded=true;snapCamera=true;
  }
  function toggleSportsGame(){
    if(!canUseFootball())return false;
    const res=neighborhood.sports.toggleJoin(position,worldNotice);
    if(!res?.ok)return false;
    if(res.joined)positionForSport(res);
    nextHud=0;syncSportsHud();
    return true;
  }
  function joinSportById(id){
    if(!playing)return false;
    const res=neighborhood.sports.joinById(id,worldNotice);
    if(!res?.ok)return false;
    positionForSport(res);
    nextHud=0;syncSportsHud();
    return true;
  }
  function runSportsAction(){
    if(!canUseFootball())return false;
    const res=neighborhood.sports.triggerAction(position,yaw,worldNotice);
    if(res?.acted){
      emote(res.type==='catch'?waveFlag:punchFlag);
      nextHud=0;syncSportsHud();
      return true;
    }
    return false;
  }
  function leaveSportsGame(){
    const left=neighborhood.sports.leaveGame(worldNotice,false);
    if(left){nextHud=0;syncSportsHud();}
    return left;
  }
  function syncSportsHud(){
    const st=canUseFootball()?neighborhood.sports.status(position):{near:false,active:false};
    sportsHud.hidden=!st.active;
    if(!st.active)return;
    const badge=`${st.icon} ${st.label}`;
    if(sportsTitleBadge.textContent!==badge)sportsTitleBadge.textContent=badge;
    if(sportsYouScore.textContent!==st.scoreA)sportsYouScore.textContent=st.scoreA;
    if(sportsOppScore.textContent!==st.scoreB)sportsOppScore.textContent=st.scoreB;
    if(sportsCallout.textContent!==st.callout)sportsCallout.textContent=st.callout;
    sportsActionButton.hidden=!st.canAct;
    if(st.canAct){
      const lbl=st.actionLabel+' ';
      if(sportsActionButton.firstChild.textContent!==lbl)sportsActionButton.firstChild.textContent=lbl;
    }
  }
  sportsJoinButton.addEventListener('click',toggleSportsGame);
  sportsActionButton.addEventListener('click',runSportsAction);
  sportsLeaveButton.addEventListener('click',leaveSportsGame);
  function squirrelNearby(){
    return playing&&!story?.active&&!indoors&&grounded&&!riding&&!bus&&!anchor&&!isCaught()&&
      !policeChase&&ampmArrest===null&&squirrels.nearby(position);
  }
  function meetSquirrel(){
    if(!squirrelNearby()||!squirrels.collect(position))return;
    worldNotice('You met a campus squirrel.');
    if(squirrels.found>=3)passport.earn('squirrel-hunter');
    nextHud=0;
  }
  squirrelButton.addEventListener('click',meetSquirrel);
  function nearDoor(room=phi){
    if(indoorRoom&&indoorRoom!==room)return false;
    if((indoorRoom===phi||indoorRoom===walc)&&room.level!=='main')return false;
    const point=indoors?room.exit:room===phi?phiExterior:room===walc?walc.exterior:ampmDoorPoint;
    const surface=indoors?room.floor:world.ground(position.x,position.z);
    return Math.abs(position.y-surface)<1.8&&playing&&!riding&&!bus&&!anchor&&!isCaught()&&
      ampmArrest===null&&!policeChase&&distanceTo(point)<(indoors?1.8:room===phi?3.3:3.0);
  }
  function useDoor(){
    if(!nearDoor())return;
    if(indoors){crossDoor(phi,false);return;}
    if(phiEntry.open)return;
    phiForm.reset();
    phiAnswer.disabled=phiSubmit.disabled=true;
    phiFeedback.textContent='';
    velocity.set(0,0,0);
    open(phiEntry);
  }
  phiForm.addEventListener('change',event=>{
    if(event.target.name!=='question')return;
    phiAnswer.value='';
    phiAnswer.disabled=phiSubmit.disabled=false;
    phiFeedback.textContent='';
    phiAnswer.focus();
  });
  phiAnswer.addEventListener('input',()=>{phiFeedback.textContent='';});
  phiForm.addEventListener('submit',event=>{
    event.preventDefault();
    if(!phiEntry.open||indoors||!nearDoor())return;
    const question=new FormData(phiForm).get('question');
    const answers={password:'morrison',immortal:'varun rao'};
    const answer=phiAnswer.value.trim().replace(/\s+/g,' ').toLowerCase();
    if(!Object.hasOwn(answers,question)||answer!==answers[question]){
      phiFeedback.textContent='That answer is incorrect. Try again or choose the other question.';
      phiAnswer.focus();phiAnswer.select();
      return;
    }
    phiEntry.close();
    crossDoor(phi,true);
  });
  function crossDoor(room,enter){
    const [x,z]=enter?room.spawn:room===phi?phiExterior:room===walc?walc.exterior:ampmDoorPoint;
    const [targetX,targetZ]=enter?room.lookAt:room===walc?[x-5,z]:room===phi?[x,z-5]:[x,z+5];
    setIndoors(enter?room:null);
    clear();resetEmotes();velocity.set(0,0,0);guide.clear();
    position.set(x,enter?room.floor+.30:world.ground(x,z)+.3,z);
    yaw=Math.atan2(targetX-x,z-targetZ);pitch=-.02;
    avatar.model.rotation.y=Math.PI-yaw;
    grounded=true;focus=room===phi?(enter?'Phi Delta Theta · '+phi.label:'Phi Delta Theta'):room===walc?'WALC':'AM:PM General Store';nextHud=0;
    if(enter){pete.reset(true);sound.silence();special.silence();fireDept.silence();flyable.silence();parachute.cancel();parachute.silence();bigDrum.silence();morphDudes.silence();campusMusic.silence();fountainRun.silenceAudio();}
  }
  phiDoor.addEventListener('click',useDoor);
  function finishWalcCrossing(){
    if(!walcCrossing)return;
    walcCrossing=null;
    walcFade.hidden=true;
    walcFade.style.opacity='0';
    nextHud=0;
  }
  function useWalcDoor(){
    const enter=indoorRoom!==walc;
    const atDoor=nearDoor(walc);
    if(!playing||walcCrossing||(enter&&!atDoor))return false;
    if(reducedMotion){
      crossDoor(walc,enter);
      return true;
    }
    walcCrossing={enter,atDoor,time:0,fromX:position.x,fromZ:position.z,passed:false};
    walcFade.hidden=false;
    walcDoor.hidden=true;
    clear();resetEmotes();velocity.set(0,0,0);
    if(atDoor){
      yaw=enter?Math.PI/2:-Math.PI/2;pitch=-.02;
      avatar.model.rotation.y=yaw;
    }
    return true;
  }
  function walkThroughWalc(nextX,nextZ){
    const leaving=indoorRoom===walc;
    if(!grounded||(leaving&&walc.level!=='main'))return false;
    const halfWidth=leaving?walc.exitHalfWidth-.2:.98;
    if(Math.abs(nextZ-walc.exterior[1])>halfWidth)return false;
    const threshold=leaving?23.53:walc.exterior[0];
    if(Math.abs(position.x-threshold)>1.4)return false;
    const crossing=leaving?nextX<=threshold&&nextX<position.x:
      nextX>=threshold&&nextX>position.x;
    return crossing&&nearDoor(walc)&&useWalcDoor();
  }
  function animateWalcCrossing(dt){
    const crossing=walcCrossing;
    if(!crossing)return;
    const {enter,atDoor,fromX,fromZ}=crossing;
    const t=Math.min(1,crossing.time+=dt/.82);
    let oldX=position.x,oldZ=position.z;
    if(t<.5){
      if(!atDoor){
        walcFade.style.opacity=String(T.MathUtils.smoothstep(t*2,.13,.92));
        return;
      }
      position.x=T.MathUtils.lerp(fromX,enter?walc.exterior[0]+.38:23.31,t*2);
      position.z=T.MathUtils.lerp(fromZ,walc.exterior[1],t*2);
    }else{
      if(!crossing.passed){
        crossDoor(walc,enter);
        crossing.passed=true;
        oldX=position.x;oldZ=position.z;
      }
      const startX=enter?walc.spawn[0]:walc.exterior[0];
      position.x=startX+(enter?.79:-.88)*(2*t-1);
      position.z=walc.exterior[1];
    }
    position.y=(indoors?walc.floor:world.ground(position.x,position.z))+.30;
    walking+=Math.hypot(position.x-oldX,position.z-oldZ);
    avatar.model.rotation.y=yaw;
    avatar.pose(walking,t<1,false,0,0,runtime);
    walcFade.style.opacity=String(T.MathUtils.smoothstep(1-Math.abs(t-.5)*2,.13,.92));
    if(t===1)finishWalcCrossing();
  }
  walcDoor.addEventListener('click',useWalcDoor);
  function respondToWalcCouchNpc(report){
    if(indoorRoom!==walc||walcCrossing||!walc.respondToCouchNpc(position,report))return;
    walcCouchActions.hidden=true;
    if(report)worldNotice('Reported to WALC staff.');
  }
  $('#walc-couch-report').addEventListener('click',()=>respondToWalcCouchNpc(true));
  $('#walc-couch-away').addEventListener('click',()=>respondToWalcCouchNpc(false));
  function changePhiFloor(stair){
    if(indoorRoom!==phi||!stair)return;
    const {at:[x,z],look:[targetX,targetZ]}=phi.useStair(stair);
    position.set(x,phi.floor+.30,z);
    resetEmotes();velocity.set(0,0,0);
    yaw=Math.atan2(targetX-x,z-targetZ);pitch=-.03;
    avatar.model.rotation.y=Math.PI-yaw;
    grounded=true;snapCamera=true;nextHud=0;
    focus='Phi Delta Theta · '+phi.label;
  }
  phiStairs.addEventListener('click',()=>changePhiFloor(phi.nearbyStair(position)));
  function useStoreDoor(){
    if(nearDoor(store))crossDoor(store,indoorRoom!==store);
  }
  storeDoor.addEventListener('click',useStoreDoor);
  const products=$('#ampm-products'), showId=$('#ampm-id'), bag=$('#ampm-bag');
  function resetCheckout(){
    pendingPurchase=null;products.hidden=false;showId.hidden=true;
    const items=Object.entries(shoppingBag).filter(([,count])=>count>0)
      .map(([item,count])=>count+' '+item+(count>1?'s':''));
    bag.hidden=!items.length;
    bag.textContent='Bag · '+items.join(' · ');
  }
  function canCheckout(){
    return indoorRoom===store&&ampmArrest===null&&!ampmResult.open&&distanceTo(store.checkout)<2.75;
  }
  function openCheckout(){
    if(!canCheckout())return;
    resetCheckout();
    velocity.set(0,0,0);
    open(shopDialog);
  }
  function buy(product){
    shoppingBag[product]++;
    shopDialog.close();
    worldNotice('Purchased '+(product==='snack'?'a snack':product==='beer'?'a beer':'a vape')+'.');
  }
  checkoutButton.addEventListener('click',openCheckout);
  products.addEventListener('click',event=>{
    const product=event.target.dataset.product;
    if(!canCheckout()||!product)return;
    if(product==='snack'){buy(product);return;}
    pendingPurchase=product;
    products.hidden=true;showId.hidden=false;
    $('#ampm-id-prompt').textContent='Can I see your ID for the '+product+'?';
    $('#ampm-real-id').focus();
  });
  $('#ampm-back').addEventListener('click',()=>{
    resetCheckout();products.querySelector('button').focus();
  });
  $('#ampm-real-id').addEventListener('click',()=>{
    if(canCheckout()&&pendingPurchase)buy(pendingPurchase);
  });
  $('#ampm-fake-id').addEventListener('click',()=>{
    if(!canCheckout()||!pendingPurchase)return;
    shopDialog.close();resetCheckout();clear();
    velocity.set(0,0,0);
    showAmpmArrest('checkout');
  });
  function openPaint(){
    if(!playing||riding||bus||anchor||!grounded||isCaught()||ampmArrest!==null)return;
    paintTarget=paint.aim(camera,position,indoors);
    if(!paintTarget){worldNotice('Aim at a nearby surface.');return;}
    painter.clear();paintFeedback.textContent='';
    open(paintDialog);
    velocity.set(0,0,0);
  }
  function sendPaintCleanup(){
    nextPaintCleanup=runtime+1;
    queuedCleanup=!online.sendEffect(['clear-paint',paint.own]);
    localStorage.setItem('purdue-paint-cleanup',queuedCleanup?'yes':'no');
  }
  function savePaint(ink){
    if(!paintTarget||!paintDialog.open)return;
    if(runtime<nextPaint){paintFeedback.textContent='Wait a moment before placing another painting.';return;}
    if(online.enabled){
      if(!online.sendEffect(['paint',paint.own,paintTarget.point,paintTarget.normal,ink])){
        paintFeedback.textContent='The room is reconnecting. Try again in a moment.';return;
      }
    }else paint.addLocal(paintTarget,ink,Date.now());
    nextPaint=runtime+1.6;
    paintDialog.close();
    worldNotice('Paint lasts one campus day.');
  }
  $('#paint-button').addEventListener('click',openPaint);
  function ignite(){
    if(indoors||bus||riding||isCaught()||ampmArrest!==null)return;
    const bowl=fires.nearby(position), now=online.whoseTime();
    if(!bowl||fires.burning(bowl.id,now))return;
    if(online.enabled){
      if(!online.sendEffect(['ignite',bowl.id]))worldNotice('The room is reconnecting. Try again in a moment.');
    }else fires.ignite(bowl.id,now);
  }
  igniteButton.addEventListener('click',ignite);

  $('#pete-retry').addEventListener('click',()=>{if(soundSetting.checked){sound.unlock();special.unlockAudio();fireDept.unlockAudio();bigDrum.unlockAudio();morphDudes.unlockAudio();campusMusic.unlock();fountainRun.unlockAudio();}travel(spawn);});
  $('#pete-disable').addEventListener('click',()=>{setPeteEnabled(false);travel(spawn);});
  caught.addEventListener('cancel',event=>event.preventDefault());
  chaseSetting.addEventListener('change',()=>setPeteEnabled(chaseSetting.checked));
  difficultySetting.addEventListener('change',()=>setPeteDifficulty(difficultySetting.value));
  peteToggle.addEventListener('click',()=>setPeteEnabled(!chaseSetting.checked));
  soundSetting.addEventListener('change',()=>{
    localStorage.setItem('purdue-pete-sound',soundSetting.checked?'on':'off');
    if(soundSetting.checked){sound.unlock();special.unlockAudio();fireDept.unlockAudio();bigDrum.unlockAudio();morphDudes.unlockAudio();campusMusic.unlock();fountainRun.unlockAudio();}else{sound.silence();special.silence();fireDept.silence();bigDrum.silence();morphDudes.silence();campusMusic.silence();fountainRun.silenceAudio();}
    syncPhiMusic();
  });
  $('#settings-button').addEventListener('click',()=>open(settings));
  $('#map-button').addEventListener('click',()=>open(dialogMap));
  infoKioskButton.addEventListener('click',()=>open(dialogMap));
  function togglePondSit(){
    if(!playing||indoors||bus||anchor||isCaught()||ampmArrest!==null||special.driving())return false;
    if(pondInteract.active()){
      pondInteract.standUp(position,velocity);
      nextHud=0;
      return true;
    }
    if(riding)dismount();
    resetEmotes();
    const seat=pondInteract.startSit(position,velocity);
    if(!seat)return false;
    yaw=Math.PI-seat.yaw;
    pitch=-.05;
    avatar.model.rotation.y=seat.yaw;
    nextHud=0;
    worldNotice(`Sitting at Sinninger Pond (${seat.label}) · Press G to dive in!`);
    return true;
  }
  function diveInPond(){
    if(!playing||indoors||bus||anchor||isCaught()||ampmArrest!==null||special.driving())return false;
    if(riding)dismount();
    resetEmotes();
    if(soundSetting.checked)fountainRun.unlockAudio();
    if(!pondInteract.startDive(position,velocity,worldNotice))return false;
    const dx=-31.15-position.x, dz=168.85-position.z;
    if(Math.hypot(dx,dz)>.2)yaw=Math.atan2(dx,-dz);
    pitch=-.12;
    nextHud=0;
    return true;
  }
  pondSitButton.addEventListener('click',togglePondSit);
  pondDiveButton.addEventListener('click',diveInPond);
  function drinkAtLionFountain(){
    if(!playing||indoors||bus||anchor||isCaught()||ampmArrest!==null||special.driving()||flyable.flying()||parachute.active())return false;
    if(!lionInteract.near(position))return false;
    if(riding)dismount();
    resetEmotes();
    if(soundSetting.checked)lionInteract.unlockAudio();
    const res=lionInteract.startDrink(position,velocity,{soundEnabled:soundSetting.checked,worldNotice});
    if(!res)return false;
    health=100;
    yaw=Math.PI-res.faceYaw;
    pitch=.06;
    avatar.model.rotation.y=res.faceYaw;
    nextHud=0;
    return true;
  }
  lionDrinkButton?.addEventListener('click',drinkAtLionFountain);
  const slayterSledButton=$('#slayter-sled');
  const earhartLukeActions=$('#earhart-luke-actions'), studentReportLuke=$('#student-report-luke');
  const modelPhiActions=$('#model-phi-actions');
  const ampmSleeperBtn=$('#ampm-sleeper-btn'), studentGiveAmpm=$('#student-give-ampm');
  const phiResidentRequests=$('#phi-resident-requests');
  function toggleSlayterSled(){
    if(!playing||indoors||bus||anchor||isCaught()||ampmArrest!==null||special.driving())return false;
    const sled=slayterSled();
    if(!sled)return false;
    if(sled.active()){
      sled.stop(position,velocity,worldNotice);
      nextHud=0;
      return true;
    }
    if(!sled.canSled(position,weather,world.snowCover.value))return false;
    if(riding)dismount();
    pondInteract.reset();
    resetEmotes();
    if(!sled.start(position,velocity,worldNotice))return false;
    yaw=Math.atan2(-750.15-position.x,position.z-(-372.70));
    pitch=-.14;
    nextHud=0;
    return true;
  }
  slayterSledButton.addEventListener('click',toggleSlayterSled);
  chatButton.addEventListener('click',()=>open(chatDialog));
  $('#chat-join').addEventListener('click',()=>{
    onlineSetting.checked=true;
    online.setEnabled(true);
  });
  function canSpeakNearby(){
    return playing&&!indoors&&!paintDialog.open&&!story?.modal&&grounded&&!riding&&!bus&&!anchor&&!isCaught()&&ampmArrest===null&&!slayterSled()?.active()&&
      !dialogMap.open&&!settings.open&&!chatDialog.open&&!studentDialog.open&&!canAcceptAmpmOffer();
  }
  function availableImCourt(){
    return playing&&!indoors&&!story?.active&&grounded&&!riding&&!bus&&!anchor&&!isCaught()&&
      ampmArrest===null&&!policeChase&&!flyable.flying()&&!parachute.active()&&!special.driving()?
      imCourtNearby(position.x,position.z):null;
  }
  imJoin.addEventListener('click',()=>{
    const court=availableImCourt();
    if(!court||document.querySelector('dialog[open]'))return;
    document.exitPointerLock?.();
    clear();
    velocity.set(0,0,0);
    imSports.start(court);
  });
  function challengeFraternity(greeter){
    if(!greeter||!canSpeakNearby()||story?.active||policeChase||special.driving()||
      flyable.flying()||parachute.active()||document.querySelector('dialog[open]'))return;
    $('#fraternity-name').textContent=greeter.displayName;
    fraternityForm.reset();
    open(fraternityDialog);
    if(!fraternityDialog.open)return;
    challenger=greeter;
    greeter.armed=false;
    velocity.set(0,0,0);
  }
  fraternityDialog.addEventListener('cancel',event=>event.preventDefault());
  fraternityForm.addEventListener('submit',event=>{
    event.preventDefault();
    if(!challenger)return;
    const askedToEnter=event.submitter?.value==='ask-to-enter';
    if(!askedToEnter&&fiveBrotherNames(new FormData(fraternityForm).getAll('brother')))worldNotice('The pledge lets you pass.');
    else{
      challenger.punchAt=runtime;
      health=Math.max(1,health-18);
      lastHeat=runtime;
      impact=.55;
      worldNotice(challenger.displayName+': “Fuck off”');
    }
    challenger=null;
    fraternityDialog.close();
    nextHud=0;
  });
  function canApproachEarhartLuke(){
    return !policeChase&&!photoMode.active&&neighborhood.earhartLuke.nearby(position)&&canSpeakNearby();
  }
  function canApproachModelPhi(){
    return !policeChase&&!photoMode.active&&!story?.active&&neighborhood.modelPhi.nearby(position)&&canSpeakNearby();
  }
  function canApproachAmpmSleeper(){
    return !policeChase&&!photoMode.active&&!special.driving()&&!flyable.flying()&&neighborhood.ampmSleeper.nearby(position)&&canSpeakNearby();
  }
  function nextBagItem(){
    if(shoppingBag.snack>0)return 'snack';
    if(shoppingBag.beer>0)return 'beer';
    if(shoppingBag.vape>0)return 'vape';
    return null;
  }
  function studentNearby(){
    if(!canSpeakNearby())return null;
    const fireSpeaker=fireDept.nearbySpeaker(position);
    if(fireSpeaker)return fireSpeaker;
    const walking=pedestrians.nearby(position);
    const range=walking?position.distanceToSquared(walking.position):4.5**2;
    const hood=neighborhood.nearby(position,range);
    const nextRange=hood?position.distanceToSquared(hood.position):range;
    const fbNear=woodStreetFootball.nearby(position,nextRange);
    const drumRange=fbNear?position.distanceToSquared(fbNear.position):nextRange;
    const slayterNear=slayterResult()?.nearby(position);
    const morphRange=(walking||hood||fbNear)?drumRange:6.8*6.8;
    return morphDudes.nearby(position,morphRange)??bigDrum.nearby(position,Math.max(drumRange,6.8*6.8))??slayterNear??fbNear??hood??walking;
  }
  function nearbyPhiResident(){
    return indoorRoom===phi&&playing&&!paintDialog.open&&!studentDialog.open&&!dialogMap.open&&
      !settings.open&&!chatDialog.open&&!photoMode.active&&!story?.modal?phi.nearbyResident(position):null;
  }
  function talk(){
    const resident=nearbyPhiResident();
    if(resident){
      $('#student-heading').textContent=resident.name;
      $('#student-major').textContent='Phi Delta Theta';
      $('#student-line').textContent='Hey. What do you need?';
      studentReply.hidden=studentReportLuke.hidden=studentGiveAmpm.hidden=true;
      phiResidentRequests.hidden=false;
      talking=null;
      open(studentDialog);
      velocity.set(0,0,0);
      return;
    }
    phiResidentRequests.hidden=true;
    if(canApproachModelPhi()){
      talkToModelPhi();
      return;
    }
    if(canApproachEarhartLuke()){
      talkToEarhartLuke();
      return;
    }
    if(canApproachAmpmSleeper()){
      const item=!neighborhood.ampmSleeper.helped()?nextBagItem():null;
      if(item)giveToAmpmSleeper(item);
      else talkToAmpmSleeper();
      return;
    }
    const student=studentNearby();
    if(!student)return;
    const fireOverride=!student.profile.major?.name?.includes('Purdue Fire Dept')&&!student.profile.major?.name?.includes('Resident')?fireDept.fireDialogue(position):null;
    const {name,major}=student.profile;
    const complaint=fireOverride?fireOverride.complaint:student.profile.complaint;
    const activeStudent=fireOverride?{...student,profile:{...student.profile,complaint,reply:fireOverride.reply}}:student;
    $('#student-heading').textContent=name;
    $('#student-major').textContent=major.name;
    $('#student-line').textContent=complaint;
    studentReply.hidden=false;
    studentReportLuke.hidden=true;
    studentGiveAmpm.hidden=true;
    talking=activeStudent;
    open(studentDialog);
    velocity.set(0,0,0);
  }
  function talkToAmpmSleeper(){
    phiResidentRequests.hidden=true;
    if(!canApproachAmpmSleeper())return;
    const helped=neighborhood.ampmSleeper.helped();
    const item=nextBagItem();
    $('#student-heading').textContent=helped?'South St Friend':'Man Sleeping by AM:PM';
    $('#student-major').textContent='208 South St · Raised Planter';
    $('#student-line').textContent=helped
      ?'Thanks again for grabbing me that '+neighborhood.ampmSleeper.givenItem()+' from AM:PM. Stay warm out here — Boiler Up!'
      :'*yawn* Hey… sorry to ask, I’ve been crashing on this ledge by the tree. Think you could head up the brick steps into AM:PM and buy me a snack or a drink?';
    studentReply.hidden=true;
    studentReportLuke.hidden=true;
    studentGiveAmpm.hidden=helped||!item;
    if(!studentGiveAmpm.hidden)studentGiveAmpm.textContent='Give '+item+' from AM:PM';
    talking=null;
    open(studentDialog);
    velocity.set(0,0,0);
  }
  function giveToAmpmSleeper(item=nextBagItem()){
    if(!item||shoppingBag[item]<=0||neighborhood.ampmSleeper.helped())return;
    shoppingBag[item]--;
    const msg=neighborhood.ampmSleeper.giveItem(item);
    if(studentDialog.open)studentDialog.close();
    worldNotice(msg);
    nextHud=0;
  }
  function talkToEarhartLuke(){
    phiResidentRequests.hidden=true;
    if(!canApproachEarhartLuke())return;
    $('#student-heading').textContent='Luke';
    $('#student-major').textContent='Earhart Hall';
    $('#student-line').textContent='I keep a notebook of who gets back after quiet hours. I already have a page for you.';
    studentReply.hidden=true;
    studentReportLuke.hidden=false;
    studentGiveAmpm.hidden=true;
    talking=null;
    open(studentDialog);
    earhartLukeActions.hidden=true;
    velocity.set(0,0,0);
  }
  function talkToModelPhi(){
    if(!canApproachModelPhi())return;
    $('#student-heading').textContent='Model Phi';
    $('#student-major').textContent='After Hours at the Bell Tower';
    $('#student-line').textContent='“Doooooood. I wrote us a fanfic.” In his story, you catch Model Phi under the Bell Tower at midnight. He tries a pickup line, fumbles it, and makes you laugh. Then he asks if he can kiss you. When you say yes, he pulls you close and the kiss lasts through the last chime. “Chapter two?” he asks, going bright red. “I left that page blank for you.”';
    studentReply.hidden=studentReportLuke.hidden=studentGiveAmpm.hidden=phiResidentRequests.hidden=true;
    talking=null;
    open(studentDialog);
    modelPhiActions.hidden=true;
    velocity.set(0,0,0);
  }
  function reportEarhartLuke(){
    const talkingToLuke=studentDialog.open&&!studentReportLuke.hidden;
    if(!talkingToLuke&&!canApproachEarhartLuke())return;
    neighborhood.earhartLuke.report();
    earhartLukeActions.hidden=true;
    if(talkingToLuke)studentDialog.close();
    worldNotice('You reported Luke to your RA. He has been removed from the Earhart plaza.');
  }
  talkButton.addEventListener('click',talk);
  ampmSleeperBtn.addEventListener('click',()=>{
    const item=!neighborhood.ampmSleeper.helped()?nextBagItem():null;
    if(item)giveToAmpmSleeper(item);
    else talkToAmpmSleeper();
  });
  studentGiveAmpm.addEventListener('click',()=>giveToAmpmSleeper());
  $('#earhart-talk').addEventListener('click',talkToEarhartLuke);
  $('#earhart-report').addEventListener('click',reportEarhartLuke);
  $('#model-phi-talk').addEventListener('click',talkToModelPhi);
  $('#model-phi-ignore').addEventListener('click',()=>{
    if(!canApproachModelPhi())return;
    neighborhood.modelPhi.ignore(runtime);
    modelPhiActions.hidden=true;
    worldNotice('doooooooood');
  });
  studentReportLuke.addEventListener('click',reportEarhartLuke);
  phiResidentRequests.addEventListener('click',event=>{
    const request=event.target.closest('[data-phi-request]')?.dataset.phiRequest;
    if(!request||phiResidentRequests.hidden||!studentDialog.open)return;
    $('#student-line').textContent=request==='room'
      ?'Sure. I’ll tidy it up after this set.'
      :'Yeah, I can take your plates to the cafeteria when I’m done here.';
    phiResidentRequests.hidden=true;
    studentDialog.querySelector('[data-close]').focus();
  });
  studentDialog.addEventListener('close',()=>{
    if(!studentDialog.open){talking=null;phiResidentRequests.hidden=true;}
  });
  studentReply.addEventListener('click',()=>{
    if(!talking)return;
    $('#student-line').textContent=talking.profile.reply;
    studentReply.hidden=true;
    studentDialog.querySelector('[data-close]').focus();
  });
  function open(dialog){
    if(contextLost||isCaught()||ampmArrest!==null||policeChase)return;
    if(dialog.open){dialog.close();return;}
    document.exitPointerLock?.();
    clear();
    dialog.showModal();
    if(dialog===dialogMap)map.open(position,pete.marker(),special.pose(),bigDrum.pose());
    if(dialog===settings){time.value=clock;syncTimeUI();}
    if(dialog===chatDialog){
      const log=$('#chat-log');
      log.scrollTop=log.scrollHeight;
      if(online.connected)$('#chat-draft').focus();
    }
  }
  for(const button of document.querySelectorAll('[data-close]'))button.addEventListener('click',()=>button.closest('dialog').close());
  function syncTimeUI(){
    const locked=clockPreview!==null;
    timeResume.hidden=!locked;
    timeReadout.textContent=clockText(clock)+(locked?' · Locked':' · Auto');
    for(const btn of timePresetButtons){
      const val=Number(btn.dataset.time);
      btn.setAttribute('aria-pressed',String(locked&&Math.abs(clockPreview-val)<.2));
    }
    if(!locked)timeQuick.textContent='↻ Auto';
    else if(clockPreview>=6&&clockPreview<17)timeQuick.textContent='☀ Day';
    else if(clockPreview>=17&&clockPreview<20.2)timeQuick.textContent='🌇 Sunset';
    else timeQuick.textContent='☾ Night';
  }
  function setManualTime(hour,persist=true){
    clockPreview=T.MathUtils.clamp(hour,0,23.99);
    clock=clockPreview;
    time.value=clockPreview;
    if(persist)localStorage.setItem('purdue-time',String(clockPreview));
    syncTimeUI();
    nextHud=0;
  }
  function clearManualTime(){
    clockPreview=null;
    localStorage.removeItem('purdue-time');
    clock=runningClock(online.whoseTime());
    time.value=clock;
    syncTimeUI();
    nextHud=0;
  }
  time.addEventListener('input',()=>setManualTime(Number(time.value)));
  for(const btn of timePresetButtons)btn.addEventListener('click',()=>setManualTime(Number(btn.dataset.time)));
  timeResume.addEventListener('click',clearManualTime);
  const quickCycle=[12.5,18.75,22.5,null];
  timeQuick.addEventListener('click',()=>{
    const idx=clockPreview===null?3:clockPreview>=6&&clockPreview<17?0:clockPreview>=17&&clockPreview<20.2?1:2;
    const next=quickCycle[(idx+1)%quickCycle.length];
    if(next===null)clearManualTime();else setManualTime(next);
  });
  syncTimeUI();
  quality.addEventListener('change',()=>{localStorage.setItem('purdue-quality',quality.value);qualityScale=1;autoTierOffset=0;slowWindows=0;resize();});
  jacket.addEventListener('change',()=>{
    localStorage.setItem('purdue-jacket',jacket.value);
    playerProfile=saveProfile({...playerProfile,topColor:jacket.value});
    characterStudio.setProfile(playerProfile);
    syncCharacterUI(playerProfile);
  });
  addEventListener('resize',resize);
  addEventListener('blur',clear);
  document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==canvas)clear();});
  addEventListener('keydown',event=>{
    if(story?.modal||dialogMap.open||settings.open||chatDialog.open||studentDialog.open||paintDialog.open||phiEntry.open||fraternityDialog.open||imDialog.open||shopDialog.open||characterDialog.open||passportDialog.open||dieDialog.open||photoMode.active||isCaught()||ampmArrest!==null)return;
    if(event.code==='KeyM'){event.preventDefault();open(dialogMap);return;}
    if(!playing)return;
    if(event.code==='KeyO'&&!event.repeat){event.preventDefault();photoMode.toggle(yaw);return;}
    if(event.code==='KeyL'&&story?.active&&!event.repeat){event.preventDefault();story.show();return;}
    if(event.code==='KeyT'&&!story?.active&&!event.repeat){event.preventDefault();open(chatDialog);return;}
    if(event.code==='KeyC'&&!event.repeat&&!flyable.flying()&&!parachute.active()){talk();return;}
    if(event.code==='KeyK'&&!event.repeat){meetSquirrel();return;}
    if(event.code==='KeyP'&&!event.repeat){openPaint();return;}
    if(event.code==='KeyB'&&!event.repeat){if(special.driving()){if(soundSetting.checked)special.unlockAudio();special.triggerBoost(2.4,soundSetting.checked);nextHud=0;}else ignite();return;}
    if(event.code==='KeyI'&&!event.repeat){if(indoorRoom===walc||nearDoor(walc))useWalcDoor();else if(nearDoor(store))useStoreDoor();else useDoor();return;}
    if(event.code==='KeyZ'&&!event.repeat&&!flyable.flying()&&!parachute.active())emote(crouchFlag);
    if(event.code==='KeyJ'&&!event.repeat)emote(punchFlag);
    if(event.code==='KeyV'&&!event.repeat)emote(waveFlag);
    if(event.code==='KeyY'&&!event.repeat&&!flyable.flying()&&!parachute.active())toggleDance();
    if(event.code==='Space'&&event.target.closest?.('#emote-menu'))return;
    if(['KeyQ','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code))event.preventDefault();
    pressed.add(event.code);
    if(event.code==='Space'&&!event.repeat){if(canUseFootball()&&woodStreetFootball.dieStatus(position).active&&woodStreetFootball.dieStatus(position).canAct){runDieAction();return;}const spSt=canUseFootball()?neighborhood.sports.status(position):null;if(spSt?.active&&spSt.spaceActs&&spSt.canAct){runSportsAction();return;}jump=true;}
    if(event.code==='Escape'&&flyable.flying()){event.preventDefault();exitFlyable();return;}
    if(event.code==='KeyE'&&!event.repeat){if(indoorRoom===phi)changePhiFloor(phi.nearbyStair(position));else if(indoors)openCheckout();else if(flyable.flying())exitFlyable();else if(special.driving())exitSpecialDrive();else if(!bus&&!riding&&flyable.nearestParked(position))enterFlyable(flyable.nearestParked(position).index);else if(!bus&&!riding&&special.nearPlayer(position)<=11.5)enterSpecialDrive(false);else if(!bus&&!closestBus()&&!anchor&&!isCaught()&&campusRealProps.nearbyInfoKiosk(position))open(dialogMap);else if(!bus&&!closestBus()&&!anchor&&!isCaught()&&(pondInteract.active()||(!riding&&pondInteract.findNearestSeat(position))))togglePondSit();else if(!bus&&!closestBus()&&!anchor&&!isCaught()&&!riding&&lionInteract.near(position))drinkAtLionFountain();else if(!bus&&!closestBus()&&canHitBigDrum())hitBigDrum();else ride();}
    if(event.code==='KeyF'&&!event.repeat){if(flyable.flying()){flightCockpitPov=!flightCockpitPov;flightLookYaw=0;flightLookPitch=0;snapCamera=true;worldNotice(flightCockpitPov?'Cockpit POV':'Chase Camera');}else if(bus?.leg===2&&bus.wait===0)joinParty();else if(canUseFootball()&&(woodStreetFootball.status(position).near||woodStreetFootball.status(position).joined))toggleFootball();else if(canUseFootball()&&(neighborhood.sports.status(position).near||neighborhood.sports.status(position).active))toggleSportsGame();else toggleFirstPerson();}
    if(event.code==='KeyR'&&!event.repeat){if(flyable.flying()){const r=flyable.alignOnRunway(flyable.activeIndex(),'next');if(r){flightLookYaw=0;flightLookPitch=0;lazy.updateProximity(r.x,r.z,{maxBuilds:12});lastCullX=Infinity;snapCamera=true;worldNotice('Lined up on KLAF '+r.runwayName+' · W/Shift throttle · Space to rotate!');}}else toggleScooter();}
    if(event.code==='KeyX'&&!event.repeat){if(canUseFootball()&&woodStreetFootball.dieStatus(position).active){runDieAction();}else if(canUseFootball()&&neighborhood.sports.status(position).active){runSportsAction();}else if(!throwFootball())throwSnowball();}
    if(event.code==='KeyG'&&!event.repeat){if(canUseFootball()&&woodStreetFootball.dieStatus(position).active)leaveDieGame();else if(!ampmPrompt.hidden)acceptAmpmOffer();else if(slayterSled()?.active()||slayterSled()?.canSled(position,weather,world.snowCover.value))toggleSlayterSled();else if(pondInteract.canDiveFrom(position))diveInPond();else if(canUseFootball()&&woodStreetFootball.dieStatus(position).near)openDieDialog();else acceptAmpmOffer();}
    if(event.code==='KeyH'&&!event.repeat){if(flyable.flying()){const on=flyable.toggleLandingLight();worldNotice(on?'Landing light ON':'Landing light OFF');}else if(special.driving())special.honk(position,yaw,soundSetting.checked);else if(!ampmPrompt.hidden)declineAmpmOffer();else if(canHitBigDrum())hitBigDrum();else declineAmpmOffer();}
  });
  addEventListener('keyup',event=>pressed.delete(event.code));
  function turn(dx,dy){
    if(flyable.flying()){
      flightLookYaw+=dx*.0036;
      if(flightCockpitPov){
        flightLookYaw=T.MathUtils.clamp(flightLookYaw,-2.15,2.15);
        flightLookPitch=T.MathUtils.clamp(flightLookPitch-dy*.003,-.58,.75);
      }else{
        flightLookPitch=T.MathUtils.clamp(flightLookPitch-dy*.003,-.82,.52);
      }
      return;
    }
    yaw+=dx*.003;pitch=T.MathUtils.clamp(pitch-dy*.0028,-.72,.72);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!playing||isCaught()||ampmArrest!==null||e.button!==0||document.pointerLockElement===canvas)return;
    canvas.setPointerCapture(e.pointerId);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};
  });
  document.addEventListener('mousemove',e=>{if(playing&&document.pointerLockElement===canvas)turn(e.movementX,e.movementY);});
  canvas.addEventListener('pointermove',e=>{
    if(isCaught()||!pointer||pointer.id!==e.pointerId||document.pointerLockElement===canvas)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    pointer.distance+=Math.hypot(dx,dy);
    turn(dx,dy);pointer.x=e.clientX;pointer.y=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{
    if(pointer?.id!==e.pointerId)return;
    const lock=e.pointerType==='mouse'&&pointer.distance<5;
    pointer=null;
    if(lock)canvas.requestPointerLock?.()?.catch(()=>{});
  });
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
    if(pointer?.id===e.pointerId)pointer=null;
  });
  const stickNode=$('#stick');
  function steer(e){
    const r=stickNode.getBoundingClientRect();
    stick.x=T.MathUtils.clamp((e.clientX-r.left-r.width/2)/35,-1,1);
    stick.z=T.MathUtils.clamp((e.clientY-r.top-r.height/2)/35,-1,1);
    $('#stick i').style.transform='translate('+stick.x*25+'px,'+stick.z*25+'px)';
  }
  stickNode.addEventListener('pointerdown',e=>{try{stickNode.setPointerCapture(e.pointerId);}catch{}steer(e);});
  stickNode.addEventListener('pointermove',e=>{if(stickNode.hasPointerCapture?.(e.pointerId)||e.buttons)steer(e);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])stickNode.addEventListener(event,()=>{
    stick.x=stick.z=0;$('#stick i').style.transform='';
  });
  function bindTouchHold(el,onChange,onDown){
    if(!el)return;
    el.addEventListener('pointerdown',e=>{e.preventDefault();try{el.setPointerCapture?.(e.pointerId);}catch{}el.classList.add('held');onChange(true);onDown?.();});
    const end=()=>{el.classList.remove('held');onChange(false);};
    for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,end);
  }
  bindTouchHold($('#touch-jump'),v=>{touchJumpHeld=v;},()=>{jump=true;});
  $('#touch-bus').addEventListener('pointerdown',e=>{e.preventDefault();ride();});
  $('#touch-scooter').addEventListener('click',toggleScooter);
  throwButton.addEventListener('click',throwSnowball);
  bindTouchHold($('#touch-web'),v=>{touchWebHeld=v;});
  bindTouchHold($('#touch-thr-up'),v=>{touchThrUp=v;if(v&&soundSetting.checked)flyable.unlockAudio();});
  bindTouchHold($('#touch-thr-dn'),v=>{touchThrDn=v;});
  bindTouchHold($('#touch-para-slow'),v=>{touchParaSlow=v;});
  bindTouchHold($('#touch-para-fast'),v=>{touchParaFast=v;});
  $('#touch-flight-pov')?.addEventListener('click',()=>{
    if(!flyable.flying())return;
    flightCockpitPov=!flightCockpitPov;flightLookYaw=0;flightLookPitch=0;snapCamera=true;
    worldNotice(flightCockpitPov?'Cockpit POV':'Chase Camera');
  });
  $('#touch-flight-rwy')?.addEventListener('click',()=>{
    if(!flyable.flying())return;
    const r=flyable.alignOnRunway(flyable.activeIndex(),'next');
    if(r){flightLookYaw=0;flightLookPitch=0;lazy.updateProximity(r.x,r.z,{maxBuilds:12});lastCullX=Infinity;snapCamera=true;worldNotice('Lined up on KLAF '+r.runwayName+' · Hold Thr+ · Stick up to rotate!');}
  });
  $('#touch-flight-light')?.addEventListener('click',()=>{
    if(!flyable.flying())return;
    const on=flyable.toggleLandingLight();
    worldNotice(on?'Landing light ON':'Landing light OFF');
  });
  $('#touch-para-pov')?.addEventListener('click',toggleFirstPerson);
  $('#touch-special-pov')?.addEventListener('click',toggleFirstPerson);
  $('#touch-special-horn')?.addEventListener('click',()=>{
    if(!special.driving())return;
    if(soundSetting.checked)special.unlockAudio();
    special.honk(position,yaw,soundSetting.checked);
  });
  $('#bus-party').addEventListener('click',joinParty);
  function joinParty(){
    if(bus?.leg===2&&bus.wait===0){
      busParty=1;
      nextHud=0;
    }
  }
  function closestBus(){
    return transit.buses.find(b=>b.wait>0&&Math.hypot(b.x-position.x,b.z-position.z)<15);
  }
  function ride(){
    if(indoors||isCaught()||ampmArrest!==null||policeChase||flyable.flying()||special.driving()||parachute.active())return;
    if(bus){
      if(bus.wait<=0)return;
      const stop=poi.find(p=>p.name===transit.destinations[bus.arrived]);
      travel(stop);
    }else{
      bus=closestBus();
      if(bus){dismount();resetEmotes();anchor=null;busParty=0;velocity.set(0,0,0);passport.earn('campus-bus');syncModeClasses();nextHud=0;}
    }
  }
  function dismount(){
    if(!riding)return;
    riding=false;scooter.visible=false;scooterLean=0;scooter.rotation.z=0;document.body.classList.remove('riding');
    position.y-=.24;
    avatar.relaxed();driveSpeed=0;
    $('#touch-jump').textContent=special.driving()?'Brake':'Jump';
    $('#touch-scooter').textContent='Scooter';
    nextHud=0;
  }
  function toggleScooter(){
    if(!playing||indoors||isCaught()||ampmArrest!==null||policeChase||bus||flyable.flying()||special.driving()||parachute.active())return;
    if(pondInteract.active())pondInteract.standUp(position,velocity);
    if(riding){dismount();return;}
    if(!grounded||position.y-world.ground(position.x,position.z)>1.4)return;
    resetEmotes();riding=true;anchor=null;document.body.classList.add('riding');driveHeading=avatar.model.rotation.y;driveSpeed=0;
    position.y+=.24;
    $('#reticle').classList.remove('ready');
    velocity.set(0,0,0);
    $('#touch-jump').textContent='Brake';
    $('#touch-scooter').textContent='Dismount';
    nextHud=0;
  }
  function canAcceptAmpmOffer(){
    return playing&&!indoors&&!policeChase&&ampmArrest===null&&!declinedAmpmOffer&&!isCaught()&&
      !bus&&!riding&&!anchor&&grounded&&!dialogMap.open&&!settings.open&&!chatDialog.open&&!studentDialog.open&&
      distanceToAmpmGuest(position)<ampmOfferDistance&&
      position.y-world.ground(position.x,position.z)<1.5;
  }
  function declineAmpmOffer(){
    if(ampmPrompt.hidden)return;
    declinedAmpmOffer=true;ampmPrompt.hidden=true;
  }
  function acceptAmpmOffer(){
    if(ampmPrompt.hidden||!canAcceptAmpmOffer())return;
    resetEmotes();ampmArrest=runtime;
    ampmPrompt.hidden=true;clear();guide.clear();velocity.set(0,0,0);
    pete.reset(true);sound.silence();escapeUntil=0;
    document.exitPointerLock?.();
    yaw=Math.atan2(ampmOfficerPoint.x-position.x,position.z-ampmOfficerPoint.z);
    pitch=-.08;avatar.model.rotation.y=Math.PI-yaw;nextHud=0;
  }
  $('#ampm-accept').addEventListener('click',acceptAmpmOffer);
  $('#ampm-decline').addEventListener('click',declineAmpmOffer);
  function showAmpmArrest(cause){
    $('#ampm-arrest-title').textContent=cause==='checkout'?'Arrested inside AM:PM':'Arrested outside AM:PM';
    $('#ampm-arrest-message').textContent=cause==='checkout'?
      'The clerk rejected the fake ID. You were arrested at the checkout.':cause==='recaptured'?
      'The officers caught up with you.':'The officers have you in custody.';
    ampmRun.hidden=cause!=='street';
    ampmResult.showModal();
    if(!ampmRun.hidden)ampmRun.focus();
    nextHud=0;
  }
  ampmRun.addEventListener('click',()=>{
    ampmResult.close();
    ampmArrest=null;declinedAmpmOffer=true;policeChase=true;
    neighborhood.ampm.beginChase();
    clear();velocity.set(0,0,0);
    yaw=Math.atan2(position.x-ampmOfficerPoint.x,ampmOfficerPoint.z-position.z);
    pitch=-.05;avatar.model.rotation.y=Math.PI-yaw;
    nextHud=0;
  });
  $('#ampm-retry').addEventListener('click',()=>travel(spawn));
  ampmResult.addEventListener('cancel',event=>event.preventDefault());

  function snowing(){return weather.kind==='snow'&&weather.strength>.04;}
  function showSnowMessage(text){
    $('#snow-message').textContent=text;snowMessageUntil=runtime+1.9;
  }
  function throwSnowball(){
    if(!playing||indoors||!snowing()||bus||isCaught()||policeChase||ampmArrest!==null||dialogMap.open||settings.open||runtime<nextThrow)return;
    nextThrow=runtime+.56;
    const heading=Math.atan2(Math.sin(yaw),Math.cos(yaw));
    const lift=T.MathUtils.clamp(pitch+.095,-.37,.78);
    const origin=[position.x+.63*Math.sin(heading),position.y+1.47,position.z-.63*Math.cos(heading)];
    projectiles.toss(origin,heading,lift);
    online.toss(origin,heading,lift);
  }
  function climate(){
    const wall=online.whoseTime();
    clock=clockPreview??(liveWeather.enabled?liveWeather.hour():runningClock(wall));
    if(runtime>=nextClimate){
      nextClimate=runtime+.12;
      weather=weatherOverride??liveWeather.weather()??campusWeather(wall);
    }
  }
  const boundMinX=west+6, boundMaxX=east-6, boundMinZ=north+6, boundMaxZ=south-6, boundVel=[0,0];
  const apMinX=AIRPORT_BOUNDS[0]+6, apMinZ=AIRPORT_BOUNDS[1]+6, apMaxX=AIRPORT_BOUNDS[2]-6, apMaxZ=AIRPORT_BOUNDS[3]-6;
  // Downtown Lafayette east playable pocket extending 1 block east along Ferry St to 302 Ferry St (The Blind Pig) & 201 Main St
  const lafMinX=1572, lafMinZ=888, lafMaxX=1702, lafMaxZ=1148;
  const rectDist=(x,z,x0,z0,x1,z1)=>Math.min(x-x0,x1-x,z-z0,z1-z);
  function boundaryDistance(x,z){
    return Math.max(
      rectDist(x,z,boundMinX,boundMinZ,boundMaxX,boundMaxZ),
      rectDist(x,z,apMinX,apMinZ,apMaxX,apMaxZ),
      rectDist(x,z,lafMinX,lafMinZ,lafMaxX,lafMaxZ)
    );
  }
  function clampPlayable(x,z,margin=0){
    const x0A=boundMinX-margin, z0A=boundMinZ-margin, x1A=boundMaxX+margin, z1A=boundMaxZ+margin;
    const x0B=apMinX-margin, z0B=apMinZ-margin, x1B=apMaxX+margin, z1B=apMaxZ+margin;
    const x0C=lafMinX-margin, z0C=lafMinZ-margin, x1C=lafMaxX+margin, z1C=lafMaxZ+margin;
    if(rectDist(x,z,x0A,z0A,x1A,z1A)>=0||rectDist(x,z,x0B,z0B,x1B,z1B)>=0||rectDist(x,z,x0C,z0C,x1C,z1C)>=0)return [x,z];
    const ax=T.MathUtils.clamp(x,x0A,x1A), az=T.MathUtils.clamp(z,z0A,z1A);
    const bx=T.MathUtils.clamp(x,x0B,x1B), bz=T.MathUtils.clamp(z,z0B,z1B);
    const cx=T.MathUtils.clamp(x,x0C,x1C), cz=T.MathUtils.clamp(z,z0C,z1C);
    const dA=Math.hypot(x-ax,z-az), dB=Math.hypot(x-bx,z-bz), dC=Math.hypot(x-cx,z-cz);
    if(dC<=dA&&dC<=dB)return [cx,cz];
    return dA<=dB?[ax,az]:[bx,bz];
  }
  function boundaryProximity(x,z){
    return (flyable.flying()||parachute.active())?0:T.MathUtils.clamp(1-boundaryDistance(x,z)/45,0,1);
  }
  function cushionBoundary(dt,vx,vz){
    const pad=20;
    const d=boundaryDistance(position.x,position.z);
    if(d>=pad){boundVel[0]=vx;boundVel[1]=vz;return boundVel;}
    const t=T.MathUtils.clamp(1-d/pad,0,1);
    const eps=1.0;
    const gx=boundaryDistance(position.x+eps,position.z)-boundaryDistance(position.x-eps,position.z);
    const gz=boundaryDistance(position.x,position.z+eps)-boundaryDistance(position.x,position.z-eps);
    const gl=Math.hypot(gx,gz)||1;
    const nx=gx/gl, nz=gz/gl;
    const outDot=-(vx*nx+vz*nz);
    if(outDot>0){
      const damp=Math.max(.15,1-t*dt*6);
      const reduce=outDot*(1-damp);
      vx+=nx*reduce; vz+=nz*reduce;
    }
    boundVel[0]=vx+nx*t*t*16*dt;
    boundVel[1]=vz+nz*t*t*16*dt;
    return boundVel;
  }
  function scooterPhysics(dt,forward,strafe){
    const brake=jump||touchJumpHeld||pressed.has('Space');
    jump=false;
    const throttle=T.MathUtils.clamp(forward,-1,1);
    const goal=brake?0:throttle*(throttle<0?4.3:15.5);
    const grip=weather.kind==='snow'?1.8:weather.kind==='rain'?2.4:3.1;
    driveSpeed=T.MathUtils.lerp(driveSpeed,goal,Math.min(1,dt*(brake?8:grip)));
    const steer=T.MathUtils.clamp(strafe,-1,1)*dt*(Math.abs(driveSpeed)>1.6?1.72:2.5);
    driveHeading-=steer * (driveSpeed<-.7?-1:1);
    yaw+=steer * (driveSpeed<-.7?-1:1);
    const [svx,svz]=cushionBoundary(dt,Math.sin(driveHeading)*driveSpeed,Math.cos(driveHeading)*driveSpeed);
    const [x,z]=clampPlayable(position.x+svx*dt,position.z+svz*dt);
    const floor=Math.max(world.ground(x,z)+.30,fountainRun.floorAt(x,z));
    if(blocked(x,z,floor)||Math.abs(floor-position.y+.24)>1.35)driveSpeed=0;
    else{
      position.set(x,floor+.24,z);
      if(fountainRun.resolveCollision(position,null)||lionInteract.resolveCollision(position,null))driveSpeed*=.35;
    }
    if(boundaryDistance(x,z)<.5)driveSpeed*=.6;
    velocity.set(svx,0,svz);
    const targetLean=reducedMotion?0:-T.MathUtils.clamp(strafe,-1,1)*Math.min(1,Math.abs(driveSpeed)/9)*.18;
    scooterLean=T.MathUtils.lerp(scooterLean,targetLean,Math.min(1,dt*10));
    avatar.model.rotation.y=driveHeading;
    scooter.visible=true;
    scooter.position.copy(position);scooter.position.y-=.24;
    scooter.rotation.y=driveHeading;
    scooter.rotation.z=scooterLean;
    walking+=Math.abs(driveSpeed)*dt;avatar.ride(walking);
    if(Math.abs(driveSpeed)>1)focus=null;
    sprinting=Math.abs(driveSpeed)>8;
  }
  const webTargets=world.buildings.filter(b=>b.top-b.y>7);
  function findAnchor(){
    let best=null,score=Infinity;
    for(const building of webTargets){
      const dx=building.x-position.x,dz=building.z-position.z,dy=building.top-position.y;
      const d=Math.hypot(dx,dz);
      if(d<7||d>110||dy<3||dy>65)continue;
      const dot=(dx*look.x+dz*look.z)/d;
      if(dot<.53)continue;
      const rank=(1-dot)*75+d*.30;
      if(rank<score){score=rank;best=building;}
    }
    return best?anchorCandidate.set(best.x,best.top+1,best.z):null;
  }
  function physics(dt){
    look.set(Math.sin(yaw),0,-Math.cos(yaw));
    if(bus){
      sprinting=false;position.copy(bus.model.position);
      position.y+=2.35;
      position.x+=Math.cos(bus.heading)*.92;position.z-=Math.sin(bus.heading)*.92;
      avatar.model.visible=false;
      return;
    }
    if(special.driving()){
      const forward=Number(pressed.has('KeyW')||pressed.has('ArrowUp'))-Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-stick.z;
      const strafe=Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft'))+stick.x;
      const brake=jump||touchJumpHeld||pressed.has('Space');jump=false;
      const boost=pressed.has('ShiftLeft')||pressed.has('ShiftRight');
      special.driveStep(dt,forward,strafe,brake,boost,blocked,world.bounds,soundSetting.checked);
      const cab=special.cabPose();
      position.set(cab.x,cab.y+1.8,cab.z);
      velocity.set(Math.sin(cab.heading)*cab.speed,0,Math.cos(cab.heading)*cab.speed);
      sprinting=Math.abs(cab.speed)>10;
      avatar.model.visible=false;
      if(Math.abs(cab.speed)>1)focus=null;
      return;
    }
    if(flyable.flying()){
      jump=false;
      const curPose=flyable.cockpitPose();
      const stickPitchUp=stick.z<-.12?Math.min(1,(-stick.z-.12)/.88):0;
      const stickPitchDn=stick.z>.12?Math.min(1,(stick.z-.12)/.88):0;
      const c=flyable.step(dt,{
        throttleUp:(pressed.has('KeyW')||pressed.has('ShiftLeft')||pressed.has('ShiftRight')||touchThrUp)?1:0,
        throttleDown:(pressed.has('KeyS')||touchThrDn)?1:0,
        turn:(pressed.has('KeyD')||pressed.has('ArrowRight')?1:0)-(pressed.has('KeyA')||pressed.has('ArrowLeft')?1:0)+stick.x,
        pitchUp:(pressed.has('Space')||pressed.has('ArrowUp'))?1:stickPitchUp,
        pitchDown:(pressed.has('ArrowDown')||pressed.has('KeyQ')||pressed.has('KeyC')||pressed.has('KeyZ')||pressed.has('ControlLeft')||pressed.has('ControlRight'))?1:stickPitchDn,
        brake:(pressed.has('KeyS')||touchThrDn)&&!curPose?.airborne,
        soundEnabled:soundSetting.checked,
      },world.bounds,blocked,worldNotice);
      if(c){
        position.set(c.x,c.y,c.z);
        velocity.set(c.fwdX*c.speed,c.fwdY*c.speed,c.fwdZ*c.speed);
        yaw=Math.PI-c.heading;
        sprinting=c.airborne;
        if(c.speed>2)focus=null;
      }
      avatar.model.visible=false;
      return;
    }
    if(parachute.active()){
      jump=false;
      avatar.model.visible=!firstPerson;
      const forward=Number(pressed.has('KeyW')||pressed.has('ArrowUp'))-Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-stick.z;
      const strafe=Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft'))+stick.x;
      const still=parachute.step(dt,{
        forward,strafe,
        slow:pressed.has('Space')||pressed.has('ArrowDown')||touchParaSlow,
        fast:pressed.has('ShiftLeft')||pressed.has('ShiftRight')||pressed.has('KeyZ')||pressed.has('ArrowUp')||touchParaFast,
        soundEnabled:soundSetting.checked,
      },{
        position,velocity,avatar,blocked,clampPlayable,
        fountainFloorAt:(x,z)=>fountainRun.floorAt(x,z),
        worldNotice,
      });
      sprinting=parachute.isDiving();
      grounded=!still;
      if(!still){syncModeClasses();nextHud=0;snapCamera=true;}
      else{focus=null;}
      return;
    }
    avatar.model.visible=!firstPerson;
    const forward=Number(pressed.has('KeyW')||pressed.has('ArrowUp'))-Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-stick.z;
    const strafe=Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft'))+stick.x;
    if(riding){scooterPhysics(dt,forward,strafe);return;}
    if(pondInteract.active()){
      const wantJump=jump;jump=false;
      const still=pondInteract.updateActive(dt,position,velocity,avatar,{
        forward,strafe,look,wantJump,
        action:currentGesture(),actionElapsed:runtime-handAt,
        soundEnabled:soundSetting.checked,worldNotice,
      });
      if(still){sprinting=false;grounded=pondInteract.mode()==='sitting';return;}
    }
    if(lionInteract.active()){
      const wantMove=Math.abs(forward)>.1||Math.abs(strafe)>.1||jump;
      if(wantMove)jump=false;
      const still=lionInteract.updateDrink(dt,position,velocity,avatar,wantMove);
      if(still){sprinting=false;grounded=true;return;}
    }
    if(slayterSled()?.active()){
      const wantBail=jump;jump=false;
      const still=slayterSled().update(dt,position,velocity,avatar,{steer:strafe,bail:wantBail},worldNotice);
      if(still){sprinting=false;grounded=true;return;}
    }
    const webHeld=!indoors&&!policeChase&&(touchWebHeld||pressed.has('KeyQ'));
    if(!webHeld)anchor=null;
    if(runtime>=nextAnchor){
      nextAnchor=runtime+.13;
      face=indoors||policeChase?null:anchor||findAnchor();
      $('#reticle').classList.toggle('ready',!!face);
    }
    if(webHeld&&!anchor&&face){
      resetEmotes();
      anchor=activeAnchor.copy(face);
      passport.earn('web-swing');
      webAttachAt=runtime;
      ropeLength=position.distanceTo(anchor)*.89;
      velocity.y=Math.max(velocity.y,5);
      velocity.addScaledVector(look,8);
    }
    sprinting=!crouching&&(pressed.has('ShiftLeft')||pressed.has('ShiftRight')||Math.hypot(stick.x,stick.z)>=.94);
    if(dancing&&(Math.abs(forward)>.05||Math.abs(strafe)>.05||anchor||indoors))setDancing(false);
    const speed=(crouching?1.8:sprinting?11.5:4.2)*(grounded&&!indoors&&fountainRun.inWaterAt(position.x,position.z)?.90:1);
    const limit=Math.max(1,Math.hypot(forward,strafe));
    aim.set((look.x*forward-look.z*strafe)/limit,0,(look.z*forward+look.x*strafe)/limit);
    if(grounded&&!anchor){
      velocity.x=T.MathUtils.lerp(velocity.x,aim.x*speed,Math.min(1,dt*11));
      velocity.z=T.MathUtils.lerp(velocity.z,aim.z*speed,Math.min(1,dt*11));
    }else velocity.addScaledVector(aim,dt*(anchor?13:4));
    if(jump&&grounded){resetEmotes();velocity.y=6.2;}
    jump=false;
    velocity.y-=dt*14.5;
    if(anchor){
      webVector.copy(anchor).sub(position);
      const length=webVector.length();
      webVector.divideScalar(length||1);
      const tension=Math.max(0,length-ropeLength);
      const retract=Math.max(0,-velocity.dot(webVector));
      velocity.addScaledVector(webVector,dt*Math.min(110,tension*17+retract*4.5));
      velocity.clampLength(0,36);
    }
    [velocity.x,velocity.z]=cushionBoundary(dt,velocity.x,velocity.z);
    const [x,z]=clampPlayable(position.x+velocity.x*dt,position.z+velocity.z*dt);
    const y=position.y+velocity.y*dt;
    if(walkThroughWalc(x,z))return;
    const previousZ=position.z;
    if(!blocked(x,position.z,Math.max(y,position.y)))position.x=x;else velocity.x*=.05;
    if(!blocked(position.x,z,Math.max(y,position.y)))position.z=z;else velocity.z*=.05;
    if(!indoors){fountainRun.resolveCollision(position,velocity);lionInteract.resolveCollision(position,velocity);}
    const building=world.buildingAt(position.x,position.z);
    const roof=building&&position.y>=building.top-.14?building.top+.02:-Infinity;
    const fountainFloor=indoors?-Infinity:fountainRun.floorAt(position.x,position.z);
    const min=indoors?(indoorRoom.surfaceAt?.(position.x,position.z,position.y)??indoorRoom.floor)+.30:Math.max(roof,world.ground(position.x,position.z)+.30,fountainFloor);
    position.y=indoors?T.MathUtils.clamp(y,min,min+1.08):Math.max(y,min);grounded=position.y<=min+.015;
    if(grounded&&velocity.y<0)velocity.y=0;
    if(indoorRoom===phi){
      const stair=phi.stairAt(position);
      if(stair){changePhiFloor(stair);return;}
    }
    if(indoorRoom===walc)focus='WALC · '+({basement:'Basement',main:'First Floor',upper:'Second Floor',third:'Third Floor'})[walc.level];
    const pace=Math.hypot(velocity.x,velocity.z);
    walking+=pace*dt;
    if(pace>.18)avatar.model.rotation.y=Math.atan2(velocity.x,velocity.z);
    crouch=T.MathUtils.lerp(crouch,Number(crouching),Math.min(1,dt*14));
    const stairMotion=indoorRoom===walc&&velocity.y<=0
      ? walc.stairMotion(position.x,position.z,position.y,position.z-previousZ) : 0;
    if(dancing&&grounded&&!crouching){
      if(morphDudes.canDanceWith(position)){
        const mp=morphDudes.pose();
        avatar.model.rotation.y=Math.atan2(mp.x-position.x,mp.z-position.z);
      }
      avatar.dance(runtime);
    }else{
      avatar.pose(walking,pace>.18,!grounded&&!stairMotion,crouch,currentGesture(),runtime-handAt,stairMotion);
    }
    if(pace>1&&!indoors)focus=null;
  }
  function isCaught(){return pete.phase==='caught'||pete.phase==='down';}
  let reviewView=null;
  const reviewViews={
    fountain:[-7,26,3,.8,-6,4],
    'phi-lawn':[108,508,2.2,108.8,524,3.3],
    'phi-court':[65,544,2.2,59.7,562,.5],
    'union-west':[188,474,2.4,193,450,1.1],
    'stewart-courtyard-user':[169.0,437.5,2.4,167.8,412.0,1.4],
    'stewart-courtyard-east':[173.8,417.5,2.2,160.5,414.5,1.8],
    'stewart-courtyard-pmu':[163.5,427.8,2.2,174.5,428.1,2.0],
    'stewart-courtyard-north':[169.2,368.0,2.6,162.5,396.0,1.4],
    'saint-toms-west':[-4.5,492,2.3,22,519,6.8],
    'saint-toms-east':[53.8,491,2.1,34,520,5.6],
    'union-east':[255,472,2.4,245,449,1.3],
    wetherill:[66,298,2.2,59,264,8],
    'brown-chemistry':[155,266,2.2,162,240,8],
    'chaney-hale':[-107,-17,2.4,-125,-4,7.2],
    forney:[-60,-65,2.7,-40,-85,8],
    grissom:[293,256,2.3,261,239,6],
    physics:[87,-187,2.4,61,-167,8],
    'mechanical-engineering':[3,39,2.3,24.3,49.4,5.2],
    'electrical-engineering':[209,63,2.3,187,37,7],
    'bell-tower':[3,174,4.5,-22.7,145,19],
    'memorial-union':[228,484,4.1,228.45,444,11],
    'state-street':[389,510,3.2,468,547,4.8],
    'wood-street':[472,723,3.2,472,694,5.4],
    'msee-phys':[47,-103,3.2,72,-122,6.5],
    'msee-bhee':[111,-32,3.2,132.6,-53,6.5],
    'msee-front':[54,-52,3.4,86,-78,5.5],
    'rawls-daniels':[290,572,3.4,290.1,542.4,7.5],
    'math':[-195,266.2,2.8,-166.6,266.3,12],
    'clapping-circle':[162.8,326,3.6,162.8,310.7,1.0],
    'hicks-berms':[64,466,3.4,96.8,450.2,2.5],
    'sinninger-pond':[-20.5,174.5,2.3,-31.15,168.85,0.8],
    'hovde':[-10,16,3.2,-54.3,40,8.5],
    'elliott':[-52,126,3.6,-102,78,12],
    'university-hall':[-74,368,3.2,-118,368.3,8.5],
    'armory':[-209,138,3.6,-209.9,64.6,11],
    'armstrong':[-194.5,-267.5,2.4,-171,-278,10.5],
    'lawson':[-232,146,3.2,-268,108,8],
    'beering':[-158,362,3.4,-191,335,12],
    'union-club':[312,388,3.6,265,365,9.5],
    'cary-quad':[-353,-310,3.8,-353.7,-366.8,10],
    'grant-garage':[304,424,3.4,341.4,372.8,9],
    'unfinished-p':[60.5,330.8,2.4,56.9,321.6,1.9],
    'armstrong-plaza':[-181.5,-273.0,2.2,-173.2,-278.4,1.6],
    'gateway-arch':[-249.5,-304.5,3.2,-237.2,-294.2,4.2],
    'loeb-fountain':[-173.0,411.5,3.2,-173.0,397.1,1.6],
    'boilermaker-statue':[-284.5,-652.5,3.2,-274.0,-660.0,3.8],
    'wooden-statue':[-276.8,-558.2,2.4,-268.0,-562.0,1.9],
    'earhart-statue':[-933.5,359.5,2.3,-933.5,351.5,2.1],
    'klaf-overview':[-1385,1625,58,-1575,1455,6],
    'klaf-terminal':[-1522,1454,11,-1522,1363,4],
    'klaf-niswonger':[-1272,1452,14,-1290,1358,6],
    'klaf-tower':[-1585,1615,24,-1662,1535,18],
    'klaf-night-runways':[-1110,1965,36,-1680,1840,0],
    'klaf-fbo-ramp':[-1758,1672,12,-1815,1595,4],
    'myers-bridge':[1272,958,10,1415,1025,6],
    'myers-west-ramps':[1224,956,14,1268,940,4],
    'myers-east-ramps':[1448,1076,12,1462,1028,5],
    'amtrak-riehle':[1538,1050,9,1486,1016,5],
    'downtown-lafayette':[1554,1135,18,1540,1045,8],
    'vault-ritual':[1542,1018,3.2,1566,1020,4.0],
    'vault-crowd':[1546,978,2.4,1564,972,2.2],
    'redseven-201main':[1542,1046,4.2,1580,1065,12],
    'blind-pig':[1650,912,3.0,1668,923,2.2],
    'marq-oldnat':[1564,1138,5.5,1536,1105,6.5],
    'sgt-prestons':[1562,1238,8,1533,1210,5],
    'wabash-landing':[1068,718,12,1076,785,6],
    'levee-plaza':[1185,638,10,1188,572,4],
    'car-bridges':[1325,1120,22,1405,1185,4],
    'harrison-bridge':[1275,418,18,1445,370,3],
    'myers-eye-level':[1268,956,2.2,1435,1036,2.0],
    'lafayette-topdown':[1472,1072,48,1472,1045,0],
    'tracks-under-overpass':[1469,1022,4.5,1463,1062,1.5],
    'river-aerial':[1215,910,62,1465,1030,6],
  };
  function view(dt){
    if(!import.meta.env?.PROD&&reviewView){camera.position.copy(reviewView.eye);camera.lookAt(reviewView.target);return;}
    if(photoMode.applyCamera())return;

    const baseFov=camera.aspect<.8?71:57;
    const boostSurge=special.driving()?special.boostLevel()*9.5:0;
    const speedSurge=reducedMotion?0:boostSurge>0.1?boostSurge:anchor?Math.min(9,velocity.length()*.35):sprinting?5:riding?Math.min(4.5,Math.abs(driveSpeed)*.28):0;
    const field=baseFov+speedSurge;
    if(Math.abs(camera.fov-field)>.02){
      camera.fov=T.MathUtils.lerp(camera.fov,field,Math.min(1,dt*8));camera.updateProjectionMatrix();
    }
    if(isCaught()){
      rope.visible=false;
      const threat=pete.marker();
      aim.copy(position).sub(threat).setY(0).normalize();
      camOffset.set(aim.x*3.45+aim.z*.95,1.54,aim.z*3.45-aim.x*.95).add(position);
      for(let i=1;i<=7;i++){
        temp.copy(position).lerp(camOffset,i/7);temp.y+=.35;
        if(blocked(temp.x,temp.z,temp.y)){camOffset.lerp(position,1-(i-.76)/7);break;}
      }
      camOffset.y=Math.max(world.ground(camOffset.x,camOffset.z)+.6,camOffset.y);
      const shake=reducedMotion?0:impact*.15;
      camera.position.copy(camOffset);
      camera.position.y-=shake;
      camera.lookAt(threat.x,threat.y+2.30+shake,threat.z);
      snapCamera=true;
      return;
    }
    if(playing){
      look.set(Math.sin(yaw),0,-Math.cos(yaw));
      if(bus){
        rope.visible=false;
        const heading=bus.heading;
        camera.position.set(position.x-Math.sin(heading)*12+Math.cos(heading)*4,position.y+6,position.z-Math.cos(heading)*12-Math.sin(heading)*4);
        camera.lookAt(position.x+Math.sin(heading)*6,position.y-.35,position.z+Math.cos(heading)*6);
        snapCamera=true;
        return;
      }
      if(special.driving()){
        camera.up.set(0,1,0);
        rope.visible=false;
        const cab=special.cabPose();
        const sh=Math.sin(cab.heading), ch=Math.cos(cab.heading);
        if(firstPerson){
          // Engineer's cab POV looking over the Victorian brass boiler & smokestack
          camera.position.set(cab.x-sh*0.35,cab.y+2.58,cab.z-ch*0.35);
          camera.lookAt(cab.x+sh*14,cab.y+2.15+pitch*8,cab.z+ch*14);
        }else{
          const dist=11.5, h=4.4;
          aim.set(cab.x-sh*dist,Math.max(world.ground(cab.x-sh*dist,cab.z-ch*dist)+1.2,cab.y+h-pitch*4),cab.z-ch*dist);
          temp.set(cab.x+sh*7,cab.y+1.9+pitch*5,cab.z+ch*7);
          if(snapCamera||dt<=0||reducedMotion){smoothCam.copy(aim);smoothLook.copy(temp);snapCamera=false;}
          else{smoothCam.lerp(aim,1-Math.exp(-dt*10));smoothLook.lerp(temp,1-Math.exp(-dt*14));}
          camera.position.copy(smoothCam);camera.lookAt(smoothLook);
        }
        return;
      }
      if(flyable.flying()){
        rope.visible=false;
        const c=flyable.cockpitPose();
        if(c){
          if(flightCockpitPov){
            const cy=Math.cos(flightLookYaw), sy=Math.sin(flightLookYaw);
            const cp=Math.cos(flightLookPitch), sp=Math.sin(flightLookPitch);
            const lx=cp*(cy*c.fwdX+sy*c.rightX)+sp*c.upX;
            const ly=cp*(cy*c.fwdY+sy*c.rightY)+sp*c.upY;
            const lz=cp*(cy*c.fwdZ+sy*c.rightZ)+sp*c.upZ;
            camera.position.set(c.eyeX,c.eyeY,c.eyeZ);
            camera.up.set(c.upX,c.upY,c.upZ);
            camera.lookAt(c.eyeX+lx*80,c.eyeY+ly*80,c.eyeZ+lz*80);
            snapCamera=true;
          }else{
            camera.up.set(0,1,0);
            const dist=c.airborne?16.5:13.5;
            const orbitH=c.heading-flightLookYaw;
            const elev=T.MathUtils.clamp(.28-flightLookPitch,-.22,1.10);
            const ce=Math.cos(elev), se=Math.sin(elev);
            const ox=Math.sin(orbitH), oz=Math.cos(orbitH);
            aim.set(c.x-ox*dist*ce,Math.max(world.ground(c.x-ox*dist*ce,c.z-oz*dist*ce)+1.8,c.y+dist*se-c.pitch*2.5),c.z-oz*dist*ce);
            const ahead=14*Math.max(0,Math.cos(flightLookYaw));
            temp.set(c.x+c.fwdX*ahead,c.y+1.0+c.fwdY*ahead*.4,c.z+c.fwdZ*ahead);
            if(snapCamera||dt<=0||reducedMotion){smoothCam.copy(aim);smoothLook.copy(temp);snapCamera=false;}
            else{smoothCam.lerp(aim,1-Math.exp(-dt*10));smoothLook.lerp(temp,1-Math.exp(-dt*14));}
            camera.position.copy(smoothCam);camera.lookAt(smoothLook);
          }
        }
        return;
      }
      if(parachute.active()){
        rope.visible=false;
        camera.up.set(0,1,0);
        if(firstPerson){
          camera.position.set(position.x,position.y+1.56,position.z);
          camera.lookAt(position.x+look.x*18,position.y+1.56+Math.sin(pitch)*18,position.z+look.z*18);
          snapCamera=true;
        }else{
          const dist=9.6, h=4.1;
          aim.set(position.x-look.x*dist,Math.max(world.ground(position.x-look.x*dist,position.z-look.z*dist)+1.2,position.y+h-pitch*4.5),position.z-look.z*dist);
          temp.set(position.x+look.x*8,position.y+2.2+pitch*6,position.z+look.z*8);
          if(snapCamera||dt<=0||reducedMotion){smoothCam.copy(aim);smoothLook.copy(temp);snapCamera=false;}
          else{smoothCam.lerp(aim,1-Math.exp(-dt*9));smoothLook.lerp(temp,1-Math.exp(-dt*13));}
          camera.position.copy(smoothCam);camera.lookAt(smoothLook);
        }
        return;
      }
      camera.up.set(0,1,0);
      if(firstPerson&&ampmArrest===null){
        const pMode=pondInteract.mode();
        const eyeY=position.y+(pMode==='sitting'?1.18:pMode==='swimming'?1.44:crouching?1.12:1.56);
        camera.position.set(position.x,eyeY,position.z);
        camera.lookAt(position.x+look.x*12,eyeY+Math.sin(pitch)*12,position.z+look.z*12);
        snapCamera=true;
        rope.visible=playing&&!!anchor&&!bus;
        return;
      }
      const ampmScene=ampmArrest!==null;
      const distance=indoors?2.3:ampmScene?3.5:anchor?8.0:riding?6.2:5.5;
      const shoulder=ampmScene?2.55:.65;
      camOffset.set(-look.x*distance+Math.cos(yaw)*shoulder,(indoors?1.77:2.4)-pitch*distance,-look.z*distance+Math.sin(yaw)*shoulder);
      aim.copy(position).add(camOffset);
      let obstructed=false;
      for(let i=1;i<=7;i++){
        temp.copy(position).lerp(aim,i/7);temp.y+=.4;
        if(blocked(temp.x,temp.z,temp.y)){aim.copy(position).lerp(aim,(i-.55)/7);obstructed=true;break;}
      }
      if(!indoors){
        const [cx2,cz2]=clampPlayable(aim.x,aim.z,4);
        aim.x=cx2;aim.z=cz2;
      }
      aim.y=indoors?T.MathUtils.clamp(aim.y,indoorRoom.floor+.65,indoorRoom.floor+3.25):Math.max(aim.y,world.ground(aim.x,aim.z)+.65);
      const ahead=ampmScene?1.6:7;
      temp.set(position.x+look.x*ahead,position.y+(ampmScene?1.12:1.65+pitch*9),position.z+look.z*ahead);
      if(snapCamera||obstructed||dt<=0||reducedMotion){
        smoothCam.copy(aim);smoothLook.copy(temp);snapCamera=false;
      }else{
        const camBlend=1-Math.exp(-dt*(anchor?14:18));
        smoothCam.lerp(aim,camBlend);
        smoothLook.lerp(temp,1-Math.exp(-dt*22));
      }
      camera.position.copy(smoothCam);
      if(leapRumble>0&&!reducedMotion)camera.position.y+=Math.sin(runtime*48)*leapRumble*.16;
      camera.lookAt(smoothLook);
    }else{
      const sequence=[0,9,2,3,4,8,5,6];
      const p=poi[sequence[Math.floor(runtime/20)%sequence.length]];
      const a=runtime*.037-.12, y=world.ground(p.x,p.z);
      const high=p.name==='Purdue Bell Tower'?28:18;
      camera.position.set(p.x+Math.sin(a)*63,y+high,p.z+Math.cos(a)*63);
      camera.lookAt(p.x-16,y+high*.60,p.z);
      snapCamera=true;
    }
    rope.visible=playing&&!!anchor&&!bus;
    if(rope.visible){
      const sx=position.x, sy=position.y+1.48, sz=position.z;
      const ex=anchor.x, ey=anchor.y, ez=anchor.z;
      const whip=Math.exp(-(runtime-webAttachAt)*7.5);
      const slack=Math.max(0,ropeLength-position.distanceTo(anchor))*.14;
      for(let i=0;i<=ropeSegments;i++){
        const t=i/ropeSegments, arch=4*t*(1-t);
        const wave=whip*Math.sin(t*Math.PI*2+(runtime-webAttachAt)*24)*.42*arch;
        ropePositions[i*3]=sx+(ex-sx)*t+Math.cos(yaw)*wave;
        ropePositions[i*3+1]=sy+(ey-sy)*t-arch*(.22+slack)+wave*.3;
        ropePositions[i*3+2]=sz+(ez-sz)*t+Math.sin(yaw)*wave;
      }
      ropeGeometry.attributes.position.needsUpdate=true;
    }
  }
  function hud(){
    const nearest=poi.reduce((best,p)=>{
      const d=Math.hypot(p.x-position.x,p.z-position.z);
      return d<best.d?{p,d}:best;
    },{d:Infinity});
    const placeName=focus||(distanceToAmpmGuest(position)<13?'AM:PM General Store':nearest.d<115?nearest.p.name:isInAirportZone(position.x,position.z)?'Purdue University Airport (KLAF)':position.z>420&&position.x>120?'State Street':'West Lafayette');
    $('#place').textContent=placeName;
    passport.notePlace(placeName,{clock,playing});
    $('#weather').textContent=clockText(clock);
    if(settings.open)timeReadout.textContent=clockText(clock)+(clockPreview!==null?' · Locked':liveWeather.enabled?' · Live WL':' · Auto');
    const edgeText=!bus&&!special.driving()&&!flyable.flying()&&!parachute.active()&&boundaryDistance(position.x,position.z)<16?'Campus boundary · Head back toward West Lafayette':'';
    if(boundaryNotice.textContent!==edgeText)boundaryNotice.textContent=edgeText;
    $('#conditions').textContent=(!weatherOverride&&liveWeather.conditionText())||(weather.kind==='snow'?'Snow':weather.kind==='rain'?'Rain':'Overcast');
    const snowReady=!indoors&&snowing()&&!bus&&!isCaught()&&!policeChase&&ampmArrest===null;
    const court=availableImCourt();
    imJoin.hidden=!court;
    if(court){
      const label='Play '+imCourts[court].name;
      if(imJoin.textContent!==label)imJoin.textContent=label;
    }
    if(declinedAmpmOffer&&distanceToAmpmGuest(position)>8)declinedAmpmOffer=false;
    ampmPrompt.hidden=!canAcceptAmpmOffer();
    const phiStair=indoorRoom===phi&&phi.nearbyStair(position);
    phiStairs.hidden=!phiStair;
    if(phiStair)phiStairs.firstElementChild.textContent=phiStair.title;
    phiDoor.hidden=!nearDoor();
    phiDoor.firstChild.textContent=indoors?'Leave Phi Delta Theta ':'Enter Phi Delta Theta ';
    walcDoor.hidden=Boolean(walcCrossing)||(indoorRoom!==walc&&!nearDoor(walc));
    walcDoor.firstElementChild.textContent=indoors?'Leave WALC':'Enter WALC';
    walcCouchActions.hidden=indoorRoom!==walc||Boolean(walcCrossing)||!walc.nearCouchNpc(position);
    storeDoor.hidden=!nearDoor(store);
    storeDoor.firstChild.textContent=indoors?'Leave AM:PM ':'Enter AM:PM ';
    checkoutButton.hidden=!canCheckout();
    policeAlert.hidden=!policeChase;
    policeAlert.textContent=policeChase?(touch?'Police pursuit · push the stick fully to sprint':'Police pursuit · hold Shift to sprint'):'';

    const bowl=indoors?null:fires.nearby(position);
    igniteButton.hidden=!bowl||fires.burning(bowl.id,online.whoseTime());
    const percent=Math.ceil(health);
    healthStatus.hidden=percent===100;
    healthMeter.value=percent;
    if(runtime>=nextWorldMessage)worldMessage.textContent='';
    squirrelButton.hidden=!squirrelNearby();
    squirrelScore.hidden=story?.active;
    const squirrelText='Squirrels '+squirrels.found+'/'+squirrelCount;
    if(squirrelScore.textContent!==squirrelText)squirrelScore.textContent=squirrelText;
    const lukeNearby=canApproachEarhartLuke();
    earhartLukeActions.hidden=!lukeNearby;
    const modelPhiNearby=canApproachModelPhi();
    modelPhiActions.hidden=!modelPhiNearby;
    const sleeperNear=!lukeNearby&&canApproachAmpmSleeper();
    ampmSleeperBtn.hidden=!sleeperNear;
    if(sleeperNear){
      const item=!neighborhood.ampmSleeper.helped()?nextBagItem():null;
      const lbl=item?'Give '+item+' from AM:PM ':neighborhood.ampmSleeper.helped()?'Talk to South St friend ':'Talk to sleeping man ';
      if(ampmSleeperBtn.firstChild.textContent!==lbl)ampmSleeperBtn.firstChild.textContent=lbl;
    }
    const nearbyName=nearbyPhiResident()?.name??((lukeNearby||modelPhiNearby||sleeperNear)?null:studentNearby()?.profile.name);
    talkButton.hidden=!nearbyName;
    if(nearbyName&&$('#student-name').textContent!==nearbyName)$('#student-name').textContent=nearbyName;
    const kiosk=(!indoors&&!bus&&!anchor&&!isCaught()&&!special.driving()&&!closestBus()&&special.nearPlayer(position)>11.5)?campusRealProps.nearbyInfoKiosk(position):null;
    infoKioskButton.hidden=!kiosk;
    if(kiosk&&$('#info-kiosk-name').textContent!==kiosk.name)$('#info-kiosk-name').textContent=kiosk.name;
    throwButton.hidden=!snowReady;
    $('#throw-hint').hidden=!snowReady;
    if(runtime>=snowMessageUntil)$('#snow-message').textContent='';
    const fb=canUseFootball()?woodStreetFootball.status(position):{near:false,joined:false,hasBall:false,targetName:null,streak:0};
    const die=canUseFootball()?woodStreetFootball.dieStatus(position):{near:false,active:false};
    footballJoinButton.hidden=!(fb.near||fb.joined)||die.active;
    if(!footballJoinButton.hidden)footballJoinButton.firstChild.textContent=fb.joined?'Leave football catch ':'Join football catch ';
    footballThrowButton.hidden=!fb.hasBall||die.active;
    if(fb.hasBall)footballThrowButton.firstChild.textContent=fb.targetName?'Throw to '+fb.targetName+' ':'Throw football ';
    diePlayButton.hidden=!(die.near||die.active);
    if(!diePlayButton.hidden)diePlayButton.firstChild.textContent=die.active?'Leave Beer Die ':'Play Beer Die vs Mark & Kirby ';
    syncDieHud();
    const sp=canUseFootball()?neighborhood.sports.status(position):{near:false,active:false};
    sportsJoinButton.hidden=!(sp.near&&!sp.active)||die.active||fb.joined;
    if(!sportsJoinButton.hidden)sportsJoinButton.firstChild.textContent=`${sp.icon} Join ${sp.label} `;
    syncSportsHud();
    const nearSpecial=!indoors&&!bus&&!riding&&!flyable.flying()&&!isCaught()&&ampmArrest===null&&special.nearPlayer(position)<=11.5;
    specialDriveButton.hidden=!(special.driving()||nearSpecial);
    if(!specialDriveButton.hidden)specialDriveButton.firstChild.textContent=special.driving()?'Exit Boilermaker Special ':'Drive Boilermaker Special ';
    if(specialBoostButton){
      specialBoostButton.hidden=!special.driving();
      specialBoostButton.classList.toggle('boosting',special.driving()&&special.boosting());
    }
    const nearPlane=!indoors&&!bus&&!riding&&!special.driving()&&!parachute.active()&&!isCaught()&&ampmArrest===null?flyable.nearestParked(position):null;
    flyPlaneButton.hidden=!(flyable.flying()||nearPlane);
    if(!flyPlaneButton.hidden){
      const airJump=flyable.flying()&&flyable.cockpitPose()?.airborne&&flyable.cockpitPose()?.altitudeFt>=15;
      flyPlaneButton.firstChild.textContent=airJump?'🪂 Jump & Parachute ':flyable.flying()?'Exit Aircraft ':'Fly '+nearPlane.plane.tail+' '+nearPlane.plane.shortName+' ';
    }
    if(drumHitButton){
      const nearDrum=canHitBigDrum();
      drumHitButton.hidden=!nearDrum;
      drumHitButton.classList.toggle('booming',nearDrum&&bigDrum.isBooming());
    }
    if(morphDanceButton){
      const canDanceUi=!indoors&&!bus&&!riding&&!special.driving()&&!flyable.flying()&&!parachute.active()&&!anchor&&!isCaught()&&ampmArrest===null&&!policeChase&&(morphDudes.canDanceWith(position)||dancing);
      morphDanceButton.hidden=!canDanceUi;
      morphDanceButton.classList.toggle('dancing',dancing);
      if(canDanceUi){
        const lbl=dancing?'🕺 Stop dancing ':'🕺 Dance with Morph Dudes ';
        if(morphDanceButton.firstChild.textContent!==lbl)morphDanceButton.firstChild.textContent=lbl;
      }
    }
    const pondAllow=!indoors&&!bus&&!anchor&&!isCaught()&&ampmArrest===null&&!special.driving()&&(!riding||pondInteract.active())&&!nearbyName;
    const pondUi=pondAllow?pondInteract.uiState(position):{sitVisible:false,diveVisible:false,sitLabel:'',diveLabel:''};
    pondSitButton.hidden=!pondUi.sitVisible;
    if(pondUi.sitVisible&&pondSitButton.firstChild.textContent!==pondUi.sitLabel)pondSitButton.firstChild.textContent=pondUi.sitLabel;
    pondDiveButton.hidden=!pondUi.diveVisible;
    if(pondUi.diveVisible&&pondDiveButton.firstChild.textContent!==pondUi.diveLabel)pondDiveButton.firstChild.textContent=pondUi.diveLabel;
    const lionAllow=!indoors&&!bus&&!anchor&&!isCaught()&&ampmArrest===null&&!special.driving()&&!flyable.flying()&&!parachute.active()&&!riding&&!nearbyName&&!pondUi.sitVisible&&!pondUi.diveVisible;
    const lionUi=lionAllow?lionInteract.uiState(position):{visible:false,label:'',active:false};
    if(lionDrinkButton){
      lionDrinkButton.hidden=!lionUi.visible;
      lionDrinkButton.classList.toggle('drinking',Boolean(lionUi.active));
      if(lionUi.visible&&lionDrinkButton.firstChild.textContent!==lionUi.label)lionDrinkButton.firstChild.textContent=lionUi.label;
    }
    const sledAllow=!indoors&&!bus&&!anchor&&!isCaught()&&ampmArrest===null&&!special.driving()&&(!riding||slayterSled()?.active());
    const sledLabel=sledAllow?(slayterSled()?.uiLabel(position,weather,world.snowCover.value)||''):'';
    slayterSledButton.hidden=!sledLabel;
    if(sledLabel&&slayterSledButton.firstChild.textContent!==sledLabel+' ')slayterSledButton.firstChild.textContent=sledLabel+' ';
    const sledText=slayterSled()?.statusText()||'';
    const pondText=pondInteract.statusText();
    const lionText=lionInteract.statusText();
    const fountainText=fountainRun.statusText();
    if(fountainRun.debugState?.().bestSeconds)passport.earn('fountain-run');
    const spPose=special.driving()?special.cabPose():null;
    const flyText=flyable.flying()?flyable.hudText(touch):parachute.active()?parachute.hudText(touch):'';
    const morphText=dancing?(morphDudes.canDanceWith(position)?'🕺 Dancing with Morph Suit Dudes · Move or press Y to stop':'🕺 Dancing · Move or press Y to stop'):'';
    $('#activity').textContent=flyText?flyText:spPose?'Boilermaker Special · '+Math.round(Math.abs(spPose.speed)*3.6)+' km/h'+(spPose.boosting?' · 🔥 BOOST!':touch?' · Stick Drive · Brake · Horn':' · Shift/B Boost · H Horn · E Exit'):anchor?'Web attached':bus?'Campus Loop · '+transit.destinations[(bus.leg+1)%transit.destinations.length]:riding?'Scooter · '+Math.round(Math.abs(driveSpeed)*3.6)+' km/h':die.active?`West Wood Beer Die · You & ${die.teammateName} ${die.youScore}–${die.oppScore} Mark & Kirby`:sp.active?`${sp.icon} ${sp.label} · ${sp.scoreA}-${sp.scoreB}`:fb.joined?'West Wood Catch · '+(fb.hasBall?(fb.targetName?'Aim: '+fb.targetName+' · Press X':'Hold ball · Press X'):'Open for pass')+(fb.streak?' · Streak '+fb.streak:''):morphText||sledText||pondText||lionText||fountainText;
    const party=bus?.leg===2&&bus.wait===0;
    $('#bus-party').hidden=!party||busParty>0;
    $('#bus-prompt').textContent=bus?(bus.wait>0?'Stop · '+transit.destinations[bus.arrived]+' · '+(touch?'Tap Bus':'Press E')+' to get off':'Campus Loop · '+(bus.leg===2?(busParty?'You raise a 44-ounce cup with the Levee crew.':'The Levee crew passes around 44-ounce cups.'):'Next stop '+transit.destinations[(bus.leg+1)%transit.destinations.length])):closestBus()?(touch?'Tap Bus':'Press E')+' to board the Campus Loop':'';
    updateStorefronts(position.x,position.z,playing,materials.tier.value);
    const mapYaw=bus?Math.PI-bus.heading:yaw;
    const route=guide.update(position,mapYaw,runtime);
    $('#nav-guide').hidden=!route;
    if(route){
      $('#nav-place').textContent=route.name;
      $('#nav-step').textContent=route.arrived?'Arrived':route.direction+' · '+distanceLabel(route.remaining);
      $('#nav-arrow').textContent=route.arrived?'✓':'↑';
      $('#nav-arrow').style.transform='rotate('+(route.angle??0)+'rad)';
    }
    const threat=pete.marker();
    const hardPete=difficultySetting.value==='hard';
    const peteLabel=hardPete?'Purdue Pete (Hard)':'Purdue Pete';
    const danger=threat?(isCaught()?peteLabel+' caught you':pete.stunned?peteLabel+' is staggered':peteLabel+' is chasing you'):runtime<escapeUntil?'You lost Purdue Pete':'';
    if(peteAlert.textContent!==danger)peteAlert.textContent=danger;
    peteAlert.dataset.hard=String(Boolean(threat&&hardPete));
    if(runtime>=yellUntil&&peteYell.textContent)peteYell.textContent='';
    map.renderMini(position,mapYaw,transit.buses,route?.path,threat,special.pose(),bigDrum.pose());
  }
  props();
  function props(){
    resize();avatar.model.visible=false;
    position.set(spawn.x,world.ground(spawn.x,spawn.z)+.3,spawn.z);
  }
  function triggerBellTowerCurse(){
    passport.earn('bell-tower');
    bellTowerCurse=true;
    setIndoors(null);
    neighborhood.ampm.resetChase();policeChase=false;
    closeConversations();resetEmotes();emoteMenu.open=false;
    dismount();parachute.cancel();parachute.silence();pondInteract.reset();lionInteract.reset();slayterSled()?.reset();bus=null;anchor=null;face=null;
    fountainRun.onFastTravel(worldNotice,guide);guide.clear();
    velocity.set(0,0,0);
    // Warp straight outside Elliott Hall of Music (commencement!) with Pete charging out at you
    const px=-65.0, pz=101.0, peteX=-75.5, peteZ=109.0;
    lazy.updateProximity(px,pz,{maxBuilds:12});
    lastCullX=Infinity;
    position.set(px,world.ground(px,pz)+.30,pz);
    yaw=Math.atan2(peteX-px,pz-peteZ);pitch=.03;
    avatar.model.rotation.y=Math.PI-yaw;
    grounded=true;focus='Elliott Hall of Music';snapCamera=true;
    yellUntil=runtime+2.8;
    peteYell.textContent='“YOU WALKED UNDER THE BELL TOWER!”';
    worldNotice('Bell Tower curse! You won’t graduate in 4 years — run from Purdue Pete!');
    if(soundSetting.checked){sound.unlock();sound.bellToll();sound.horn(8,0);}
    pete.ambushChase(position,peteX,peteZ);
    nextHud=0;
  }
  function updatePlayer(dt){
    if(!playing||walcCrossing||story?.modal||caught.open||ampmResult.open||paintDialog.open||phiEntry.open||shopDialog.open)return;
    if(ampmArrest!==null){
      const elapsed=runtime-ampmArrest;
      avatar.pose(0,false);
      if(elapsed<1.18)avatar.gesture(-1.39,-.22,-.22,-.11);
      else if(elapsed>2.9)avatar.gesture(.81,.84,.17,-.17);
      if(elapsed>=4.5)showAmpmArrest('street');
      return;
    }
    if(!isCaught()){
      physics(dt);
      if(walcCrossing)return;
      if(!indoors&&!bus&&!story?.active&&!policeChase&&ampmArrest===null&&pete.phase==='quiet'&&isUnderBellTower(world.bellTower,position.x,position.y,position.z)){
        triggerBellTowerCurse();
        return;
      }
    }
    if(policeChase){
      projectiles.update(dt);
      const result=neighborhood.ampm.pursue(dt,position,guide.plan);
      if(result){
        policeChase=false;neighborhood.ampm.resetChase();
        if(result==='caught'){
          clear();velocity.set(0,0,0);showAmpmArrest('recaptured');
        }else worldNotice('You escaped the police.');
      }
      return;
    }
    snowHit=Math.max(0,snowHit-dt);
    avatar.model.rotation.z=(reducedMotion?0:Math.sin(snowHit*14)*snowHit*.19)+(riding?scooterLean*.75:0);
    projectiles.update(dt);
    if((chaseSetting.checked||bellTowerCurse)&&!indoors){
      pete.update(dt,position,yaw,!!bus);
      if(bellTowerCurse&&pete.phase==='quiet')bellTowerCurse=false;
    }
  }
  let drawLecture,makeLectureRoom;
  function render(dt){
    if(contextLost)return;
    animateWalcCrossing(dt);
    if(imDialog.open){
      if(online.enabled)online.update(dt,position,avatar.model.rotation.y,0,0,legacyCoatIndex(playerProfile),0);
      imSports.frame();
      return;
    }
    if(import.meta.env?.STORY!==false&&story.lesson){
      drawLecture??=makeLectureRoom();
      drawLecture(renderer,story.lesson);
      return;
    }
    if(photoMode.active){
      photoMode.step(dt);
      photoMode.applyCamera();
      renderer.render(scene,camera);
      return;
    }
    runtime+=dt;climate();passport.step(dt);
    if(indoorRoom===phi)phi.update(runtime);
    if(indoorRoom===walc)walc.update(runtime);
    const tier=materials.tier.value, evening=world.evening.value;
    if((import.meta.env?.PROD||!reviewView)&&!dialogMap.open&&!settings.open&&!characterDialog.open){
      transit.update(dt,evening);pedestrians.update(dt,clock,position,talking,tier,weather);vehicles.update(dt,runtime,position,evening,tier);special.update(dt,runtime,position,yaw,evening,tier,indoors,soundSetting.checked);fireDept.update(dt,runtime,clock,camera,position,yaw,evening,tier,indoors,soundSetting.checked);bigDrum.update(dt,runtime,clock,position,yaw,tier,indoors,soundSetting.checked);morphDudes.update(dt,runtime,clock,camera,position,yaw,tier,indoors,soundSetting.checked,dancing,weather);campusMusic.update(dt,clock,position,yaw,indoors,weather,soundSetting.checked);
      if(!studentDialog.open&&!fraternityDialog.open)updatePlayer(dt);
    }
    if(playing)online.update(dt,position,avatar.model.rotation.y,
      Math.min(38,Math.hypot(velocity.x,velocity.z)),bus?2:riding?1:0,legacyCoatIndex(playerProfile),(crouching?crouchFlag:0)|currentGesture());
    challengeFraternity(fraternity.update(position,runtime,playing&&!indoors));
    if(impact>0){
      impact=Math.max(0,impact-dt*3.6);
      peteImpact.style.opacity=impact*(reducedMotion?.24:.66);
    }else if(peteImpact.style.opacity!=='0')peteImpact.style.opacity=0;
    if(leapRumble>0)leapRumble=Math.max(0,leapRumble-dt*2.8);
    if(runtime>=yellUntil&&peteYell.textContent)peteYell.textContent='';
    if(queuedCleanup&&online.connected&&runtime>=nextPaintCleanup)sendPaintCleanup();
    const clockNow=online.whoseTime();
    paint.setOnline(online.enabled);fires.setOnline(online.enabled);
    paint.update(clockNow,position,indoors,indoorRoom===phi?phi.floor:null);
    const heat=fires.update(clockNow,runtime,position,indoors);
    if(playing&&heat&&!bus&&!isCaught()){
      health=Math.max(0,health-dt*29);lastHeat=runtime;
      if(health===0){travel(spawn);worldNotice('You passed out and returned to Engineering Mall.');}
    }else if(runtime-lastHeat>3)health=Math.min(100,health+dt*14);
    squirrels.update(runtime,position,playing&&!story?.active&&!indoors,reducedMotion);
    fountainRun.update(dt,runtime,position,velocity,grounded,{playing,indoors,bus:Boolean(bus),storyActive:Boolean(story?.active),soundEnabled:soundSetting.checked,worldNotice,guide});
    deliveries.update(dt,position,playing&&!indoors);
    tacoTruck.update(clock,position,playing&&!indoors&&!riding&&!bus&&!anchor&&!isCaught()&&!policeChase);
    traffic.update(runtime,evening);updateMall(dt);updateSinningerPond(dt);updateMonuments(dt);lionInteract.updateEffects(dt);view(dt);neighborhood.update(clock,runtime,camera.position,position,ampmArrest===null?null:runtime-ampmArrest,dt,yaw,canUseFootball(),worldNotice,weather);woodStreetFootball.update(dt,runtime,camera.position,position,yaw,canUseFootball(),worldNotice);
    if(playing&&woodStreetFootball.dieStatus(position).active)syncDieHud();
    if(playing&&neighborhood.sports.status(position).active)syncSportsHud();
    lazy.updateProximity(camera.position.x,camera.position.z,{maxBuilds:touch?1:2});
    const cx=camera.position.x, cz=camera.position.z;
    if((cullFrame++&3)===0||Math.hypot(cx-lastCullX,cz-lastCullZ)>3||tier!==lastCullTier||indoors!==lastCullIndoors){
      lastCullX=cx;lastCullZ=cz;lastCullTier=tier;lastCullIndoors=indoors;
      world.updateCulling(camera,tier);updateRoadMarkings(camera,tier);updateAthletics(camera,tier);updateSportsFields(camera,tier);updateGreekCoop(camera,tier);updateGolfCourse(camera,tier);updateWabashLanding(camera,tier);updateStateStreetTowers(camera,tier,evening);updateRiverMarket(camera,tier);updateDiningCourts(camera,tier);updateResidenceHalls(camera,tier);winifredParker.update(cx,cz,!indoors,tier);wangHall.update(cx,cz,!indoors);updateEver(camera,tier);updateChapters(camera,tier);updateUnionTerraces?.(camera.position,tier);updateUnionGateway(camera,tier);updatePmuPorteCochere?.(camera.position,tier);updateHicksPit?.(camera.position,tier);updateStewartPmuHill?.(camera.position,tier);updateStewartPmuCourtyard?.(camera.position,tier);updatePmuEntrance?.(camera.position,tier);updateCentennialMall?.(camera.position,tier);updatePotterPlaza?.(camera.position,tier);updateGrissomPotterPlaza?.(camera.position,tier);updateFences(camera,tier);updateChaunceyPodiums(cx,cz,!indoors,tier);updateHiVine(cx,cz,!indoors,tier);updateChaunceyBalconies(cx,cz,!indoors,tier);updateCornerEntrances(cx,cz,tier,!indoors);updateChaunceyPatios(cx,cz,tier,!indoors,clock,weather);updateGumballAlley(cx,cz,tier,!indoors,clock);updateUniversityChurch(camera,tier);updateNwChapters(camera,tier,clock);parkingLots.update(camera,tier,evening);campusRealProps.update(camera,tier,evening);updateProps(camera,tier);
    }
    updateVegetation(camera,runtime);updateDiscoveryPark(dt,camera,tier);updateRiverfront(camera,tier,dt);updateWabashRiver(dt,camera,tier);updateLafayette(dt,camera,tier);sky(clock,camera,world,weather,position,runtime,playing&&!indoors?boundaryProximity(position.x,position.z):0);
    world.snowCover.value=weather.kind==='snow'?weather.strength:0;
    lazySlayterHill.update(dt,runtime,camera,position,tier,evening,weather,world.snowCover.value);
    lazyAirport.update(dt,runtime,camera,tier,evening);
    lazyAirportBuildings.update(dt,runtime,camera,tier,evening);
    meExterior.update(evening);
    lazyLillyHall.update(camera,tier,evening);
    lazyHonorsThirdWest.update(camera,tier,evening);
    lazyWileyTarkStadium.update(camera,tier,evening);
    lazyFireStationAquatic.update(camera,tier,evening);
    lazyChaunceyNorthwestern.update(camera,tier,evening);
    lazyNorthChauncey.update(camera,tier,evening);
    lazyStateStreetCommons.update(camera,tier,evening);
    lazyBechtel.update(camera,tier,evening);
    updatePrecipitation(indoors?{kind:'clear',strength:0}:weather,camera,runtime,1-world.evening.value,tier);
    aircraft.update(dt,runtime,camera.position,evening,weather,tier,indoors);
    flyable.update(dt,runtime,camera.position,evening,weather,tier,indoors,soundSetting.checked);
    parachute.update(dt,runtime,camera.position,weather,soundSetting.checked);
    renderer.render(scene,camera);
    if(playing&&runtime>nextHud){nextHud=runtime+.16;hud();}
  }
  function loop(now){
    if(document.hidden){last=now;requestAnimationFrame(loop);return;}
    const interval=now-last;
    const idle=!playing||dialogMap.open||settings.open||characterDialog.open||passportDialog.open||dieDialog.open;
    const minStep=idle?66:(quality.value==='Auto'?(touch?30.5:14.5):0);
    if(minStep&&interval<minStep){requestAnimationFrame(loop);return;}
    last=now;
    if(!contextLost){
      if(!idle){
        frameAvg+=(Math.min(100,interval)-frameAvg)*.08;
        if(quality.value==='Auto'&&runtime>nextQuality){
          nextQuality=runtime+2.5;
          let changed=false;
          const slowMs=touch?38:24, fastMs=touch?34:17.5, dropMs=touch?46:33;
          const next=T.MathUtils.clamp(qualityScale+(frameAvg>slowMs?-.10:frameAvg<fastMs?.05:0),.55,1);
          if(next!==qualityScale){qualityScale=next;changed=true;}
          if(frameAvg>dropMs&&qualityScale<=.6){
            slowWindows++;
            if(slowWindows>=2&&autoTierOffset<2){autoTierOffset++;slowWindows=0;qualityScale=.82;changed=true;}
          }else if(frameAvg<(touch?33.5:16.5)&&autoTierOffset>0&&qualityScale>=.98){
            slowWindows=0;autoTierOffset--;changed=true;
          }else if(frameAvg<dropMs-5)slowWindows=0;
          if(changed)resize();
        }
      }
      render(Math.min(.037,interval/1000));
    }
    requestAnimationFrame(loop);
  }
  let story=null;
  if(import.meta.env?.STORY!==false){
    const [{campusStory},{lectureRoom}]=await Promise.all([import('./story-ui.js'),import('./lecture-room.js')]);
    makeLectureRoom=lectureRoom;
    const storyPlaces=new Map(poi.map(place=>[place.name,place]));
    const storyTargets=new Map();
    story=campusStory({
      open,
      start(dorm,major){
        onlineSetting.checked=false;onlineSetting.disabled=true;online.setEnabled(false);
        selectedMajor=majorById(major);settingsMajor.disabled=true;syncMajor();
        start();
        chatButton.hidden=true;
        travel(storyPlaces.get(dorm));
      },
      near(name){
        const place=storyPlaces.get(name);
        const point=storyTargets.get(name);
        if(!place||indoors||!grounded||riding||bus||anchor||isCaught()||policeChase||ampmArrest!==null)return false;
        const arrival=place.arrival||exterior(place);
        return (arrival&&distanceTo(arrival)<24)||(point&&distanceTo(point)<14)||
          (place.approach&&distanceTo(place.approach)<19)||distanceTo([place.x,place.z])<25;
      },
      route(name){
        if(indoors)return 'Go outside to start walking directions.';
        const place=storyPlaces.get(name);
        const target={...place,approach:place.approach||exterior(place)};
        const endpoint=guide.plan(position,target).at(-1);
        if(!endpoint||!guide.start(position,target))return 'Walking directions are unavailable here. Try fast travel.';
        storyTargets.set(name,endpoint);
        nextHud=0;
        return '';
      },
      travel:name=>travel(storyPlaces.get(name)),
      clearRoute(){guide.clear();nextHud=0;},
    });
  }
  if(touch){
    compactMobileScene(scene);
    progress.value=95;status.textContent='Preparing ground & textures…';
    await yieldFrame();
    world.prepareGround(materials.maxTextureSize);
    await yieldFrame();
    world.detailsReady=materials.load().then(()=>{world.shadowNeedsRefresh=true;});
    render(0);
    await yieldFrame();
  }else{
    compactStaticGeometries(scene);
    render(0);
    await new Promise(requestAnimationFrame);
    world.detailsReady=new Promise(resolve=>requestAnimationFrame(()=>setTimeout(()=>{world.prepareGround(materials.maxTextureSize);resolve(materials.load().then(()=>{world.shadowNeedsRefresh=true;}));},0)));
  }
  status.textContent='Preparing chase visuals…';
  await pete.prepareRender(renderer,camera);
  render(0);
  progress.value=100;status.textContent='Campus ready';play.disabled=false;playOnline.disabled=false;clearTimeout(timeout);
  if(import.meta.env?.STORY!==false)$('#story-start').disabled=false;
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    contextLost=true;wasPlayingOnLoss=playing;
    syncPhiMusic();
    document.body.classList.remove('playing','riding');
    closeConversations();chatButton.hidden=true;
    $('#title').hidden=false;$('#hud').hidden=true;
    status.textContent='Graphics paused — restoring…';
    playOnline.hidden=true;play.textContent='Reload';play.onclick=()=>location.reload();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    contextLost=false;
    syncPhiMusic();
    materials.onContextRestored();
    world.groundFX.onContextRestored?.();
    sky.resetShadow?.();
    world.shadowNeedsRefresh=true;
    play.onclick=null;play.textContent='Explore campus';playOnline.hidden=false;
    status.textContent='Campus ready';
    resize();
    if(wasPlayingOnLoss){
      document.body.classList.add('playing');
      if(riding)document.body.classList.add('riding');
      $('#title').hidden=true;$('#hud').hidden=false;chatButton.hidden=story?.active;
    }
    pete.warmRender(renderer,camera);
    render(0);
  });
  if(!import.meta.env?.PROD){
    window.campusDebug={
      async visual(name,hour,mode='Medium',weatherKind='clear'){
        const [x,z,h,tx,tz,th]=Array.isArray(name)?name:reviewViews[name];
        position.set(x,world.ground(x,z)+.30,z);
        lazy.updateProximity(x,z,{maxBuilds:12});
        lazy.updateProximity(tx,tz,{maxBuilds:12});
        reviewView={eye:new T.Vector3(x,world.ground(x,z)+h,z),target:new T.Vector3(tx,world.ground(tx,tz)+th,tz)};
        quality.value=mode;qualityScale=1;autoTierOffset=0;resize();clockPreview=hour;
        weatherOverride={kind:weatherKind,strength:weatherKind==='clear'?0:1};nextClimate=-1;
        sky(hour,camera,world,weatherOverride,position,runtime);
        transit.update(0,world.evening.value);pedestrians.update(0,hour,position,null,materials.tier.value,weatherOverride);vehicles.update(0,0,position,world.evening.value,materials.tier.value);special.update(0,0,position,yaw,world.evening.value,materials.tier.value,false,false);fireDept.update(0,runtime,hour,{position:reviewView.eye},position,yaw,world.evening.value,materials.tier.value,false,false);bigDrum.update(0,0,hour,position,yaw,materials.tier.value,false,false);morphDudes.update(0,runtime,hour,{position:reviewView.eye},position,yaw,materials.tier.value,false,false,dancing,weatherOverride);
        lazyAirport.update(0,runtime,camera,materials.tier.value,world.evening.value);
        lazyAirportBuildings.update(0,runtime,camera,materials.tier.value,world.evening.value);
        meExterior.update(world.evening.value);
        lazyLillyHall.update(camera,materials.tier.value,world.evening.value);
        lazyHonorsThirdWest.update(camera,materials.tier.value,world.evening.value);
        lazyWileyTarkStadium.update(camera,materials.tier.value,world.evening.value);
        lazyFireStationAquatic.update(camera,materials.tier.value,world.evening.value);
        lazyChaunceyNorthwestern.update(camera,materials.tier.value,world.evening.value);
        lazyNorthChauncey.update(camera,materials.tier.value,world.evening.value);
        lazyStateStreetCommons.update(camera,materials.tier.value,world.evening.value);
        lazyBechtel.update(camera,materials.tier.value,world.evening.value);
        aircraft.update(0,runtime,camera.position,world.evening.value,weatherOverride,materials.tier.value,false);
        flyable.update(0,runtime,camera.position,world.evening.value,weatherOverride,materials.tier.value,false,false);
        updateStorefronts(x,z,true,materials.tier.value);
        await (world.detailsReady??Promise.resolve());
        const frames=[];
        await new Promise(resolve=>{
          function measure(now){
            frames.push(now);
            if(frames.length<42)requestAnimationFrame(measure);else resolve();
          }
          requestAnimationFrame(measure);
        });
        const png=window.campusDebug.snap();
        const elapsed=frames.at(-1)-frames[5];
        return {png,fps:+((frames.length-6)*1000/elapsed).toFixed(1),...window.campusDebug.bench(24)};
      },
      memory:()=>({
        geometries:renderer.info.memory.geometries,
        textures:renderer.info.memory.textures,
        calls:renderer.info.render.calls,
        triangles:renderer.info.render.triangles,
        tier:materials.tier.value,
      }),
      mobileMemory:()=>({
        ...measureSceneMemory(scene,renderer,[
          world.groundFX?.uniforms?.groundSurface?.value,
          world.groundFX?.uniforms?.groundShade?.value,
        ]),
        lazy:lazy.stats(),
        tier:materials.tier.value,
      }),
      setQuality(mode){quality.value=mode;qualityScale=1;autoTierOffset=0;resize();render(0);},
      travel:name=>travel(poi.find(p=>p.name===name)||shops.find(p=>p.name===name||p.branch===name)||spawn),
      neighborhood:()=>neighborhood.state(),
      step:n=>{for(let i=0;i<n;i++) render(1/60);},
      advance(seconds){for(let i=0;i<seconds*60;i++){runtime+=1/60;transit.update(1/60,world.evening.value);updatePlayer(1/60);}render(0);},
      snap:()=>{render(0);return canvas.toDataURL();},
      position:()=>position.toArray(),
      climate:()=>({clock,weather:weather.kind}),
      setWeather(kind){weatherOverride=kind?{kind,strength:kind==='clear'?0:1}:null;nextClimate=-1;nextHud=-1;render(0);},
      snowballs:()=>projectiles.count,
      players:()=>online.count,
      encounter(close=false){const started=pete.begin(position,yaw,close);nextHud=-1;render(0);return started;},
      setPeteDifficulty,
      threat:()=>({phase:pete.phase,stunned:pete.stunned,difficulty:difficultySetting.value,leaping:!!pete.leaping,airHeight:pete.airHeight??0,position:pete.marker()?.toArray()}),
      aircraft:()=>aircraft.poses(),
      flyable:{
        enter:(idx=0,opts={})=>enterFlyable(idx,opts),
        exit:()=>exitFlyable(),
        align:rwy=>flyable.alignOnRunway(flyable.activeIndex(),rwy),
        fleet:()=>flyable.fleetInfo(),
        pose:()=>flyable.cockpitPose(),
      },
      parachute:{
        active:()=>parachute.active(),
        state:()=>parachute.state(),
        bail:()=>exitFlyable(),
      },
      emotes:()=>({local:(crouching?crouchFlag:0)|currentGesture(),remote:online.peerEmotes()}),
      squirrels:()=>({total:squirrels.spots.length,found:squirrels.found}),
      deliveryRobots:()=>deliveries.fleet.map(({root})=>root.position.toArray()),
      approachDeliveryRobot(){
        const {root}=deliveries.fleet[0];
        const {x,z}=root.position;
        const side=root.rotation.y+Math.PI*.68;
        travel({name:'Starship delivery robot',x,z,arrival:[x+Math.sin(side)*3,z+Math.cos(side)*3,.18]});
      },
      approachSquirrel(){
        const target=squirrels.spots.find(spot=>!spot.collected);
        if(!target)return;
        travel({name:'Campus squirrel',x:target.x,z:target.z,arrival:[target.x,target.z+1.7,.30]});
      },
      approachStudent(){
        const student=pedestrians.nearby(position,Infinity);
        if(!student)return null;
        position.copy(student.position);
        nextHud=0;
        return student.profile;
      },
      worldEffects:()=>({indoors,health,paint:paint.count(),paintRendered:paint.rendered()}),
      ampm:()=>({inside:indoorRoom===store,chasing:policeChase,purchases:{...shoppingBag}}),
      population:()=>({students:pedestrians.count,outdoorStudents:pedestrians.outdoor??pedestrians.count,visibleStudents:pedestrians.visible??pedestrians.count,...traffic.stats,...vehicles.stats}),
      movingTraffic:vehicles.poses,
      places:()=>({landmarks:poi,shops:map.shops}),
      goToBus(index=1){const b=transit.buses[index];position.set(b.x+6,world.ground(b.x+6,b.z)+.3,b.z);nextHud=0;},
      buses:()=>transit.buses.map(({x,z,wait,arrived})=>({x,z,wait,stop:transit.destinations[arrived]})),
      boilermakerSpecial:()=>special.pose(),
      triggerFireAlarm:(target,startPhase='on_scene')=>{const st=fireDept.triggerAlarm(target,startPhase);render(0);return st;},
      fireAlarmStatus:()=>fireDept.status(),
      xtraSpecial:()=>special.xtraPose(),
      worldsLargestDrum:()=>bigDrum.pose(),
      goToDrum(dist=6.5,side=4.5){const p=bigDrum.pose(),sh=Math.sin(p.heading),ch=Math.cos(p.heading);const sx=p.x+sh*dist+ch*side,sz=p.z+ch*dist-sh*side;position.set(sx,world.ground(sx,sz)+.3,sz);yaw=Math.atan2(p.x-sx,p.z-sz);pitch=.04;nextHud=0;},
      hitDrum:()=>hitBigDrum(),
      morphDudes:()=>morphDudes.status(),
      goToMorphDudes(dist=5.2,side=2.8){const p=morphDudes.pose(),sh=Math.sin(p.heading),ch=Math.cos(p.heading);const sx=p.x+sh*dist+ch*side,sz=p.z+ch*dist-sh*side;position.set(sx,world.ground(sx,sz)+.3,sz);yaw=Math.atan2(p.x-sx,p.z-sz);pitch=.04;nextHud=0;},
      toggleDance,
      driveSpecial:(summon=true)=>enterSpecialDrive(summon),
      exitSpecial:exitSpecialDrive,
      honkSpecial:()=>special.honk(position,yaw,soundSetting.checked),
      photoMode:()=>photoMode.state(),
      togglePhotoMode:()=>photoMode.toggle(yaw),
      snapPhoto:()=>photoMode.snap(),
      phiFloor:()=>indoorRoom===phi?phi.level:null,
      modelPhiDeparted:neighborhood.modelPhi.departed,
      walcTest:()=>({inside:indoorRoom===walc,level:walc.level,...walc.stats()}),
      fraternityGreeters:()=>fraternity.greeters.map(({name,x,y,z})=>({name,x,y,z})),
      firstPerson:()=>firstPerson,
      setFirstPerson,
      liveWeather:()=>liveWeather.snapshot(),
      setLiveWeather:on=>{liveWeatherToggle.checked=Boolean(on);liveWeather.setEnabled(on);nextClimate=-1;nextHud=0;},
      passport:()=>passport.state(),
      music:()=>campusMusic.state(),
      fountainRun:()=>fountainRun.debugState(),
      pondInteract:()=>pondInteract.debugState(),
      sitAtPond:togglePondSit,
      diveInPond,
      lionFountain:()=>lionInteract.debugState(),
      drinkLionFountain:drinkAtLionFountain,
      slayter:()=>slayterSled()?.debugState()||null,
      startSlayterSled:toggleSlayterSled,
      beerDie:()=>woodStreetFootball.dieStatus(position),
      beerDieTeammates:()=>woodStreetFootball.dieTeammates(),
      openBeerDie:openDieDialog,
      startBeerDie:name=>beginDieMatch(name),
      dieAction:runDieAction,
      leaveBeerDie:leaveDieGame,
      sports:()=>neighborhood.sports.debugState(),
      joinSport:id=>joinSportById(id),
      sportsAction:runSportsAction,
      leaveSport:leaveSportsGame,
      character:()=>({...playerProfile}),
      openCharacter:openCharacterStudio,
      setPosition(x,z,y){lionInteract.reset();position.set(x,y??Math.max(world.ground(x,z)+.3,fountainRun.floorAt(x,z)),z);velocity.set(0,0,0);grounded=true;nextHud=0;},
      goToSpecial(dist=10,side=5){const p=special.pose(),sh=Math.sin(p.heading),ch=Math.cos(p.heading);const sx=p.x+sh*dist+ch*side,sz=p.z+ch*dist-sh*side;position.set(sx,world.ground(sx,sz)+.3,sz);yaw=Math.atan2(p.x-sx,p.z-sz);pitch=.04;nextHud=0;},
      goToXtraSpecial(dist=6.5,side=3.8){const p=special.xtraPose(),sh=Math.sin(p.heading),ch=Math.cos(p.heading);const sx=p.x+sh*dist+ch*side,sz=p.z+ch*dist-sh*side;position.set(sx,world.ground(sx,sz)+.3,sz);yaw=Math.atan2(p.x-sx,p.z-sz);pitch=.02;nextHud=0;},
      heading:()=>yaw,
      aim:(angle,tilt=0)=>{yaw=angle;pitch=tilt;},
      bench(n=30){
        const gl=renderer.getContext(),pixels=new Uint8Array(4);
        renderer.render(scene,camera);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        const start=performance.now();
        for(let i=0;i<n;i++)renderer.render(scene,camera);
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return {ms:(performance.now()-start)/n,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:gl.getError()};
      },
    };
  }
  requestAnimationFrame(loop);
}
boot().catch(error=>{
  clearTimeout(timeout);
  status.textContent=error.message;
  console.error(error);
});
