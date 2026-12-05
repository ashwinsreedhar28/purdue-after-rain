// Real-world West Lafayette / Purdue operating hours for storefronts, patios & Campus Map cards.
// Hours use continuous 24h floats; closing times > 24 wrap past midnight (e.g. 27 = 3:00 AM).

const EXACT_HOURS = {
  // Cafes, coffee & bakeries
  'Vienna Coffee House & Bakery': [7, 23],
  'Vienna Espresso Bar & Bakery': [7, 23],
  'Greyhouse Coffee': [7, 21],
  'Starbucks': [6.5, 21],
  'Panera Bread': [6.5, 21],
  'Einstein Bros. Bagels': [7, 16],
  'Au Bon Pain': [7.5, 19],
  'Java House': [7, 18],
  'Star City Coffee': [7, 18],
  'Leaps Coffee Shop': [7, 18],
  'Latea': [12, 23],
  'Tsaocaa': [12, 23],
  'KTV Bubble Tea': [12, 23],
  'Mango Mango Dessert': [12, 23],

  // Bars & late-night Chauncey / Levee classics
  'Harry’s Chocolate Shop': [11, 27],
  "Harry's Chocolate Shop": [11, 27],
  "Brother's": [15, 27],
  'Brothers Bar & Grill': [15, 27],
  'Where Else': [17.25, 26.5],
  'Where Else?': [17.25, 26.5],
  'Neon Cactus': [20, 27],
  'The Tap': [11, 26],
  'The Pint': [15, 26],
  "O'Bryan's Nine Irish Brothers": [11, 24],
  'Boiler Up Bar': [16, 23],
  'Village Bottle Shoppe': [10, 23],
  'Insomnia Cookies': [10, 27],
  'Mad Mushroom Pizza': [10, 26],
  "Domino's": [10.5, 26],
  'HotBox Pizza': [11, 24],
  "Jimmy John's": [10.5, 24],
  'Dusk Till Dawn Fried Chicken & Seafood': [11, 26],
  'Shen Ye @ Harrison Grill': [19, 26],

  // 24-hour markets, diners & grocery
  'ampm': [0, 24],
  'AM:PM': [0, 24],
  'AM:PM General Store': [0, 24],
  'Circle K': [0, 24],
  "McDonald's": [6, 24],
  "McDonald's · State Street": [6, 24],
  "McDonald's · Stadium Avenue": [6, 24],
  "Wendy's": [6.5, 25],
  'Triple XXX Family Restaurant': [7, 22],
  'Target': [8, 22],
  'CVS Pharmacy': [8, 21],
  'Boilermaker Market': [7.5, 22],

  // Chauncey, State St & Levee dining (Fri/Sat West Lafayette late-evening hours)
  'Noodles & Company': [10.25, 23],
  "Raising Cane's": [10, 24],
  'Chipotle': [10.75, 23],
  'Panda Express': [10.5, 23],
  'Potbelly': [10.5, 21.5],
  'Qdoba': [10.5, 23],
  'Subway': [9, 23],
  'Bibibop': [10.5, 22],
  'Pizza Uncommon': [11, 23],
  'YGF Malatang': [11, 23],
  'Fiesta Mexican Grill': [10.5, 23],
  'Red Wok': [11, 22],
  'Poke Hibachi': [11, 22],
  'Strings': [11.5, 23],
  'Maru Sushi': [11.5, 22],
  'Sakanaya Purdue': [11.5, 22],
  'DAKSHIN': [11.5, 22],
  'Taste of India': [11, 22],
  'Hyderabad House': [11.5, 22.5],
  'Happy China': [11, 23],
  'Bao Dumpling': [11, 22.5],
  'Rolling Bowl': [11, 22],
  'Yori': [11.5, 22],
  'Noodles & I': [11, 22],
  'O-ishi': [11.5, 22],
  'Peppercorns Kitchen': [11, 22],
  'Chick Master | Chi Hotpot': [11.5, 23],
  'La Hacienda': [11, 23],
  'Dos Amigos Mexican Restaurant': [11, 23],
  'Taco Express': [10.5, 24],
  'BRU Burger Bar': [11, 22],
  'Buffalo Wild Wings': [11, 24],
  'RedSeven Kitchen + Cocktail': [11, 22],
  "Walk On's Sports Bistreaux": [11, 23],
  "Bruno's Pizza": [16, 22],
  'Chick-fil-A': [10, 22],
  "Jersey Mike's": [10, 21],
  'Garbanzo Mediterranean Fresh': [10.5, 21],
  'Everbowl': [9, 20],
  'Silver Dipper': [12, 22],
  'Dairy Queen': [11, 22],
  'Red Mango': [11, 21.5],
  'Scoops + Sweets': [11, 21],
  'Town & Gown': [7, 15],
  "AJ's": [11, 21],
  '811 Modern Bistro': [7, 22],
  'Sushi Boss': [10.5, 21],
  'Ohana Eats': [11, 21],
  'Pizza and Parm': [11, 21],
  'BBQ District': [11, 21],
  'Latin Inspired': [11, 21],
  'Sol Torro': [11, 21],
  'Main Street Poke': [11, 21],
  'Fresh Fare': [10.5, 21],
  "Famous Frank's @ Cary Knight Spot": [11, 22],
  'Taste': [11, 21.5],
  'Wabash Landing 9': [11, 23.5],

  // Retail, bookstores, banks & salons (real evening close times)
  'Von’s Shops': [9, 18.5],
  "Von's Shops": [9, 18.5],
  "Von's Comics": [9, 18.5],
  "Von's Gifts": [9, 18.5],
  "Von's Beads": [9, 18.5],
  "Von's Books": [9, 18.5],
  'Discount Den': [9, 19],
  'University Book Store': [9, 18],
  'Stadium University Book Store': [9, 18],
  'Purdue Team Store': [9, 18],
  'Underground Printing': [10, 18],
  'Amused Clothing': [11, 19],
  "Henni's Hair Shop": [9, 19],
  'Renu Hair Studio': [9, 19],
  'Eclectic Massage Studio': [9, 19],
  'Chase': [9, 17],
};

