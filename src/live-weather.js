// Optional live West Lafayette real-time clock & Open-Meteo weather feed.
// Defaults OFF so automated/offline runs make zero external network requests.
// Zero GPU draw calls, zero textures, zero geometries.

const STORAGE_KEY = 'purdue-live-weather';
const WL_LAT = 40.4259;
const WL_LON = -86.9081;
const CACHE_MS = 15 * 60 * 1000;
const API_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${WL_LAT}&longitude=${WL_LON}` +
  '&current=temperature_2m,weather_code,wind_speed_10m,is_day&temperature_unit=fahrenheit&timezone=America%2FIndiana%2FIndianapolis';

let indyFmt = null;
try {
  indyFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Indiana/Indianapolis',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });
} catch {}

export function westLafayetteHour(now = Date.now()) {
  if (indyFmt) {
    try {
      const parts = indyFmt.formatToParts(new Date(now));
      const h = Number(parts.find(p => p.type === 'hour')?.value ?? 12) % 24;
      const m = Number(parts.find(p => p.type === 'minute')?.value ?? 0);
      return h + m / 60;
    } catch {}
  }
  const d = new Date(now);
  return d.getHours() + d.getMinutes() / 60;
}

function mapWmoCode(code) {
  const c = Number(code);
  if (c === 0) return { kind: 'clear', strength: 0, label: 'Clear' };
  if (c === 1) return { kind: 'clear', strength: 0, label: 'Mostly clear' };
  if (c === 2) return { kind: 'clear', strength: 0, label: 'Partly cloudy' };
  if (c === 3) return { kind: 'clear', strength: 0, label: 'Overcast' };
  if (c === 45 || c === 48) return { kind: 'clear', strength: 0, label: 'Fog' };
  if (c >= 51 && c <= 55) return { kind: 'rain', strength: 0.45, label: 'Drizzle' };
  if (c === 56 || c === 57) return { kind: 'rain', strength: 0.6, label: 'Freezing drizzle' };
  if (c === 61 || c === 80) return { kind: 'rain', strength: 0.65, label: 'Light rain' };
  if (c === 63 || c === 81) return { kind: 'rain', strength: 0.85, label: 'Rain' };
  if (c === 65 || c === 82 || c >= 95) return { kind: 'rain', strength: 1.0, label: c >= 95 ? 'Thunderstorm' : 'Heavy rain' };
  if (c === 66 || c === 67) return { kind: 'rain', strength: 0.75, label: 'Freezing rain' };
  if (c === 71 || c === 77 || c === 85) return { kind: 'snow', strength: 0.6, label: 'Light snow' };
  if (c === 73) return { kind: 'snow', strength: 0.82, label: 'Snow' };
  if (c === 75 || c === 86) return { kind: 'snow', strength: 1.0, label: 'Heavy snow' };
  return { kind: 'clear', strength: 0, label: 'Clear' };
}

export function createLiveWeather({ onChange } = {}) {
  let enabled = false;
  try {
    enabled = localStorage.getItem(STORAGE_KEY) === '1';
  } catch {}

  let state = {
    kind: 'clear',
    strength: 0,
    label: 'Live WL',
    tempF: null,
    windMph: null,
    fetchedAt: 0,
    status: 'idle', // 'idle' | 'loading' | 'live' | 'error'
  };
  let inflight = null;

  async function refresh(force = false) {
    if (!enabled) return state;
    const now = Date.now();
    if (!force && state.fetchedAt && now - state.fetchedAt < CACHE_MS) return state;
    if (inflight) return inflight;

    state.status = 'loading';
    onChange?.(snapshot());

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 6000) : null;

    inflight = fetch(API_URL, controller ? { signal: controller.signal } : undefined)
      .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(json => {
        const cur = json?.current;
        if (!cur) throw new Error('Missing current block');
        const mapped = mapWmoCode(cur.weather_code);
        state = {
          kind: mapped.kind,
          strength: mapped.strength,
          label: mapped.label,
          tempF: Number.isFinite(cur.temperature_2m) ? Math.round(cur.temperature_2m) : null,
          windMph: Number.isFinite(cur.wind_speed_10m) ? Math.round(cur.wind_speed_10m) : null,
          fetchedAt: Date.now(),
          status: 'live',
        };
        onChange?.(snapshot());
        return state;
      })
      .catch(() => {
        // Silent graceful fallback — never pollutes console errors in offline/CI runs
        state.status = 'error';
        onChange?.(snapshot());
        return state;
      })
      .finally(() => {
        if (timer) clearTimeout(timer);
        inflight = null;
      });

    return inflight;
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    try {
      if (enabled) localStorage.setItem(STORAGE_KEY, '1');
      else localStorage.removeItem(STORAGE_KEY);
    } catch {}
    if (enabled) refresh(false);
    onChange?.(snapshot());
  }

  function snapshot() {
    return {
      enabled,
      kind: state.kind,
      strength: state.strength,
      label: state.label,
      tempF: state.tempF,
      windMph: state.windMph,
      status: state.status,
      hour: westLafayetteHour(),
    };
  }

  function currentWeather() {
    if (!enabled) return null;
    if (!state.fetchedAt && !inflight) refresh(false);
    return { kind: state.kind, strength: state.strength };
  }

  function conditionText() {
    if (!enabled) return null;
    if (state.status === 'loading' && state.tempF === null) return 'Live WL…';
    if (state.status === 'error' && state.tempF === null) return 'Live WL (offline)';
    const temp = state.tempF !== null ? `${state.tempF}°F · ` : '';
    return `${temp}${state.label} · Live WL`;
  }

  if (enabled) refresh(false);

  return {
    get enabled() { return enabled; },
    setEnabled,
    refresh,
    hour: () => westLafayetteHour(),
    weather: currentWeather,
    conditionText,
    snapshot,
  };
}
