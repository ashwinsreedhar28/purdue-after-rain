import * as T from 'three';

const styles={
  brick:{walls:['#94695a','#a67764','#866457'],roof:'#625854',floors:3.55,bay:2.55,type:0},
  limestone:{walls:['#b9ada0','#ad9f8e','#a89a8a'],roof:'#605b54',floors:3.85,bay:2.95,type:1},
  modern:{walls:['#92979b','#9c9691','#a6a8a7'],roof:'#595d60',floors:3.8,bay:2.15,type:2},
  house:{walls:['#aba395','#95a198','#8f9aa3','#a99c8c','#9e9b93','#a79282'],roof:'#4a4d50',floors:2.85,bay:2.5,type:3},
  rise:{walls:['#bbbdbb'],roof:'#53595b',floors:3.68,bay:3.2,type:2},
  service:{walls:['#8d8e89','#96948d','#807f7e'],roof:'#696863',floors:3.45,bay:3.4,type:4},
  parking:{walls:['#a4a096','#9c9a92','#aba69a'],roof:'#737574',floors:3.15,bay:6.4,type:13},
  apartment:{walls:['#9c715e','#8e8d88','#a8836c','#7d7f84','#956958'],roof:'#55595d',floors:3.45,bay:3.4,type:14},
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

const chaunceyStyles={
  107141384:{...styles.brick,walls:['#b59e86'],roof:'#5c4b41',floors:3.6,bay:2.6},   // 117 NW Ave (Hyderabad House / Potbelly, 1-story tan brick)
  116427257:{...styles.house,walls:['#dfd1bc'],roof:'#484a4d',floors:3.3,bay:2.3},   // 121 NW Ave (Henni's Hairshop, 2-story cream clapboard)
  71497496:{...styles.brick,walls:['#77463c'],roof:'#524a46',floors:3.6,bay:2.5},    // 112 NW Ave (Indian & Intl Grocery, 1-story dark brick)
  71497486:{...styles.brick,walls:['#77463c'],roof:'#524a46',floors:3.6,bay:2.5},    // 114 NW Ave (Rolling Bowl, 1-story dark brick)
  71497514:{...styles.brick,walls:['#804b40'],roof:'#564d49',floors:3.6,bay:2.55},   // 100 NW Ave (Greyhouse / 1893 Miller Bldg, 3-story red brick)
  117396621:{...styles.brick,walls:['#a3876f'],roof:'#655a50',floors:3.8,bay:2.75},  // 360 W State (University Book Store, 1-story tan brick)
  116427224:{...styles.brick,walls:['#8e5648'],roof:'#5a4e48',floors:3.4,bay:2.5},   // 320 W State (Mad Mushroom, 4-story red brick)
  116427226:{...styles.brick,walls:['#b79d80'],roof:'#5c524c',floors:3.8,bay:2.55},  // 314 W State west (2-story buff/tan brick, Jaques Bldg / Garbanzo)
  116427249:{...styles.brick,walls:['#8c5446'],roof:'#584c47',floors:3.75,bay:2.5},  // 314 W State east (2-story red-brown brick)
  116427263:{...styles.brick,walls:['#7b483d'],roof:'#544c48',floors:3.6,bay:2.7},   // 210 W State (Chase Bank, 1-story dark red brick)
  116427239:{...styles.brick,walls:['#9c745d'],roof:'#4e4d4e',floors:3.6,bay:2.75},  // 208 South St (Chauncey Hill / Towne Centre, 3-story brick/tan)
  71497515:{...styles.modern,walls:['#966b5c'],roof:'#5a5d60',floors:4.4,bay:2.45},  // 208 W Columbia (West Lafayette Public Library, 2-story glass/brick)
  671108497:{...styles.brick,walls:['#824a3e'],roof:'#4c4948',floors:3.6,bay:2.7,hip:true,roofRise:1.8}, // WL Fire Station No. 1 (2-story hipped brick)
  860916353:{...styles.brick,walls:['#8d5c4e'],roof:'#564f4b',floors:3.6,bay:2.6},   // Eclectic Hair Salon (1-story brick strip)
  1040689753:{...styles.house,walls:['#d0d2d0'],roof:'#5e5954',floors:2.8,bay:2.3,roofRise:1.15,seed:.03},         // 110 Pierce St (1-story gabled gray cottage behind Harry's)
  1040689754:{...styles.house,walls:['#dfd4b4'],roof:'#554e48',floors:2.82,bay:2.35,hip:true,roofRise:1.75,seed:.06}, // 114 Pierce St (2-story pale-yellow hipped house)
  1040689752:{...styles.house,walls:['#e1d4b2'],roof:'#655a50',floors:2.75,bay:2.35,hip:true,roofRise:1.7,seed:.09},  // 120 Pierce St (2-story pale-yellow hipped house)
  1040689751:{...styles.house,walls:['#d8dbd8'],roof:'#686d70',floors:3.05,bay:2.45,hip:true,roofRise:2.1,seed:.36},  // 124 Pierce St (2-story white hipped house)
  1040689750:{...styles.brick,walls:['#9c5b46'],roof:'#4b5e54',floors:4.0,bay:2.6},   // 128 Pierce St (Red Wok, 2-story brick & stucco commercial)
};

// Waves 2 & 3 Google Maps 3D + Street View verified campus, residential & commercial calibrations
const campusWaveStyles={
  // Wave 2 — Central Academic Core & Grant St / Northwestern residential
  117147173:{...styles.modern,walls:['#bcb5a5'],roof:'#b6b4ae',floors:4.0,bay:3.55},                           // Psychological Sciences Building (PSYC, 3-story precast)
  117147167:{...campusStyles.historic,walls:['#7f463a'],roof:'#964a38',hip:true,roofRise:2.5,floors:3.65,bay:3.25}, // Schleman Hall (SCHM, 3-story red-brown brick, terracotta hip)
  117146488:{...styles.modern,walls:['#cfcbc0'],roof:'#bcbab4',floors:4.2,bay:2.85},                           // Johnson Hall of Nursing (JNSN, 2-story ribbed precast)
  332361174:{...campusStyles.institutional,walls:['#8b4d3e'],roof:'#c8c6c0',floors:4.1,bay:3.1},               // Ralph & Bettye Bailey Hall (2-story red-brown brick)
  309492284:{...campusStyles.historic,walls:['#8a4f40'],roof:'#484d54',floors:3.85,bay:3.15},                  // Pierce Hall (PRCE, 3-story red-brown brick, dark charcoal roof)
  301932788:{...styles.house,walls:['#9c6452'],roof:'#484b50',floors:2.9,bay:2.5,hip:true,roofRise:2.2,seed:.60},   // Grant St / NW residential (2.5-story brick, charcoal pitched roof)
  301932789:{...styles.house,walls:['#b8ab96'],roof:'#4d4640',floors:2.9,bay:2.45,hip:true,roofRise:2.1,seed:.12},  // Grant St / NW residential (2.5-story siding, brown pitched roof)
  301932790:{...styles.house,walls:['#965b4a'],roof:'#474a4f',floors:2.85,bay:2.45,hip:true,roofRise:2.0,seed:.64}, // Grant St / NW residential (2-story brick, charcoal pitched roof)
  301932792:{...styles.house,walls:['#a3a6a0'],roof:'#524942',floors:2.85,bay:2.45,hip:true,roofRise:2.0,seed:.18}, // Grant St / NW residential (2-story siding, brown pitched roof)
  301932785:{...styles.house,walls:['#b5a38e'],roof:'#494c51',floors:2.8,bay:2.4,hip:true,roofRise:1.9,seed:.22},   // Grant St / NW residential (2-story siding, charcoal pitched roof)
  301932786:{...styles.house,walls:['#8f5748'],roof:'#4f4741',floors:2.8,bay:2.4,hip:true,roofRise:1.8,seed:.58},   // Grant St / NW residential (2-story brick, brown pitched roof)
  // Wave 3 — Purdue West, West Res, Mitch Daniels Blvd & Discovery Park / Ag Campus
  283526729:{...styles.limestone,walls:['#cbbda6'],roof:'#b8b6b0',floors:4.6,bay:3.2},                         // Purdue West retail strip (1-story tan EIFS)
  283526730:{...styles.limestone,walls:['#cbbda6'],roof:'#b8b6b0',floors:4.8,bay:3.3},                         // Purdue West retail strip (1-story tan EIFS)
  283526731:{...styles.limestone,walls:['#cbbda6'],roof:'#9a5543',floors:4.5,bay:3.2},                         // Purdue West retail strip (1-story tan EIFS, terracotta accent)
  256639576:{...styles.limestone,walls:['#cbbda6'],roof:'#b8b6b0',floors:4.6,bay:3.2},                         // Purdue West retail strip (1-story tan EIFS)
  14669620:{...styles.apartment,walls:['#62544c'],roof:'#c2c0ba',floors:3.55,bay:3.35},                        // Continuum Apartments (5-story mottled dark brown-gray brick)
  327303064:{...campusStyles.research,walls:['#894e40'],roof:'#c6c4be',floors:3.9,bay:4.1},                    // Krach Leadership Center (4-story Purdue brick & silver glass)
  158620074:{...campusStyles.historic,walls:['#6e3c32'],roof:'#c4c2bc',floors:4.4,bay:3.1},                    // Black Cultural Center (2 tall stories, dark patterned brick)
  283275000:{...campusStyles.historic,walls:['#894d3f'],roof:'#984b39',hip:true,roofRise:2.3,floors:4.0,bay:3.25},  // Hanley Hall (2 tall stories, terracotta hipped roof)
  158619961:{...campusStyles.institutional,walls:['#8b4e40'],roof:'#c4c2bc',floors:4.8,bay:3.2},               // Smalley Center (1 tall story, red-brown brick)
  283275006:{...styles.service,walls:['#83483b'],roof:'#6e737a',floors:4.8,bay:3.8},                           // Northwest Chiller Plant (1 tall industrial brick bay, metal roof)
  1558638276:{...styles.modern,walls:['#c8c2b4'],roof:'#cac8c2',floors:4.4,bay:2.95},                          // Nursing & Pharmacy Education Bldg (3-story limestone & glass)
  886346925:{...campusStyles.research,walls:['#8b4d3e'],roof:'#52565c',floors:4.45,bay:3.85},                  // Creighton Hall of Animal Sciences (3-story brick, dark roof)
  886348186:{...campusStyles.institutional,walls:['#8d5041'],roof:'#984b39',hip:true,roofRise:2.6,floors:3.85,bay:3.35}, // Lyles-Porter Hall (3-story brick & limestone, terracotta hip)
  117396587:{...campusStyles.research,walls:['#8c4f40'],roof:'#bab8b2',floors:4.35,bay:3.75},                  // Philip E. Nelson Hall of Food Science (3-story brick)
  117396598:{...campusStyles.historic,walls:['#874a3c'],roof:'#984a38',hip:true,roofRise:2.4,floors:3.6,bay:3.2},   // Smith Hall (3-story traditional brick, terracotta hipped roof)
  117396629:{...campusStyles.institutional,walls:['#8b4e3f'],roof:'#984a38',hip:true,roofRise:2.8,floors:3.5,bay:3.45}, // Agricultural & Biological Engineering (4-story, terracotta hip)
  117396622:{...styles.modern,walls:['#c2bbaa'],roof:'#bebcb6',floors:4.45,bay:3.1},                           // Martin C. Jischke Hall of BME (3-story light concrete/limestone)
  550881239:{...campusStyles.research,walls:['#5e463e'],roof:'#c2c0ba',floors:4.3,bay:4.0},                    // Ray W. Herrick Labs New South Lab (3-story glass & dark brick)
  117396601:{...campusStyles.institutional,walls:['#8a4d3f'],roof:'#864a3b',hip:true,roofRise:2.0,floors:3.1,bay:3.25}, // Ray W. Herrick Labs North Complex (1-2 story, terracotta/brown pitch)
  12701379:{...campusStyles.research,walls:['#86493b'],roof:'#b8b6b0',floors:4.0,bay:3.6},                     // Hansen Hall (4-story vertical red-brown brick)
  117396603:{...campusStyles.institutional,walls:['#8a4d3f'],roof:'#984b38',hip:true,roofRise:2.4,floors:3.65,bay:3.3}, // Biochemistry Building (3-story brick, terracotta pitched roof)
  117396624:{...campusStyles.research,walls:['#8b4e40'],roof:'#52565c',floors:4.35,bay:3.8},                   // Lynn Hall Vet Med main U-wing (3-story brick, dark roof)
  1106726513:{...campusStyles.institutional,walls:['#8d5042'],roof:'#964a38',hip:true,roofRise:2.2,floors:3.3,bay:3.35}, // Purdue Vet Med Hospital south wings (1-2 story, terracotta hip)
  // Wave 4 — Athletics & North Campus
  860918857:{...styles.brick,walls:['#c8bc9e'],roof:'#8f7a62',hip:true,roofRise:2.8,floors:4.4,bay:3.2},       // Unitarian Universalist Church (1-story + A-frame sanctuary)
  1089874449:{...styles.brick,walls:['#8b4d3e'],roof:'#42464c',hip:true,roofRise:1.7,floors:3.7,bay:2.9},      // 714 Northwestern Ave / Purdue Book Store (1-story brick)
  1089875810:{...styles.limestone,walls:['#d5cbb6'],roof:'#3d4148',hip:true,roofRise:2.8,floors:2.9,bay:2.6},  // 800 Northwestern Ave (2.5-3 story cream stucco Tudor)
  869993662:{...styles.limestone,walls:['#c4b89f'],roof:'#454950',hip:true,roofRise:1.4,floors:3.4,bay:2.6},   // 715 Meridian St (1-story split-stone ranch)
  1121116085:{...styles.house,walls:['#e4e0d6'],roof:'#41454b',hip:true,roofRise:1.9,floors:2.8,bay:2.4,seed:.11},  // Salisbury/Kent/N Chauncey Craftsman (white siding)
  1121116087:{...styles.house,walls:['#dcd2be'],roof:'#43474d',hip:true,roofRise:2.1,floors:2.8,bay:2.45,seed:.19}, // Salisbury/Kent/N Chauncey Craftsman (cream siding)
  1121116091:{...styles.house,walls:['#9ba89b'],roof:'#40444a',hip:true,roofRise:2.0,floors:2.8,bay:2.45,seed:.27}, // Salisbury/Kent/N Chauncey Craftsman (sage siding)
  1121116098:{...styles.house,walls:['#5a6066'],roof:'#3d4147',hip:true,roofRise:1.9,floors:2.8,bay:2.4,seed:.34},  // Salisbury/Kent/N Chauncey Craftsman (charcoal siding)
  // Wave 5 — The Island, Chauncey Village, Littleton/Salisbury & Wabash Landing
  117147172:{...campusStyles.historic,walls:['#8b4c3d'],roof:'#984a38',hip:true,roofRise:2.5,floors:3.6,bay:3.25},  // Matthews Hall (3-story red brick, terracotta hip)
  693623661:{...styles.modern,walls:['#cfd4d8'],roof:'#dadce0',floors:4.7,bay:2.35},                           // Bechtel Innovation Design Center (2-story silver metal)
  960201468:{...styles.limestone,walls:['#b8ab96'],roof:'#44484f',floors:4.1,bay:3.1},                         // Marc & Sharon Hagle Hall (3-story buff limestone & brick)
  301838026:{...styles.limestone,walls:['#b59a82'],roof:'#b8b6b0',floors:4.8,bay:3.0},                         // Hillel (1-story tan limestone & brick)
  301838025:{...styles.brick,walls:['#8a4d3f'],roof:'#45484f',hip:true,roofRise:1.5,floors:4.0,bay:2.9},       // LDS Institute (1-story red brick, dark hip/mansard)
  159752232:{...styles.modern,walls:['#c7bfb0'],roof:'#b8b6b0',floors:4.3,bay:2.95},                            // Telecom Bldg / Boilermaker Station (2-story cream precast)
  301840871:{...styles.brick,walls:['#8b4e3f'],roof:'#43474e',hip:true,roofRise:2.6,floors:2.9,bay:2.65},      // Waldron/Russell hall (3-story red brick, steep dark roof)
  301840870:{...styles.house,walls:['#cbc9c2'],roof:'#585d64',hip:true,roofRise:2.4,floors:2.85,bay:2.5,seed:.15},  // Waldron/Russell hall (3-story pale gray siding)
  301836568:{...styles.house,walls:['#d8d0be'],roof:'#44484e',hip:true,roofRise:2.2,floors:2.85,bay:2.45,seed:.21}, // Waldron/Russell hall (2.5-story cream clapboard)
  301838781:{...styles.brick,walls:['#8b4e3f'],roof:'#b4b2ac',floors:3.8,bay:2.75},                            // Waldron/Russell hall (2-story red brick, flat roof)
  301838782:{...styles.house,walls:['#c7bca6'],roof:'#6d5748',hip:true,roofRise:2.3,floors:2.9,bay:2.55,seed:.29},  // Waldron/Russell apt (3-story tan siding, brown pitch)
  159752237:{...campusStyles.historic,walls:['#8e4c3d'],roof:'#9a9892',floors:5.0,bay:3.3},                    // Margerum City Hall / Morton School (2 tall historic stories)
  116427240:{...styles.parking,walls:['#ccc6b8'],roof:'#a6a39b',floors:3.3,bay:6.4},                           // Columbia St West / Library Parking Garage (3 levels)
  302408405:{...styles.parking,walls:['#c8c1b2'],roof:'#a3a097',floors:3.3,bay:6.4},                           // Columbia St East Parking Garage (4 levels)
  71497499:{...styles.brick,walls:['#6e443a'],roof:'#4c5056',floors:3.8,bay:2.65},                             // State St Chauncey retail row (2-story dark brick)
  116427245:{...styles.apartment,walls:['#beb4a4'],roof:'#bdbbb4',floors:3.3,bay:3.35},                        // 2 N River Rd / Rambler Riverfront (6-7 story podium apt)
  283273591:{...styles.brick,walls:['#844f42'],roof:'#505359',hip:true,roofRise:2.2,floors:2.9,bay:2.75},      // Riverbend Apartments (3-story speckled brick, pitched roof)
  1203330946:{...styles.service,walls:['#b9bdbb'],roof:'#9ea2a0',floors:3.4,bay:3.6},                          // WL Wastewater Treatment Plant ops (1-2 story industrial)
  1203330947:{...styles.service,walls:['#b9bdbb'],roof:'#9ea2a0',floors:3.2,bay:3.5},                          // WL Wastewater Treatment Plant ops (1-2 story industrial)
  581739532:{...styles.brick,walls:['#8d5243'],roof:'#484c52',hip:true,roofRise:2.3,floors:2.95,bay:2.8},      // River Rd / Fowler / Salisbury 3-story apt (red-brown brick)
  581739533:{...styles.brick,walls:['#9b6a56'],roof:'#544840',hip:true,roofRise:2.2,floors:2.9,bay:2.8},       // River Rd / Fowler / Salisbury 3-story apt (tan-red brick)
  581739534:{...styles.brick,walls:['#b49a80'],roof:'#464a50',hip:true,roofRise:2.2,floors:2.85,bay:2.8},      // River Rd / Fowler / Salisbury 3-story apt (tan brick)
  581700404:{...styles.brick,walls:['#894f41'],roof:'#4c4742',hip:true,roofRise:2.2,floors:2.9,bay:2.8},       // River Rd / Fowler / Salisbury 3-story apt (red-brown brick)
  283273602:{...styles.brick,walls:['#94594a'],roof:'#474b52',hip:true,roofRise:2.4,floors:3.0,bay:2.9},       // River Rd / Fowler / Salisbury 3-story apt (red-brown brick)
  283273606:{...styles.house,walls:['#afa494'],roof:'#4e4741',hip:true,roofRise:2.1,floors:2.85,bay:2.65,seed:.16}, // River Rd / Fowler / Salisbury 3-story apt (taupe siding)
  283273607:{...styles.brick,walls:['#935747'],roof:'#464a51',hip:true,roofRise:2.1,floors:2.85,bay:2.7},      // River Rd / Fowler / Salisbury 3-story apt (red-brown brick)
  283273608:{...styles.house,walls:['#b5a896'],roof:'#4a4d53',hip:true,roofRise:2.1,floors:2.85,bay:2.65,seed:.24}, // River Rd / Fowler / Salisbury 3-story apt (tan siding)
  764679346:{...styles.brick,walls:['#a37f67'],roof:'#524841',hip:true,roofRise:2.1,floors:2.85,bay:2.7},      // River Rd / Fowler / Salisbury 3-story apt (tan brick)
  955889857:{...styles.house,walls:['#a89e90'],roof:'#474b51',hip:true,roofRise:2.0,floors:2.8,bay:2.65,seed:.31},  // River Rd / Fowler / Salisbury 3-story apt (taupe siding)
  // North Chauncey Village Street View calibrated residential, apartment & commercial facades
  301838017:{...styles.house,walls:['#a89d8b'],roof:'#4c413b',hip:true,roofRise:2.0,floors:2.9,bay:2.55,seed:.14},  // 136 Andrew Pl (3-story gabled brick base & tan-gray vertical siding)
  301838018:{...styles.house,walls:['#a5a9ad'],roof:'#45484e',hip:true,roofRise:2.2,floors:3.0,bay:2.55,seed:.23},  // 128 Andrew Pl (3-story front-gabled brick & gray siding)
  860910541:{...styles.brick,walls:['#874d3f'],roof:'#4e5054',floors:3.3,bay:2.65},                                // 310 N Chauncey Ave (3-story flat red-brown brick w/ quoins)
  860910544:{...styles.house,walls:['#ddd9d0'],roof:'#484746',hip:true,roofRise:1.9,floors:2.8,bay:2.45,seed:.08}, // 201 North St west wing (2-story gabled brick base & white siding)
  860910545:{...styles.house,walls:['#5a7885'],roof:'#53463d',hip:true,roofRise:2.2,floors:2.95,bay:2.6,seed:.37}, // 201 North St east apts (3-story gabled brick & teal-slate siding)
  860910546:{...styles.brick,walls:['#947158'],roof:'#54463c',hip:true,roofRise:2.1,floors:2.95,bay:2.7},          // 14 North St (3.5-story low-pitch mottled brown-tan brick)
  860910542:{...styles.brick,walls:['#8e5949'],roof:'#4a4c51',hip:true,roofRise:2.1,floors:3.0,bay:2.75},          // Wiggins/Chauncey apts (3-story red-brown brick)
  860910543:{...styles.house,walls:['#cfc5b4'],roof:'#4c4844',hip:true,roofRise:2.0,floors:2.9,bay:2.5,seed:.17},  // Wiggins/Chauncey apts (3-story cream siding)
  860910547:{...styles.house,walls:['#d8d2c5'],roof:'#47494e',hip:true,roofRise:2.0,floors:2.85,bay:2.4,seed:.25}, // Fowler/Wiggins north Chauncey house (2.5-story off-white siding)
  860910548:{...styles.house,walls:['#c4b9a6'],roof:'#524943',hip:true,roofRise:1.9,floors:2.8,bay:2.4,seed:.33},  // Fowler/Wiggins house (2-story warm beige siding)
  860910549:{...styles.house,walls:['#b2bcc0'],roof:'#45484d',hip:true,roofRise:1.9,floors:2.8,bay:2.4,seed:.41},  // Fowler/Wiggins house (2-story pale slate-gray siding)
  860910550:{...styles.brick,walls:['#8c5445'],roof:'#4b4948',hip:true,roofRise:2.1,floors:2.9,bay:2.65},           // Fowler/Wiggins 3-story brick apartment
  860910551:{...styles.house,walls:['#dfd7c6'],roof:'#4d4641',hip:true,roofRise:1.8,floors:2.75,bay:2.35,seed:.49},// Fowler/Wiggins 2-story cream Craftsman
  860910552:{...styles.house,walls:['#b8aa98'],roof:'#464a50',hip:true,roofRise:1.8,floors:2.75,bay:2.35,seed:.57},// Fowler/Wiggins 2-story taupe Craftsman
  860903225:{...styles.brick,walls:['#8d5748'],roof:'#4d4f54',floors:3.8,bay:2.75},                                // Vine/Northwestern 2-story commercial brick
  860903226:{...styles.brick,walls:['#986352'],roof:'#4b4948',hip:true,roofRise:2.1,floors:2.9,bay:2.65},          // Vine/Northwestern 3-story brick apt
  860903228:{...styles.house,walls:['#cfc6b6'],roof:'#4c4844',hip:true,roofRise:2.0,floors:2.85,bay:2.5,seed:.28}, // Vine/Wiggins 2.5-story siding residential
  1093265930:{...styles.house,walls:['#cfc3ad'],roof:'#504a44',hip:true,roofRise:1.8,floors:2.9,bay:2.45,seed:.12},// 119 South St west (2-story side-gabled beige siding over brick)
  1093265931:{...styles.brick,walls:['#844a3d'],roof:'#4c4d52',floors:3.6,bay:2.55},                               // 119 South St center (1-story red-brown brick commercial)
  1093265932:{...styles.house,walls:['#e5ddb9'],roof:'#4d4b48',hip:true,roofRise:1.8,floors:2.85,bay:2.4,seed:.21},// 119 South St east (2-story hipped pale cream/yellow siding)
};

export function facadeStyle(id,name,type,box){
  const width=box[2]-box[0],depth=box[3]-box[1],span=Math.max(width,depth);
  const lower=(name||'').toLowerCase();
  if(id===604071163)return styles.rise;
  if(chaunceyStyles[id])return chaunceyStyles[id];
  if(campusWaveStyles[id])return campusWaveStyles[id];
  if(academicStyles[id])return academicStyles[id];
  if(type==='parking'||/parking/.test(lower)||(/garage/.test(lower)&&span>=16))return styles.parking;
  if(/^(house|detached|semidetached_house|bungalow)$/.test(type)||(type==='terrace'&&span<18)||(type==='yes'&&span<16))return styles.house;
  if(/garage|shed|warehouse|industrial|service/.test(type+' '+lower))return styles.service;
  if(type==='apartments'||type==='residential'||/hub|fuse|aspire|continuum|river market|terrace|apartment|marq|hi vine|chauncey|arches|riverbend|granite|state street towers/.test(lower))return styles.apartment;
  if(/library|memorial|union|ell(i|io)tt|administration/.test(lower))return styles.limestone;
  if(type==='university'||type==='college'){
    if(/laborator|science|research|biolog|chemistr|pharmac|drug discovery/.test(lower))return campusStyles.research;
    if(/agricultur|engineering|technology/.test(lower))return campusStyles.institutional;
    return campusStyles.historic;
  }
  if(/innovation|research|engineering|laborator|center/.test(lower)||(type!=='retail'&&type!=='commercial'&&span>34&&id%11<2))return styles.modern;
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
    // Keep Gumball Alley facing walls (Underground Printing east face & Where Else west face) solid windowless brick for Tom Torluemke's murals
    const blankAlleyWall=isWall&&((id===116427226&&nx>.7)||(id===116427249&&nx<-.7));
    details.set([floorHeight,style.bay,blankAlleyWall?9:style.type,style.seed??(Math.abs(id)%1021)/13],i*4);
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
  const clockUniform=evening?.clock||{value:new T.Vector3(21,0,evening?.value??.5)};
  const material=new T.MeshLambertMaterial({vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.evening=evening;
    shader.uniforms.lightClock=clockUniform;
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
      uniform vec3 lightClock;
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
      if(abs(fNormal.y)<.32&&(fStyle.z<8.5||(fStyle.z>9.5&&fStyle.z<14.5))){
        float height=fUV.y;
        float kind=fStyle.z;
        float parking=1.-step(.4,abs(kind-13.));
        if(parking>.5){
          vec2 pGrid=vec2(fUV.x/fStyle.y,height/fStyle.x);
          vec2 pTile=floor(pGrid);
          vec2 pLocal=fract(pGrid);
          vec2 pAA=clamp(fwidth(pGrid)*.7,vec2(.004),vec2(.09));
          float finish=1.;
          float relief=1.;
          if(materialTier>.5){
            vec2 tuv=fUV.xy/3.2;
            finish=surfaceDetail(concreteTile,tuv);
            float rf=1.-smoothstep(.16,.56,length(fwidth(tuv)));
            if(rf>.01){
              float hU=surfaceDetail(concreteTile,tuv+vec2(.012,0.));
              float hV=surfaceDetail(concreteTile,tuv+vec2(0.,.012));
              relief=clamp(1.+((finish-hV)*.34+(finish-hU)*.20)*rf,.87,1.13);
            }
          }
          float panelFade=1.-smoothstep(.16,.52,fwidth(pGrid.x*3.));
          float panelJoint=(1.-smoothstep(.018,.062,min(fract(pLocal.x*3.),1.-fract(pLocal.x*3.))))*panelFade;
          float ribFade=1.-smoothstep(.18,.52,fwidth(pGrid.y*11.));
          float spandrelRib=sin(pLocal.y*69.115)*.024*ribFade;
          float concreteVar=hashTile(pTile+fStyle.w);
          vec3 concreteCol=diffuseColor.rgb*(.92+concreteVar*.13)*mix(1.,finish,.82)*relief;
          concreteCol*=(1.-panelJoint*.18+spandrelRib);
          // Grounded concrete curb/footing & roof coping AO
          float baseFoot=1.-smoothstep(.35,.52,height);
          float baseAO=mix(.80,1.0,smoothstep(0.0,1.35,height));
          float topAO=mix(.86,1.0,smoothstep(0.0,.72,max(0.0,fUV.z)));
          float rainStreak=(1.-smoothstep(.12,1.15,max(0.0,fUV.z)))*(.5+.5*sin(fUV.x*1.55+fStyle.w*3.7));
          concreteCol=mix(concreteCol,concreteCol*.74,baseFoot*.58)*baseAO*topAO*(1.-rainStreak*.065);
          // Occasional solid concrete stair/elevator core bay with narrow vertical slit window
          float isCoreBay=step(.89,hashTile(vec2(pTile.x,2.7)+fStyle.w));
          float groundDeck=1.-step(1.0,pGrid.y);
          float belowRoof=step(.48,fUV.z)*step(0.0,fUV.z);
          float openBottom=mix(.45,.07,groundDeck);
          float openTop=mix(.94,.86,groundDeck);
          float colHalf=mix(.42,.39,groundDeck);
          float openY=smoothstep(openBottom-pAA.y,openBottom+pAA.y,pLocal.y)*(1.-smoothstep(openTop-pAA.y,openTop+pAA.y,pLocal.y));
          float openX=1.-smoothstep(colHalf-pAA.x,colHalf+pAA.x,abs(pLocal.x-.5));
          float openDeck=openY*openX*belowRoof*(1.-isCoreBay);
          // Spandrel top coping catchlight & underside slab shadow
          float copingHi=smoothstep(.37,.44,pLocal.y)*(1.-smoothstep(.44,.47,pLocal.y))*(1.-groundDeck)*belowRoof;
          float slabDrop=(1.-smoothstep(.0,.095,pLocal.y))*(1.-groundDeck);
          float soffitShadow=(1.-smoothstep(.90,.96,pLocal.y))*belowRoof;
          concreteCol*=1.+copingHi*.16*(1.-isCoreBay)-slabDrop*.22-soffitShadow*.14;
          // Beveled shadow beside concrete piers framing each deck opening
          float pierEdge=(1.-smoothstep(.0,.045,abs(abs(pLocal.x-.5)-colHalf)))*openY*belowRoof*(1.-isCoreBay);
          concreteCol*=1.-pierEdge*.18;
          // Deep shadowed open-air garage deck interior with layered architectural depth
          float bayU=(pLocal.x-.5)/max(colHalf,.01);
          float bayV=clamp((pLocal.y-openBottom)/max(openTop-openBottom,.01),0.,1.);
          float garageTemp=fract(fStyle.w*2.13);
          float bayVar=hashTile(pTile+vec2(fStyle.w*1.31,4.7));
          float bayDim=mix(.76,1.10,bayVar)*(1.-step(.93,concreteVar)*.34);
          float deckOnStart=.16+fract(pTile.y*.37+fStyle.w*1.17)*.22;
          float garageOn=smoothstep(deckOnStart,deckOnStart+.06,evening);
          // Realistic Purdue parking deck palette: warm-neutral 3800K LED blended with classic warm sodium/metal-halide decks
          vec3 garageLight=mix(vec3(.96,.89,.76),vec3(1.00,.80,.54),clamp(garageTemp*.76+(bayVar-.5)*.22,0.,1.));
          vec3 coreWhite=mix(garageLight,vec3(1.00,.97,.90),.52);

          // Twin recessed overhead canopy luminaires per 6.4m bay + directional downward cone & ceiling soffit bounce
          float fxDistX=abs(abs(bayU)-.42);
          float fxDistY=abs(bayV-.90);
          float lampCore=(1.-smoothstep(.075,.115+pAA.x,fxDistX))*(1.-smoothstep(.018,.046+pAA.y,fxDistY))*openDeck;
          // Bright localized ceiling soffit bloom directly around each overhead fixture
          float lampHalo=exp(-(fxDistX*fxDistX*9.5+(bayV-.87)*(bayV-.87)*16.0))*openDeck;
          // Soft downward light cones under each fixture + warmer distant back-aisle glow deeper inside the deck
          float downCone=exp(-fxDistX*fxDistX*5.5)*smoothstep(.04,.90,bayV)*openDeck;
          float deepRowGlow=exp(-((abs(bayU)-.18)*(abs(bayU)-.18)*2.4+(bayV-.46)*(bayV-.46)*9.0))*openDeck;

          // Realistic open-air deck cavity falloff: bright lit ceiling soffit -> rich shadowed mid/lower concrete deck
          float ceilWash=smoothstep(.60,.98,bayV)*(.55+.45*(1.-bayU*bayU*.58));
          float cavityWash=mix(.11,.36,pow(bayV,1.45))*(1.-bayU*bayU*.36);
          float floorBounce=(1.-smoothstep(.0,.22,bayV))*.08*(1.-bayU*bayU*.45)*(1.-groundDeck*.65);
          // Subtle recessed interior concrete columns creating realistic 3D depth inside the deck
          float colShift=mix(-.18,.18,step(.5,fract(pTile.x*.5+pTile.y*.25)));
          float innerCol=(1.-smoothstep(.05,.15,abs(bayU-colShift)))*smoothstep(.0,.12,bayV)*(1.-smoothstep(.88,.98,bayV))*openDeck;
          // Subtle grounded parked-car massing behind the concrete spandrel (soft dark silhouette, never sharp sticker)
          float hasCar=step(.44,hashTile(pTile*vec2(1.73,2.31)+fStyle.w))*(1.-groundDeck*.70);
          float carX=(hashTile(pTile+9.3)-.5)*.40;
          float carDx=abs(bayU-carX);
          float carHeight=mix(.24,.06,smoothstep(.12,.42,carDx));
          float carSil=(1.-smoothstep(carHeight-.08,carHeight+.06,bayV))*(1.-smoothstep(.34,.48,carDx))*hasCar*openDeck;
          // Horizontal tension steel guard cables silhouetted across upper open bays
          float railFade=1.-smoothstep(.08,.24,fwidth(pGrid.y));
          float cable1=1.-smoothstep(.007,.018,abs(pLocal.y-.52));
          float cable2=1.-smoothstep(.007,.018,abs(pLocal.y-.60));
          float cable3=1.-smoothstep(.007,.018,abs(pLocal.y-.68));
          float cables=max(cable1,max(cable2,cable3))*openDeck*(1.-groundDeck)*railFade;

          // Interior deck lighting intensity (moodier, richer top-down falloff; ground floor darker along street apron)
          float groundAtten=mix(1.0,mix(.42,.88,smoothstep(.15,.85,bayV)),groundDeck);
          float deckIllum=(cavityWash*.42+ceilWash*.58+lampHalo*.64+downCone*.32+deepRowGlow*.22+floorBounce)*bayDim*groundAtten;
          deckIllum*=1.-innerCol*.32-carSil*.45-cables*.42;
          vec3 interiorVoid=mix(vec3(.038,.042,.048),vec3(.074,.080,.088),bayV);
          interiorVoid*=1.-innerCol*.22-carSil*.26;
          interiorVoid+=garageLight*deckIllum*(.07+garageOn*.48);
          interiorVoid=mix(interiorVoid,vec3(.20,.21,.23),cables*(.56-garageOn*.22));
          interiorVoid=mix(interiorVoid,coreWhite,lampCore*(.30+garageOn*.68));

          // Realistic light spill from lit open bays onto surrounding precast concrete spandrels, piers & soffits
          float outsideBay=(1.-openDeck)*belowRoof*(1.-isCoreBay);
          float spandrelLip=smoothstep(openBottom-.09,openBottom,pLocal.y)*(1.-smoothstep(openBottom,openBottom+.015,pLocal.y))*openX*outsideBay;
          float spandrelGrad=smoothstep(openBottom-.32,openBottom,pLocal.y)*(1.-openY)*openX*outsideBay;
          float pierDist=max(0.,abs(pLocal.x-.5)-colHalf);
          float pierBevel=exp(-pierDist*22.0)*openY*outsideBay;
          float lintelLip=smoothstep(openTop-.01,openTop+.015,pLocal.y)*(1.-smoothstep(openTop+.015,openTop+.09,pLocal.y))*openX*outsideBay;
          float concreteSpill=(spandrelLip*.20+lintelLip*.24+pierBevel*.18+spandrelGrad*.065+.030*belowRoof*(1.-isCoreBay))*bayDim;
          // Warm night bounce tints the concrete surface near lit openings while keeping daytime concrete untouched
          concreteCol+=concreteCol*garageLight*concreteSpill*garageOn*.50;

          // Architectural glazed stairwell / elevator core tower with horizontal landing transoms & warm interior glow
          float stairGlass=isCoreBay*(1.-smoothstep(.19,.22+pAA.x,abs(pLocal.x-.5)))*step(.60,height)*belowRoof;
          float stairMullion=isCoreBay*max(
            1.-smoothstep(.010,.028+pAA.x,abs(abs(pLocal.x-.5)-.095)),
            1.-smoothstep(.022,.050+pAA.y,min(fract(pLocal.y+.04),abs(pLocal.y-.52)))
          )*stairGlass;
          float stairGrad=.58+.42*(1.-abs(pLocal.y-.52)*1.6);
          vec3 stairCol=mix(vec3(.055,.072,.092),vec3(.84,.65,.38)*stairGrad,garageOn*.76);
          stairCol=mix(stairCol,vec3(.13,.14,.16),stairMullion*.85);
          float stairGlow=stairGlass*(1.-stairMullion*.80)*stairGrad*.36;

          vec3 col=mix(concreteCol,interiorVoid,openDeck);
          col=mix(col,stairCol,stairGlass);
          float topCap=1.-smoothstep(.08,.28,abs(fUV.z));
          col=mix(col,col*.68,topCap);
          diffuseColor.rgb=col;

          // Balanced emissive radiance: crisp glowing ceiling fixtures + moody top-down deck wash + precast concrete frame spill
          float interiorEmissive=(deckIllum*.36+lampCore*.64)*openDeck;
          float spillEmissive=concreteSpill*(1.-openDeck)*(1.-stairGlass)*.62;
          vec3 spillCol=concreteCol*garageLight*1.30;
          vec3 deckCol=mix(garageLight*vec3(1.0,.96,.88),coreWhite,clamp(lampCore*.88+lampHalo*.22,0.,1.));
          roomEmission=mix(spillCol,deckCol,openDeck);
          roomEmission=mix(roomEmission,vec3(.96,.72,.38),stairGlass);
          glow=clamp((interiorEmissive+spillEmissive+stairGlow)*garageOn,0.0,1.0);
        }else{
          float modern=step(1.5,kind)*(1.0-step(2.5,kind));
          float siding=step(2.5,kind)*(1.0-step(3.5,kind));
          float service=step(3.5,kind)*(1.0-step(4.5,kind));
          float dorm=step(4.5,kind)*(1.0-step(6.5,kind));
          float classic=step(4.5,kind)*(1.0-step(5.5,kind));
          float historic=1.-step(.4,abs(kind-7.));
          float chapter=1.-step(.4,abs(kind-8.));
          float oldCampus=1.-step(.4,abs(kind-10.));
          float teaching=1.-step(.4,abs(kind-11.));
          float lab=1.-step(.4,abs(kind-12.));
          float apartment=1.-step(.4,abs(kind-14.));
          float newer=dorm-classic;
          float brickHouse=siding*step(.74,fract(fStyle.w*1.37));
          float clapHouse=siding*(1.-brickHouse);
          vec2 grid=vec2(fUV.x/fStyle.y,height/fStyle.x);
          vec2 tile=floor(grid);
          vec2 local=fract(grid)-vec2(.5,.54);
          vec2 aa=clamp(fwidth(grid)*.65,vec2(.005),vec2(.105));
          float groundFloor=1.0-step(1.0,grid.y);
          float lobby=groundFloor*(1.-siding-service);
          // Contemporary student apartments: alternating recessed balcony loggias & mixed brick/panel cladding
          float aptBalconyBay=apartment*(1.-groundFloor)*step(.46,hashTile(vec2(floor(tile.x*.5),1.7)+fStyle.w))*step(.48,fUV.z);
          float aptPanelBay=apartment*step(.54,hashTile(vec2(floor(tile.x*.5)+3.1,floor(tile.y*.5)*0.25)+fStyle.w));
          // Real grounded 3D entrances are emitted by building-entrances.js; disable random floating 2D shader doors.
          float isDoorBay=0.0;
          vec2 extents=vec2(mix(.25,.40,modern),mix(.31,.38,lobby*.55+modern*groundFloor*.45))*mix(1.0,.65,service);
          extents=mix(extents,vec2(.22,.33),classic);
          extents=mix(extents,vec2(.31,.32),newer);
          extents=mix(extents,vec2(.19,.34),historic);
          extents=mix(extents,vec2(.215,.355),chapter);
          extents=mix(extents,vec2(.28,.36),oldCampus);
          extents=mix(extents,vec2(.36,.38),teaching);
          extents=mix(extents,vec2(.44,.32),lab);
          extents=mix(extents,vec2(.33,.34),apartment*(1.-aptBalconyBay));
          extents=mix(extents,vec2(.39,.41),aptBalconyBay);
          // Taller storefront/lobby window proportion on ground floor
          vec2 winLocal=local;
          if(lobby>.5&&isDoorBay<.5){
            extents.x=min(.44,extents.x+.05*(1.-historic*.5));
            extents.y=min(.42,extents.y+.05);
            winLocal.y+=.03;
          }
          float facadeHeight=step(mix(.82,.58,siding+service),height)*step(.48,fUV.z)*step(0.0,fUV.z);
          float windowMask=facadeHeight*(1.-isDoorBay);
          float frame=rect(winLocal,extents+vec2(.043,.031),aa)*windowMask;
          float recess=rect(winLocal,extents,aa)*windowMask;
          float sill=rect(winLocal+vec2(0.,extents.y+.036),vec2(extents.x+.064,.026),aa)*windowMask*(1.-modern*.85)*(1.-aptBalconyBay);
          float lintel=rect(winLocal-vec2(0.,extents.y+.034),vec2(extents.x+.058,.026),aa)*windowMask*(1.-modern*.85)*(1.-service*.75)*(1.-aptBalconyBay);
          float masonryArchStyle=clamp(oldCampus+historic+chapter+classic*.75+(1.-modern-service-siding-teaching-lab-apartment-newer)*.7,0.,1.);
          // Subtle arched/pedimented limestone lintel crown + stepped keystone on historic/academic/brick facades
          float archCrown=rect(winLocal-vec2(0.,extents.y+.055),vec2(extents.x*.56,.020),aa)*windowMask*masonryArchStyle*(1.-siding);
          float keystone=rect(winLocal-vec2(0.,extents.y+.044),vec2(.038,.044),aa)*windowMask*masonryArchStyle;
          // Crisp downward drop-shadows cast onto masonry directly under protruding sills & lintels
          float sillDropShadow=rect(winLocal+vec2(0.,extents.y+.078),vec2(extents.x+.062,.030),aa+vec2(.012,.014))*windowMask*(1.-recess)*(1.-modern*.7)*(1.-aptBalconyBay);
          float lintelDropShadow=rect(winLocal-vec2(0.,extents.y+.006),vec2(extents.x+.052,.020),aa+vec2(.008,.010))*windowMask*(1.-recess)*(1.-modern*.75)*(1.-service*.75);
          // House & Greek/Cooperative chapter white/cream window casings & classic side shutters
          float hasShutters=clamp(siding*step(.30,fract(fStyle.w*2.91))+chapter*step(.18,fract(fStyle.w*2.17)),0.,1.);
          float shutterL=rect(winLocal+vec2(extents.x+.092,0.),vec2(.062,extents.y+.012),aa)*windowMask*hasShutters;
          float shutterR=rect(winLocal-vec2(extents.x+.092,0.),vec2(.062,extents.y+.012),aa)*windowMask*hasShutters;
          float shutters=clamp(shutterL+shutterR,0.,1.);
          // Recessed architectural ground-floor entrance door portal
          vec2 doorLocal=vec2(local.x,height/fStyle.x-.44);
          float doorMask=isDoorBay*step(.05,height)*step(.48,fUV.z);
          float doorSurround=rect(doorLocal,vec2(.32,.40),aa)*doorMask;
          float doorOpening=rect(doorLocal+vec2(0.,.02),vec2(.24,.36),aa)*doorMask;
          float doorTransom=rect(doorLocal-vec2(0.,.27),vec2(.23,.065),aa)*doorMask;
          float doorMullion=(1.-smoothstep(.008+aa.x,.022+aa.x,abs(doorLocal.x)))*doorOpening;
          float doorHandle=rect(vec2(abs(doorLocal.x)-.042,doorLocal.y+.08),vec2(.012,.055),aa)*doorOpening;
          // Window panes & academic/colonial muntins
          float panes=(1.0-smoothstep(.008+aa.x,.029+aa.x,abs(winLocal.x)));
          panes=max(panes,(1.0-smoothstep(.006+aa.y,.022+aa.y,abs(winLocal.y+.10)))*(1.0-modern)*(1.-aptBalconyBay));
          if(chapter>.5){
            // Colonial 6-over-6 sash bars on Greek chapter & cooperative houses
            float cV=1.-smoothstep(.006+aa.x,.019+aa.x,abs(abs(winLocal.x)-.078));
            float cH=1.-smoothstep(.006+aa.y,.019+aa.y,abs(abs(winLocal.y-.02)-.13));
            panes=max(panes,max(cV,cH));
          }
          float academicPanes=oldCampus+teaching+lab;
          if(academicPanes>.5){
            float bars=1.-smoothstep(.007+aa.x,.021+aa.x,abs(abs(winLocal.x)-mix(.104,.146,lab)));
            float transom=1.-smoothstep(.008+aa.y,.024+aa.y,abs(winLocal.y-.153));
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
          float isBrick=(1.-modern)*(1.-service)*(1.-clapHouse)*(1.-historic)*step(.4,abs(kind-1.))*(1.-aptPanelBay);
          float finish=1.;
          float relief=1.;
          if(materialTier>.5){
            if(modern>.5||service>.5||aptPanelBay>.5){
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
            }else if(clapHouse<.5){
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
          vec3 baseWall=diffuseColor.rgb;
          if(brickHouse>.5){
            baseWall=mix(vec3(.56,.34,.28),vec3(.62,.42,.33),fract(fStyle.w*4.13));
          }
          if(aptPanelBay>.5){
            float panelTone=fract(fStyle.w*2.37);
            vec3 accentCol=panelTone<.33?vec3(.27,.29,.32):panelTone<.66?vec3(.66,.63,.58):vec3(.52,.41,.33);
            baseWall=mix(baseWall,accentCol,.84);
          }
          vec3 wallColor=baseWall*(.89+grain*.22)*mix(1.,finish,.78)*relief;
          // Kiln-fired Purdue brick variation (terracotta, toasted umber, rare darker clinker bricks)
          vec3 brickTone=mix(vec3(.92,.88,.84),vec3(1.07,.97,.92),kiln)*(1.-step(.91,kiln)*.16*mFade);
          wallColor*=mix(vec3(1.),brickTone,isBrick*mFade*.75);
          // Recessed pale-tan mortar joints on brick vs shaded stone joints + micro course catchlight
          vec3 mortarTone=mix(wallColor*.66,mix(wallColor*.74,vec3(.49,.45,.40),.38),isBrick);
          wallColor=mix(wallColor,mortarTone,mortar*(1.0-modern)*(1.-clapHouse)*(1.-aptPanelBay)*.34);
          wallColor*=1.+courseTop*(1.-modern)*(1.-clapHouse)*(1.-aptPanelBay)*.045;
          // Authentic West Lafayette horizontal clapboard wood siding lap shadows
          if(clapHouse>.5){
            float lapCoord=height/.165;
            float lapF=fract(lapCoord);
            float lapFade=1.-smoothstep(.16,.52,fwidth(lapCoord));
            float lapShadow=(1.-smoothstep(.0,.22,lapF))*lapFade;
            float lapHighlight=smoothstep(.76,.96,lapF)*lapFade;
            wallColor=baseWall*(.95+grain*.06)*(1.-lapShadow*.24+lapHighlight*.08);
          }
          // Modern / apartment fiber-cement vertical panel seams + horizontal floor-band trim
          if(apartment>.5){
            float bandLine=(1.-smoothstep(.02,.055,abs(fract(grid.y)-.03)))*step(1.0,grid.y);
            float pJoint=(1.-smoothstep(.012,.038,abs(local.x)))*aptPanelBay*(1.-smoothstep(.12,.36,aa.x));
            wallColor=mix(wallColor,vec3(.30,.31,.33),bandLine*.62+pJoint*.22);
          }
          // Dark recessed aluminum curtain-wall spandrel glass bands between floors on modern / newer / lab
          float curtainStyle=clamp(modern+newer*.85+lab*.55,0.,1.);
          if(curtainStyle>.1){
            float inBay=1.-smoothstep(extents.x,extents.x+aa.x+.015,abs(local.x));
            float atSlab=1.-smoothstep(.11,.17+aa.y,min(fract(grid.y),1.-fract(grid.y)));
            float spandrelBand=inBay*atSlab*step(.9,height)*step(.55,fUV.z)*curtainStyle*(1.-recess);
            vec3 spandrelCol=mix(vec3(.09,.12,.15),facadeSky*.34,.30*mix(1.,.4,duskGlow));
            wallColor=mix(wallColor,spandrelCol,spandrelBand*.86);
          }
          // Rusticated Indiana limestone/granite ashlar foundation plinth (height < 0.85) + dark water-table bevel
          float plinthZone=(1.0-smoothstep(.78,.86,height))*step(0.,fUV.z)*(1.-isDoorBay);
          vec2 ashlar=vec2(fUV.x/.92,height/.34);
          ashlar.x+=floor(ashlar.y)*.5;
          float ashFade=1.-smoothstep(.18,.55,length(fwidth(ashlar)));
          float ashJoint=(1.-smoothstep(.025,.09,min(fract(ashlar.y),fract(ashlar.x))))*ashFade;
          float ashVar=hashTile(floor(ashlar)+2.1);
          vec3 plinthStone=mix(vec3(.34,.325,.298),vec3(.41,.385,.345),ashVar)*(1.-ashJoint*.32);
          float waterTableBevel=(1.0-smoothstep(.015,.065,abs(height-.84)))*step(0.,fUV.z)*(1.-isDoorBay);
          float waterTableShadow=(1.0-smoothstep(.0,.09,abs(height-.77)))*step(0.,fUV.z)*(1.-isDoorBay);
          wallColor=mix(wallColor,plinthStone,plinthZone*(.72-modern*.24));
          wallColor*=1.-waterTableShadow*.22*(1.-modern*.5);
          wallColor=mix(wallColor,vec3(.54,.50,.435),waterTableBevel*.64*(1.-modern*.5));
          // Architectural AO, rain staining beneath window sills & roof parapets, crisp sill/lintel drop-shadows
          float sillDrip=rect(winLocal+vec2(0.,extents.y+.13),vec2(extents.x+.02,.08),aa+vec2(.03,.05))*windowMask*(1.-recess);
          float parapetStain=(1.0-smoothstep(.15,.98,max(0.0,fUV.z)))*(.5+.5*sin(fUV.x*1.85+fStyle.w*4.2));
          float baseAO=mix(.78,1.0,smoothstep(0.0,1.25,height));
          float dampBase=1.0-smoothstep(0.0,.90,height);
          float corniceAO=mix(.84,1.0,smoothstep(0.0,.78,max(0.0,fUV.z)));
          wallColor*=baseAO*corniceAO*mix(1.0,.87,dampBase*step(0.0,fUV.z))*(1.-sillDrip*.08)*(1.-parapetStain*.065);
          wallColor*=1.-sillDropShadow*.34-lintelDropShadow*.28;
          float cap=1.0-smoothstep(.12,.36,abs(fUV.z));
          wallColor=mix(wallColor,wallColor*.58,cap);
          vec3 trim=mix(vec3(.38,.34,.28),vec3(.24,.25,.27),clamp(modern+apartment*.75,0.,1.));
          trim=mix(trim,vec3(.78,.76,.71),siding*.92);
          vec3 limestoneTrim=vec3(.56,.515,.44);
          float pier=1.0-smoothstep(.22,.30,abs(local.x));
          float spandrel=(1.0-recess)*pier*windowMask*classic;
          wallColor=mix(wallColor,vec3(.34,.325,.30),spandrel*.68);
          float cornice=1.0-smoothstep(.06,.15,abs(fUV.z-.47));
          wallColor=mix(wallColor,vec3(.48,.43,.36),cornice*historic*.78);
          wallColor=mix(wallColor,vec3(.82,.79,.73),cornice*chapter*.84);
          trim=mix(trim,limestoneTrim,historic*.82);
          trim=mix(trim,vec3(.84,.81,.75),chapter*.90);
          if(academicPanes>.5){
            vec3 stone=vec3(.54,.49,.415);
            float sillLine=(1.-smoothstep(.035,.065,abs(fract(grid.y)-.17)))*step(1.5,height);
            float topBand=(1.-smoothstep(.08,.14,abs(fUV.z-.58)))*oldCampus;
            float stacked=(1.-smoothstep(.38,.47,abs(local.x)))*windowMask;
            float pilaster=(1.-smoothstep(.022,.052,abs(abs(local.x)-.425)))*windowMask;
            wallColor=mix(wallColor,stone,clamp(topBand*.86+sillLine*(.52*oldCampus+.22*lab)+stacked*teaching*.82+pilaster*oldCampus*.16,0.,1.));
            trim=mix(trim,stone,.64*teaching+.28*oldCampus+.18*lab);
          }
          float variation=hashTile(tile+fStyle.w);
          vec3 viewDir=normalize(cameraPosition-fWorldPos);
          vec3 wn=normalize(fWorldNormal);
          float fresnel=pow(1.0-max(dot(viewDir,wn),0.0),3.0);
          vec3 reflDir=reflect(-viewDir,wn);
          float skyGrad=smoothstep(-.22,.65,reflDir.y);
          float reflection=smoothstep(-.28,.30,winLocal.y+winLocal.x*.22);
          float diagGlare=smoothstep(.42,.94,sin(winLocal.x*4.4+winLocal.y*3.8+variation*6.28))*.16;
          vec3 skySheen=mix(vec3(.18,.25,.32),facadeSky*1.18,clamp(.42+skyGrad*.42,0.,1.))*mix(1.,.42,duskGlow);
          vec3 glass=mix(vec3(.024,.035,.048),skySheen,clamp(reflection*.54+fresnel*.58+diagGlare,0.0,.88));
          glass*=mix(.72,1.20,variation);
          float blindHeight=mix(-.13,.24,hashTile(tile+7.));
          float blinds=smoothstep(blindHeight,blindHeight+.024,winLocal.y)*step(.66,variation)*(1.-lab*.74-teaching*.45-aptBalconyBay*.8);
          float slats=.86+.14*smoothstep(.25,.65,fract(winLocal.y*29.));
          slats=mix(slats,1.,smoothstep(.12,.28,aa.y*29.));
          glass=mix(glass,vec3(.17,.165,.15)*slats*mix(1.,.55,duskGlow),blinds*.64);
          vec2 boundary=extents-abs(winLocal);
          float upper=step(.0,winLocal.y)*(1.-smoothstep(.024,.088,boundary.y));
          float jamb=step(winLocal.x,.0)*(1.-smoothstep(.014,.072,boundary.x));
          float rJamb=step(.0,winLocal.x)*(1.-smoothstep(.008,.040,boundary.x));
          glass*=1.-.66*max(upper,max(jamb,rJamb*.55));
          // Modern apartment dark recessed balcony niche + patio glass + horizontal metal/glass railing
          float balconyRail=0.0;
          if(aptBalconyBay>.5){
            float loggiaShadow=smoothstep(-extents.y,extents.y,winLocal.y);
            glass=mix(vec3(.026,.030,.038),glass*.82,step(abs(winLocal.x),.28)*(.65+.35*loggiaShadow));
            float railZone=1.-smoothstep(-extents.y+.24,-extents.y+.27+aa.y,winLocal.y);
            float topBar=1.-smoothstep(.008,.022+aa.y,abs(winLocal.y-(-extents.y+.255)));
            float balusters=(1.-smoothstep(.08,.24,fwidth(winLocal.x*14.)))*(1.-smoothstep(.14,.32,abs(fract(winLocal.x*14.)-.5)))*railZone;
            balconyRail=clamp(max(topBar,balusters*.75),0.,1.)*recess;
            glass=mix(glass,mix(vec3(.14,.17,.20),skySheen*.42,.35),railZone*.58);
            glass=mix(glass,vec3(.34,.36,.39),balconyRail*.88);
          }
          // Dynamic per-room / per-suite lighting schedule (staggered dusk pop-on, partial occupancy,
          // late-night bedtime thinning, pre-dawn risers, and subtle live room toggling)
          float isLimestone=1.-step(.4,abs(kind-1.));
          float isResidential=clamp(apartment+modern*.85+siding+chapter+(1.-groundFloor)*(1.-academicPanes-isLimestone-dorm-historic-service),0.,1.);
          float pairShift=floor(hashTile(vec2(tile.y,fStyle.w*1.91))*2.);
          vec2 aptSuite=vec2(floor((tile.x+pairShift)*.5),tile.y);
          vec2 labSuite=vec2(floor((tile.x+pairShift)/2.5),tile.y);
          float useAptSuite=step(.44,hashTile(aptSuite*2.17+fStyle.w))*clamp(apartment+modern*.85+siding*.70+(1.-groundFloor)*(1.-academicPanes-isLimestone-dorm-historic-chapter-service)*.65,0.,1.);
          float useLabSuite=step(.35,hashTile(labSuite*1.93+fStyle.w))*clamp(academicPanes+isLimestone,0.,1.);
          vec2 roomKey=mix(tile,aptSuite+vec2(37.,11.),useAptSuite);
          roomKey=mix(roomKey,labSuite+vec2(71.,23.),useLabSuite);
          float rOcc=hashTile(roomKey+vec2(fStyle.w*1.13,fStyle.w*.71));
          float rOn=hashTile(roomKey*vec2(1.71,1.93)+vec2(fStyle.w*2.37+3.1,fStyle.w*1.17+1.4));
          float rSleep=hashTile(roomKey*vec2(2.29,1.41)+vec2(fStyle.w*.89+7.7,fStyle.w*2.03+4.9));
          float rLive=hashTile(roomKey*vec2(3.11,2.71)+vec2(fStyle.w*1.63+13.4,fStyle.w*.59+8.2));
          float rTone=hashTile(roomKey*1.37+fStyle.w*2.13+5.3);
          float rBright=mix(.68,1.22,hashTile(roomKey*.79+fStyle.w+9.2));
          // Occupancy & sleep profile by building type
          float isDormAll=clamp(dorm+historic,0.,1.);
          float isHouseAll=clamp(siding+chapter,0.,1.);
          float isAcadAll=clamp(academicPanes+isLimestone,0.,1.);
          float isAptAll=clamp(apartment+modern*.85,0.,1.);
          float eveRate=mix(.50,.80,groundFloor);
          float lateKeep=mix(.22,.44,groundFloor);
          float sleepMin=.75; float sleepMax=4.4;
          eveRate=mix(eveRate,mix(.54,.78,groundFloor),isAptAll);
          lateKeep=mix(lateKeep,mix(.24,.60,groundFloor),isAptAll);
          sleepMin=mix(sleepMin,.85,isAptAll); sleepMax=mix(sleepMax,4.8,isAptAll);
          eveRate=mix(eveRate,mix(.58,.74,groundFloor),isDormAll);
          lateKeep=mix(lateKeep,mix(.30,.52,groundFloor),isDormAll);
          sleepMin=mix(sleepMin,1.2,isDormAll); sleepMax=mix(sleepMax,5.4,isDormAll);
          eveRate=mix(eveRate,mix(.38,.62,groundFloor),isHouseAll);
          lateKeep=mix(lateKeep,mix(.14,.22,groundFloor),isHouseAll);
          sleepMin=mix(sleepMin,.4,isHouseAll); sleepMax=mix(sleepMax,3.1,isHouseAll);
          eveRate=mix(eveRate,mix(.44,.72,groundFloor),isAcadAll);
          lateKeep=mix(lateKeep,mix(.20,.46,groundFloor),isAcadAll);
          sleepMin=mix(sleepMin,.25,isAcadAll); sleepMax=mix(sleepMax,2.9,isAcadAll);
          eveRate=mix(eveRate,.22,service);
          lateKeep=mix(lateKeep,.16,service);
          // 1) Staggered dusk light-switch turn-on (crisp switch-on ramp, 0% in midday)
          float onStart=mix(.22,.84,rOn);
          onStart=mix(onStart,mix(.32,.86,rOn),isHouseAll*(1.-groundFloor));
          onStart=mix(onStart,mix(.18,.46,rOn),groundFloor*(1.-isHouseAll-service));
          float duskSwitch=smoothstep(onStart,onStart+.045,evening);
          // 2) Evening occupancy + wrap-safe late-night sleep turn-off + pre-dawn early risers
          float isHome=step(1.-eveRate,rOcc);
          float after22=mod(lightClock.x-22.+24.,24.);
          float inNightWin=step(after22,8.2)*smoothstep(0.,.35,after22);
          float stayUp=step(1.-lateKeep,rOcc);
          float bedTime=mix(sleepMin,sleepMax,rSleep);
          float asleep=inNightWin*(1.-stayUp)*smoothstep(bedTime,bedTime+.22,after22);
          float earlyRiser=step(.86,rSleep)*smoothstep(7.1+rOn*.75,7.28+rOn*.75,after22)*step(after22,8.8)*(1.-service);
          float awake=clamp(isHome*(1.-asleep)+earlyRiser,0.,1.);
          // 3) Subtle live room toggling (~12% of upper rooms switch slowly over real time, ~12 flips/min on a 125-window tower)
          float liveMask=step(.88,rLive)*(1.-groundFloor*(1.-isHouseAll))*(1.-service)*smoothstep(.46,.72,evening);
          if(liveMask>.5){
            float period=mix(95.,210.,fract(rLive*19.3));
            float phase=fract(lightClock.y/period+rOn*.97+rSleep*.53);
            float duty=mix(.36,.64,awake);
            float liveOn=smoothstep(0.,.008,phase)*(1.-smoothstep(duty,duty+.008,phase));
            awake=mix(awake,liveOn,1.-inNightWin*.55);
          }
          float roomOn=duskSwitch*awake;
          // 4) Interior lamp depth, backlit half-drawn blinds, warm/cool bulb variety & subtle TV shimmer
          float lampX=(rOn-.5)*extents.x*.85;
          float lampDist=length(vec2((winLocal.x-lampX)*.85,(winLocal.y-.08)*1.15));
          float roomGrad=mix(1.16,.66,clamp(lampDist*1.45,0.,1.))*mix(.76,1.10,smoothstep(-extents.y,extents.y,winLocal.y));
          float blindTransmit=mix(1.,.38,blinds);
          vec3 warmTone=rTone<.32?vec3(.92,.56,.24):rTone<.64?vec3(.98,.75,.44):vec3(.84,.46,.19);
          float isStudyCool=step(.80,rTone)*step(rTone,.91)*clamp(isAcadAll+isDormAll*.85+isAptAll*.75,0.,1.);
          float isTvRoom=step(.91,rTone)*clamp(isResidential+isDormAll,0.,1.)*(1.-groundFloor*(1.-isHouseAll));
          float tvFlicker=.85+.15*sin(lightClock.y*3.7+rOn*40.)*sin(lightClock.y*1.43+rSleep*27.);
          vec3 roomCol=mix(warmTone,vec3(.74,.84,.94),isStudyCool);
          roomCol=mix(roomCol,vec3(.46,.66,.94)*tvFlicker,isTvRoom);
          roomEmission=roomCol*roomGrad*rBright;
          glow=recess*(1.0-panes)*(1.-balconyRail*.85)*roomOn*blindTransmit;
          // Ground-floor entrance door shading + warm lobby transom glow
          if(isDoorBay>.5){
            float doorOnStart=.18+fract(fStyle.w*2.31+tile.x*.19)*.22;
            float doorOn=smoothstep(doorOnStart,doorOnStart+.05,evening);
            vec3 surroundCol=mix(limestoneTrim,vec3(.24,.22,.20),clamp(modern+apartment*.7,0.,1.));
            vec3 doorCol=mix(vec3(.07,.065,.065),vec3(.14,.11,.09),step(.5,oldCampus+historic));
            vec3 transomGlass=mix(vec3(.05,.07,.09),vec3(.86,.62,.32),doorOn*.82);
            doorCol=mix(doorCol,vec3(.22,.20,.18),doorMullion*.85);
            doorCol=mix(doorCol,vec3(.58,.50,.36),doorHandle*.85);
            doorCol=mix(doorCol,transomGlass,doorTransom);
            wallColor=mix(wallColor,surroundCol,doorSurround*.90);
            wallColor=mix(wallColor,doorCol,doorOpening);
            float doorGlow=max(doorTransom,doorOpening*.28)*doorOn;
            roomEmission=mix(roomEmission,vec3(.84,.58,.26),step(.04,doorGlow));
            glow=max(glow,doorGlow*.84);
          }
          glass=mix(glass,roomEmission*.58,glow*.74);
          // House & Greek/Cooperative shutters color (deep forest green, charcoal-black, navy, or colonial burgundy)
          float shSeed=fract(fStyle.w*3.71);
          vec3 shutterCol=shSeed<.28?vec3(.13,.22,.16):shSeed<.56?vec3(.15,.17,.19):shSeed<.80?vec3(.13,.18,.26):vec3(.30,.13,.15);
          wallColor=mix(wallColor,shutterCol,shutters*.92);
          diffuseColor.rgb=mix(wallColor,trim,frame*.88);
          vec3 stoneDetail=mix(trim,limestoneTrim,mix(.68,.15,siding));
          float lintelMask=clamp(max(sill,max(lintel,max(archCrown,keystone))),0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,stoneDetail,lintelMask*.92);
          diffuseColor.rgb=mix(diffuseColor.rgb,glass,recess*(1.0-panes*.76));
        }
      }else{
        bool isEntryGlass=abs(fStyle.z-15.)<.4;
        bool isTrim=abs(fStyle.z-9.)<.4;
        bool isSloped=!isTrim&&!isEntryGlass&&abs(fNormal.y)<.92;
        if(isEntryGlass){
          // 3D architectural entrance glass doors, transoms & canopy soffit downlights
          bool isSoffit=fNormal.y<-.5;
          float doorOnStart=.16+fract(fStyle.w*2.31)*.20;
          float doorOn=smoothstep(doorOnStart,doorOnStart+.05,evening);
          if(isSoffit){
            vec3 lampCol=mix(vec3(.76,.73,.66),vec3(1.0,.86,.58),doorOn);
            diffuseColor.rgb=lampCol;
            roomEmission=vec3(1.0,.82,.48);
            glow=doorOn*.92;
          }else{
            vec3 viewDir=normalize(cameraPosition-fWorldPos);
            vec3 wNorm=normalize(fWorldNormal);
            float fresnel=pow(1.0-clamp(dot(viewDir,wNorm),0.0,1.0),3.2);
            vec3 dayGlass=mix(vec3(.042,.062,.080),facadeSky*1.12,clamp(.24+fresnel*.56,0.0,.82));
            float foyerGrad=.62+.38*clamp(fUV.y/3.0,0.0,1.0);
            vec3 warmLobby=mix(vec3(.88,.58,.26),vec3(.98,.78,.46),fract(fStyle.w*1.73))*foyerGrad;
            diffuseColor.rgb=mix(dayGlass,warmLobby*.76,doorOn*.85);
            roomEmission=warmLobby;
            glow=doorOn*(.62+.24*foyerGrad);
          }
        }else if(isTrim){
          vec2 trimST=abs(fNormal.y)<.32?vec2(fUV.x,fWorld.y):fWorld.xz;
          float jointFade=1.-smoothstep(.16,.50,fwidth(trimST.x*.65));
          float blockJoint=(1.-smoothstep(.02,.065,min(fract(trimST.x*.65),1.-fract(trimST.x*.65))))*jointFade;
          float finish=1.;
          if(materialTier>.5)finish=surfaceDetail(limestoneTile,trimST/4.2);
          float trimAO=mix(.88,1.04,fNormal.y*.5+.5);
          diffuseColor.rgb*=mix(1.,finish,.48)*(1.-blockJoint*.10)*trimAO;
        }else if(isSloped){
          // Sloped architectural shingle / slate courses aligned to eave-to-ridge slope
          vec2 eaveDir=normalize(vec2(fNormal.z,-fNormal.x)+vec2(1e-5,0.));
          float slopeU=dot(fWorld.xz,eaveDir);
          float slopeV=fWorld.y/max(.25,sqrt(max(.04,1.-fNormal.y*fNormal.y)));
          vec2 shingle=vec2(slopeU/.36,slopeV/.25);
          shingle.x+=floor(shingle.y)*.5;
          float sFade=1.-smoothstep(.20,.62,length(fwidth(shingle)));
          float rowShadow=(1.-smoothstep(.0,.22,fract(shingle.y)))*sFade;
          float tabSeam=(1.-smoothstep(.02,.085,min(fract(shingle.x),1.-fract(shingle.x))))*sFade;
          float tabVar=hashTile(floor(shingle)+fStyle.w);
          float finish=1.;
          float roofRelief=1.;
          if(materialTier>.5){
            vec2 ruv=vec2(slopeU,slopeV)/3.8;
            finish=surfaceDetail(slateTile,ruv);
            float rf=1.-smoothstep(.16,.56,length(fwidth(ruv)));
            if(rf>.01){
              float hU=surfaceDetail(slateTile,ruv+vec2(.012,0.));
              float hV=surfaceDetail(slateTile,ruv+vec2(0.,.012));
              roofRelief=clamp(1.+((finish-hV)*.32+(finish-hU)*.18)*rf,.88,1.14);
            }
          }
          // Subtle ridge-to-eave gradient (slightly darker damp eave, brighter sunlit ridge)
          float ridgeGrad=mix(.87,1.08,smoothstep(0.0,3.2,max(0.0,-fUV.z)));
          diffuseColor.rgb*=(.90+tabVar*.16-rowShadow*.17-tabSeam*.09)*mix(1.,finish,.56)*roofRelief*ridgeGrad;
        }else{
          // Flat gravel / TPO membrane roofs with ballast variation, roll seams & inner parapet perimeter shadow
          vec2 roofST=fWorld.xz;
          float membraneRoll=fract(roofST.x*.34+roofST.y*.06);
          float seamFade=1.-smoothstep(.12,.42,fwidth(roofST.x*.34));
          float rollSeam=(1.-smoothstep(.012,.045,min(membraneRoll,1.-membraneRoll)))*seamFade;
          float ballast=hashTile(floor(roofST*1.8));
          float patchTone=hashTile(floor(roofST*.16)+fStyle.w);
          float finish=1.;
          float roofRelief=1.;
          if(materialTier>.5){
            vec2 ruv=roofST/5.5;
            finish=surfaceDetail(concreteTile,ruv);
            float rf=1.-smoothstep(.16,.56,length(fwidth(ruv)));
            if(rf>.01){
              float hU=surfaceDetail(concreteTile,ruv+vec2(.012,0.));
              float hV=surfaceDetail(concreteTile,ruv+vec2(0.,.012));
              roofRelief=clamp(1.+((finish-hV)*.26+(finish-hU)*.16)*rf,.90,1.10);
            }
          }
          float perimeterAO=mix(.84,1.,smoothstep(0.,.65,abs(fUV.z)+.12));
          diffuseColor.rgb*=(.86+patchTone*.10+ballast*.06-rollSeam*.07)*mix(1.,finish,.55)*roofRelief*perimeterAO;
        }
      }`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=roomEmission*glow*(1.02+evening*.26);`);
  };
  return material;
}

export function landmarkMaterial(evening=null,options=null){
  const eveningUniform=evening||{value:.5};
  const clockUniform=evening?.clock||{value:new T.Vector3(21,0,eveningUniform.value)};
  const perPane=!!options?.perPane;
  const material=new T.MeshLambertMaterial({vertexColors:true});
  material.userData.evening=eveningUniform;
  material.customProgramCacheKey=()=>perPane?'landmarkMaterial_perPane':'landmarkMaterial_std';
  material.onBeforeCompile=shader=>{
    shader.uniforms.landmarkEvening=eveningUniform;
    shader.uniforms.landmarkClock=clockUniform;
    const varyings=perPane
      ?'varying vec3 masonryPosition, masonryNormal, masonryWorld, masonryWorldNormal; varying float vRoomSeed;'
      :'varying vec3 masonryPosition, masonryNormal, masonryWorld, masonryWorldNormal;';
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>',`#include <common>\n${perPane?'attribute float roomSeed;\n':''}${varyings}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        masonryPosition=position; masonryNormal=normal;
        masonryWorld=(modelMatrix*vec4(position,1.0)).xyz;
        masonryWorldNormal=normalize(mat3(modelMatrix)*normal);
        ${perPane?'vRoomSeed=roomSeed;':''}
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform float landmarkEvening;
        uniform vec3 landmarkClock;
        ${varyings}
        float lmHash(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      `)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 baseCol=diffuseColor.rgb;
        vec3 color=baseCol;
        vec3 wn=normalize(masonryWorldNormal);
        float duskGlow=smoothstep(.18,.72,landmarkEvening);
        float vertical=step(abs(masonryNormal.y),.35);
        float warmGlass=vertical*step(.22,color.g)*smoothstep(.14,.21,color.g-color.b)*smoothstep(.11,.19,color.r-color.g)*(1.0-smoothstep(2.1,2.5,color.r/max(color.g,.01)));
        float neonGlow=vertical*(step(.25,color.b)*step(.18,color.r)*step(color.g*1.6,color.b)+step(.42,color.g)*step(color.r*1.45,color.g));
        float coolGlass=vertical*step(.06,color.b)*step(color.r*1.16,color.b)*step(color.r*1.08,color.g)*(1.0-neonGlow);
        float dynLit=0.0;
        vec3 dynGlowCol=vec3(.96,.72,.38);
        ${perPane?`
        float isPaneGlass=step(.02,abs(vRoomSeed))*vertical;
        if(isPaneGlass>.5){
          warmGlass=0.0; coolGlass=0.0;
          float isGroundPane=step(vRoomSeed,0.0);
          float s=abs(vRoomSeed);
          float rOcc=fract(s*17.31+.13);
          float rOn=fract(s*31.73+.29);
          float rSleep=fract(s*47.19+.41);
          float rLive=fract(s*61.37+.67);
          float rTone=fract(s*23.53+.19);
          float eveRate=mix(.54,.80,isGroundPane);
          float lateKeep=mix(.24,.56,isGroundPane);
          float onStart=mix(mix(.22,.84,rOn),mix(.18,.44,rOn),isGroundPane);
          float duskSwitch=smoothstep(onStart,onStart+.045,landmarkEvening);
          float isHome=step(1.-eveRate,rOcc);
          float after22=mod(landmarkClock.x-22.+24.,24.);
          float inNightWin=step(after22,8.2)*smoothstep(0.,.35,after22);
          float stayUp=step(1.-lateKeep,rOcc);
          float bedTime=mix(.9,4.8,rSleep);
          float asleep=inNightWin*(1.-stayUp)*smoothstep(bedTime,bedTime+.22,after22);
          float earlyRiser=step(.86,rSleep)*smoothstep(7.1+rOn*.75,7.28+rOn*.75,after22)*step(after22,8.8);
          float awake=clamp(isHome*(1.-asleep)+earlyRiser,0.,1.);
          float liveMask=step(.88,rLive)*(1.-isGroundPane)*smoothstep(.46,.72,landmarkEvening);
          if(liveMask>.5){
            float period=mix(95.,210.,fract(rLive*19.3));
            float phase=fract(landmarkClock.y/period+rOn*.97+rSleep*.53);
            float duty=mix(.36,.64,awake);
            float liveOn=smoothstep(0.,.008,phase)*(1.-smoothstep(duty,duty+.008,phase));
            awake=mix(awake,liveOn,1.-inNightWin*.55);
          }
          dynLit=duskSwitch*awake;
          vec3 warmCol=rTone<.32?vec3(.94,.58,.25):rTone<.68?vec3(1.0,.76,.44):vec3(.86,.48,.21);
          float isCoolStudy=step(.82,rTone)*step(rTone,.92)*(1.-isGroundPane);
          float isTv=step(.92,rTone)*(1.-isGroundPane);
          float tvFlick=.86+.14*sin(landmarkClock.y*3.7+rOn*40.)*sin(landmarkClock.y*1.43+rSleep*27.);
          dynGlowCol=mix(warmCol,vec3(.76,.85,.95),isCoolStudy);
          dynGlowCol=mix(dynGlowCol,vec3(.48,.68,.95)*tvFlick,isTv)*mix(.78,1.14,fract(s*11.7));
          vec3 vDir=normalize(cameraPosition-masonryWorld);
          float fr=pow(1.0-max(dot(vDir,wn),0.0),3.0);
          vec3 reflDir=reflect(-vDir,wn);
          float skyGrad=smoothstep(-.22,.66,reflDir.y);
          float diagSheen=smoothstep(.34,.92,sin((masonryWorld.x+masonryWorld.z)*.62+masonryWorld.y*.94)*.5+.5)*.15;
          float depthBand=.82+.18*sin(masonryWorld.y*2.9+s*18.);
          vec3 skyCol=mix(vec3(.22,.29,.36),vec3(.50,.61,.73),skyGrad)*mix(1.0,.36,duskGlow);
          vec3 dayGlass=mix(vec3(.042,.056,.070)*depthBand,skyCol,clamp(.18+fr*.64+diagSheen,0.0,.86));
          diffuseColor.rgb=mix(dayGlass,dynGlowCol*.82,dynLit*.86);
        }
        `:''}
        float warm=step(.022,color.r-color.b)*smoothstep(.07,.19,color.r)*(1.0-warmGlass)*(1.0-neonGlow)${perPane?'*(1.0-isPaneGlass)':''};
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
          float along=dot(masonryWorld.xz,vec2(wn.z,-wn.x));
          vec2 bayCell=floor(vec2(along/4.4,masonryWorld.y/3.8));
          float bOn=lmHash(bayCell+vec2(1.7,3.1));
          float bSleep=lmHash(bayCell*1.73+vec2(5.3,2.9));
          float onStart=.19+bOn*.42;
          float bayOn=smoothstep(onStart,onStart+.05,landmarkEvening);
          float after22=mod(landmarkClock.x-22.+24.,24.);
          float inNightWin=step(after22,8.0)*smoothstep(0.,.4,after22);
          float lateDim=1.-inNightWin*step(.74,bSleep)*smoothstep(1.5+bOn*2.5,2.0+bOn*2.5,after22)*.68;
          dynLit=bayOn*lateDim*warmGlass;
          dynGlowCol=mix(baseCol,vec3(1.0,.72,.34),.38)*(.84+.16*sin(masonryWorld.x*.9+masonryWorld.z*.7)*cos(masonryWorld.y*1.2));
          vec3 vDir=normalize(cameraPosition-masonryWorld);
          float fr=pow(1.0-max(dot(vDir,wn),0.0),3.0);
          vec3 reflDir=reflect(-vDir,wn);
          float skyGrad=smoothstep(-.22,.65,reflDir.y);
          float diagSheen=smoothstep(.34,.92,sin((masonryWorld.x+masonryWorld.z)*.66+masonryWorld.y*.98)*.5+.5)*.15;
          float depthBand=.82+.18*sin(masonryWorld.y*3.0+masonryWorld.x*.4);
          vec3 skyCol=mix(vec3(.24,.31,.38),vec3(.50,.61,.72),skyGrad)*mix(1.0,.38,duskGlow);
          vec3 dayGlass=mix(vec3(.046,.060,.074)*depthBand,skyCol,clamp(.18+fr*.62+diagSheen,0.0,.86))+baseCol*.05;
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(dayGlass,baseCol*.90,dynLit*.84),warmGlass);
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
        if(warmGlass<.5&&coolGlass<.5&&neonGlow<.5${perPane?'&&isPaneGlass<.5':''}){
          float dampBase=step(masonryPosition.y,100.)*(1.-smoothstep(-.15,1.10,masonryPosition.y))*vertical;
          diffuseColor.rgb*=mix(1.,.88,dampBase)*mix(.91,1.04,wn.y*.5+.5);
        }
      `)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if(dynLit>.01){
          totalEmissiveRadiance+=dynGlowCol*dynLit*(1.02+landmarkEvening*.32);
        }
        if(neonGlow>.01){
          totalEmissiveRadiance+=baseCol*neonGlow*(.32+duskGlow*1.55);
        }
      `);
  };
  return material;
}
