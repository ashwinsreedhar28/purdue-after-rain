import { distanceLabel, groundDistance } from './navigation.js';
import { isTouchDevice } from './mobile-profile.js';
import { storeHoursStatus } from './store-hours.js';
import { airportMapData } from './landmarks/airport.js';
import { airportMapFootprints } from './landmarks/airport-buildings.js';
import { createMapPins } from './map-pins.js';

const shopTypes = new Set(['bar', 'pub', 'cafe', 'restaurant', 'fast_food', 'department_store', 'bakery', 'pastry', 'supermarket', 'clothes', 'hairdresser', 'convenience', 'books', 'beauty', 'ice_cream', 'nightclub', 'beverages', 'copyshop', 'gift', 'mobile_phone', 'dentist', 'bank', 'jewelry', 'massage', 'tea', 'deli', 'shoes', 'cinema', 'pharmacy', 'fuel']);
const diningTypes = new Set(['restaurant', 'fast_food', 'cafe', 'bar', 'pub', 'ice_cream', 'deli', 'biergarten', 'food_court']);
const storeLandmarks = new Set(['Harry’s Chocolate Shop', 'Von’s Shops', 'Target', 'Neon Cactus']);
const housing = new Set(['VERVE West Lafayette', 'Campus Edge on Pierce', 'RISE on Chauncey']);
const localRoads = new Set(['footway', 'path', 'steps', 'cycleway']);
const arterialRoads = new Set(['primary', 'secondary', 'trunk', 'tertiary', 'primary_link', 'secondary_link', 'trunk_link']);

export function corridorShops(world, landmarks) {
  const corridor = world.roads.filter(([, name]) => ['West State Street', 'State Street', 'Mitch Daniels Boulevard', 'Brown Street', 'Tapawingo Drive', 'Northwestern Avenue', 'West Stadium Avenue', 'East Stadium Avenue'].includes(name))
    .flatMap(([, , , points]) => points.slice(1).map((p, i) => [points[i], p]));
  const distance = (p, [[ax, az], [bx, bz]]) => {
    const dx = bx - ax, dz = bz - az;
    const q = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(p.x - ax - q * dx, p.z - az - q * dz);
  };
  const normalize = name => name.toLowerCase().replaceAll("'", '’');
  const seen = new Map(landmarks.map(p => [normalize(p.name), [p]]));
  const shops = world.places.filter(p => {
    const name = normalize(p.name);
    if (!diningTypes.has(p.type) && (!(p.shop || shopTypes.has(p.type)) || p.x > 1370 ||
      !corridor.some(segment => distance(p, segment) < 115))) return false;
    const matches = seen.get(name) || [];
    if (matches.some(item => Math.hypot(item.x - p.x, item.z - p.z) < 22)) return false;
    matches.push(p); seen.set(name, matches); return true;
  });
  for (const p of shops) {
    if (p.name === 'Starbucks') {
      if (p.x > 800) p.branch = 'Wabash Landing';
      else if (p.z > 340) p.branch = 'Memorial Union';
      else p.branch = 'Campus';
    }
  }
  return shops.sort((a, b) => a.x - b.x);
}

function roundedRect(context, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + w, y, x + w, y + h, radius);
  context.arcTo(x + w, y + h, x, y + h, radius);
  context.arcTo(x, y + h, x, y, radius);
  context.arcTo(x, y, x + w, y, radius);
  context.closePath();
}

