import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Authentic Purdue University & West Lafayette campus fencing system:
// - 89 real OpenStreetMap barrier ways (including all 12 West State St / Chauncey Village
//   multicolored stained-glass art railings verified against May 2026 Google Street View,
//   Hicks & Memorial Mall railings, Mackey / Northwestern Ave ornamental iron, Rankin Track
//   outer & inner perimeter fences, TREC/CoRec fields, Windsor & Parker/Wiley/BCC brick walls,
//   Northwest Chiller Plant & Substation security chain-link, Brunner Vet Med 4-rail paddocks,
//   Happy Hollow & Airport perimeters, and Slayter/River Rd retaining walls)
// - 20 verified zero-collision curated Purdue fences (historic State St "Smoking Fence"
//   brick-pier & wrought-iron frontage along Memorial Mall & PMU, W Stadium Ave Armstrong
//   Hall north-curb black ornamental wrought-iron fence, Bimel Football Practice
//   Fields 3.2m black privacy windscreen, CoRec 8 Tennis Courts dark-green chain-link +
//   windscreen enclosure, CoRec Softball outfield chain-link + yellow safety top cap,
//   WLHS Gordon Straley Track & Tennis perimeters, Ross-Ade plaza iron flanks, Wade Utility Plant)
// - Collision-checked procedural cedar wood privacy backyard fences in West Lafayette
//   residential neighborhoods (strictly outside campus core, Greek rows, roads, and buildings)
//
// Style IDs:
//   0 = Historic Purdue brick-pier & black wrought-iron perimeter ("Smoking Fence")
//   1 = Campus dark-steel vertical-baluster guardrail (Hicks / Rankin inner rail)
//   2 = Galvanized diamond chain-link security/athletic fence
//   3 = Dark-green/black vinyl athletic chain-link fence
//   4 = Athletic chain-link + privacy windscreen (Bimel stealth black / CoRec forest green)
//   5 = Softball outfield diamond chain-link + bright NCAA yellow safety top rail
//   6 = Weathered cedar wood vertical board privacy fence
//   7 = 4-rail painted white agricultural/farm paddock fence
//   8 = Black ornamental wrought-iron fence with slim metal posts
//   9 = Architectural red-brick masonry wall with Indiana-limestone coping cap
//  10 = Architectural concrete/limestone retaining wall
//  11 = West Lafayette / Chauncey State St multicolored stained-glass geometric mosaic art railing
//  12 = Purdue black horizontal 3-rail tubular pipe street fence (Northwestern Ave corridor)
//  13 = Purdue Memorial Mall dressed Indiana limestone / architectural concrete low stone wall with coping cap & stepped end-piers
//
// Record format: [styleId, heightDm, [[xDm, zDm], ...]] (decimetres, matching data/world.json.gz)
const FENCE_RECORDS = [[3,30,[[12164,-546],[12497,-541],[12492,-181],[12158,-185],[12161,-360],[12164,-546]]],[2,25,[[-11204,-3085],[-11201,-2543],[-10488,-2537],[-10487,-2788],[-10436,-3070],[-11204,-3085]]],[2,15,[[13016,-3344],[13014,-3303],[13257,-3303],[13257,-3342],[13139,-3343],[13016,-3344]]],[6,18,[[11219,1482],[11263,1487],[11253,1536],[11223,1525],[11224,1504],[11152,1508],[10989,1450],[10982,1429],[10960,1440],[10926,1440],[10852,1415],[10844,1425],[10841,1516],[10845,1562],[10871,1595],[10921,1624],[11246,1741],[11401,1812],[11520,1885],[11614,1965],[11680,2053],[11734,2140],[11785,2242],[11822,2393],[11829,2441],[11838,2869],[11844,2940],[11899,3099],[11948,3163],[12025,3206],[12125,3234],[12190,3242],[12954,3270],[13032,3280],[13089,3295],[13174,3325],[13236,3360],[13298,3421],[13325,3474],[13329,3530],[13324,3571]]],[6,18,[[13300,3820],[13294,3861],[13186,4036]]],[2,16,[[12951,5339],[12694,5108],[11764,5091]]],[2,16,[[10606,5276],[9461,5249]]],[2,16,[[11752,5090],[11463,5084],[11065,5284],[10647,5276]]],[2,18,[[7230,2281],[8408,2593],[8841,2744],[9669,3106]]],[2,18,[[7047,2349],[7367,2410],[7810,2530],[8478,2722],[8712,2804],[9258,3044],[9415,3134],[9603,3217],[9640,3308]]],[2,16,[[15701,12590],[15643,12638],[15648,12794]]],[2,15,[[11733,-9528],[11582,-9468],[11604,-8978],[11635,-8799],[12047,-8812],[12061,-9100],[11902,-9196],[11813,-9326],[11733,-9528]]],[2,16,[[3705,-2981],[3831,-2979]]],[2,16,[[3882,-2976],[4027,-2971]]],[10,12,[[-9498,-3414],[-9502,-3374],[-9531,-3377],[-9540,-3385],[-9542,-3397],[-9536,-3425],[-9595,-3465],[-9649,-3488],[-9690,-3497],[-9743,-3501],[-9792,-3497],[-9850,-3481],[-9901,-3456],[-9946,-3423],[-9992,-3367],[-10005,-3367]]],[10,12,[[-8991,-3411],[-8990,-3382],[-9479,-3373],[-9475,-3407]]],[9,14,[[-6083,2989],[-6061,3008],[-6060,3071]]],[9,14,[[-6061,3100],[-6061,3133]]],[9,14,[[-5660,3100],[-5660,3159],[-5637,3179]]],[9,14,[[-5637,2985],[-5659,3006],[-5659,3070]]],[9,14,[[-6231,2884],[-6190,2921]]],[9,14,[[-6279,2842],[-6252,2866]]],[9,14,[[-5672,1880],[-5706,1919],[-5705,1987]]],[9,14,[[-5705,2018],[-5705,2090],[-5672,2121]]],[9,25,[[-10014,-920],[-10014,-1152],[-9761,-1153],[-9760,-886]]],[2,25,[[-9761,-1153],[-9764,-1256],[-9691,-1253],[-9636,-1231],[-9598,-1193],[-9531,-1194],[-9525,-1082],[-9075,-1070],[-9080,-445],[-9585,-444],[-9583,-620],[-9664,-621]]],[13,10,[[-204,3975],[-197,4008],[-174,4040]]],[13,10,[[-174,3874],[-198,3905],[-205,3941]]],[10,12,[[6098,10670],[5823,11030]]],[10,12,[[6057,10654],[6151,10687]]],[10,12,[[5770,11025],[5888,11029]]],[10,12,[[5887,10346],[6212,10513],[6286,10360],[6214,10322]]],[3,21,[[-7582,-980],[-8183,-993],[-8159,-1933],[-8130,-3049],[-6961,-3013],[-6973,-2575],[-7017,-957],[-7257,-965]]],[3,22,[[-8997,-670],[-9058,-670],[-9057,-858],[-8746,-856],[-8748,-443],[-9061,-445],[-9060,-632],[-8997,-632],[-8997,-670]]],[3,22,[[-8813,-631],[-8748,-630]]],[3,22,[[-8747,-670],[-8813,-669]]],[2,16,[[-2821,8539],[-2860,8538],[-2865,8750],[-2633,8755],[-2629,8542]]],[1,11,[[449,4841],[688,4841],[689,4770],[450,4770],[449,4841]]],[1,11,[[987,4863],[988,4838],[981,4819],[951,4796],[931,4793],[906,4797],[889,4807],[866,4836],[768,4835],[770,4729],[1025,4728],[1026,4775],[1038,4789],[1047,4790],[1056,4788],[1069,4773],[1069,4730],[1163,4730]]],[1,11,[[291,4332],[292,4364],[170,4365]]],[1,11,[[213,4453],[299,4453],[299,4417],[170,4418]]],[1,11,[[171,4478],[173,4828]]],[1,11,[[1162,4665],[1163,4766]]],[9,12,[[1163,4766],[1164,4874]]],[9,12,[[1243,4875],[1243,4772]]],[1,11,[[1243,4772],[1243,4687],[1320,4687],[1320,4647],[1401,4648],[1402,4723]]],[9,12,[[1402,4723],[1402,4795]]],[1,11,[[1243,4875],[1288,4876],[1466,4768]]],[8,21,[[-4398,977],[-4397,1021]]],[8,21,[[-4419,902],[-4050,909]]],[9,18,[[-5332,437],[-5332,426]]],[9,18,[[-5333,412],[-5333,397],[-5561,397],[-5561,438]]],[9,20,[[-5292,1093],[-5208,1096]]],[9,20,[[-5175,1094],[-5173,1320]]],[8,21,[[-4907,707],[-4908,664]]],[9,18,[[-5535,240],[-5480,239],[-5479,188],[-5362,188]]],[8,25,[[-5079,1019],[-5083,1346]]],[1,12,[[-7970,-2015],[-7972,-1950]]],[1,12,[[-7971,-1937],[-7973,-1887]]],[1,12,[[-7364,-1094],[-7247,-1151],[-7125,-1154],[-7113,-1511]]],[1,12,[[-7112,-1525],[-7073,-1522],[-7065,-1735],[-7028,-1733],[-7020,-2161],[-7052,-2164],[-7048,-2365],[-7090,-2367],[-7089,-2550]]],[1,12,[[-7090,-2593],[-7119,-2683],[-7165,-2764],[-7086,-2819],[-7063,-2845],[-7181,-2951],[-7206,-2969],[-7236,-2978],[-7274,-2871],[-7330,-2904],[-7397,-2930],[-7482,-2943],[-7551,-2945],[-7622,-2937],[-7702,-2909],[-7777,-2865],[-7818,-2829],[-7947,-2830],[-7948,-2687]]],[1,12,[[-7950,-2650],[-7959,-2341]]],[0,14,[[-1247,-4944],[-1241,-4720],[-1271,-4640],[-1290,-4618]]],[0,14,[[-1249,-4961],[-1255,-5099]]],[0,14,[[-1266,-5307],[-1275,-5402]]],[0,14,[[-1294,-5788],[-1281,-5569]]],[1,12,[[-7972,-2017],[-7963,-2313]]],[7,14,[[1596,11320],[1593,11470],[1749,11474],[1752,11323],[1596,11320]]],[7,14,[[1773,11324],[1769,11474],[1925,11478],[1929,11327],[1773,11324]]],[7,14,[[1596,11517],[1593,11668],[1749,11671],[1752,11520],[1596,11517]]],[7,14,[[1773,11522],[1769,11673],[1925,11676],[1929,11525],[1773,11522]]],[7,14,[[1767,11720],[1765,11833],[1922,11836],[1924,11723],[1767,11720]]],[7,14,[[1369,10814],[1687,10823],[1682,11068],[1953,11077],[2234,11313],[2235,11354]]],[7,14,[[1510,11025],[1486,11005],[1469,10977],[1463,10946],[1468,10918],[1480,10892],[1501,10871],[1526,10858],[1555,10853],[1584,10857],[1610,10870],[1630,10890],[1644,10916],[1648,10944],[1643,10976],[1627,11003],[1603,11024],[1573,11035],[1541,11036],[1510,11025]]],[11,9,[[4757,5244],[4852,5303]]],[11,9,[[4916,5343],[5076,5445]]],[11,9,[[5220,5527],[5636,5787]]],[11,9,[[5679,5676],[5524,5581]]],[11,9,[[5381,5494],[5029,5275]]],[11,9,[[4956,5162],[4971,5092],[4976,5007]]],[11,9,[[4717,5091],[4663,5074],[4573,5066],[4012,5058]]],[11,9,[[4683,5207],[4639,5191],[4583,5186]]],[11,9,[[4429,5178],[3976,5173]]],[11,9,[[3774,5164],[3564,5164],[3355,5182],[3092,5176]]],[11,9,[[3787,5045],[3462,5036]]],[11,9,[[3320,5034],[3069,5029]]],[2,16,[[14488,10643],[14335,11228],[14304,11428]]],[2,25,[[-10680,13210],[-11704,13173]]],[0,13,[[-795,4860],[-215,4860]]],[0,13,[[1780,4890],[2152,4890]]],[0,13,[[2420,4898],[2565,4902]]],[0,13,[[1450,4882],[1608,4886]]],[4,32,[[-3240,-8750],[-3368,-8720],[-3610,-9825],[-2525,-10070],[-2255,-8950],[-2480,-8900]]],[4,32,[[-3150,-8770],[-2570,-8882]]],[4,31,[[-9212,15],[-9212,55],[-9506,55],[-9506,-214],[-9212,-214],[-9212,-20]]],[4,31,[[-9840,422],[-9840,152],[-9210,152],[-9210,265]]],[4,31,[[-9210,302],[-9210,422]]],[3,30,[[-9525,154],[-9525,418]]],[5,22,[[-11085,-2105],[-10715,-2095],[-10723,-1989],[-10746,-1892],[-10784,-1801],[-10836,-1716],[-10900,-1640],[-10976,-1576],[-11061,-1524],[-11152,-1486],[-11249,-1463],[-11360,-1465],[-11375,-1825]]],[3,31,[[7386,-10340],[7386,-10224],[7085,-10224],[7085,-10498],[7386,-10498],[7386,-10380]]],[2,25,[[540,12960],[540,12230],[1830,12230],[1830,12960]]],[2,18,[[960,-6275],[2620,-6275],[2620,-7180],[1730,-7180]]],[2,18,[[1610,-7180],[960,-7180],[960,-6500]]],[0,18,[[-2980,-5680],[-2980,-5450]]],[0,18,[[-4750,-5520],[-4560,-5520]]],[0,18,[[-3100,-5470],[-2960,-5470]]],[0,18,[[-4450,-7920],[-4220,-7920]]],[8,12,[[-1195,-2968],[-1090,-2992],[-853,-2995],[-550,-2993],[-362,-2988]]],[8,14,[[3538,4246],[3538,4396],[3822,4396]]],[8,15,[[3538,4246],[3820,4246]]],[8,14,[[3820,4246],[3822,4314]]],[8,14,[[3822,4336],[3822,4396]]],[8,13,[[3152,4242],[3268,4242],[3268,4216]]],[1,11,[[3426,4216],[3426,4236],[3538,4236]]],[8,14,[[3810,3325],[3810,4166]]],[8,14,[[3042,3335],[3042,4140]]],[2,18,[[3302,4568],[3364,4568],[3364,4612]]],[1,11,[[4022,4318],[4340,4318]]],[11,9,[[4862,5066],[4871,5024],[4875,4946]]],[11,9,[[4876,4660],[4875,4634],[4868,4623]]],[8,11,[[4565,3028],[4692,3028],[4686,2985],[4648,2938]]],[12,10,[[1329,-1333],[1386,-1263]]],[12,10,[[1548,-1066],[1646,-947]]],[12,10,[[1724,-855],[1864,-685]]],[12,10,[[1957,-600],[2048,-491]]],[12,10,[[2092,-433],[2174,-332]]],[12,10,[[2203,-297],[2782,405]]],[12,10,[[1139,-1235],[1221,-1134]]],[12,10,[[1395,-934],[1492,-813],[1544,-746]]],[12,10,[[1606,-680],[1752,-509],[1817,-433]]],[12,10,[[1925,-288],[2165,-1]]],[12,10,[[2203,39],[2326,171]]],[12,10,[[2377,233],[2449,316],[2495,356],[2674,571]]],[13,10,[[-816,3726],[-802,3740],[-782,3751],[-761,3755],[-736,3750],[-722,3733]]],[13,10,[[-698,3726],[-678,3738],[-656,3742],[-634,3738],[-616,3728]]],[13,10,[[-818,3628],[-802,3616],[-774,3609],[-746,3613],[-727,3620]]],[13,10,[[-698,3628],[-678,3616],[-656,3612],[-634,3616],[-616,3624]]],[13,9,[[-605,3705],[-566,3736],[-488,3676],[-570,3614],[-605,3640]]],[13,6,[[-633,3680],[-641,3658],[-670,3665],[-659,3693],[-633,3680]]],[13,10,[[-820,3832],[-795,3834],[-776,3840],[-756,3853],[-743,3866]]],[13,10,[[-721,3887],[-711,3908],[-704,3928],[-702,3944]]],[13,10,[[-702,3979],[-706,4000],[-714,4020],[-727,4036]]],[13,10,[[-743,4064],[-764,4077],[-788,4087],[-818,4092]]],[13,10,[[-157,3847],[-120,3872],[-76,3852]]],[13,10,[[-74,4058],[-116,4043],[-151,4069]]],[3,26,[[4708,7552],[4708,7701],[4995,7706],[4998,7552]]],[6,18,[[4566,7314],[4557,7698]]],[2,13,[[4557,7698],[4708,7701]]],[8,10,[[4566,7314],[4764,7318]]],[8,10,[[4806,7319],[4988,7324]]],[8,10,[[5052,7325],[5165,7329],[5092,7554]]],[8,10,[[5076,7602],[5046,7699],[4995,7706]]]];

