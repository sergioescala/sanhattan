// Narrative phases (ES / EN) for each Parque O'Higgins 3D event.
// Each phase: [endProgress (0..1), titleEs, titleEn, subtitleEs, subtitleEn]
export const EVENT_STORIES = {
  parade: [
    [0.24, '11:00 · Inicio de la Gran Parada Militar', '11:00 · Great Military Parade begins', 'Columnas de honor desfilan frente a la Tribuna Oficial engalanada en la Elipse.', 'Ceremonial columns march past the decorated Official Grandstand on the Elipse.'],
    [0.52, 'Paso aéreo · Escuadrilla de helicópteros', 'Aerial pass · Helicopter formation', 'Seis helicópteros en formación V cruzan sobre la Elipse y el Movistar Arena.', 'Six helicopters in V-formation sweep over the Elipse and Movistar Arena.'],
    [0.80, 'Fuerza Aérea · F-16 y Halcones tricolor', 'Air Force · F-16 jets & Halcones tricolor', 'Cazas F-16 en formación delta y los Halcones trazan estelas blanco, azul y rojo.', 'F-16 fighters in delta formation and the Halcones paint white, blue and red trails.'],
    [1.01, 'Desfile final · Honor a las Glorias del Ejército', 'Closing salute · Glories of the Army', 'Las unidades cierran su paso por la explanada con la cordillera nevada de fondo.', 'Units complete their march across the esplanade with the snowy Andes behind.']
  ],
  concert: [
    [0.24, '20:30 · Previa en la explanada', '20:30 · Pre-show on the plaza', 'El público cruza desde Metro Parque O’Higgins; se enciende el anillo del Movistar Arena.', 'Fans stream across from Metro Parque O’Higgins as Movistar Arena’s crown ring lights up.'],
    [0.68, '21:15 · Show principal en la cúpula', '21:15 · Main show inside the dome', 'Reflectores volumétricos barren el cielo nocturno y la cúpula vibra con luces de concierto.', 'Volumetric searchlights sweep the night sky as the dome pulses with concert lighting.'],
    [1.01, '23:10 · Encore y salida hacia Línea 2', '23:10 · Encore and exit to Line 2', 'Destellos finales sobre el parque mientras aumentan los trenes en la estación.', 'Final bursts over the park as Line 2 trains step up frequency at the station.']
  ],
  fondas: [
    [0.25, '18 de Septiembre · Ramadas en la Elipse', 'Sept. 18 · Fondas on the Elipse', 'Se arman las carpas dieciocheras y flamean las guirnaldas tricolores sobre la explanada.', 'Fiestas Patrias pavilions open and tricolor pennants flutter across the Elipse.'],
    [0.72, 'Noche dieciochera en Parque O’Higgins', 'Fiestas Patrias night in the park', 'Luces cálidas de guirnalda, ambiente festivo y familias recorriendo las fondas.', 'Warm festoon lights, festive ambiance and crowds strolling through the fondas.'],
    [1.01, 'Cierre festivo sobre la Elipse', 'Festive finale over the Elipse', 'Estallan destellos luminosos sobre el parque con la cordillera recortada en la noche.', 'Celebratory bursts shimmer above the park with the Andes silhouetted against the night.']
  ],
  festival: [
    [0.26, 'Atardecer de festival en la Elipse', 'Festival sunset on the Elipse', 'Dos escenarios monumentales se iluminan frente a la explanada repleta.', 'Twin monumental stages ignite across the packed Elipse grounds.'],
    [0.74, 'Headliner · Pantallas y haces de luz', 'Headliner · LED screens and beams', 'Pantallas LED gigantes y columnas de luz sincronizadas con el Movistar Arena al fondo.', 'Giant LED backdrops and sweeping light beams with Movistar Arena glowing beyond.'],
    [1.01, 'Cierre de jornada · Regreso por Metro L2', 'Closing set · Heading home via Metro L2', 'Los haces bajan su cadencia mientras el público camina hacia la pasarela oriente.', 'Light beams ease down as festivalgoers stream east toward the Metro overpass.']
  ],
  rush: [
    [0.22, '18:30 · Hora punta en Autopista Central', '18:30 · Rush hour on Autopista Central', 'Flujo intenso bajo los pórticos TAG y andenes colmados en Estación Parque O’Higgins.', 'Heavy traffic under the TAG gantries and busy platforms at Parque O’Higgins station.'],
    [0.64, 'Cruce simultáneo en Línea 2', 'Simultaneous Line 2 train crossing', 'Trenes hacia Vespucio Norte y El Pino se detienen y abren puertas en paralelo.', 'Northbound and southbound trains pull in together and slide open their doors.'],
    [1.01, 'Despeje de pasarela y salida de trenes', 'Overpass surge and train departure', 'Los convoyes aceleran por el bandejón central mientras las luces de freno tiñen la autopista.', 'Trains accelerate along the median while brake lights line the sunken expressway.']
  ],
  sunset: [
    [0.45, 'Atardecer · luz dorada en el parque', 'Sunset · golden light over the park', 'El sol baja tras Club Hípico y Beauchef bañando la cúpula, los árboles y la cordillera.', 'Low sun behind Club Hípico and Beauchef washes the dome, treetops and Andes in gold.'],
    [0.84, 'Hora azul · despiertan Fantasilandia y el Arena', 'Blue hour · Fantasilandia and Arena glow', 'Se encienden Xtreme Fall, la Rueda de la Fortuna, el Movistar Arena y el Jardín Chino.', 'Xtreme Fall, the Ferris wheel, Movistar Arena and the Chinese Garden light up in stages.'],
    [1.01, 'Noche sobre Parque O’Higgins', 'Night over Parque O’Higgins', 'El parque iluminado bajo la Luna y el tránsito continuo de la Línea 2.', 'The illuminated park under the Moon alongside steady Line 2 trains.']
  ],
  eclipse: [
    [0.36, 'Eclipse · primer contacto', 'Eclipse · first contact', 'La Luna comienza a cubrir el disco solar sobre el poniente de Santiago.', 'The Moon begins to cross the solar disk over western Santiago.'],
    [0.47, 'Crepúsculo súbito en el parque', 'Sudden twilight over the park', 'Cae la luminosidad y se encienden los faroles automáticos y luces de Fantasilandia.', 'Daylight drops sharply and automatic park lamps and ride lights switch on.'],
    [0.61, 'Totalidad · corona solar', 'Totality · solar corona', 'Máximo oscurecimiento: brillan la corona solar y las primeras estrellas.', 'Maximum obscuration: the solar corona and early stars appear.'],
    [1.01, 'Regreso de la luz', 'Daylight returns', 'El Sol reaparece lentamente y el parque recupera la luz de la tarde.', 'The Sun slowly re-emerges and afternoon daylight returns to the park.']
  ],
  quake27f: [
    [0.12, '03:34 · Ondas P (simulación 27F)', '03:34 · P-waves (27F simulation)', 'Primeras vibraciones en la madrugada; se detienen los trenes del Metro y el tráfico.', 'Initial pre-dawn tremors reach the valley; Metro trains and highway traffic brake.'],
    [0.37, '27F · Sacudida principal', '27F · Main shaking', 'Oscilación fuerte en Xtreme Fall, torres vecinas y cortes de energía por sectores.', 'Strong sway across Xtreme Fall, nearby towers and rolling sector power outages.'],
    [0.49, 'Disminuye el movimiento', 'Shaking subsides', 'Las estructuras se estabilizan; vecinos y público se dirigen a la zona segura.', 'Structures settle as residents and visitors head to the open safety zone.'],
    [1.01, 'Punto de encuentro en la Elipse', 'Assembly point on the Elipse', 'Respuesta simulada en la explanada: Carabineros, SAMU, Bomberos y helicóptero de apoyo.', 'Simulated response on the Elipse: police, EMS, fire truck and aerial support helicopter.']
  ],
  quakeDay: [
    [0.12, '15:30 · Ondas P (sismo diurno)', '15:30 · P-waves (daytime quake)', 'Primeras vibraciones a plena luz del día; los trenes de Línea 2 detienen su marcha.', 'Initial tremors in full daylight; Metro Line 2 trains come to a safety halt.'],
    [0.37, 'Sismo fuerte · Sacudida principal', 'Strong quake · Main shaking', 'Oscilación visible en Xtreme Fall, la Rueda de la Fortuna y el entorno de Beauchef.', 'Clear sway across Xtreme Fall, the Ferris wheel and surrounding Beauchef buildings.'],
    [0.49, 'Disminuye el movimiento', 'Shaking subsides', 'El movimiento cede; comienza la evacuación ordenada hacia la Elipse del Parque.', 'Shaking eases as organized evacuation begins toward the open Elipse grounds.'],
    [1.01, 'Respuesta diurna en la Elipse', 'Daytime response on the Elipse', 'Punto de encuentro activo a plena vista: Carabineros, SAMU, Bomberos y helicóptero.', 'Assembly point active in daylight: police, EMS, fire truck and rescue helicopter.']
  ],
  blackout: [
    [0.20, 'Falla en subestación Santiago Centro', 'Santiago Centro substation fault', 'Caída de tensión en el borde oriente; comienzan a apagarse cuadras de Av. Matta.', 'Voltage drop on the eastern edge triggers outages along Av. Matta.'],
    [0.52, 'Apagón en cascada sobre el parque', 'Cascading outage across the park', 'Se apagan Movistar Arena, Fantasilandia y los faroles; quedan faros y respaldo del Metro.', 'Movistar Arena, Fantasilandia and park lamps go dark; headlights and Metro backup remain.'],
    [0.72, 'Respaldo de emergencia', 'Emergency backup power', 'Solo balizas rojas, luces vehiculares y emergencia en andenes mantienen brillo.', 'Only aviation beacons, vehicle headlights and station emergency lights stay lit.'],
    [1.01, 'Reposición escalonada del servicio', 'Staged power restoration', 'Vuelve la energía por sectores iluminando nuevamente el parque y sus atracciones.', 'Power returns sector by sector, relighting the park and its attractions.']
  ]
};

export function getStoryBeat(key, progress, lang) {
  const beats = EVENT_STORIES[key];
  if (!beats) return null;
  const beat = beats.find(b => progress <= b[0]) || beats[beats.length - 1];
  return {
    title: beat[1 + lang],
    subtitle: beat[3 + lang]
  };
}