const TYPE_FALLBACK = {
  cafe: [7, 19],
  bar: [15, 26],
  fast_food: [10, 22],
  restaurant: [11, 22],
  ice_cream: [12, 22],
  confectionery: [11, 21],
  convenience: [7, 23],
  supermarket: [8, 22],
  beauty: [9, 19],
  hairdresser: [9, 19],
  books: [9, 18.5],
  clothes: [10, 19],
};

export function formatClockHour(raw) {
  const wrapped = ((raw % 24) + 24) % 24;
  const hh = Math.floor(wrapped);
  const mm = Math.round((wrapped - hh) * 60);
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  const suffix = hh < 12 ? 'AM' : 'PM';
  return mm > 0 ? `${h12}:${String(mm).padStart(2, '0')} ${suffix}` : `${h12} ${suffix}`;
}

export function storeHoursFor(shopOrName) {
  const isObj = shopOrName && typeof shopOrName === 'object';
  const rawName = isObj ? (shopOrName.name || '') : String(shopOrName || '');
  const name = rawName.replaceAll('’', "'").trim();
  const type = isObj ? shopOrName.type : null;

  let pair = null;
  if (name === 'Greyhouse Coffee' && isObj && typeof shopOrName.x === 'number' && shopOrName.x < 0) {
    pair = [7, 19]; // Campus location on Mitch Daniels Blvd
  } else {
    pair = EXACT_HOURS[name];
  }
  if (!pair && type && TYPE_FALLBACK[type]) pair = TYPE_FALLBACK[type];
  if (!pair) {
    if (/coffee|bakery|bagel|cafe|tea|espresso/i.test(name)) pair = [7, 19];
    else if (/bar|pub|tap|pint|tavern|cactus|brothers|harry/i.test(name)) pair = [15, 26];
    else if (/pizza|cookie|wing/i.test(name)) pair = [11, 25];
    else if (/salon|hair|massage|book|clothing|bank|credit union|market|store/i.test(name)) pair = [9, 18.5];
    else pair = [10, 22];
  }

  const [open, close] = pair;
  const is24h = open === 0 && close >= 24;
  const label = is24h ? 'OPEN 24 HRS' : `${formatClockHour(open)} – ${formatClockHour(close)}`;
  return { open, close, is24h, label };
}

export function isStoreOpen(shopOrName, hour) {
  const info = (shopOrName && typeof shopOrName === 'object' && typeof shopOrName.open === 'number')
    ? shopOrName
    : storeHoursFor(shopOrName);
  if (info.is24h) return true;
  const h = ((Number.isFinite(hour) ? hour : 13) % 24 + 24) % 24;
  if (info.close <= 24) return h >= info.open && h < info.close;
  // Wraps past midnight (e.g. 11..27 means 11:00–24:00 OR 0:00–3:00)
  return h >= info.open || h < (info.close - 24);
}

export function storeHoursStatus(shopOrName, hour) {
  const info = storeHoursFor(shopOrName);
  if (info.is24h) return 'Open 24 hrs';
  const openNow = isStoreOpen(info, hour);
  return openNow
    ? `Open now (${info.label})`
    : `Closed · Opens ${formatClockHour(info.open)}`;
}