export function campusMap(world, landmarks, shops, guide, actions) {
  const $ = s => document.querySelector(s);
  const mapScale = isTouchDevice ? 0.5 : 1;
  const baseW = Math.round(1600 * mapScale), baseH = Math.round(1280 * mapScale);
  const [l, t, r, b] = world.bounds;
  // Expanded 5:4 isotropic bounds covering all of West Lafayette campus + Purdue University Airport (KLAF)
  const ml = -3360, mt = -1320, mr = 1600, mb = 2648;
  const sx = baseW / (mr - ml), sz = baseH / (mb - mt);
  const px = x => (x - ml) * sx, py = z => (z - mt) * sz;

  let base = null;
  function ensureBase() {
    if (base) return base;
    base = document.createElement('canvas'); base.width = baseW; base.height = baseH;
    const ctx = base.getContext('2d');
    function trace(points, ox = 0, oy = 0) {
      ctx.beginPath();
      for (let i = 0; i < points.length; i++) {
        const x = px(points[i][0]) + ox, y = py(points[i][1]) + oy;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
    }

    // Stylized cartographic base map (rendered lazily on first map/minimap use)
    ctx.fillStyle = '#1c2625'; ctx.fillRect(0, 0, base.width, base.height);
    // KLAF Purdue University Airport airfield turf plateau (SW of campus)
    {
      const [ax0, az0, ax1, az1] = airportMapData.bounds;
      ctx.fillStyle = '#24382f';
      ctx.fillRect(px(ax0), py(az0), (ax1 - ax0) * sx, (az1 - az0) * sz);
    }
    for (const [type, ring] of world.areas) {
      trace(ring);
      if (type === 'water') {
        ctx.fillStyle = '#274962'; ctx.fill();
        ctx.strokeStyle = '#3f6e8d'; ctx.lineWidth = 1.4 * mapScale; ctx.stroke();
      } else if (type === 'parking') {
        ctx.fillStyle = '#2f373a'; ctx.fill();
      } else {
        ctx.fillStyle = '#263a31'; ctx.fill();
      }
    }
    // KLAF parking lot, concrete aprons, access roads, taxiways & runways 10/28 and 05/23
    trace(airportMapData.parkingLot);
    ctx.closePath();
    ctx.fillStyle = '#2f373a'; ctx.fill();
    for (const apron of airportMapData.aprons) {
      trace(apron);
      ctx.closePath();
      ctx.fillStyle = '#4e585a'; ctx.fill();
      ctx.strokeStyle = 'rgba(182, 194, 192, 0.25)'; ctx.lineWidth = 0.8 * mapScale; ctx.stroke();
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const road of airportMapData.roads) {
      trace(road);
      const rw = Math.max(1.6 * mapScale, 11 * sx);
      ctx.strokeStyle = '#141b1d'; ctx.lineWidth = rw + 1.4 * mapScale; ctx.stroke();
      ctx.strokeStyle = '#7c8788'; ctx.lineWidth = rw; ctx.stroke();
    }
    for (const twy of airportMapData.taxiways) {
      trace(twy.pts);
      const tw = Math.max(1.5 * mapScale, twy.width * sx);
      ctx.strokeStyle = '#141a1d'; ctx.lineWidth = tw + 1.1 * mapScale; ctx.stroke();
      ctx.strokeStyle = '#434d52'; ctx.lineWidth = tw; ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 193, 92, 0.55)'; ctx.lineWidth = Math.max(0.55 * mapScale, 0.8 * sx); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    for (const rwy of airportMapData.runways) {
      const rw = Math.max(4.5 * mapScale, rwy.width * sx);
      ctx.beginPath(); ctx.moveTo(px(rwy.a[0]), py(rwy.a[1])); ctx.lineTo(px(rwy.b[0]), py(rwy.b[1]));
      ctx.strokeStyle = '#566166'; ctx.lineWidth = rw + 2.2 * mapScale; ctx.stroke();
      ctx.strokeStyle = '#283036'; ctx.lineWidth = rw; ctx.stroke();
      ctx.save();
      ctx.setLineDash([6 * mapScale, 6 * mapScale]);
      ctx.strokeStyle = 'rgba(244, 240, 226, 0.82)'; ctx.lineWidth = Math.max(0.9 * mapScale, 1.3 * sx); ctx.stroke();
      ctx.restore();
    }
    ctx.lineCap = 'round';

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Walkways first, then local streets, then major arterials on top
    for (const [type, , width, line] of world.roads) {
      if (!localRoads.has(type)) continue;
      trace(line);
      ctx.strokeStyle = '#53645d';
      ctx.lineWidth = Math.max(.72 * mapScale, width * sx);
      ctx.stroke();
    }
    for (const [type, , width, line] of world.roads) {
      if (localRoads.has(type) || arterialRoads.has(type)) continue;
      const w = Math.max(1.3 * mapScale, width * sx);
      trace(line);
      ctx.strokeStyle = '#141b1d'; ctx.lineWidth = w + 1.4 * mapScale; ctx.stroke();
      ctx.strokeStyle = '#6f797a'; ctx.lineWidth = w; ctx.stroke();
    }
    for (const [type, , width, line] of world.roads) {
      if (!arterialRoads.has(type)) continue;
      const w = Math.max(2.1 * mapScale, width * sx * 1.06);
      trace(line);
      ctx.strokeStyle = '#12181a'; ctx.lineWidth = w + 2.0 * mapScale; ctx.stroke();
      ctx.strokeStyle = '#8f9a9b'; ctx.lineWidth = w; ctx.stroke();
      if (w >= 3.2 * mapScale) {
        ctx.save();
        ctx.setLineDash([5 * mapScale, 6 * mapScale]);
        ctx.strokeStyle = 'rgba(222, 206, 174, 0.34)';
        ctx.lineWidth = .75 * mapScale;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Building drop shadows for crisp stylized depth (campus + KLAF airport)
    ctx.fillStyle = 'rgba(9, 14, 15, 0.50)';
    for (const building of world.buildings) {
      trace(building.ring, 2.4 * mapScale, 3.0 * mapScale);
      ctx.fill();
    }
    for (const ring of airportMapFootprints) {
      trace(ring, 2.0 * mapScale, 2.6 * mapScale);
      ctx.closePath();
      ctx.fill();
    }
    // Warm limestone/brick building footprints with subtle edge highlight
    ctx.fillStyle = '#a89f91';
    ctx.strokeStyle = 'rgba(225, 214, 194, 0.35)';
    ctx.lineWidth = .85 * mapScale;
    for (const building of world.buildings) {
      trace(building.ring);
      ctx.fill();
      ctx.stroke();
    }
    for (const ring of airportMapFootprints) {
      trace(ring);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    return base;
  }

  const full = $('#fullmap'), mini = $('#minimap'), c = full.getContext('2d'), mc = mini.getContext('2d');
  const list = $('#destinations'), search = $('#map-search'), selection = $('#map-selection');
  const walk = $('#map-walk'), visit = $('#map-visit'), summary = $('#map-summary'), sign = $('#map-sign'), locatePete = $('#map-pete');
  const pinModeBtn = $('#map-pin-mode'), removePinBtn = $('#map-pin-remove');
  const places = [...landmarks, ...shops];
  const normalizeBuilding = name => name.toLowerCase().replace(/\s*\([^()]*\)$/, '');
  const buildings = world.buildings.filter(b => b.name && !places.some(p =>
    Math.hypot(p.x - b.x, p.z - b.z) < 145 && [p.name, p.osmName].some(name =>
      name && normalizeBuilding(name) === normalizeBuilding(b.name)
    )
  )).sort((a, b) => {
    const area = ({ box: [w, n, e, s] }) => (e - w) * (s - n);
    return area(b) - area(a);
  }).map(({ name, x, z }) => ({ name, x, z }));
  const keyBuildings = [...landmarks, ...buildings];
  let labelBoxes = [];

  let threat = null, train = null, trainHit = null, xtraHit = null, drum = null, drumHit = null, airportHit = null, selected = null, player = { x: 0, z: 0 }, route = [], zoom = 1, panX = 0, panY = 0, drag = null, pinMode = false;
  const airportPlace = landmarks.find(p => p.name === 'Purdue University Airport (KLAF)') || null;
  const customPins = createMapPins({ worldBounds: world.bounds, airportBounds: airportMapData.bounds, landmarks, shops, buildings });
  const fx = full.width / baseW, fy = full.height / baseH;
  const X = x => px(x) * fx * zoom + panX, Y = z => py(z) * fy * zoom + panY;
  const worldFromCanvas = (cx, cy) => [ml + (cx - panX) / (fx * zoom * sx), mt + (cy - panY) / (fy * zoom * sz)];
  const destinationPoint = p => route.at(-1) || p.approach || p.arrival || [p.x, p.z];
  const normalize = name => name.toLowerCase().replace(/[:’']/g, '');
  const labelFor = place => place.branch ? place.name + ' · ' + place.branch : place.name;
  const buttons = [];
  const pinButtons = [];
  const pinsTitle = document.createElement('small'); pinsTitle.textContent = 'MY PINS'; pinsTitle.hidden = true; list.append(pinsTitle);
  const pinsAnchor = document.createElement('div'); pinsAnchor.style.display = 'contents'; list.append(pinsAnchor);
  function setPinMode(next) {
    pinMode = Boolean(next);
    pinModeBtn?.setAttribute('aria-pressed', String(pinMode));
    full.classList.toggle('pin-mode', pinMode);
  }
  function syncPinButtons() {
    pinsAnchor.innerHTML = '';
    pinButtons.length = 0;
    const query = normalize(search.value.trim());
    const allPins = customPins.list();
    let visibleCount = 0;
    for (const pin of allPins) {
      const button = document.createElement('button');
      button.textContent = '📍 ' + pin.name;
      button.setAttribute('aria-pressed', String(selected?.id === pin.id));
      button.addEventListener('click', () => select(pin));
      const hidden = Boolean(query && !normalize(pin.name).includes(query));
      button.hidden = hidden;
      if (!hidden) visibleCount++;
      pinButtons.push({ place: pin, button });
      pinsAnchor.append(button);
    }
    pinsTitle.hidden = visibleCount === 0;
  }
  syncPinButtons();
  function add(place, building = false) {
    const button = document.createElement('button');
    button.textContent = labelFor(place); button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => select(place));
    button.hidden = building;
    buttons.push({ place, button, building }); list.append(button);
  }
  landmarks.filter(p => !storeLandmarks.has(p.name) && !housing.has(p.name)).forEach(p => add(p));
  const housingTitle = document.createElement('small'); housingTitle.textContent = 'NEARBY HOUSING'; list.append(housingTitle);
  landmarks.filter(p => housing.has(p.name)).forEach(p => add(p));
  const title = document.createElement('small'); title.textContent = 'STORES, DINING & NIGHTLIFE'; list.append(title);
  [...landmarks.filter(p => storeLandmarks.has(p.name)), ...shops].forEach(p => add(p));
  const buildingsTitle = document.createElement('small'); buildingsTitle.textContent = 'BUILDINGS'; buildingsTitle.hidden = true; list.append(buildingsTitle);
  buildings.forEach(place => add(place, true));
  search.addEventListener('input', () => {
    const query = normalize(search.value.trim());
    let visiblePins = 0;
    for (const { place, button } of pinButtons) {
      const hidden = Boolean(query && !normalize(place.name).includes(query));
      button.hidden = hidden;
      if (!hidden) visiblePins++;
    }
    pinsTitle.hidden = visiblePins === 0;
    for (const { button, building } of buttons) button.hidden = building && !query || !normalize(button.textContent).includes(query);
    buildingsTitle.hidden = !query || !buildings.some(p => normalize(p.name).includes(query));
    housingTitle.hidden = !landmarks.some(p => housing.has(p.name) && normalize(p.name).includes(query));
    title.hidden = ![...landmarks.filter(p => storeLandmarks.has(p.name)), ...shops].some(p => normalize(labelFor(p)).includes(query));
  });

  function dot(context, x, y, radius, color) {
    context.beginPath(); context.arc(x, y, radius, 0, 2 * Math.PI); context.fillStyle = color; context.fill();
  }
  function trainMarker(context, x, y, size, heading = NaN, unrotate = 0) {
    context.save();
    context.translate(x, y);
    // Warm Old Gold radar halo
    context.beginPath();
    context.arc(0, 0, size * 1.48, 0, 2 * Math.PI);
    context.fillStyle = 'rgba(232, 193, 102, 0.28)';
    context.fill();
    // Subtle heading arrow pointer on rim (in world map coords before unrotating icon)
    if (Number.isFinite(heading)) {
      const ang = Math.PI / 2 - heading;
      context.save();
      context.rotate(ang);
      context.beginPath();
      context.moveTo(size * 1.46, 0);
      context.lineTo(size * 0.96, -size * 0.36);
      context.lineTo(size * 0.96, size * 0.36);
      context.closePath();
      context.fillStyle = '#f6d680';
      context.fill();
      context.strokeStyle = '#171410';
      context.lineWidth = Math.max(1, size * 0.11);
      context.stroke();
      context.restore();
    }
    // Keep locomotive silhouette upright even on rotated minimap
    if (unrotate) context.rotate(unrotate);
    // Black & Old Gold circular medallion
    context.beginPath();
    context.arc(0, 0, size, 0, 2 * Math.PI);
    context.fillStyle = '#171410';
    context.fill();
    context.lineWidth = Math.max(1.6, size * 0.17);
    context.strokeStyle = '#e8c166';
    context.stroke();
    // Stylized Purdue Boilermaker Special steam locomotive silhouette
    const u = size / 10;
    context.fillStyle = '#f5d47e';
    // Rear cab + overhanging roof
    context.fillRect(-5.4 * u, -4.0 * u, 4.0 * u, 6.0 * u);
    context.fillRect(-6.0 * u, -4.7 * u, 5.1 * u, 1.0 * u);
    // Boiler barrel
    context.fillRect(-1.6 * u, -2.0 * u, 5.9 * u, 4.0 * u);
    // Brass steam dome
    context.beginPath();
    context.arc(0.5 * u, -2.1 * u, 1.2 * u, Math.PI, 0);
    context.fill();
    // Flared Victorian smokestack
    context.beginPath();
    context.moveTo(2.7 * u, -2.0 * u);
    context.lineTo(2.2 * u, -5.2 * u);
    context.lineTo(4.4 * u, -5.2 * u);
    context.lineTo(3.9 * u, -2.0 * u);
    context.closePath();
    context.fill();
    // Cowcatcher prow
    context.beginPath();
    context.moveTo(4.3 * u, 0.2 * u);
    context.lineTo(6.3 * u, 2.4 * u);
    context.lineTo(4.3 * u, 2.4 * u);
    context.closePath();
    context.fill();
    // Cab window cutout
    context.fillStyle = '#171410';
    context.fillRect(-4.5 * u, -3.0 * u, 2.1 * u, 2.0 * u);
    // Bright headlight pip + 3 wheels
    context.fillStyle = '#fff8e2';
    context.beginPath(); context.arc(4.5 * u, -1.1 * u, 0.65 * u, 0, 2 * Math.PI); context.fill();
    for (const wx of [-3.6, -0.1, 3.0]) {
      context.beginPath();
      context.arc(wx * u, 3.2 * u, 1.35 * u, 0, 2 * Math.PI);
      context.fillStyle = '#f5d47e';
      context.fill();
      context.beginPath();
      context.arc(wx * u, 3.2 * u, 0.5 * u, 0, 2 * Math.PI);
      context.fillStyle = '#171410';
      context.fill();
    }
    context.restore();
  }
  function drumMarker(context, x, y, size, heading = NaN, unrotate = 0) {
    context.save();
    context.translate(x, y);
    // Warm cream-gold radar halo
    context.beginPath();
    context.arc(0, 0, size * 1.48, 0, 2 * Math.PI);
    context.fillStyle = 'rgba(244, 218, 146, 0.28)';
    context.fill();
    // Directional heading pointer on rim
    if (Number.isFinite(heading)) {
      const ang = Math.PI / 2 - heading;
      context.save();
      context.rotate(ang);
      context.beginPath();
      context.moveTo(size * 1.46, 0);
      context.lineTo(size * 0.96, -size * 0.36);
      context.lineTo(size * 0.96, size * 0.36);
      context.closePath();
      context.fillStyle = '#f8df9c';
      context.fill();
      context.strokeStyle = '#171410';
      context.lineWidth = Math.max(1, size * 0.11);
      context.stroke();
      context.restore();
    }
    // Keep drumhead upright even on rotated minimap
    if (unrotate) context.rotate(unrotate);
    // Black outer shell rim + Old Gold tension hoop + cream drumhead
    context.beginPath();
    context.arc(0, 0, size, 0, 2 * Math.PI);
    context.fillStyle = '#f5ecd4';
    context.fill();
    context.lineWidth = Math.max(1.8, size * 0.22);
    context.strokeStyle = '#171410';
    context.stroke();
    context.beginPath();
    context.arc(0, 0, size * 0.80, 0, 2 * Math.PI);
    context.lineWidth = Math.max(1.1, size * 0.12);
    context.strokeStyle = '#cfa751';
    context.stroke();
    // Tiny carriage wheels peeking at bottom
    const u = size / 10;
    context.fillStyle = '#171410';
    context.beginPath(); context.arc(-4.2 * u, 9.5 * u, 1.7 * u, 0, 2 * Math.PI); context.fill();
    context.beginPath(); context.arc(4.2 * u, 9.5 * u, 1.7 * u, 0, 2 * Math.PI); context.fill();
    // Bold Purdue Block "P" on the drumhead
    context.fillStyle = '#171410';
    context.font = `900 ${Math.round(size * 1.08)}px Georgia, serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('P', 0, size * 0.06);
    context.restore();
  }
  function threatMarker(context, x, y, size, pulse = .5) {
    // Pulsing Purdue Pete radar halo
    context.save();
    context.beginPath();
    context.arc(x, y, size * (1.28 + pulse * .65), 0, 2 * Math.PI);
    context.fillStyle = `rgba(237, 99, 90, ${(0.28 * (1 - pulse * .65)).toFixed(3)})`;
    context.fill();
    context.strokeStyle = `rgba(255, 138, 124, ${(0.72 * (1 - pulse * .55)).toFixed(3)})`;
    context.lineWidth = 1.6;
    context.stroke();
    context.beginPath();
    context.moveTo(x, y - size); context.lineTo(x + size, y); context.lineTo(x, y + size);
    context.lineTo(x - size, y); context.closePath();
    context.fillStyle = '#f05a52'; context.fill();
    context.lineWidth = 2; context.strokeStyle = '#2d1517'; context.stroke();
    dot(context, x, y, size * .24, '#fff4df');
    context.restore();
  }
  function routeLine(context, line, project, width) {
    if (line.length < 2) return;
    context.save();
    context.beginPath(); context.lineJoin = 'round'; context.lineCap = 'round';
    for (let i = 0; i < line.length; i++) {
      const p = project(line[i][0], line[i][1]);
      if (i) context.lineTo(p[0], p[1]); else context.moveTo(p[0], p[1]);
    }
    context.strokeStyle = 'rgba(15, 28, 24, 0.85)'; context.lineWidth = width + 4.2; context.stroke();
    context.strokeStyle = 'rgba(169, 234, 211, 0.34)'; context.lineWidth = width + 2.2; context.stroke();
    context.strokeStyle = '#9ef0d2'; context.lineWidth = width; context.stroke();
    context.setLineDash([width * 1.8, width * 2.1]);
    context.strokeStyle = '#effdf7'; context.lineWidth = Math.max(1.2, width * .42); context.stroke();
    context.restore();
  }
  function buildingLabels() {
    labelBoxes = [];
    const screenWidth = full.getBoundingClientRect().width || full.width;
    const fontSize = Math.min(41, Math.max(14, 11.5 * full.width / screenWidth));
    const limit = zoom < 1.35 ? landmarks.length : Infinity;
    c.font = '650 ' + fontSize + 'px system-ui';
    c.textBaseline = 'middle';
    for (const p of keyBuildings.slice(0, limit)) {
      if (p === airportPlace) continue;
      const x = X(p.x), y = Y(p.z);
      if (x < 6 || x > full.width - 6 || y < 7 || y > full.height - 7) continue;
      const name = p.name.replace(/\s*\([^()]*\)$/, '');
      const text = name.length > 38 ? name.slice(0, 35) + '…' : name;
      const width = c.measureText(text).width + 12, height = fontSize + 7;
      const offsets = [[8, -height - 2], [8, 5], [-width - 8, -height - 2], [-width - 8, 5], [8, -height - 17], [8, 20]];
      let box = null;
      for (const [dx, dy] of offsets) {
        const left = x + dx, top = y + dy;
        if (left < 3 || left + width > full.width - 3 || top < 3 || top + height > full.height - 4) continue;
        if (labelBoxes.some(o => left < o.x + o.width + 3 && left + width + 3 > o.x && top < o.y + o.height + 2 && top + height + 2 > o.y)) continue;
        box = { x: left, y: top, width, height, p }; break;
      }
      if (!box) continue;
      labelBoxes.push(box);
      const isSelected = p === selected;
      roundedRect(c, box.x, box.y, box.width, box.height, 4);
      c.fillStyle = isSelected ? 'rgba(18, 40, 36, 0.94)' : 'rgba(17, 24, 27, 0.88)';
      c.fill();
      c.strokeStyle = isSelected ? 'rgba(169, 234, 211, 0.72)' : 'rgba(212, 183, 130, 0.28)';
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = isSelected ? '#b4f4dd' : '#f8efd8';
      c.fillText(text, box.x + 6, box.y + height / 2);
    }
  }
  const onlineLegend=$('#map-online-players'), mapDialog=$('#map');
  let mapPlayers=[];
  function peerMarker(ctx,x,y,r){
    dot(ctx,x,y,r+1.5,'#221c37');
    dot(ctx,x,y,r,'#d7b8ff');
  }
  function renderFull(position = player) {
    player = position;
    const baseCanvas = ensureBase();
    c.fillStyle = '#1b2423'; c.fillRect(0, 0, full.width, full.height);
    c.drawImage(baseCanvas, panX, panY, full.width * zoom, full.height * zoom);
    c.save();
    c.strokeStyle = 'rgba(223, 185, 120, 0.42)';
    c.lineWidth = 1.6;
    c.setLineDash([7, 6]);
    const [ax0, az0, ax1, az1] = airportMapData.bounds;
    const poly = [
      [l + 6, t + 6], [r - 6, t + 6], [r - 6, b - 6], [ax1 - 6, b - 6],
      [ax1 - 6, az1 - 6], [ax0 + 6, az1 - 6], [ax0 + 6, az0 + 6], [l + 6, az0 + 6],
    ];
    c.beginPath();
    for (let i = 0; i < poly.length; i++) {
      const bx = X(poly[i][0]), by = Y(poly[i][1]);
      if (i) c.lineTo(bx, by); else c.moveTo(bx, by);
    }
    c.closePath();
    c.stroke();
    c.restore();
    routeLine(c, route, (x, z) => [X(x), Y(z)], 4.0);
    for (const p of shops) {
      const sxp = X(p.x), syp = Y(p.z);
      dot(c, sxp, syp, zoom > 2 ? 3.5 : 2.4, '#dde5df');
    }
    for (const p of landmarks) {
      const lx = X(p.x), ly = Y(p.z);
      dot(c, lx, ly, 5.4, '#182022');
      dot(c, lx, ly, 3.9, '#dfc085');
    }
    for(const [x,z] of mapPlayers)peerMarker(c,X(x),Y(z),5);
    // Player location beacon with soft gold ring
    const plx = X(player.x), ply = Y(player.z);
    dot(c, plx, ply, 10.5, 'rgba(212, 183, 130, 0.28)');
    dot(c, plx, ply, 6.4, '#182226');
    dot(c, plx, ply, 4.3, '#fff9eb');
    if (selected && !selected.customPin) {
      const [x, z] = destinationPoint(selected);
      const dx = X(x), dy = Y(z);
      dot(c, dx, dy, 12.5, 'rgba(169, 234, 211, 0.24)');
      dot(c, dx, dy, 8.2, '#142a24');
      dot(c, dx, dy, 5.2, '#a9ead3');
    }
    customPins.drawFull(c, X, Y, selected);
    buildingLabels();
    airportHit = null;
    if (airportPlace) {
      const ax = X(airportPlace.x), ay = Y(airportPlace.z);
      if (ax > 16 && ax < full.width - 16 && ay > 20 && ay < full.height - 48) {
        c.save();
        dot(c, ax, ay, 11, 'rgba(148, 224, 242, 0.25)');
        dot(c, ax, ay, 7.2, '#13222b');
        c.lineWidth = 1.6; c.strokeStyle = '#dfc085'; c.stroke();
        c.font = '700 10px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = '#f8df9c'; c.fillText('✈', ax, ay + 0.5);
        c.textAlign = 'left';
        c.font = '700 14px system-ui';
        const label = 'Purdue Airport (KLAF)';
        const pillW = c.measureText(label).width + 14;
        const pillH = 22;
        const left = ax + 14 + pillW > full.width - 6 ? ax - 14 - pillW : ax + 13;
        const top = Math.max(16, Math.min(full.height - 58, ay));
        roundedRect(c, left, top - pillH / 2, pillW, pillH, 5);
        c.fillStyle = selected === airportPlace ? 'rgba(18, 44, 38, 0.96)' : 'rgba(18, 26, 30, 0.92)'; c.fill();
        c.strokeStyle = selected === airportPlace ? 'rgba(169, 234, 211, 0.85)' : 'rgba(223, 185, 120, 0.78)'; c.lineWidth = 1.3; c.stroke();
        c.fillStyle = selected === airportPlace ? '#b4f4dd' : '#f8df9c'; c.fillText(label, left + 7, top);
        airportHit = { x: ax, y: ay, r: 16, bx: left, by: top - pillH / 2, bw: pillW, bh: pillH };
        c.restore();
      }
    }
    trainHit = null;
    if (train && Number.isFinite(train.x) && Number.isFinite(train.z)) {
      const x = Math.max(18, Math.min(full.width - 18, X(train.x)));
      const y = Math.max(24, Math.min(full.height - 54, Y(train.z)));
      trainMarker(c, x, y, 12.5, train.heading);
      c.font = '700 15px system-ui'; c.textBaseline = 'middle';
      const label = 'Boilermaker Special';
      const pillW = c.measureText(label).width + 14;
      const pillH = 23;
      const left = x + 18 + pillW > full.width - 6 ? x - 18 - pillW : x + 17;
      const top = Math.max(16, Math.min(full.height - 58, y));
      roundedRect(c, left, top - pillH / 2, pillW, pillH, 5);
      c.fillStyle = 'rgba(24, 20, 15, 0.94)'; c.fill();
      c.strokeStyle = 'rgba(232, 193, 102, 0.85)'; c.lineWidth = 1.3; c.stroke();
      c.fillStyle = '#f8df9c'; c.fillText(label, left + 7, top);
      trainHit = { x, y, r: 18, bx: left, by: top - pillH / 2, bw: pillW, bh: pillH };
    }
    xtraHit = null;
    const xtra = train?.xtra;
    if (xtra && Number.isFinite(xtra.x) && Number.isFinite(xtra.z)) {
      const x = Math.max(18, Math.min(full.width - 18, X(xtra.x)));
      const y = Math.max(24, Math.min(full.height - 54, Y(xtra.z)));
      trainMarker(c, x, y, 10.2, xtra.heading);
      c.font = '700 14px system-ui'; c.textBaseline = 'middle';
      const label = 'Xtra Special VIII';
      const pillW = c.measureText(label).width + 14;
      const pillH = 22;
      const left = x + 16 + pillW > full.width - 6 ? x - 16 - pillW : x + 15;
      let top = Math.max(16, Math.min(full.height - 58, y));
      if (trainHit && Math.abs(top - (trainHit.by + trainHit.bh / 2)) < 26 && Math.abs(left - trainHit.bx) < pillW) {
        top = Math.max(16, Math.min(full.height - 58, top + 27));
      }
      roundedRect(c, left, top - pillH / 2, pillW, pillH, 5);
      c.fillStyle = 'rgba(24, 20, 15, 0.94)'; c.fill();
      c.strokeStyle = 'rgba(232, 193, 102, 0.85)'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = '#f8df9c'; c.fillText(label, left + 7, top);
      xtraHit = { x, y, r: 16, bx: left, by: top - pillH / 2, bw: pillW, bh: pillH };
    }
    drumHit = null;
    if (drum && Number.isFinite(drum.x) && Number.isFinite(drum.z)) {
      const x = Math.max(18, Math.min(full.width - 18, X(drum.x)));
      const y = Math.max(24, Math.min(full.height - 54, Y(drum.z)));
      drumMarker(c, x, y, 12.2, drum.rehearsing ? NaN : drum.heading);
      c.font = '700 15px system-ui'; c.textBaseline = 'middle';
      const label = "World's Largest Drum";
      const pillW = c.measureText(label).width + 14;
      const pillH = 23;
      const left = x + 18 + pillW > full.width - 6 ? x - 18 - pillW : x + 17;
      let top = Math.max(16, Math.min(full.height - 58, y));
      if (trainHit && Math.abs(top - (trainHit.by + trainHit.bh / 2)) < 26 && Math.abs(left - trainHit.bx) < pillW) {
        top = Math.max(16, Math.min(full.height - 58, top + 28));
      }
      roundedRect(c, left, top - pillH / 2, pillW, pillH, 5);
      c.fillStyle = 'rgba(24, 20, 15, 0.94)'; c.fill();
      c.strokeStyle = 'rgba(232, 193, 102, 0.85)'; c.lineWidth = 1.3; c.stroke();
      c.fillStyle = '#f8df9c'; c.fillText(label, left + 7, top);
      drumHit = { x, y, r: 18, bx: left, by: top - pillH / 2, bw: pillW, bh: pillH };
    }
    if (threat) {
      const x = Math.max(16, Math.min(full.width - 16, X(threat.x)));
      const y = Math.max(34, Math.min(full.height - 52, Y(threat.z)));
      threatMarker(c, x, y, 10.5, .45);
      c.font = '700 17px system-ui'; c.textBaseline = 'middle';
      const left = x + 130 > full.width ? x - 122 : x + 15;
      const top = Math.max(20, Math.min(full.height - 20, y));
      roundedRect(c, left - 6, top - 12, 114, 24, 5);
      c.fillStyle = 'rgba(46, 22, 26, 0.94)'; c.fill();
      c.strokeStyle = 'rgba(237, 99, 90, 0.72)'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = '#ffd0c4'; c.fillText('Purdue Pete', left, top);
    }
    const scale = zoom >= 3 ? 250 : 500;
    const realWidth = scale / groundDistance(0, 0, 1, 0) * sx * fx * zoom;
    roundedRect(c, 12, full.height - 44, realWidth + 22, 31, 5);
    c.fillStyle = 'rgba(16, 23, 24, 0.88)'; c.fill();
    c.strokeStyle = 'rgba(255, 255, 255, 0.16)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#f5e4bc'; c.fillRect(22, full.height - 34, realWidth, 2.5);
    c.fillRect(22, full.height - 37, 2, 7);
    c.fillRect(22 + realWidth - 2, full.height - 37, 2, 7);
    c.font = '600 12px system-ui'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#f4eee4'; c.fillText(scale + ' m', 22, full.height - 17);
  }
  function select(place, fit = true) {
    selected = place;
    route = guide.plan(player, place);
    selection.textContent = labelFor(place);
    sign.hidden = !place.storefront;
    if (place.storefront) {
      const { background, color, name } = place.storefront;
      sign.style.background = background; sign.style.color = color; sign.textContent = name;
    }
    const hasHours = Boolean(place.hours || place.storefront || storeLandmarks.has(place.name) || diningTypes.has(place.type) || shopTypes.has(place.type));
    const hoursSuffix = hasHours ? ' · ' + storeHoursStatus(place, world.evening?.clock?.value?.x ?? 13) : '';
    summary.textContent = (place.address ? place.address + ' · ' : '') + (route.length ? distanceLabel(guide.routeLength(route)) + ' walking route' : 'No mapped walking route') + hoursSuffix;
    walk.disabled = !route.length; visit.disabled = false;
    if (removePinBtn) removePinBtn.hidden = !place?.customPin;
    for (const item of buttons) item.button.setAttribute('aria-pressed', String(item.place === place));
    for (const item of pinButtons) item.button.setAttribute('aria-pressed', String(item.place === place || (place?.customPin && item.place.id === place.id)));
    if (fit) {
      if (route.length) fitRoute([...route, [place.x, place.z]]);
      else centerOn(place, 2.2);
    }
    renderFull();
  }
  function fitRoute(line) {
    const xs = line.map(([x]) => px(x) * fx), ys = line.map(([, z]) => py(z) * fy);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    zoom = Math.max(1, Math.min(6, (full.width - 94) / Math.max(1, right - left), (full.height - 94) / Math.max(1, bottom - top)));
    panX = full.width / 2 - (left + right) * zoom / 2;
    panY = full.height / 2 - (top + bottom) * zoom / 2;
    constrain();
  }
  walk.addEventListener('click', () => { if (selected) actions.walk(selected); });
  visit.addEventListener('click', () => { if (selected) actions.visit(selected); });
  function constrain() {
    panX = Math.max(full.width * (1 - zoom), Math.min(0, panX));
    panY = Math.max(full.height * (1 - zoom), Math.min(0, panY));
  }
  function scaleBy(factor, x = full.width / 2, y = full.height / 2) {
    const next = Math.max(1, Math.min(6, zoom * factor));
    panX = x - (x - panX) * next / zoom; panY = y - (y - panY) * next / zoom; zoom = next;
    constrain(); renderFull();
  }
  $('#map-plus').addEventListener('click', () => scaleBy(1.55));
  $('#map-minus').addEventListener('click', () => scaleBy(1 / 1.55));
  function centerOn(position, minZoom = 2) {
    zoom = Math.max(zoom, minZoom);
    panX = full.width / 2 - px(position.x) * fx * zoom;
    panY = full.height / 2 - py(position.z) * fy * zoom;
    constrain(); renderFull();
  }
  $('#map-center').addEventListener('click', () => centerOn(player));
  $('#map-airport')?.addEventListener('click', () => { if (airportPlace) actions.visit(airportPlace); });
  pinModeBtn?.addEventListener('click', () => setPinMode(!pinMode));
  removePinBtn?.addEventListener('click', () => {
    if (!selected?.customPin) return;
    customPins.remove(selected.id);
    selected = null; route = [];
    selection.textContent = 'Choose a destination';
    summary.textContent = '';
    sign.hidden = true;
    walk.disabled = visit.disabled = true;
    removePinBtn.hidden = true;
    syncPinButtons();
    renderFull();
  });
  function dropCustomPin(cx, cy) {
    const [wx, wz] = worldFromCanvas(cx, cy);
    if (!customPins.isPlayable(wx, wz)) return false;
    const pin = customPins.add(wx, wz);
    setPinMode(false);
    syncPinButtons();
    select(pin, false);
    return true;
  }
  full.addEventListener('contextmenu', e => {
    e.preventDefault();
    const [x, y] = point(e);
    dropCustomPin(x, y);
  });
  locatePete.addEventListener('click', () => { if (threat) centerOn(threat); });
  function point(e) {
    const rect = full.getBoundingClientRect();
    return [(e.clientX - rect.left) / rect.width * full.width, (e.clientY - rect.top) / rect.height * full.height];
  }
  const mapPointers = new Map();
  let mapPinchDist = 0;
  let wasPinching = false;
  full.addEventListener('wheel', e => { e.preventDefault(); scaleBy(Math.exp(-e.deltaY * .002), ...point(e)); }, { passive: false });
  full.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    full.setPointerCapture(e.pointerId);
    const [x, y] = point(e);
    mapPointers.set(e.pointerId, { x, y });
    if (mapPointers.size === 1) {
      drag = { id: e.pointerId, x, y, travelled: 0 };
      mapPinchDist = 0;
      wasPinching = false;
    } else if (mapPointers.size === 2) {
      drag = null;
      wasPinching = true;
      const [a, b] = [...mapPointers.values()];
      mapPinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  full.addEventListener('pointermove', e => {
    if (!mapPointers.has(e.pointerId)) return;
    const [x, y] = point(e);
    mapPointers.set(e.pointerId, { x, y });
    if (mapPointers.size === 2) {
      const [a, b] = [...mapPointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (mapPinchDist > 4 && d > 4) {
        scaleBy(d / mapPinchDist, (a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
      }
      mapPinchDist = d;
      return;
    }
    if (drag?.id !== e.pointerId) return;
    const dx = x - drag.x, dy = y - drag.y;
    drag.travelled += Math.hypot(dx, dy); drag.x = x; drag.y = y;
    panX += dx; panY += dy; constrain(); renderFull();
  });
  full.addEventListener('pointerup', e => {
    mapPointers.delete(e.pointerId);
    if (mapPointers.size < 2) mapPinchDist = 0;
    if (mapPointers.size === 1) {
      const [[id, pt]] = [...mapPointers.entries()];
      drag = { id, x: pt.x, y: pt.y, travelled: 99 };
      return;
    }
    if (wasPinching || drag?.id !== e.pointerId) {
      drag = null;
      if (mapPointers.size === 0) wasPinching = false;
      return;
    }
    const click = drag.travelled < 7; drag = null;
    if (!click) return;
    const [x, y] = point(e);
    if (pinMode) {
      dropCustomPin(x, y);
      return;
    }
    const hitPin = customPins.hitTest(x, y, X, Y, 16);
    if (hitPin) {
      select(hitPin, false);
      return;
    }
    if (train && trainHit && (Math.hypot(x - trainHit.x, y - trainHit.y) <= trainHit.r ||
      (x >= trainHit.bx && x <= trainHit.bx + trainHit.bw && y >= trainHit.by && y <= trainHit.by + trainHit.bh))) {
      select({
        name: 'Boilermaker Special',
        address: train.playerDriven ? 'Currently driving' : 'Live on campus · press E nearby to drive',
        x: train.x,
        z: train.z,
      }, false);
      return;
    }
    if (train?.xtra && xtraHit && (Math.hypot(x - xtraHit.x, y - xtraHit.y) <= xtraHit.r ||
      (x >= xtraHit.bx && x <= xtraHit.bx + xtraHit.bw && y >= xtraHit.by && y <= xtraHit.by + xtraHit.bh))) {
      select({
        name: 'Boilermaker Xtra Special VIII',
        address: 'Live on Purdue campus bike paths & malls · playing hype music',
        x: train.xtra.x,
        z: train.xtra.z,
      }, false);
      return;
    }
    if (drum && drumHit && (Math.hypot(x - drumHit.x, y - drumHit.y) <= drumHit.r ||
      (x >= drumHit.bx && x <= drumHit.bx + drumHit.bw && y >= drumHit.by && y <= drumHit.by + drumHit.bh))) {
      select({
        name: "World's Largest Drum",
        address: drum.rehearsing ? 'Rehearsing at Hull Field (3–5 PM)' : 'Rolling around campus · Big Bass Drum Crew',
        x: drum.x,
        z: drum.z,
      }, false);
      return;
    }
    if (airportPlace && airportHit && (Math.hypot(x - airportHit.x, y - airportHit.y) <= airportHit.r ||
      (x >= airportHit.bx && x <= airportHit.bx + airportHit.bw && y >= airportHit.by && y <= airportHit.by + airportHit.bh))) {
      select(airportPlace, true);
      return;
    }
    const label = labelBoxes.find(o => x >= o.x && x <= o.x + o.width && y >= o.y && y <= o.y + o.height);
    if (label) { select(label.p); return; }
    let nearest = null, distance = 18;
    for (const p of [...places, ...buildings]) {
      const d = Math.hypot(X(p.x) - x, Y(p.z) - y);
      if (d < distance) { nearest = p; distance = d; }
    }
    if (nearest) select(nearest);
    else dropCustomPin(x, y);
  });
  const clearMapPointer = e => {
    if (e?.pointerId !== undefined) mapPointers.delete(e.pointerId);
    else mapPointers.clear();
    if (mapPointers.size < 2) mapPinchDist = 0;
    if (mapPointers.size === 0) { drag = null; wasPinching = false; }
  };
  full.addEventListener('pointercancel', clearMapPointer);
  full.addEventListener('lostpointercapture', clearMapPointer);
  function open(position, encounter, special = null, bigDrum = null) {
    player = position; threat = encounter; train = special; drum = bigDrum;
    mapPlayers=actions.onlinePositions();
    onlineLegend.hidden=!mapPlayers.length;
    locatePete.hidden = !threat;
    if (selected) select(selected, false); else renderFull();
  }

  // Reusable mini-map projection tuple to avoid per-frame allocations
  const miniPt = [0, 0];
  function renderMini(player, yaw, buses, activeLine = [], hunter = null, special = null, bigDrum = null) {
    const peers=actions.onlinePositions();
    if(peers.length!==mapPlayers.length||peers.some(([x,z],i)=>x!==mapPlayers[i][0]||z!==mapPlayers[i][1])){
      mapPlayers=peers;
      onlineLegend.hidden=!peers.length;
      if(mapDialog.open)renderFull(player);
    }
    const baseCanvas = ensureBase();
    const s = mini.width, half = s / 2;
    mc.fillStyle = '#182120'; mc.fillRect(0, 0, s, s);
    const x = px(player.x), z = py(player.z);
    // Isotropic world-meter zoom: crisp street zoom on campus, wider airfield view at KLAF / in flight
    const inAirport = player.x < -1050 && player.z > 1200;
    const scale = (inAirport ? 0.34 : 0.72) / sx;
    const project = (a, b) => {
      miniPt[0] = (px(a) - x) * scale;
      miniPt[1] = (py(b) - z) * scale;
      return miniPt;
    };

    mc.save();
    mc.translate(half, half);
    mc.rotate(-yaw);
    mc.drawImage(baseCanvas, -x * scale, -z * scale, baseCanvas.width * scale, baseCanvas.height * scale);
    routeLine(mc, activeLine, project, 3.2);

    // Landmark pins
    for (let i = 0; i < landmarks.length; i++) {
      const p = landmarks[i];
      const pt = project(p.x, p.z);
      if (Math.abs(pt[0]) > half + 8 || Math.abs(pt[1]) > half + 8) continue;
      dot(mc, pt[0], pt[1], 3.8, 'rgba(18, 24, 26, 0.85)');
      dot(mc, pt[0], pt[1], 2.7, '#dfc085');
    }
    customPins.drawMini(mc, project, half, yaw, selected);
    for(const [x,z] of peers){
      const [px,pz]=project(x,z);
      if(Math.hypot(px,pz)<=half-4)peerMarker(mc,px,pz,3.1);
    }

    // Crisp glowing CityBus icons
    for (let i = 0; i < buses.length; i++) {
      const bus = buses[i];
      const pt = project(bus.x, bus.z);
      if (Math.abs(pt[0]) > half + 12 || Math.abs(pt[1]) > half + 12) continue;
      dot(mc, pt[0], pt[1], 6.5, 'rgba(148, 224, 242, 0.28)');
      dot(mc, pt[0], pt[1], 4.2, '#13262e');
      dot(mc, pt[0], pt[1], 3.0, '#9be4f5');
    }

    // Boilermaker Special live locomotive icon
    if (special && Number.isFinite(special.x) && Number.isFinite(special.z)) {
      const pt = project(special.x, special.z);
      if (Math.abs(pt[0]) <= half + 16 && Math.abs(pt[1]) <= half + 16) {
        trainMarker(mc, pt[0], pt[1], 8.5, special.heading, yaw);
      }
    }
    // Boilermaker Xtra Special VIII live campus bike-path mini locomotive icon
    if (special?.xtra && Number.isFinite(special.xtra.x) && Number.isFinite(special.xtra.z)) {
      const pt = project(special.xtra.x, special.xtra.z);
      if (Math.abs(pt[0]) <= half + 16 && Math.abs(pt[1]) <= half + 16) {
        trainMarker(mc, pt[0], pt[1], 7.0, special.xtra.heading, yaw);
      }
    }

    // World's Largest Drum live drumhead icon (clamped to rim if within 420m so players can spot it!)
    if (bigDrum && Number.isFinite(bigDrum.x) && Number.isFinite(bigDrum.z)) {
      const pt = project(bigDrum.x, bigDrum.z);
      if (Math.abs(pt[0]) <= half + 16 && Math.abs(pt[1]) <= half + 16) {
        drumMarker(mc, pt[0], pt[1], 8.2, bigDrum.rehearsing ? NaN : bigDrum.heading, yaw);
      }
    }

    if (hunter) {
      const pt = project(hunter.x, hunter.z);
      const edge = (half - 12) / Math.max(1, Math.hypot(pt[0], pt[1]));
      const clamped = Math.min(1, edge);
      const pulse = .5 + .5 * Math.sin(performance.now() * .008);
      threatMarker(mc, pt[0] * clamped, pt[1] * clamped, 7.2, pulse);
    }
    mc.restore();

    // Directional Old Gold player field-of-view cone
    mc.save();
    const cone = mc.createRadialGradient(half, half, 2, half, half, 36);
    cone.addColorStop(0, 'rgba(224, 194, 132, 0.38)');
    cone.addColorStop(1, 'rgba(224, 194, 132, 0)');
    mc.beginPath();
    mc.moveTo(half, half);
    mc.arc(half, half, 36, -Math.PI / 2 - .46, -Math.PI / 2 + .46);
    mc.closePath();
    mc.fillStyle = cone;
    mc.fill();

    // Rotating subtle North compass pip around perimeter
    const northAngle = -yaw - Math.PI / 2;
    const nr = half - 11;
    const nx = half + Math.cos(northAngle) * nr;
    const ny = half + Math.sin(northAngle) * nr;
    dot(mc, nx, ny, 7.5, 'rgba(16, 22, 26, 0.85)');
    mc.font = '800 9px system-ui';
    mc.textAlign = 'center';
    mc.textBaseline = 'middle';
    mc.fillStyle = '#e4c587';
    mc.fillText('N', nx, ny + .5);

    // Crisp gold-trimmed player chevron
    mc.beginPath();
    mc.moveTo(half, half - 9);
    mc.lineTo(half + 6.5, half + 6.5);
    mc.lineTo(half, half + 3.5);
    mc.lineTo(half - 6.5, half + 6.5);
    mc.closePath();
    mc.fillStyle = '#fff5dc';
    mc.fill();
    mc.lineWidth = 1.6;
    mc.strokeStyle = '#1b2328';
    mc.stroke();
    mc.restore();
  }
  return { open, renderMini, shops };
}
