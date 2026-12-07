export const APP_VERSION = 'V-1.2026.12.07.15.00';

export const VIEW_META = [
  { key: 'park', i18n: 'parkView' },
  { key: 'air', i18n: 'aerial' },
  { key: 'arena', i18n: 'arenaView' },
  { key: 'fantasilandia', i18n: 'fantasilandiaView' },
  { key: 'metro', i18n: 'metroView' },
  { key: 'elipse', i18n: 'elipseView' },
  { key: 'laguna', i18n: 'lagunaView' },
  { key: 'pueblito', i18n: 'pueblitoView' },
  { key: 'street', i18n: 'street' },
  { key: 'andes', i18n: 'andes' }
];

export const MENU_VIEW_KEYS = VIEW_META.map(v => v.key);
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
  sunset: { hour: 17.75, weather: 'clear', haze: 0.24, density: 0.65, rainClear: false, view: 'park', label: 'sunsetScene' },
  blue: { hour: 19.25, weather: 'clear', haze: 0.18, density: 0.68, rainClear: false, view: 'fantasilandia', label: 'blueScene' },
  night: { hour: 21.25, weather: 'clear', haze: 0.19, density: 0.60, rainClear: false, view: 'arena', label: 'nightScene' },
  storm: { hour: 17.25, weather: 'storm', haze: 0.50, density: 0.55, rainClear: false, view: 'park', label: 'stormScene' },
  hd: { hour: 13.5, weather: 'clear', haze: 0.035, density: 0.62, rainClear: true, view: 'andes', label: 'santiagoHd' }
};

export const LANDMARK_INFO = [
  ['Movistar Arena', 64, 38, 'La cúpula geodésica más emblemática de Santiago para conciertos y espectáculos, conectada directo al acceso oriente del parque.', "Santiago's iconic ribbed dome for concerts and live shows, linked directly to the park's eastern promenade."],
  ['Fantasilandia', 72, 34, 'El clásico parque de diversiones en el borde norponiente: montaña rusa con loop, Rueda de la Fortuna, Evolution y luces nocturnas.', "The classic amusement park on the northwest corner: looping roller coaster, Ferris wheel, pendulum ride and night lights."],
  ["Metro Parque O'Higgins", 44, 18, 'Estación de la Línea 2 a cielo abierto en el bandejón central de la Autopista Central, unida al parque mediante pasarela peatonal.', 'Open-air Line 2 station in the Autopista Central median, connected to the park via an elevated pedestrian overpass.'],
  ['Elipse', 95, 22, 'La gran explanada ovalada del parque, escenario de la Parada Militar, las fondas dieciocheras y festivales musicales.', 'The grand oval esplanade hosting the Military Parade, Fiestas Patrias fondas and major music festivals.'],
  ['Laguna', 56, 14, 'Laguna navegable con botes a pedal, embarcadero de madera e islote central arbolado.', 'Boating lagoon with pedal boats, wooden jetty and tree-lined central island.'],
  ['Pueblito', 48, 16, 'Conjunto de patios, tejas coloniales, artesanía y restaurantes tradicionales en el sector suroriente del parque.', 'Cluster of colonial tiled pavilions, crafts and traditional restaurants in the southeastern park sector.'],
  ['Teatro La Cúpula', 34, 18, 'Pabellón escénico de cúpula blanca junto a los senderos oriente y el Pueblito.', 'Distinctive white domed theater pavilion beside the eastern paths and Pueblito.'],
  ['Autopista Central', 42, 16, 'Eje Ruta 5 Sur en trinchera abierta bordeando el parque, flanqueando las vías de la Línea 2 del Metro.', 'Ruta 5 South expressway in an open trench bordering the park alongside Metro Line 2 tracks.'],
  ['Estación Rondizzoni', 36, 16, 'Estación vecina hacia el sur en la Línea 2, junto al puente de Av. Rondizzoni.', 'Neighboring Line 2 station to the south, beside the Av. Rondizzoni overpass.'],
  ['Barrio Beauchef', 48, 28, 'Campus Beauchef de la Facultad de Ingeniería (U. de Chile) y entorno urbano al poniente de Fantasilandia.', 'Beauchef engineering campus (University of Chile) and urban blocks west of Fantasilandia.']
];
