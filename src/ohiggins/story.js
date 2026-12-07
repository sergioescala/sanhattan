// Narrative phases (ES / EN) for each Parque O'Higgins 3D event.
// Each phase: [endProgress (0..1), titleEs, titleEn, subtitleEs, subtitleEn]
export const EVENT_STORIES = {
  concert: [
    [0.24, '20:30 · Previa en la explanada', '20:30 · Pre-show on the plaza', 'El público cruza desde Metro Parque O’Higgins; se enciende el anillo del Movistar Arena.', 'Fans stream across from Metro Parque O’Higgins as Movistar Arena’s crown ring lights up.'],
    [0.68, '21:15 · Show principal en la cúpula', '21:15 · Main show inside the dome', 'Reflectores barren el cielo santiaguino y la cúpula vibra con luces de concierto.', 'Searchlights sweep the Santiago night sky as the dome pulses with concert lighting.'],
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
    [0.22, '18:30 · Hora punta en Autopista Central', '18:30 · Rush hour on Autopista Central', 'Flujo intenso en la Ruta 5 Sur y andenes colmados en Estación Parque O’Higgins.', 'Heavy traffic on Ruta 5 South and busy platforms at Parque O’Higgins station.'],
    [0.64, 'Cruce simultáneo en Línea 2', 'Simultaneous Line 2 train crossing', 'Trenes hacia Vespucio Norte y El Pino se detienen y abren puertas en paralelo.', 'Northbound and southbound trains pull in together and open their doors.'],
    [1.01, 'Despeje de pasarela y salida de trenes', 'Overpass surge and train departure', 'Los convoyes aceleran por el bandejón central mientras las luces de freno tiñen la autopista.', 'Trains accelerate along the median while brake lights line the sunken expressway.']
  ],
  sunset: [
    [0.45, 'Atardecer · luz dorada en el parque', 'Sunset · golden light over the park', 'El sol baja tras Beauchef y baña la cúpula, los árboles y la cordillera.', 'Low sun behind Beauchef washes the dome, treetops and Andes in gold.'],
    [0.84, 'Hora azul · despiertan Fantasilandia y el Arena', 'Blue hour · Fantasilandia and Arena glow', 'Se encienden la Rueda de la Fortuna, el anillo del Movistar Arena y la estación del Metro.', 'The Ferris wheel, Movistar Arena ring and Metro station illuminate in stages.'],
    [1.01, 'Noche sobre Parque O’Higgins', 'Night over Parque O’Higgins', 'El parque iluminado bajo la Luna y el tránsito continuo de la Línea 2.', 'The illuminated park under the Moon alongside steady Line 2 trains.']
  ],
  quake: [
    [0.14, 'Ondas P · primeras vibraciones', 'P-waves · initial tremors', 'El tráfico en Autopista Central reduce velocidad y las estructuras comienzan a vibrar.', 'Autopista Central traffic brakes as structures begin to vibrate.'],
    [0.52, 'Sacudida principal en Santiago', 'Main shaking across Santiago', 'Oscilan la Rueda de la Fortuna, los pórticos, edificios vecinos y luminarias del parque.', 'The Ferris wheel, towers, neighboring buildings and park lamps sway visibly.'],
    [0.74, 'Amortiguación y pausa preventiva', 'Shaking subsides · safety hold', 'Los trenes del Metro L2 se detienen por protocolo y la ciudad recupera la calma.', 'Metro Line 2 trains hold in place by protocol as the valley settles.'],
    [1.01, 'Reanudación gradual en el sector', 'Gradual resumption in the sector', 'Vuelve la circulación en Autopista Central y se restablecen las luces del parque.', 'Traffic resumes on Autopista Central and park lighting stabilizes.']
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
