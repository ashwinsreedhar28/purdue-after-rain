// Custom user-dropped map pins with persistence, smart auto-naming,
// Full Map & Minimap teardrop markers, hit-testing, and sidebar list helpers.

const STORAGE_KEY = 'purdue-custom-pins';
const MAX_PINS = 24;
const DEFAULT_AIRPORT_BOUNDS = [-3340, 1250, -1060, 2360];

function rectDist(x, z, [x0, z0, x1, z1]) {
  return Math.min(x - x0, x1 - x, z - z0, z1 - z);
}

function clampRect(x, z, [x0, z0, x1, z1]) {
  return [
    Math.max(x0, Math.min(x1, x)),
    Math.max(z0, Math.min(z1, z)),
  ];
}

function readStoredPins() {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(p => p && typeof p.id === 'string' && typeof p.name === 'string' && Number.isFinite(p.x) && Number.isFinite(p.z))
      .slice(0, MAX_PINS)
      .map(p => ({
        id: p.id,
        name: p.name.slice(0, 48),
        address: typeof p.address === 'string' ? p.address : 'Custom map pin',
        x: Math.round(p.x * 10) / 10,
        z: Math.round(p.z * 10) / 10,
        customPin: true,
      }));
  } catch {
    return [];
  }
}

function saveStoredPins(pins) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(pins.map(({ id, name, address, x, z }) => ({ id, name, address, x, z })))
    );
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function drawPinMarker(ctx, x, y, size = 9, selected = false, unrotate = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (unrotate) ctx.rotate(unrotate);

  if (selected) {
    ctx.beginPath();
    ctx.arc(0, -size * 0.95, size * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(169, 234, 211, 0.28)';
    ctx.fill();
  }

  // Ground contact shadow ellipse right at the pin tip (0, 0)
  ctx.beginPath();
  ctx.ellipse(0, 1.2, size * 0.48, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 14, 16, 0.48)';
  ctx.fill();

  // Teardrop pin body pointing cleanly to (0, 0)
  const r = size * 0.66;
  const cy = -size * 1.18;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-r * 0.55, -size * 0.55, -r * 1.05, cy + r * 0.45, -r, cy);
  ctx.arc(0, cy, r, Math.PI, 0, false);
  ctx.bezierCurveTo(r * 1.05, cy + r * 0.45, r * 0.55, -size * 0.55, 0, 0);
  ctx.closePath();

  ctx.fillStyle = selected ? '#2ec492' : '#e0564b';
  ctx.fill();
  ctx.lineWidth = Math.max(1.4, size * 0.16);
  ctx.strokeStyle = selected ? '#eefef7' : '#f7df9d';
  ctx.stroke();

  // Inner highlight dot
  ctx.beginPath();
  ctx.arc(0, cy, r * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = '#fff9eb';
  ctx.fill();

  ctx.restore();
}

export function createMapPins({
  worldBounds,
  airportBounds = DEFAULT_AIRPORT_BOUNDS,
  landmarks = [],
  shops = [],
  buildings = [],
} = {}) {
  const campusRect = worldBounds
    ? [worldBounds[0] + 6, worldBounds[1] + 6, worldBounds[2] - 6, worldBounds[3] - 6]
    : [-1366.8, -1033.4, 1587.1, 1331.9];
  const airportRect = [
    airportBounds[0] + 6,
    airportBounds[1] + 6,
    airportBounds[2] - 6,
    airportBounds[3] - 6,
  ];

  const refs = [...landmarks, ...shops, ...buildings].filter(p => p && p.name && Number.isFinite(p.x) && Number.isFinite(p.z));
  let pins = readStoredPins();
  let seq = pins.length + 1;

  function isPlayable(x, z) {
    return rectDist(x, z, campusRect) >= 0 || rectDist(x, z, airportRect) >= 0;
  }

  function clampPlayable(x, z) {
    if (isPlayable(x, z)) return [x, z];
    const [ax, az] = clampRect(x, z, campusRect);
    const [bx, bz] = clampRect(x, z, airportRect);
    return Math.hypot(x - ax, z - az) <= Math.hypot(x - bx, z - bz) ? [ax, az] : [bx, bz];
  }

  function describePin(x, z) {
    const inAirport = rectDist(x, z, airportRect) >= 0 && rectDist(x, z, campusRect) < 0;
    let nearest = null;
    let bestD = Infinity;
    for (let i = 0; i < refs.length; i++) {
      const p = refs[i];
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) {
        bestD = d;
        nearest = p;
      }
    }
    const cleanName = nearest ? nearest.name.replace(/\s*\([^()]*\)$/, '') : '';
    if (nearest && bestD < 135) {
      const short = cleanName.length > 26 ? cleanName.slice(0, 24) + '…' : cleanName;
      return {
        name: `Pin near ${short}`,
        address: `Dropped pin · ${Math.round(bestD)} m from ${cleanName}`,
      };
    }
    if (inAirport) {
      return {
        name: `KLAF Pin #${seq}`,
        address: 'Dropped pin · Purdue University Airport (KLAF)',
      };
    }
    return {
      name: `Custom Pin #${seq}`,
      address: `Dropped pin · (${Math.round(x)}, ${Math.round(z)})`,
    };
  }

  function add(rawX, rawZ, customName = '') {
    const [cx, cz] = clampPlayable(rawX, rawZ);
    const x = Math.round(cx * 10) / 10;
    const z = Math.round(cz * 10) / 10;
    const desc = describePin(x, z);
    const name = customName.trim() ? customName.trim().slice(0, 48) : desc.name;
    const pin = {
      id: 'pin-' + Date.now().toString(36) + '-' + (seq++),
      name,
      address: desc.address,
      x,
      z,
      customPin: true,
    };
    pins.unshift(pin);
    if (pins.length > MAX_PINS) pins.length = MAX_PINS;
    saveStoredPins(pins);
    return pin;
  }

  function remove(id) {
    const before = pins.length;
    pins = pins.filter(p => p.id !== id);
    if (pins.length !== before) {
      saveStoredPins(pins);
      return true;
    }
    return false;
  }

  function rename(id, nextName) {
    const clean = String(nextName || '').trim().slice(0, 48);
    if (!clean) return null;
    const pin = pins.find(p => p.id === id);
    if (!pin) return null;
    pin.name = clean;
    saveStoredPins(pins);
    return pin;
  }

  function clear() {
    if (!pins.length) return;
    pins = [];
    saveStoredPins(pins);
  }

  function list() {
    return pins;
  }

  function hitTest(canvasX, canvasY, X, Y, radius = 16) {
    let best = null;
    let bestD = radius;
    for (let i = 0; i < pins.length; i++) {
      const pin = pins[i];
      const px = X(pin.x);
      const py = Y(pin.z);
      // Check both tip (px, py) and teardrop head center (px, py - 11)
      const d = Math.min(Math.hypot(canvasX - px, canvasY - py), Math.hypot(canvasX - px, canvasY - (py - 11)));
      if (d < bestD) {
        bestD = d;
        best = pin;
      }
    }
    return best;
  }

  function drawFull(ctx, X, Y, selected) {
    for (let i = pins.length - 1; i >= 0; i--) {
      const pin = pins[i];
      const isSelected = Boolean(selected && selected.id === pin.id);
      drawPinMarker(ctx, X(pin.x), Y(pin.z), isSelected ? 10.5 : 8.8, isSelected, 0);
    }
  }

  function drawMini(ctx, project, half, yaw = 0, selected = null) {
    for (let i = 0; i < pins.length; i++) {
      const pin = pins[i];
      const pt = project(pin.x, pin.z);
      if (Math.abs(pt[0]) > half + 12 || Math.abs(pt[1]) > half + 12) continue;
      const isSelected = Boolean(selected && selected.id === pin.id);
      drawPinMarker(ctx, pt[0], pt[1], isSelected ? 6.6 : 5.6, isSelected, yaw);
    }
  }

  return {
    add,
    remove,
    rename,
    clear,
    list,
    isPlayable,
    clampPlayable,
    hitTest,
    drawFull,
    drawMini,
  };
}
