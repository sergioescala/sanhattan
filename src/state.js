import { VIEW_I18N, WEATHER_I18N } from './config.js?v=65.2026.12.19.22.23';

const STORAGE_KEY = 'sanhattan.prefs.v1';

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function savePrefs(partial) {
  try {
    const next = { ...loadPrefs(), ...partial };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in private browsing or restricted contexts.
  }
}

export function parseUrlState(search = location.search) {
  const params = new URLSearchParams(search);
  const out = {};

  const view = params.get('view');
  if (view && VIEW_I18N[view]) out.view = view;

  const season = params.get('season');
  if (['auto', 'summer', 'autumn', 'winter', 'spring'].includes(season)) out.season = season;
  if (params.get('afterRain') === '1' && params.get('weather') === 'clear') out.rainClear = true;
  const weather = params.get('weather');
  if (weather && WEATHER_I18N[weather]) out.weather = weather;

  const hourRaw = params.get('hour');
  if (hourRaw !== null && hourRaw !== '') {
    const hour = Number(hourRaw);
    if (Number.isFinite(hour)) out.clock = ((hour % 24) + 24) % 24;
  }

  const hazeRaw = params.get('haze');
  if (hazeRaw !== null && hazeRaw !== '') {
    const haze = Number(hazeRaw);
    if (Number.isFinite(haze)) out.haze = Math.min(1, Math.max(0, haze > 1 ? haze / 100 : haze));
  }

  const densityRaw = params.get('density');
  if (densityRaw !== null && densityRaw !== '') {
    const density = Number(densityRaw);
    if (Number.isFinite(density)) out.density = Math.min(1, Math.max(0, density > 1 ? density / 100 : density));
  }

  const langRaw = params.get('lang');
  if (langRaw === 'en' || langRaw === 'es') out.lang = langRaw === 'en' ? 1 : 0;

  const qualityRaw = params.get('quality');
  if (['auto', 'low', 'med', 'high', 'ultra'].includes(qualityRaw)) out.quality = qualityRaw;

  const labelsRaw = params.get('labels');
  if (labelsRaw === '0' || labelsRaw === 'false') out.labels = false;
  if (labelsRaw === '1' || labelsRaw === 'true') out.labels = true;

  return out;
}

export function buildShareUrl({ view, clock, weather, season, rainClear, haze, density, lang }) {
  const url = new URL(location.href);
  url.search = '';
  url.searchParams.set('view', view);
  url.searchParams.set('hour', clock.toFixed(2));
  url.searchParams.set('weather', weather);
  if (season && season !== 'auto') url.searchParams.set('season', season);
  if (rainClear && weather === 'clear') url.searchParams.set('afterRain', '1');
  url.searchParams.set('haze', String(Math.round(haze * 100)));
  url.searchParams.set('density', String(Math.round(density * 100)));
  url.searchParams.set('lang', lang ? 'en' : 'es');
  return url.toString();
}
