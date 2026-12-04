#!/usr/bin/env node
// tools/sv-audit.mjs — Map-wide Google Street View Audit & Prioritization CLI
// Identifies buildings in data/world.json.gz with synthetic OSM heuristic heights (9 + sqrt(area)/6),
// pairs each building with its nearest drivable street point + exact camera heading toward its front facade,
// groups by campus corridor, and outputs Google Street View URLs (or JSON for Static API + Vision LLM batching).
//
// Usage:
//   node tools/sv-audit.mjs --summary
//   node tools/sv-audit.mjs --corridor island --limit 25
//   node tools/sv-audit.mjs --corridor chauncey-south --json > audit.json

import fs from 'node:fs';
import zlib from 'node:zlib';

const LAT = 40.4286;
const LON = -86.9138;
const KX = 111320 * Math.cos((LAT * Math.PI) / 180);
const KZ = 110574;
const S = 0.1;

function toLatLon(x, z) {
  return [+(LAT - z / KZ).toFixed(6), +(LON + x / KX).toFixed(6)];
}

function ringCentroidAndArea(ring) {
  let sx = 0, sz = 0, area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, z1] = ring[i], [x2, z2] = ring[(i + 1) % ring.length];
    sx += x1; sz += z1;
    area += x1 * z2 - x2 * z1;
  }
  const n = ring.length || 1;
  return { cx: (sx / n) * S, cz: (sz / n) * S, area: Math.abs(area) * 0.5 * S * S };
}

const CORRIDORS = [
  { id: 'tower-acres',    label: 'Tower Acres (David Ross / Tower Dr / Hilltop)', test: (x, z) => x < -750 && z < -300 },
  { id: 'island',         label: 'The Island Greek Row (Waldron / Russell / University)', test: (x, z) => x >= -550 && x <= -150 && z >= -360 && z <= 480 },
  { id: 'northwestern',   label: 'Northwestern Ave & Stadium Ave Corridor', test: (x, z) => x >= -200 && x <= 560 && z >= -620 && z <= 350 },
  { id: 'chauncey-south', label: 'South Chauncey, Wabash Landing & River Rd', test: (x, z) => x >= 350 && z >= 460 },
  { id: 'littleton',      label: 'Littleton / Salisbury / New Chauncey Neighborhood', test: (x, z) => x >= 520 && z >= -450 && z < 460 },
  { id: 'west-res',       label: 'West Residence Halls & Mitch Daniels Blvd', test: (x, z) => x < -450 && z >= -300 && z <= 650 },
  { id: 'discovery',      label: 'Discovery Park & South Campus (Harrison / State)', test: (x, z) => x < 350 && z > 480 },
  { id: 'academic-core',  label: 'Central Academic Core & Memorial Mall', test: (x, z) => x >= -150 && x < 520 && z >= -300 && z <= 480 },
];

function corridorOf(x, z) {
  for (const c of CORRIDORS) if (c.test(x, z)) return c.id;
  return 'outer';
}

const args = process.argv.slice(2);
const wantJson = args.includes('--json');
const wantSummary = args.includes('--summary') || (!args.includes('--corridor') && !wantJson);
const corridorIdx = args.indexOf('--corridor');
const targetCorridor = corridorIdx >= 0 ? args[corridorIdx + 1] : null;
const limitIdx = args.indexOf('--limit');
const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) : 30;

const localUrl = new URL('../data/world.json.gz', import.meta.url);
const dataPath = fs.existsSync(localUrl) ? localUrl : 'data/world.json.gz';
const world = JSON.parse(zlib.gunzipSync(fs.readFileSync(dataPath)));

// Collect drivable street segments for nearest-Street-View camera placement & heading computation
const drivable = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'living_street']);
const streetSegs = [];
for (const [kind, name, , pts] of world.roads) {
  if (!drivable.has(kind) || pts.length < 2) continue;
  for (let i = 1; i < pts.length; i++) {
    streetSegs.push([pts[i - 1][0] * S, pts[i - 1][1] * S, pts[i][0] * S, pts[i][1] * S, name || '']);
  }
}

function nearestRoadCamera(bx, bz) {
  let bestD = Infinity, rx = bx, rz = bz, roadName = '';
  for (const [ax, az, cx, cz, name] of streetSegs) {
    const dx = cx - ax, dz = cz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((bx - ax) * dx + (bz - az) * dz) / l2));
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(bx - px, bz - pz);
    if (d < bestD) { bestD = d; rx = px; rz = pz; roadName = name; }
  }
  // Compass bearing (0=N, 90=E, 180=S, 270=W) from street camera looking at building center
  const heading = (Math.round((Math.atan2(bx - rx, -(bz - rz)) * 180) / Math.PI) + 360) % 360;
  const [camLat, camLon] = toLatLon(rx, rz);
  return { distM: +bestD.toFixed(1), camLat, camLon, heading, roadName };
}

const items = [];
for (const [id, name, kind, h, ring] of world.buildings) {
  const { cx, cz, area } = ringCentroidAndArea(ring);
  const heur = Math.round(Math.min(19, 9 + Math.sqrt(area) / 6) * 10) / 10;
  const isHeuristicHeight = Math.abs(h - heur) <= 0.11;
  const [lat, lon] = toLatLon(cx, cz);
  const corridor = corridorOf(cx, cz);
  items.push({ id, name, kind, h, area: Math.round(area), isHeuristicHeight, cx: +cx.toFixed(1), cz: +cz.toFixed(1), lat, lon, corridor });
}

if (wantSummary) {
  const byCorr = new Map();
  for (const it of items) {
    const c = byCorr.get(it.corridor) || { total: 0, heuristic: 0, tallUnnamed: 0 };
    c.total++;
    if (it.isHeuristicHeight) c.heuristic++;
    if (it.isHeuristicHeight && !it.name && it.h >= 11) c.tallUnnamed++;
    byCorr.set(it.corridor, c);
  }
  console.log('=== Map-Wide OSM Height Audit Summary ===');
  for (const c of [...CORRIDORS, { id: 'outer', label: 'Outer West Lafayette' }]) {
    const s = byCorr.get(c.id) || { total: 0, heuristic: 0, tallUnnamed: 0 };
    console.log(`${c.id.padEnd(15)} | total=${String(s.total).padStart(4)} | syntheticH=${String(s.heuristic).padStart(4)} | tallUnnamed(>=11m)=${String(s.tallUnnamed).padStart(3)} | ${c.label}`);
  }
  process.exit(0);
}

const filtered = items
  .filter(it => (!targetCorridor || it.corridor === targetCorridor) && it.isHeuristicHeight)
  .sort((a, b) => b.area - a.area)
  .slice(0, limit)
  .map(it => {
    const cam = nearestRoadCamera(it.cx, it.cz);
    return {
      ...it,
      ...cam,
      streetViewUrl: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${cam.camLat},${cam.camLon}&heading=${cam.heading}&pitch=5&fov=80`,
      staticApiQuery: `size=640x400&location=${cam.camLat},${cam.camLon}&heading=${cam.heading}&pitch=6&fov=75`,
    };
  });

if (wantJson) {
  console.log(JSON.stringify(filtered, null, 2));
} else {
  for (const row of filtered) {
    console.log(`[${row.id}] ${row.name || '(unnamed ' + row.kind + ')'} | h=${row.h}m | area=${row.area}m2 | road="${row.roadName}" (${row.distM}m) | hdg=${row.heading}°\n  ${row.streetViewUrl}`);
  }
}