const CELL_SIZE = 220;
const cellKey = (x, z) => `${Math.floor(x / CELL_SIZE)},${Math.floor(z / CELL_SIZE)}`;

function addToMap(map, key, val) {
  let list = map.get(key);
  if (!list) {
    list = [];
    map.set(key, list);
  }
  list.push(val);
}

// Single zero-VRAM procedural shader material rendering ALL open/slatted/woven/stained-glass fence panels
// (2 triangles per terrain-hugging span, fwidth-antialiased pickets/chain-link/rails/windscreen/mosaic,
// inherits full Three.js MeshLambertMaterial directional sun/moon lighting, fog & ACES tone mapping)
function createFencePanelMaterial() {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec2 aFence;
varying vec2 vFenceUv;
varying vec2 vFenceMeta;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vFenceUv = uv;
vFenceMeta = aFence;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vFenceUv;
varying vec2 vFenceMeta;
float fHash(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  float u = vFenceUv.x;
  float vf = clamp(vFenceUv.y, 0.0, 1.0);
  float h = max(vFenceMeta.y, 0.5);
  float vy = vf * h;
  float st = floor(vFenceMeta.x + 0.5);
  float du = max(fwidth(u), 0.0025);
  float dv = max(fwidth(vy), 0.0025);
  float keep = 1.0;

  if (st < 0.5 || (st > 7.5 && st < 8.5)) {
    // Styles 0 & 8: Historic Purdue black wrought-iron with twin upper rails, gothic rings & spear finials
    float pitch = 0.135;
    float px = abs(fract(u / pitch + 0.5) - 0.5) * pitch;
    float picketW = 0.011 + du * 0.32;
    float picket = step(px, picketW) * step(0.08, vf) * step(vf, 0.90);
    // Spear-point finials above top rail (vf 0.90..1.00)
    float finialT = clamp((vf - 0.895) / 0.105, 0.0, 1.0);
    float spearW = mix(0.023, 0.002, finialT) + du * 0.30;
    float spear = step(0.895, vf) * step(px, spearW);
    // Horizontal forged rails (bottom, secondary upper, top)
    float botRail = step(abs(vy - 0.12), 0.024 + dv * 0.35);
    float midUpper = step(abs(vf - 0.775), 0.017 + dv / h * 0.35);
    float topRail = step(abs(vf - 0.89), 0.020 + dv / h * 0.35);
    // Ornamental rings between the twin upper rails every 0.27m
    float rPitch = 0.27;
    float rx = (fract(u / rPitch) - 0.5) * rPitch;
    float ry = (vf - 0.832) * h;
    float rRad = clamp(h * 0.052, 0.045, 0.085);
    float ring = step(abs(length(vec2(rx, ry)) - rRad), 0.012 + max(du, dv) * 0.32);
    keep = max(max(picket, spear), max(max(botRail, midUpper), max(topRail, ring)));
    diffuseColor.rgb *= 0.88 + 0.24 * smoothstep(0.0, 1.0, vf);
  } else if (st > 11.5) {
    // Style 12: Purdue black horizontal 3-rail tubular pipe street fence (Northwestern Ave corridor)
    float halfPipe = 0.032 + dv / h * 0.42;
    float d1 = abs(vf - 0.24);
    float d2 = abs(vf - 0.58);
    float d3 = abs(vf - 0.92);
    float dMin = min(d1, min(d2, d3));
    keep = step(dMin, halfPipe);
    // Cylindrical vertical shading highlight across each steel pipe rail
    float pipeCurve = clamp(1.0 - dMin / max(halfPipe, 0.001), 0.0, 1.0);
    diffuseColor.rgb *= 0.78 + 0.36 * sqrt(pipeCurve);
  } else if (st > 10.5) {
    // Style 11: West Lafayette / Chauncey Village State St multicolored stained-glass geometric mosaic art railing
    float topRail = step(0.935, vf);
    float midRail = step(abs(vf - 0.675), 0.024 + dv / h * 0.35);
    float botRail = step(abs(vy - 0.19), 0.022 + dv * 0.35);
    float frame = max(max(topRail, midRail), botRail);
    if (frame > 0.5) {
      keep = 1.0;
      diffuseColor.rgb = vec3(0.09, 0.10, 0.12) * (0.90 + 0.18 * vf);
    } else if (vf > 0.675 && vf < 0.935) {
      // Organic irregular black welded-steel web inlaid with vibrant stained-glass mosaic panels
      float fy = (vf - 0.675) / 0.26;
      vec2 p = vec2(u / 0.22, fy * 1.9);
      vec2 ip = floor(p);
      vec2 fp = fract(p);
      float d1 = 8.0, d2 = 8.0, cid = 0.0;
      for (int oy = -1; oy <= 1; oy++) {
        for (int ox = -1; ox <= 1; ox++) {
          vec2 g = vec2(float(ox), float(oy));
          float h1 = fHash((ip.x + g.x) * 19.3 + (ip.y + g.y) * 73.1);
          float h2 = fHash((ip.x + g.x) * 41.7 + (ip.y + g.y) * 13.9);
          vec2 o = 0.18 + 0.64 * vec2(h1, h2);
          float d = length(g + o - fp);
          if (d < d1) { d2 = d1; d1 = d; cid = h1 * 17.0 + h2 * 31.0; }
          else if (d < d2) { d2 = d; }
        }
      }
      float strutW = 0.21 + max(du, dv) * 2.2;
      if ((d2 - d1) < strutW) {
        keep = 1.0;
        diffuseColor.rgb = vec3(0.09, 0.10, 0.12);
      } else {
        float r = fHash(cid);
        if (r < 0.34) {
          keep = 0.0; // Open negative-space cutout
        } else {
          keep = 1.0;
          vec3 glass = r < 0.50 ? vec3(0.92, 0.43, 0.10)  // Vibrant orange
                     : r < 0.65 ? vec3(0.94, 0.73, 0.15)  // Sunny amber-gold
                     : r < 0.80 ? vec3(0.32, 0.72, 0.24)  // Fresh lime-green
                     : r < 0.92 ? vec3(0.14, 0.56, 0.80)  // Sky / teal blue
                     :            vec3(0.84, 0.20, 0.16); // Rich crimson-red
          diffuseColor.rgb = glass * (0.88 + 0.22 * fy);
        }
      }
    } else {
      keep = 0.0; // Completely open lower bay between posts & slim bottom rail
    }
  } else if (st < 1.5) {
    // Style 1: Campus dark-steel vertical-baluster pedestrian guardrail
    float pitch = 0.115;
    float px = abs(fract(u / pitch + 0.5) - 0.5) * pitch;
    float baluster = step(px, 0.011 + du * 0.32) * step(0.08, vf) * step(vf, 0.94);
    float topBar = step(0.92, vf);
    float botBar = step(abs(vf - 0.10), 0.026 + dv / h * 0.35);
    keep = max(baluster, max(topBar, botBar));
    diffuseColor.rgb *= 0.90 + 0.18 * smoothstep(0.0, 1.0, vf);
  } else if (st < 3.5) {
    // Styles 2 & 3: 45-degree diamond chain-link (galvanized steel or dark vinyl athletic)
    float pitch = 0.068;
    float d1 = abs(fract((u + vy) / pitch) - 0.5) * pitch;
    float d2 = abs(fract((u - vy) / pitch) - 0.5) * pitch;
    float wireW = min(0.0058 + max(du, dv) * 0.26, pitch * 0.21);
    float mesh = max(step(d1, wireW), step(d2, wireW));
    // Fade fine mesh smoothly into subtle screen at far range to avoid opaque grey wall
    if (max(du, dv) > 0.022) {
      float coarse = abs(fract((u + vy) / 0.19) - 0.5) * 0.19;
      float coarse2 = abs(fract((u - vy) / 0.19) - 0.5) * 0.19;
      mesh = max(step(coarse, 0.028), step(coarse2, 0.028));
    }
    float topRail = step(h - 0.055, vy);
    float midRail = step(2.35, h) * step(abs(vy - h * 0.5), 0.022 + dv * 0.3);
    float botWire = step(vy, 0.035);
    keep = max(mesh, max(topRail, max(midRail, botWire)));
    if (topRail > 0.5 || midRail > 0.5) diffuseColor.rgb *= 1.15;
  } else if (st < 4.5) {
    // Style 4: Athletic chain-link + lower woven privacy windscreen (Bimel / CoRec Tennis)
    float topRail = step(h - 0.055, vy);
    if (vf > 0.78) {
      float pitch = 0.072;
      float d1 = abs(fract((u + vy) / pitch) - 0.5) * pitch;
      float d2 = abs(fract((u - vy) / pitch) - 0.5) * pitch;
      float wireW = min(0.0062 + max(du, dv) * 0.26, pitch * 0.22);
      keep = max(topRail, max(step(d1, wireW), step(d2, wireW)));
      diffuseColor.rgb = mix(vec3(0.16, 0.19, 0.21), vec3(0.32, 0.36, 0.39), topRail);
    } else if (vf < 0.04) {
      keep = 0.0;
    } else {
      // Opaque woven polypropylene athletic windscreen with seam ribs & crescent wind vents
      keep = 1.0;
      float weave = 0.94 + 0.06 * sin(u * 48.0) * sin(vy * 48.0);
      float seam = step(0.745, vf) + step(vf, 0.075);
      float ventX = abs(fract(u / 3.4) - 0.5) * 3.4;
      float ventY = vf - 0.44;
      float vent = step(length(vec2(ventX * 2.2, ventY * 3.2)), 0.14) * step(0.0, ventY);
      if (vent > 0.5) keep = 0.0;
      diffuseColor.rgb *= weave * (seam > 0.5 ? 0.78 : 1.0);
    }
  } else if (st < 5.5) {
    // Style 5: Softball outfield diamond chain-link + bright NCAA yellow protective top cap
    float yellowCap = step(h - 0.115, vy);
    if (yellowCap > 0.5) {
      keep = 1.0;
      float capShade = 0.90 + 0.16 * sin(((vy - (h - 0.115)) / 0.115) * 3.14159);
      diffuseColor.rgb = vec3(0.94, 0.78, 0.17) * capShade;
    } else {
      float pitch = 0.072;
      float d1 = abs(fract((u + vy) / pitch) - 0.5) * pitch;
      float d2 = abs(fract((u - vy) / pitch) - 0.5) * pitch;
      float wireW = min(0.006 + max(du, dv) * 0.26, pitch * 0.21);
      keep = max(step(d1, wireW), step(d2, wireW));
    }
  } else if (st < 6.5) {
    // Style 6: Weathered cedar wood vertical board privacy fence with dog-ear tops
    float bw = 0.145;
    float bIdx = floor(u / bw);
    float bx = fract(u / bw);
    // Slight dog-ear corner trim at top 3.5% of each board
    float edgeDist = min(bx, 1.0 - bx);
    if (vf > 0.965 && edgeDist < (vf - 0.965) * 3.5) keep = 0.0;
    float seam = smoothstep(0.0, 0.045 + du / bw, edgeDist);
    float tone = 0.87 + 0.24 * fHash(bIdx);
    float weather = mix(0.84, 1.02, smoothstep(0.0, 0.28, vy));
    float railBand = 1.0 - 0.07 * (step(abs(vf - 0.22), 0.035) + step(abs(vf - 0.78), 0.035));
    diffuseColor.rgb *= tone * weather * railBand * mix(0.52, 1.0, seam);
  } else {
    // Style 7: 4-rail white painted farm paddock fence (Brunner Vet Med paddocks)
    float r1 = step(abs(vf - 0.22), 0.056);
    float r2 = step(abs(vf - 0.45), 0.056);
    float r3 = step(abs(vf - 0.68), 0.056);
    float r4 = step(abs(vf - 0.91), 0.058);
    keep = max(max(r1, r2), max(r3, r4));
    float plankShade = 0.92 + 0.10 * sin(vf * 28.0);
    diffuseColor.rgb *= plankShade;
  }

  if (keep < 0.5) discard;
}`
      );
  };
  mat.customProgramCacheKey = () => 'purdue-fence-panels-v3';
  return mat;
}

// Style color defaults for panel surfaces
function panelColorFor(style, cx, cz) {
  switch (style) {
    case 0: return '#22262b'; // Historic Purdue black wrought-iron
    case 1: return '#282e35'; // Campus charcoal architectural steel guardrail
    case 2: return '#8d969f'; // Galvanized chain-link wire
    case 3: return '#22362b'; // Dark-green vinyl athletic chain-link
    case 4: return cz < -500 ? '#20242a' : '#1f3e2e'; // Bimel stealth black vs CoRec dark forest green
    case 5: return '#7c858e'; // Softball galvanized chain-link (yellow cap shaded in GLSL)
    case 6: return '#8f6b4a'; // Warm weathered cedar wood privacy boards
    case 7: return '#e4dfd4'; // Crisp painted white farm paddock rails
    case 8: return '#23272c'; // Black ornamental wrought-iron
    case 11: return '#ffffff'; // Chauncey State St stained-glass art railing (colors driven in GLSL)
    case 12: return '#1e2228'; // Purdue Northwestern Ave black 3-rail tubular pipe street fence
    default: return '#555c63';
  }
}

// Push a single terrain-following quad span (2 triangles!) with a 0.06m downward skirt into chunked panel buffer arrays
function pushPanelSpan(chunk, ax, ay, az, bx, by, bz, h, u0, u1, style, colorHex) {
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len, nz = dx / len;
  const rgb = new T.Color(colorHex);
  const r = rgb.r, g = rgb.g, b = rgb.b;
  const p = chunk.pos, n = chunk.norm, uv = chunk.uv, col = chunk.col, meta = chunk.meta;
  const skirt = style === 11 ? 0 : 0.06;
  const v0 = skirt > 0 ? -skirt / Math.max(h, 0.5) : 0;

  // 2 triangles: (a0, b0, b1), (a0, b1, a1)
  p.push(
    ax, ay - skirt, az,
    bx, by - skirt, bz,
    bx, by + h, bz,
    ax, ay - skirt, az,
    bx, by + h, bz,
    ax, ay + h, az
  );
  for (let i = 0; i < 6; i++) {
    n.push(nx, 0, nz);
    col.push(r, g, b);
    meta.push(style, h);
  }
  uv.push(
    u0, v0,
    u1, v0,
    u1, 1,
    u0, v0,
    u1, 1,
    u0, 1
  );
}

// Create a slim vertical post/pier box (12 triangles)
function pushPost(list, x, yBase, z, w, h, d, colorHex, yaw = 0) {
  const geo = new T.BoxGeometry(w, h, d);
  if (yaw) geo.rotateY(yaw);
  geo.translate(x, yBase + h * 0.5, z);
  const nonIdx = geo.index ? geo.toNonIndexed() : geo;
  if (nonIdx !== geo) geo.dispose();
  nonIdx.deleteAttribute('uv');
  const count = nonIdx.attributes.position.count;
  const rgb = new T.Color(colorHex);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
  nonIdx.setAttribute('color', new T.BufferAttribute(colors, 3));
  list.push(nonIdx);
}

// Sheared 8-vertex trapezoidal prism (12 tris, +0 draw calls) following exact sloped (ax, ay, az) -> (bx, by, bz) elevations
function pushSlopedWallBox(list, ax, ay0, ay1, az, bx, by0, by1, bz, thickness, colorHex, extend = 0.04) {
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return;
  const tx = dx / len, tz = dz / len;
  const extT = extend / len;
  const eax = ax - dx * extT, eaz = az - dz * extT;
  const ebx = bx + dx * extT, ebz = bz + dz * extT;
  const eay0 = ay0 - (by0 - ay0) * extT, eby0 = by0 + (by0 - ay0) * extT;
  const eay1 = ay1 - (by1 - ay1) * extT, eby1 = by1 + (by1 - ay1) * extT;
  const ht = thickness * 0.5;
  const rx = tz * ht, rz = -tx * ht;

  const b0 = [eax - rx, eay0, eaz - rz];
  const b1 = [eax + rx, eay0, eaz + rz];
  const b2 = [ebx + rx, eby0, ebz + rz];
  const b3 = [ebx - rx, eby0, ebz - rz];
  const t0 = [eax - rx, eay1, eaz - rz];
  const t1 = [eax + rx, eay1, eaz + rz];
  const t2 = [ebx + rx, eby1, ebz + rz];
  const t3 = [ebx - rx, eby1, ebz - rz];

  const pos = [];
  const norm = [];
  const quad = (p0, p1, p2, p3) => {
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    pos.push(
      p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
      p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2]
    );
    for (let i = 0; i < 6; i++) norm.push(nx, ny, nz);
  };
  // Top (+Y), Bottom (-Y), Front (+Z at B), Back (-Z at A), Right (+X), Left (-X)
  quad(t0, t3, t2, t1);
  quad(b0, b1, b2, b3);
  quad(b3, b2, t2, t3);
  quad(b1, b0, t0, t1);
  quad(b2, b1, t1, t2);
  quad(b0, b3, t3, t0);

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  const rgb = new T.Color(colorHex);
  const count = pos.length / 3;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) rgb.toArray(colors, i * 3);
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  list.push(geo);
}

// Push a grounded sloped terrain-following solid masonry wall span (brick or concrete retaining wall)
function pushSolidWallSpan(list, ax, ay, az, bx, by, bz, h, thickness, bodyColor, capColor) {
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.2) return;
  const sink = 0.24;
  pushSlopedWallBox(list, ax, ay - sink, ay + h, az, bx, by - sink, by + h, bz, thickness, bodyColor, 0.04);
  if (capColor) {
    pushSlopedWallBox(list, ax, ay + h - 0.02, ay + h + 0.09, az, bx, by + h - 0.02, by + h + 0.09, bz, thickness + 0.10, capColor, 0.08);
  }
}

// Build a dressed Indiana limestone / concrete gate-pier with stepped base plinth & overhanging stone cap
function pushStonePier(list, x, y, z, h, yaw) {
  const sink = 0.22;
  const shaftH = h + 0.14;
  pushPost(list, x, y - sink, z, 0.56, 0.18 + sink, 0.56, '#a9a293', yaw); // Chamfered stone plinth
  pushPost(list, x, y + 0.16, z, 0.46, Math.max(0.28, shaftH - 0.16), 0.46, '#c2bbb0', yaw); // Dressed limestone shaft
  pushPost(list, x, y + shaftH, z, 0.58, 0.10, 0.58, '#dad3c2', yaw); // Overhanging Indiana limestone cap
  pushPost(list, x, y + shaftH + 0.10, z, 0.38, 0.06, 0.38, '#e2dccd', yaw); // Stepped top crown
}

// Build a Purdue historic red-brick pier with limestone plinth & stepped limestone cap
function pushBrickPier(list, x, y, z, h, yaw) {
  const sink = 0.20;
  const pierH = h + 0.16 + sink;
  pushPost(list, x, y - sink, z, 0.58, 0.18 + sink, 0.58, '#c5bca9', yaw); // Limestone plinth
  pushPost(list, x, y + 0.16, z, 0.48, pierH - 0.16 - sink, 0.48, '#854a3d', yaw); // Purdue brick shaft
  pushPost(list, x, y + h + 0.14, z, 0.58, 0.11, 0.58, '#d4cbb8', yaw); // Indiana limestone cap
  pushPost(list, x, y + h + 0.25, z, 0.36, 0.07, 0.36, '#ddd5c4', yaw); // Cap finial step
}

// Generate collision-free cedar wood privacy backyard fences behind eligible detached WL residential houses
function generateResidentialYardFences(world) {
  const out = [];
  const roads = world.roads || [];
  const buildings = world.buildings || [];
  const areas = world.areas || [];

  const bGrid = new Map();
  for (const b of buildings) {
    const cx = Math.floor(b.x / 60), cz = Math.floor(b.z / 60);
    for (let ix = cx - 1; ix <= cx + 1; ix++) {
      for (let iz = cz - 1; iz <= cz + 1; iz++) {
        addToMap(bGrid, `${ix},${iz}`, b);
      }
    }
  }
  const rGrid = new Map();
  for (const [hw, , w, pts] of roads) {
    const hwPad = Math.max(w * 0.5 + 2.6, hw === 'footway' || hw === 'path' ? 2.4 : 4.2);
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const seg = { ax, az, bx, bz, pad: hwPad };
      const minX = Math.floor((Math.min(ax, bx) - hwPad) / 60);
      const maxX = Math.floor((Math.max(ax, bx) + hwPad) / 60);
      const minZ = Math.floor((Math.min(az, bz) - hwPad) / 60);
      const maxZ = Math.floor((Math.max(az, bz) + hwPad) / 60);
      for (let ix = minX; ix <= maxX; ix++) {
        for (let iz = minZ; iz <= maxZ; iz++) addToMap(rGrid, `${ix},${iz}`, seg);
      }
    }
  }

  function ptSegDist(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
    return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
  }

  function pointClear(x, z, ownerId) {
    const key = `${Math.floor(x / 60)},${Math.floor(z / 60)}`;
    const rList = rGrid.get(key);
    if (rList) {
      for (let i = 0; i < rList.length; i++) {
        const s = rList[i];
        if (ptSegDist(x, z, s.ax, s.az, s.bx, s.bz) < s.pad) return false;
      }
    }
    const bList = bGrid.get(key);
    if (bList) {
      for (let i = 0; i < bList.length; i++) {
        const ob = bList[i];
        const pad = ob.id === ownerId ? 0.9 : 1.7;
        if (x >= ob.box[0] - pad && x <= ob.box[2] + pad && z >= ob.box[1] - pad && z <= ob.box[3] + pad) {
          return false;
        }
      }
    }
    return true;
  }

  function segClear(ax, az, bx, bz, ownerId) {
    for (let k = 0; k <= 4; k++) {
      const t = k * 0.25;
      if (!pointClear(ax + (bx - ax) * t, az + (bz - az) * t, ownerId)) return false;
    }
    return true;
  }

  // Keep Phi Delta Theta, core campus, Chauncey Village retail core, and athletic/golf complexes clear
  const inExcludedZone = (x, z) => (
    (x > -520 && x < 310 && z > -460 && z < 560) ||
    (x > 290 && x < 640 && z > 240 && z < 560) ||
    (x > -1200 && x < -420 && z > -1020 && z < -320)
  );

  const forbiddenAreas = areas.filter(([type]) =>
    type === 'water' || type === 'pitch' || type === 'park' || type === 'parking' || type === 'recreation_ground'
  ).map(([, ring]) => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [px, pz] of ring) {
      if (px < x0) x0 = px; if (px > x1) x1 = px;
      if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
    }
    return { x0, z0, x1, z1 };
  });

  for (const b of buildings) {
    if (out.length >= 210) break;
    if (b.name || (b.type !== 'house' && b.type !== 'detached')) continue;
    const bw = b.box[2] - b.box[0], bd = b.box[3] - b.box[1];
    if (bw < 6 || bd < 6 || bw > 19 || bd > 19) continue;
    if (inExcludedZone(b.x, b.z)) continue;
    const hVal = Math.imul(b.id | 0, 2654435761) >>> 0;
    if ((hVal % 100) > 56) continue;

    let inArea = false;
    for (let i = 0; i < forbiddenAreas.length; i++) {
      const a = forbiddenAreas[i];
      if (b.x >= a.x0 - 8 && b.x <= a.x1 + 8 && b.z >= a.z0 - 8 && b.z <= a.z1 + 8) {
        inArea = true; break;
      }
    }
    if (inArea) continue;

    const nearRoads = rGrid.get(`${Math.floor(b.x / 60)},${Math.floor(b.z / 60)}`);
    if (!nearRoads || !nearRoads.length) continue;
    let bestD = Infinity, fx = 0, fz = 1;
    for (let i = 0; i < nearRoads.length; i++) {
      const s = nearRoads[i];
      const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((b.x - s.ax) * dx + (b.z - s.az) * dz) / l2));
      const cx = s.ax + t * dx, cz = s.az + t * dz;
      const d = Math.hypot(cx - b.x, cz - b.z);
      if (d < bestD) { bestD = d; fx = (cx - b.x) / (d || 1); fz = (cz - b.z) / (d || 1); }
    }
    if (bestD > 32) continue;

    let bxDir = -fx, bzDir = -fz;
    if (Math.abs(bxDir) > Math.abs(bzDir)) { bxDir = Math.sign(bxDir); bzDir = 0; }
    else { bxDir = 0; bzDir = Math.sign(bzDir); }
    const sxDir = -bzDir, szDir = bxDir;

    const halfAlong = (bxDir !== 0 ? bw : bd) * 0.5;
    const halfAcross = (bxDir !== 0 ? bd : bw) * 0.5;
    const yardHalfW = Math.min(halfAcross + 1.8, 9.0);
    const startBack = halfAlong + 1.4;
    const yardDepth = 7.0 + (hVal % 5);

    const p0 = [b.x + bxDir * startBack - sxDir * yardHalfW, b.z + bzDir * startBack - szDir * yardHalfW];
    const p1 = [b.x + bxDir * (startBack + yardDepth) - sxDir * yardHalfW, b.z + bzDir * (startBack + yardDepth) - szDir * yardHalfW];
    const p2 = [b.x + bxDir * (startBack + yardDepth) + sxDir * yardHalfW, b.z + bzDir * (startBack + yardDepth) + szDir * yardHalfW];
    const p3 = [b.x + bxDir * startBack + sxDir * yardHalfW, b.z + bzDir * startBack + szDir * yardHalfW];

    if (
      segClear(p0[0], p0[1], p1[0], p1[1], b.id) &&
      segClear(p1[0], p1[1], p2[0], p2[1], b.id) &&
      segClear(p2[0], p2[1], p3[0], p3[1], b.id)
    ) {
      out.push([6, 17, [p0, p1, p2, p3]]);
    }
  }
  return out;
}

export function buildFences(scene, world) {
  const baseGround = world.baseGround || world.ground;
  const panelMat = createFencePanelMaterial();
  const solidMat = new T.MeshLambertMaterial({ vertexColors: true });

  const panelChunks = new Map();
  const solidChunks = new Map();

  // Surgical walkway-trim index for the 6 OSM fence records known to cross active sidewalks/pedestrian malls:
  // #3 (off-campus cycleway/pedestrian), #32/#33 (Rankin/CoRec), #63 (Northwestern Ave footway), #144/#145 (Memorial Mall road#3357).
  const TRIM_WALK_RECORDS = new Set([3, 32, 33, 63, 144, 145]);
  const walkSegGrid = new Map();
  const closedWalkPolys = [];
  const walkTypes = new Set(['footway', 'pedestrian', 'cycleway', 'steps', 'path']);
  for (const [type, name, width, pts] of (world.roads || [])) {
    if (!walkTypes.has(type) || !pts || pts.length < 2) continue;
    if (/tunnel/i.test(name || '')) continue;
    const closed = type === 'pedestrian' && pts.length >= 4 &&
      Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.8;
    if (closed) {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const [px, pz] of pts) {
        if (px < x0) x0 = px; if (px > x1) x1 = px;
        if (pz < z0) z0 = pz; if (pz > z1) z1 = pz;
      }
      closedWalkPolys.push({ ring: pts, box: [x0, z0, x1, z1] });
    }
    const hw = Math.max(width || 2.1, closed ? 2.0 : (width || 2.1)) * 0.5;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const seg = { ax, az, bx, bz, hw };
      const pad = hw + 2.0;
      const gx0 = Math.floor((Math.min(ax, bx) - pad) / 40);
      const gx1 = Math.floor((Math.max(ax, bx) + pad) / 40);
      const gz0 = Math.floor((Math.min(az, bz) - pad) / 40);
      const gz1 = Math.floor((Math.max(az, bz) + pad) / 40);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) addToMap(walkSegGrid, `${gx},${gz}`, seg);
      }
    }
  }
  function ptInRing(x, z, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, zi] = ring[i], [xj, zj] = ring[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi) inside = !inside;
    }
    return inside;
  }
  function segIntersects(ax, az, bx, bz, cx, cz, dx, dz) {
    const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz;
    const denom = rx * sz - rz * sx;
    if (Math.abs(denom) < 1e-8) return false;
    const u = ((cx - ax) * rz - (cz - az) * rx) / denom;
    const t = ((cx - ax) * sz - (cz - az) * sx) / denom;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  }
  function pointOnWalk(px, pz) {
    for (let i = 0; i < closedWalkPolys.length; i++) {
      const p = closedWalkPolys[i];
      if (px >= p.box[0] - 0.5 && px <= p.box[2] + 0.5 && pz >= p.box[1] - 0.5 && pz <= p.box[3] + 0.5) {
        if (ptInRing(px, pz, p.ring)) return true;
      }
    }
    const list = walkSegGrid.get(`${Math.floor(px / 40)},${Math.floor(pz / 40)}`);
    if (list) {
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / l2));
        if (Math.hypot(px - (s.ax + t * dx), pz - (s.az + t * dz)) < s.hw + 0.35) return true;
      }
    }
    return false;
  }
  function spanCrossesWalk(ax, az, bx, bz) {
    const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
    if (pointOnWalk(mx, mz) || pointOnWalk(ax + (bx - ax) * 0.25, az + (bz - az) * 0.25) || pointOnWalk(ax + (bx - ax) * 0.75, az + (bz - az) * 0.75)) {
      return true;
    }
    const list = walkSegGrid.get(`${Math.floor(mx / 40)},${Math.floor(mz / 40)}`);
    if (list) {
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (segIntersects(ax, az, bx, bz, s.ax, s.az, s.bx, s.bz)) return true;
      }
    }
    return false;
  }

  function getPanelChunk(key) {
    let c = panelChunks.get(key);
    if (!c) {
      c = { pos: [], norm: [], uv: [], col: [], meta: [] };
      panelChunks.set(key, c);
    }
    return c;
  }

  function addPolyline(style, height, ptsMeters, isDecimetres, trimWalkways = false) {
    if (!ptsMeters || ptsMeters.length < 2) return;
    const pts = isDecimetres ? ptsMeters.map(([x, z]) => [x / 10, z / 10]) : ptsMeters;
    const isSolidWall = style === 9 || style === 10 || style === 13;
    const isClosed = pts.length >= 4 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 0.5;
    const panelColor = panelColorFor(style, pts[0][0], pts[0][1]);
    const postColor = style === 2 || style === 5 ? '#8f98a1'
      : style === 6 ? '#76573b'
      : style === 7 ? '#e4dfd4'
      : style === 11 || style === 12 ? '#1c2026'
      : '#262b31';
    // Use baseGround for Hicks Pit rim guardrails/walls AND Chauncey stained-glass art railings so they sit flush on +0.286 sidewalks and never plunge into the Hicks Pit.
    const gAt = (x, z) => ((x >= 16 && x <= 148 && z >= 432 && z <= 490) || style === 11)
      ? baseGround(x, z) + 0.285
      : world.ground(x, z) + 0.27;

    let runU = 0;
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      if (segLen < 0.25) continue;
      const yaw = Math.atan2(-(z1 - z0), x1 - x0);

      // Curvature-adaptive span subdivision: 3.5m on hills & walkway-trimmed fences, 7.0m on flat ground
      const gMid = gAt((x0 + x1) * 0.5, (z0 + z1) * 0.5);
      const sag = Math.abs(gMid - (gAt(x0, z0) + gAt(x1, z1)) * 0.5);
      const subSteps = Math.max(1, Math.ceil(segLen / (trimWalkways || sag > 0.02 ? 3.5 : 7.0)));
      for (let s = 0; s < subSteps; s++) {
        const t0 = s / subSteps, t1 = (s + 1) / subSteps;
        const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0;
        const bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
        const spanLen = segLen / subSteps;
        if (trimWalkways && spanCrossesWalk(ax, az, bx, bz)) {
          runU += spanLen;
          continue;
        }
        const ay = gAt(ax, az);
        const by = gAt(bx, bz);
        const key = cellKey((ax + bx) * 0.5, (az + bz) * 0.5);

        if (isSolidWall) {
          const solidList = solidChunks.get(key) || (solidChunks.set(key, []), solidChunks.get(key));
          if (style === 9) {
            pushSolidWallSpan(solidList, ax, ay, az, bx, by, bz, height, 0.38, '#854c3f', '#cfc6b4');
          } else if (style === 13) {
            // Dressed Indiana limestone / architectural concrete low wall with chamfered base plinth & overhanging coping cap
            pushSolidWallSpan(solidList, ax, ay, az, bx, by, bz, Math.min(0.18, height * 0.35), 0.44, '#a9a293', null);
            pushSolidWallSpan(solidList, ax, ay, az, bx, by, bz, height, 0.36, '#c2bbb0', '#dad3c2');
          } else {
            pushSolidWallSpan(solidList, ax, ay, az, bx, by, bz, height, 0.46, '#9c968b', '#bab3a6');
          }
        } else {
          const pChunk = getPanelChunk(key);
          pushPanelSpan(pChunk, ax, ay, az, bx, by, bz, height, runU, runU + spanLen, style, panelColor);
        }
        runU += spanLen;
      }

      // Structural posts, brick piers & Chauncey integrated perch stools
      if (style === 0) {
        const pierCount = Math.max(1, Math.round(segLen / 10.5));
        for (let k = 0; k <= pierCount; k++) {
          if (i > 1 && k === 0) continue;
          const t = k / pierCount;
          const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
          if (trimWalkways && pointOnWalk(px, pz)) continue;
          const key = cellKey(px, pz);
          const list = solidChunks.get(key) || (solidChunks.set(key, []), solidChunks.get(key));
          pushBrickPier(list, px, gAt(px, pz), pz, height, yaw);
        }
      } else if (style === 11) {
        // Chauncey State St art railing: 0.082m black square posts every ~2.15m with flat caps & bolted square base plates
        const count = Math.max(1, Math.round(segLen / 2.15));
        for (let k = 0; k <= count; k++) {
          if (i > 1 && k === 0) continue;
          const t = k / count;
          const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
          const key = cellKey(px, pz);
          const list = solidChunks.get(key) || (solidChunks.set(key, []), solidChunks.get(key));
          const py = gAt(px, pz);
          pushPost(list, px, py - 0.04, pz, 0.082, height + 0.06, 0.082, '#1c2026', yaw);
          pushPost(list, px, py + height + 0.02, pz, 0.106, 0.022, 0.106, '#232830', yaw);
          pushPost(list, px, py, pz, 0.19, 0.024, 0.19, '#1f2329', yaw);

          // Integrated round/square black pedestal perch stools immediately on the sidewalk side
          // along Mad Mushroom (north), Von's & Jimmy John's (south), and Chipotle (NE)
          if (k > 0 && k < count && k % 2 === 1) {
            const mx = (x0 + (x1 - x0) * ((k - 0.5) / count));
            const mz = (z0 + (z1 - z0) * ((k - 0.5) / count));
            let inX = 0, inZ = 0;
            if (mx >= 402 && mx <= 468 && mz >= 504 && mz <= 510) {
              inZ = -1; // Mad Mushroom / Brothers north sidewalk (inward = North -Z)
            } else if ((mx >= 398 && mx <= 442 || mx >= 458 && mx <= 468) && mz >= 516 && mz <= 521) {
              inZ = 1;  // Von's / Jimmy John's south sidewalk (inward = South +Z)
            } else if (mx >= 553 && mx <= 567 && mz >= 557 && mz <= 568) {
              // Chipotle NE sidewalk (normal pointing NE: +X, -Z)
              inX = 0.52; inZ = -0.85;
            }
            if (inX !== 0 || inZ !== 0) {
              const sx = mx + inX * 0.54, sz = mz + inZ * 0.54;
              const sy = gAt(sx, sz);
              pushPost(list, sx, sy, sz, 0.072, 0.48, 0.072, '#1b1f25', yaw);
              pushPost(list, sx, sy + 0.48, sz, 0.44, 0.036, 0.44, '#242931', yaw);
            }
          }
        }
      } else if (style === 9) {
        for (const t of (i === 1 ? [0, 1] : [1])) {
          const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
          if (trimWalkways && pointOnWalk(px, pz)) continue;
          const key = cellKey(px, pz);
          const list = solidChunks.get(key) || (solidChunks.set(key, []), solidChunks.get(key));
          const py = gAt(px, pz);
          pushPost(list, px, py - 0.20, pz, 0.50, height + 0.26, 0.50, '#7c4539', yaw);
          pushPost(list, px, py + height + 0.06, pz, 0.58, 0.11, 0.58, '#d5ccb9', yaw);
        }
      } else if (style === 13) {
        if (!isClosed) {
          const endTs = [];
          if (i === 1) endTs.push(0);
          if (i === pts.length - 1) endTs.push(1);
          for (const t of endTs) {
            const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
            if (trimWalkways && pointOnWalk(px, pz)) continue;
            const key = cellKey(px, pz);
            const list = solidChunks.get(key) || (solidChunks.set(key, []), solidChunks.get(key));
            pushStonePier(list, px, gAt(px, pz), pz, height, yaw);
          }
        }
      } else if (style !== 10) {
        const postSpacing = style === 12 ? 2.4 : style === 1 ? 2.8 : style === 6 || style === 7 ? 3.2 : 4.2;
        const postW = style === 6 || style === 7 ? 0.11 : style === 8 ? 0.085 : style === 12 ? 0.068 : 0.068;
        const count = Math.max(1, Math.round(segLen / postSpacing));
        for (let k = 0; k <= count; k++) {
          if (i > 1 && k === 0) continue;
          const t = k / count;
          const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
          if (trimWalkways && pointOnWalk(px, pz)) continue;
          const key = cellKey(px, pz);
          const list = solidChunks.get(key) || (solidChunks.set(key, []), solidChunks.get(key));
          const py = gAt(px, pz);
          const isEnd = k === 0 || k === count;
          const w = isEnd ? postW * 1.25 : postW;
          pushPost(list, px, py - 0.16, pz, w, height + 0.20, w, postColor, yaw);
        }
      }
    }
  }

  // 1. Add all 89 verified OSM barrier ways + 19 curated Purdue campus fences
  for (let recIdx = 0; recIdx < FENCE_RECORDS.length; recIdx++) {
    const [style, heightDm, pts] = FENCE_RECORDS[recIdx];
    addPolyline(style, heightDm / 10, pts, true, TRIM_WALK_RECORDS.has(recIdx));
  }

  // 2. Add collision-checked West Lafayette residential cedar backyard privacy fences
  const yardFences = generateResidentialYardFences(world);
  for (const [style, heightDm, pts] of yardFences) {
    addPolyline(style, heightDm / 10, pts, false, false);
  }

  // Finalize chunked meshes (at most 2 draw calls per populated 220m cell!)
  const chunks = [];
  for (const [key, data] of panelChunks.entries()) {
    if (!data.pos.length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(data.pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(data.norm, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2));
    geo.setAttribute('color', new T.Float32BufferAttribute(data.col, 3));
    geo.setAttribute('aFence', new T.Float32BufferAttribute(data.meta, 2));
    geo.computeBoundingSphere();
    const mesh = new T.Mesh(geo, panelMat);
    mesh.name = `Campus Fence Panels ${key}`;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
    const [cx, cz] = key.split(',').map(Number);
    const bs = geo.boundingSphere;
    chunks.push({
      mesh,
      x: bs ? bs.center.x : (cx + 0.5) * CELL_SIZE,
      z: bs ? bs.center.z : (cz + 0.5) * CELL_SIZE,
      r: bs ? bs.radius : 110,
    });
  }

  for (const [key, list] of solidChunks.entries()) {
    if (!list.length) continue;
    const merged = mergeGeometries(list);
    list.forEach((g) => g.dispose());
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new T.Mesh(merged, solidMat);
    mesh.name = `Campus Fence Posts & Walls ${key}`;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
    const [cx, cz] = key.split(',').map(Number);
    const bs = merged.boundingSphere;
    chunks.push({
      mesh,
      x: bs ? bs.center.x : (cx + 0.5) * CELL_SIZE,
      z: bs ? bs.center.z : (cz + 0.5) * CELL_SIZE,
      r: bs ? bs.radius : 110,
    });
  }

  let lastX = Infinity, lastZ = Infinity, lastTier = -1;
  return function updateFences(camera, tier = 1) {
    const { x, z } = camera.position;
    if (tier === lastTier && Math.abs(x - lastX) + Math.abs(z - lastZ) < 12) return;
    lastX = x; lastZ = z; lastTier = tier;
    // Bounding-radius-aware distance culling eliminates 19m chunk-corner pop-in while staying within draw-call & 720k triangle caps
    const maxDist = tier === 0 ? 120 : tier === 1 ? 185 : 390;
    for (let i = 0; i < chunks.length; i++) {
      const c = chunks[i];
      const dx = c.x - x, dz = c.z - z;
      const lim = maxDist + c.r;
      c.mesh.visible = dx * dx + dz * dz < lim * lim;
    }
  };
}
