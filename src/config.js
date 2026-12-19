export const APP_VERSION = 'V-48.2026.12.19.13.52';

export const VIEW_META = [
  { key: 'sky', i18n: 'sky' },
  { key: 'air', i18n: 'aerial' },
  { key: 'tajamar', i18n: 'tajamar' },
  { key: 'river', i18n: 'river' },
  { key: 'street', i18n: 'street' },
  { key: 'andes', i18n: 'andes' },
  { key: 'hd', i18n: 'santiagoHd' },
  { key: 'station', i18n: 'station' },
  { key: 'cabincam', i18n: 'cabincam' },
  { key: 'busstop', i18n: 'busstop' },
  { key: 'park', i18n: 'park' },
  { key: 'helipad', i18n: 'helipad', hiddenInMenu: true }
];

export const MENU_VIEW_KEYS = VIEW_META.filter(v => !v.hiddenInMenu).map(v => v.key);
export const VIEW_I18N = Object.fromEntries(VIEW_META.map(v => [v.key, v.i18n]));

export const WEATHER_I18N = {
  clear: 'clear',
  cloud: 'cloud',
  rain: 'rain',
  heavy: 'heavyRain',
  storm: 'storm',
  snow: 'snow'
};

export const SCENE_SHORTCUTS = {
  sunset: { hour: 17 + 40 / 60, weather: 'clear', haze: 0.30, density: 0.72, rainClear: false, view: 'river', label: 'sunsetScene' },
  blue: { hour: 18 + 45 / 60, weather: 'clear', haze: 0.20, density: 0.68, rainClear: false, view: 'sky', label: 'blueScene' },
  storm: { hour: 17 + 10 / 60, weather: 'storm', haze: 0.52, density: 0.58, rainClear: false, view: 'sky', label: 'stormScene' },
  hd: { hour: 13.42, weather: 'clear', haze: 0.035, density: 0.60, rainClear: true, view: 'hd', label: 'santiagoHd' }
};

export const LANDMARK_INFO = [
  ['Gran Torre', 42, 292, 'La torre principal del complejo Costanera Center.', 'The main tower of the Costanera Center complex.'],
  ['World Trade', 48, 70, 'El WTC está en diagonal, junto a Nueva Tajamar y el canal San Carlos.', 'The WTC sits diagonally beside Nueva Tajamar and the San Carlos canal.'],
  ['Estación Tobalaba', 29, 15, 'Terminal del teleférico junto al canal San Carlos, entre Costanera Center y el WTC.', 'Cable-car terminus beside the San Carlos canal, between Costanera Center and the WTC.'],
  ['Parque Titanium', 65, 103, 'Tres torres de oficinas junto al Mapocho, separadas de la Gran Torre.', 'Three office towers beside the Mapocho, separate from Gran Torre.'],
  ['Titanium La Portada', 39, 193, 'Torre de oficinas con helipuerto sobre la coronación.', 'Office tower with a rooftop helipad.'],
  ['Hotel W Santiago', 40, 113, 'Hotel en el sector de El Golf. La maqueta destaca sus marcos de bronce y el letrero W en la azotea.', 'Hotel in El Golf. The model highlights its bronze frames and rooftop W sign.'],
  ['Torre de la Costanera', 26, 96, 'Una de las dos torres azules del sector Tajamar.', 'One of Tajamar’s two blue towers.'],
  ['Torre de Vitacura', 23, 88, 'Torre azul escalonada de avenida Vitacura, compañera de la Torre de la Costanera.', 'Stepped blue tower on Avenida Vitacura, paired with Torre de la Costanera.'],
  ['Costanera Center', 63, 25, 'El centro comercial a los pies de la Gran Torre Santiago.', 'Shopping center at the foot of Gran Torre Santiago.'],
  ['MUT', 44, 77, 'Mercado Urbano Tobalaba, con comercio y espacios públicos.', 'Mercado Urbano Tobalaba, with shops and public spaces.'],
  ['Wendy', 12, 5, 'Referencia de Encomenderos 300 en el sector Tajamar.', 'A neighborhood landmark at Encomenderos 300 in Tajamar.']
];
