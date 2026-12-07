// Narrative phases (ES / EN) for each Sanhattan 3D event.
// Each phase: [endProgress (0..1), titleEs, titleEn, subtitleEs, subtitleEn]
export const EVENT_STORIES = {
  sunset: [
    [0.47, 'Atardecer · cae la luz', 'Sunset · daylight fades', 'La luz cálida tiñe la cordillera y las fachadas de vidrio.', 'Warm light washes across the Andes and glass towers.'],
    [0.87, 'Hora azul · se enciende Sanhattan', 'Blue hour · Sanhattan lights up', 'Oficinas, avenidas y balizas cobran vida por etapas.', 'Offices, avenues and beacons switch on in stages.'],
    [1.01, 'Noche sobre Santiago', 'Night over Santiago', 'El distrito financiero iluminado bajo la Luna.', 'The illuminated financial district under the Moon.']
  ],
  eclipse: [
    [0.36, 'Eclipse · primer contacto', 'Eclipse · first contact', 'La Luna comienza a cubrir el disco solar sobre el poniente.', 'The Moon begins to cross the solar disk in the west.'],
    [0.46, 'Crepúsculo súbito', 'Sudden twilight', 'Cae la luminosidad y se encienden los faroles automáticos.', 'Daylight drops sharply and automatic streetlamps turn on.'],
    [0.60, 'Totalidad · corona solar', 'Totality · solar corona', 'Máximo oscurecimiento: brillan la corona y las primeras estrellas.', 'Maximum obscuration: the corona and early stars appear.'],
    [1.01, 'Regreso de la luz', 'Daylight returns', 'El Sol reaparece lentamente y la ciudad recupera el día.', 'The Sun slowly re-emerges and daylight returns to the city.']
  ],
  quake27f: [
    [0.11, '03:34 · Ondas P (simulación)', '03:34 · P-waves (simulation)', 'Primeras vibraciones en la madrugada; el tráfico comienza a detenerse.', 'Initial pre-dawn tremors reach the valley; traffic begins to brake.'],
    [0.36, '27F · Sacudida principal', '27F · Main shaking', 'Oscilación fuerte en las torres y cortes de energía en sectores.', 'Strong tower sway and localized power outages across sectors.'],
    [0.48, 'Disminuye el movimiento', 'Shaking subsides', 'Las estructuras amortiguan el vaivén; comienzan las evacuaciones.', 'Structures settle as evacuations begin at street level.'],
    [1.01, 'Respuesta al pie del Costanera', 'Response at Costanera street level', 'Punto de encuentro activo: Carabineros, SAMU, Bomberos y apoyo aéreo.', 'Assembly point active: police, EMS, fire and aerial support arrive.']
  ],
  quakeDay: [
    [0.11, '15:30 · Ondas P (sismo diurno)', '15:30 · P-waves (daytime quake)', 'Primeras vibraciones a plena luz del día; los vehículos reducen velocidad.', 'Initial tremors in full daylight; vehicles begin to brake.'],
    [0.36, 'Sismo fuerte · Sacudida principal', 'Strong quake · Main shaking', 'Oscilación visible en Gran Torre, Titanium y el skyline completo.', 'Clear structural sway across Gran Torre, Titanium and the skyline.'],
    [0.48, 'Disminuye el movimiento', 'Shaking subsides', 'Las torres recuperan su vertical; comienza la evacuación ordenada.', 'Towers settle back to plumb as organized evacuation begins.'],
    [1.01, 'Respuesta diurna al pie del Costanera', 'Daytime response at Costanera', 'Punto de encuentro a plena vista: Carabineros, SAMU, Bomberos y helicóptero.', 'Assembly point in full daylight: police, EMS, fire and helicopter arrive.']
  ],
  blackout: [
    [0.18, 'Falla en subestación oriente', 'East substation fault', 'Caída de tensión en el sector alto; comienzan los cortes.', 'Voltage drop in the eastern sector triggers cascading outages.'],
    [0.48, 'Corte en cascada', 'Rolling outage', 'El apagón avanza por Las Condes y Providencia; semáforos sin energía.', 'Darkness sweeps across Las Condes and Providencia; signals go dark.'],
    [0.67, 'Respaldo de emergencia', 'Emergency backup', 'Solo balizas aéreas, vehículos y luces de respaldo mantienen brillo.', 'Only aviation beacons, headlights and backup power remain lit.'],
    [1.01, 'Reposición por sectores', 'Grid restoration', 'La red eléctrica vuelve de forma escalonada sobre Sanhattan.', 'Power returns sector by sector across Sanhattan.']
  ],
  flood: [
    [0.22, 'Lluvia intensa en precordillera', 'Heavy foothill rain', 'Aumenta el caudal del Mapocho arrastrando sedimento hacia el poniente.', 'Mapocho flow surges westward carrying muddy foothill sediment.'],
    [0.46, 'Nivel crítico en la ribera', 'Critical river level', 'El cauce roza los muros de contención frente a Costanera.', 'Rising water reaches the embankment walls beside Costanera.'],
    [0.77, 'Desborde sobre Av. Andrés Bello', 'Overflow onto Av. Andrés Bello', 'El agua rebalsa un tramo bajo hacia la calzada; el tráfico frena.', 'Water spills onto the riverside roadway; traffic slows down.'],
    [1.01, 'Descenso gradual del caudal', 'Flow receding', 'Cede la crecida y comienza a despejarse la ribera.', 'The surge eases and the riverside avenue begins to clear.']
  ],
  wind: [
    [0.25, 'Ráfaga en el canal San Carlos', 'Gust along San Carlos canal', 'Aumenta la intensidad del viento entre las torres de Tobalaba.', 'Wind picks up sharply between the towers of Tobalaba.'],
    [0.72, 'Racha máxima en Tobalaba', 'Peak gust at Tobalaba', 'Banderas, árboles y cabinas del teleférico acusan el viento.', 'Flags, tree crowns and cable-car gondolas sway in the gust.'],
    [1.01, 'Amortiguación del viento', 'Gust subsides', 'Las rachas ceden y la suspensión del teleférico se estabiliza.', 'Gusts ease and the cable-car suspension settles.']
  ],
  rush: [
    [0.18, '18:30 · Hora punta en Vitacura', '18:30 · Rush hour on Vitacura', 'Fila formada junto a la franja táctil del paradero Red.', 'Commuters queue along the tactile paving at the Red bus stop.'],
    [0.38, 'Aproximación de micro Red', 'Red bus approaching', 'El bus se acerca a la bahía entre tráfico denso de tarde.', 'The bus pulls toward the bay through heavy evening traffic.'],
    [0.78, 'Bajada y abordaje', 'Alighting and boarding', 'Primero descienden pasajeros y luego sube la fila por delante.', 'Passengers alight first, then the queue boards at the front door.'],
    [1.01, 'Salida hacia el poniente', 'Departing westward', 'La micro retoma la pista mientras los peatones cruzan en verde.', 'The bus merges back into traffic as pedestrians cross on green.']
  ],
  flight: [
    [0.36, 'Aproximación al helipuerto', 'Helipad approach', 'Aeronave ingresando por el corredor del Mapocho hacia Titanium.', 'Aircraft approaching Titanium La Portada along the Mapocho corridor.'],
    [0.50, 'Descenso vertical', 'Vertical descent', 'Alineación final sobre la plataforma en la coronación de la torre.', 'Final alignment over the rooftop helipad on the tower crown.'],
    [0.62, 'En plataforma · ralentí', 'On helipad · idle', 'Detención breve en Titanium; los rotores bajan a ralentí.', 'Brief stop on Titanium; rotors slow down to idle.'],
    [1.01, 'Despegue y alejamiento', 'Takeoff and departure', 'Aceleración de rotores y salida sobre el skyline de Sanhattan.', 'Rotors spool up and the helicopter departs over the skyline.']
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
