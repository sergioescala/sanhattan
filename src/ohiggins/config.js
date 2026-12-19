export const APP_VERSION = 'V-39.2026.12.19.13.52';

export const VIEW_META = [
  { key: 'park', i18n: 'parkView' },
  { key: 'air', i18n: 'aerial' },
  { key: 'arena', i18n: 'arenaView' },
  { key: 'fantasilandia', i18n: 'fantasilandiaView' },
  { key: 'metro', i18n: 'metroView' },
  { key: 'elipse', i18n: 'elipseView' },
  { key: 'jardin', i18n: 'jardinView' },
  { key: 'hipico', i18n: 'hipicoView' },
  { key: 'militar', i18n: 'militarView' },
  { key: 'laguna', i18n: 'lagunaView' },
  { key: 'pueblito', i18n: 'pueblitoView' },
  { key: 'street', i18n: 'street' },
  { key: 'skyline', i18n: 'skylineView' },
  { key: 'andes', i18n: 'andes' },
  { key: 'piscina', i18n: 'poolView' },
  { key: 'museo', i18n: 'museumView' },
  { key: 'cupula', i18n: 'cupulaView' },
  { key: 'flight', i18n: 'flightView' },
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
  ['Torre Entel', 26, 122, 'Torre de telecomunicaciones reconocible por su fuste de hormigón, anillos y antena. La maqueta recrea el emblema azul y naranja.', 'Telecommunications tower with a concrete shaft, stacked rings and antenna. The model recreates its blue and orange emblem.'],
  ['Torre Telefónica', 47, 132, 'También conocida como Torre Movistar, su silueta en Plaza Baquedano recuerda a un celular de los noventa.', 'Also known as the Movistar Tower, its silhouette by Plaza Baquedano evokes a 1990s mobile phone.'],
  ['Gran Torre Santiago', 57, 277, 'Torre en el complejo Costanera Center, con muros vidriados que se estrechan y una corona abierta.', 'The Costanera Center tower, with narrowing glass walls and an open crown.'],
  ['Movistar Arena', 64, 38, 'La cúpula geodésica más emblemática de Santiago para conciertos y espectáculos, conectada directo al acceso oriente del parque.', "Santiago's iconic ribbed dome for concerts and live shows, linked directly to the park's eastern promenade."],
  ['Fantasilandia', 76, 58, 'El clásico parque de diversiones en el borde norponiente: montaña rusa con loop, Rueda de la Fortuna, Xtreme Fall, Evolution y luces nocturnas.', 'The classic amusement park on the northwest corner: looping roller coaster, Ferris wheel, Xtreme Fall drop tower, pendulum ride and night lights.'],
  ["Metro Parque O'Higgins", 44, 18, 'Estación de la Línea 2 a cielo abierto en el bandejón central de la Autopista Central, unida al parque mediante pasarela peatonal.', 'Open-air Line 2 station in the Autopista Central median, connected to the park via an elevated pedestrian overpass.'],
  ['Elipse', 95, 22, 'La gran explanada ovalada del parque, escenario de la Parada Militar del 19 de septiembre, las fondas dieciocheras y festivales musicales.', 'The grand oval esplanade hosting the Sept. 19 Military Parade, Fiestas Patrias fondas and major music festivals.'],
  ['Jardín Chino', 34, 15, 'Pabellón de la Amistad Chino-Chilena dentro del parque: pagoda roja de doble alero, estanque reflectante y puente curvo.', 'Chinese-Chilean Friendship Pavilion inside the park: double-eaved red pagoda, reflecting pond and arched bridge.'],
  ['Club Hípico', 110, 32, 'Histórico hipódromo de 1869 al poniente del parque, con su edificio patrimonial neoclásico de tres cúpulas y gran pista de césped.', 'Historic 1869 racecourse west of the park, featuring its French neoclassical three-domed grandstand and grand turf oval.'],
  ['Ejército Bicentenario', 85, 30, 'Edificio corporativo del Ejército de Chile sobre el eje Blanco Encalada / Tupper, con fachada rítmica de piedra y cristal.', 'Chilean Army Bicentenario headquarters on Av. Blanco Encalada / Tupper, with a rhythmic stone-and-glass facade.'],
  ['Museo Histórico Militar', 64, 22, 'Ex Escuela Militar de arquitectura neoclásica en Av. Blanco Encalada, frente al borde norte del parque.', 'Former Military Academy of neoclassical brick-and-stone architecture on Av. Blanco Encalada, facing the northern edge of the park.'],
  ['Campus Beauchef', 56, 30, 'Facultad de Ciencias Físicas y Matemáticas (U. de Chile): edificio patrimonial Beauchef 850 y complejo acristalado Beauchef 851.', 'University of Chile Engineering campus: historic Beauchef 850 building paired with the modern glazed Beauchef 851 complex.'],
  ['Piscina Municipal', 44, 12, 'Tradicional piscina olímpica de verano en el sector surponiente del Parque O’Higgins, junto a la Elipse y la Laguna.', 'Classic summer Olympic swimming pool in the southwestern quadrant of Parque O’Higgins, beside the Elipse and Lagoon.'],
  ['Laguna', 56, 14, 'Laguna navegable con botes a pedal, embarcadero de madera, puente curvo e islote central arbolado.', 'Boating lagoon with pedal boats, wooden jetty, curved footbridge and tree-lined central island.'],
  ['Pueblito', 48, 16, 'Conjunto de patios, tejas coloniales, artesanía y restaurantes tradicionales en el sector suroriente del parque.', 'Cluster of colonial tiled pavilions, crafts and traditional restaurants in the southeastern park sector.'],
  ['Teatro La Cúpula', 34, 18, 'Pabellón escénico de cúpula blanca junto a los senderos oriente y el Pueblito.', 'Distinctive white domed theater pavilion beside the eastern paths and Pueblito.'],
  ['Autopista Central', 42, 16, 'Eje Ruta 5 Sur en trinchera abierta con pórticos TAG y señalética aérea, flanqueando las vías de la Línea 2 del Metro.', 'Ruta 5 South expressway in an open trench with TAG toll gantries and overhead signage flanking Metro Line 2 tracks.']
];
