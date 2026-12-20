// Sanhattan, Santiago. The scene's +X is east and -Z is north.
const lat = -33.417, lon = -70.606;
const radians = Math.PI / 180;
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Santiago', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

export function santiagoTime(date, location = { lat, lon }) {
  const [hour, minute] = clock.format(date).split(':').map(Number);
  // NOAA fractional-year approximation. Solar time is calculated directly in UTC
  // so the daylight saving rules for the civil clock are never applied twice.
  const year = date.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const day = (date.getTime() - start) / 86400000;
  const days = (Date.UTC(year + 1, 0, 1) - start) / 86400000;
  const g = 2 * Math.PI * (day - .5) / days;
  const correction = 229.18 * (.000075 + .001868*Math.cos(g) - .032077*Math.sin(g)
    - .014615*Math.cos(2*g) - .040849*Math.sin(2*g));
  const dec = .006918 - .399912*Math.cos(g) + .070257*Math.sin(g)
    - .006758*Math.cos(2*g) + .000907*Math.sin(2*g)
    - .002697*Math.cos(3*g) + .00148*Math.sin(3*g);
  const phi = location.lat*radians;
  const angle = ((day%1)*360 + correction/4 + location.lon - 180)*radians;
  const east = -Math.cos(dec)*Math.sin(angle);
  const north = Math.cos(phi)*Math.sin(dec) - Math.sin(phi)*Math.cos(dec)*Math.cos(angle);
  const up = Math.sin(phi)*Math.sin(dec) + Math.cos(phi)*Math.cos(dec)*Math.cos(angle);
  return { hour: hour + minute/60, direction: [east, up, -north] };
}

// Compute solar direction for a local Santiago clock hour (0..24) in a given season index (0=summer..3=spring).
const SEASON_DAY_UTC = [
  Date.UTC(2026, 11, 21, 3, 0), // Summer solstice (CLDT UTC-3)
  Date.UTC(2026, 2, 21, 3, 0),  // Autumn equinox (CLDT UTC-3)
  Date.UTC(2026, 5, 21, 4, 0),  // Winter solstice (CLST UTC-4)
  Date.UTC(2026, 8, 21, 3, 0),  // Spring equinox (CLDT UTC-3)
];
export function seasonalSunDirection(hour, seasonIndex = 0, location = { lat, lon }) {
  const base = SEASON_DAY_UTC[Math.max(0, Math.min(3, seasonIndex))];
  return santiagoTime(new Date(base + hour * 3600000), location).direction;
}

export function currentConditions(current, now = Date.now()) {
  const {time, temperature_2m:temperature, cloud_cover:cloud, precipitation:rain, weather_code:code} = current ?? {};
  const age = now - time*1000;
  if (![time, temperature, cloud, rain, code].every(Number.isFinite) ||
      cloud<0 || cloud>100 || rain<0 || age>3600000 || age< -900000) {
    throw new Error('Missing or stale weather');
  }
  let weather = cloud>=55 || code===45 || code===48 ? 'cloud' : 'clear';
  if (code>=95) weather='storm';
  else if ((code>=71 && code<=77) || code===85 || code===86) weather='snow';
  else if ([65,67,82].includes(code) || rain>=1) weather='heavy';
  else if (rain>0 || (code>=51 && code<=67) || code===80 || code===81) weather='rain';
  return {weather, temperature, cloud, rain, time:clock.format(new Date(time*1000)),
    haze: code===45 || code===48 ? .95 : .09 + cloud*.002 + Math.min(.35,rain*.15)};
}

export async function fetchConditions(signal,location={lat,lon}) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({latitude:location.lat, longitude:location.lon, timeformat:'unixtime',
    current:'temperature_2m,precipitation,weather_code,cloud_cover'});
  const response = await fetch(url, {signal, credentials:'omit', referrerPolicy:'no-referrer'});
  if (!response.ok) throw new Error('Weather HTTP '+response.status);
  return currentConditions((await response.json()).current);
}
