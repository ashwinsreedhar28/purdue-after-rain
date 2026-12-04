export const campusDayMilliseconds = 36 * 60 * 1000;
const weatherWindow = 150 * 1000;
const clockOffset = 8 * 60 * 1000;

export function campusHour(now = Date.now()) {
  return ((now + clockOffset) % campusDayMilliseconds) / campusDayMilliseconds * 24;
}

export function campusWeather(now = Date.now()) {
  const window = Math.floor(now / weatherWindow);
  const phase = window % 4;
  if (phase % 2 === 0) return { kind: 'clear', strength: 0 };
  // Each four-window cycle has one rain shower and one snowfall in random order.
  const random = Math.imul(Math.floor(window / 4) ^ 0x682d9137, 0x27d4eb2d);
  const snowFirst = ((random >>> 17) & 1) === 1;
  const kind = ((phase === 1) === snowFirst) ? 'snow' : 'rain';
  const offset = now % weatherWindow;
  const strength = Math.min(1, offset / 8500, (weatherWindow - offset) / 8500);
  return { kind, strength };
}
