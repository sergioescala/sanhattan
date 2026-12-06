# Sanhattan 3D

**[Abrir Sanhattan 3D en GitHub Pages](https://sergioescala.github.io/sanhattan/)**

Una maqueta interactiva del distrito financiero de Santiago de Chile entre el río Mapocho, el cerro San Cristóbal y la cordillera. La vista inicial parte al atardecer. Los hitos incluyen la Gran Torre Santiago, Titanium La Portada, Parque Titanium y el entorno de El Golf. La ubicación y los volúmenes son interpretativos: no es un plano topográfico ni una copia a escala de cada edificio.

## Versiones

Formato: `V-N.AAAA.MM.DD.HH.mm`, en hora local de Santiago (24 h). El sello de la portada identifica la versión que está cargada.

- **V-2.2026.12.06.01.49**: perfiles y fachadas más variados, una ribera más detallada y nuevo relieve de la cordillera.
- **V-1.2026.12.06.01.39**: primera escena interactiva.

## Detalles de la maqueta

La Gran Torre tiene un perfil facetado inspirado en la [descripción de sus arquitectos](https://pcparch.com/work/gran-torre-santiago); las fachadas de oficinas y la corona del mirador cambian con la luz. El resto del barrio mezcla edificios escalonados, azoteas técnicas, balcones y techos inclinados. La ribera tiene taludes, veredas y una ciclovía estilizada; en el fondo, las quebradas y las manchas de nieve se generan con el relieve. Las ubicaciones y proporciones del entorno siguen siendo aproximadas.

## Cómo explorar

- Arrastra para orbitar; usa la rueda o pellizca para acercarte. Usa Shift + arrastre, clic derecho o dos dedos para desplazar.
- Elige **Skyline**, **Aérea**, **Mapocho**, **Nivel calle** o **Cordillera**. **Cinemática** enlaza las vistas; vuelve a tomar control arrastrando.
- Cambia la hora para ver cómo evoluciona la luz y se encienden oficinas y vehículos. **Reloj en marcha** activa el avance automático. Ajusta bruma, tráfico, clima y calidad en **Controles**.
- **Pausa** detiene el tiempo de la simulación sin bloquear la cámara. **Capturar PNG** descarga la vista sin controles. Puedes ocultar la interfaz, cambiar entre español e inglés o usar pantalla completa si el navegador la admite.
- Teclado: **1–5** cambia de vista, **flechas** orbitan, **+ / −** acercan y alejan, **Espacio** pausa y **H** oculta la interfaz. Si el sistema pide movimiento reducido, la simulación empieza en pausa.

## Proyecto

Todo el contenido propio está en `index.html`: estilos, iluminación, cielo, agua, lluvia, terreno, fachadas, geometría y animación. Los únicos recursos externos son [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) y OrbitControls desde jsDelivr con versión fija. Requiere WebGL 2 y conexión al CDN. No usa mapas de terceros, claves, backend, npm ni pasos de compilación.

La ciudad tiene geometría reproducible con semilla fija. Los vehículos siguen carriles y reaccionan a semáforos; el tráfico es estilizado y no reproduce condiciones reales. La escena agrupa objetos repetidos en instancias, limita la densidad de píxeles y ajusta resolución, sombras y lluvia según la carga. El rendimiento depende del dispositivo. Para medir la escena, se puede añadir `?diagnostics` a la URL y consultar `sceneMetrics` en la consola.

Para probar en local, sirve esta carpeta por HTTP (por ejemplo con `python -m http.server 8000`) y abre `http://localhost:8000`. Para publicar el proyecto, en [Settings → Pages](https://github.com/sergioescala/sanhattan/settings/pages) selecciona **Deploy from a branch → main → / (root)**. Véase la [documentación de GitHub Pages](https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
