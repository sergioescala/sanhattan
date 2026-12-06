# Sanhattan 3D

**[Abrir Sanhattan 3D en GitHub Pages](https://sergioescala.github.io/sanhattan/)**

Una maqueta interactiva del distrito financiero de Santiago de Chile entre el río Mapocho, el cerro San Cristóbal y la cordillera. La vista inicial parte al atardecer. Los hitos incluyen la Gran Torre Santiago, Titanium La Portada, Parque Titanium y el entorno de El Golf. La ubicación y los volúmenes son interpretativos: no es un plano topográfico ni una copia a escala de cada edificio.

## Versiones

Formato: `V-N.AAAA.MM.DD.HH.mm`, en hora local de Santiago (24 h). El sello de la portada identifica la versión que está cargada.

- **V-4.2026.12.06.01.59**: World Trade Center Santiago, estación Canal San Carlos y cabinas animadas del Teleférico Bicentenario. [Captura](capturas/V-4.2026.12.06.01.59.jpg)
- **V-3.2026.12.06.01.56**: perspectiva y torres contrastadas con fotos, peatones con paso animado, buses Red y nieve opcional acumulativa. [Captura](capturas/V-3.2026.12.06.01.56.jpg)
- **V-2.2026.12.06.01.49**: perfiles y fachadas más variados, una ribera más detallada y nuevo relieve de la cordillera. [Captura](capturas/V-2.2026.12.06.01.49.jpg)
- **V-1.2026.12.06.01.39**: primera escena interactiva. [Captura](capturas/V-1.2026.12.06.01.39.jpg)

<details>
<summary>Comparar capturas del skyline (17:40)</summary>

**V-4.2026.12.06.01.59**  
![Sanhattan, captura de la cuarta versión](capturas/V-4.2026.12.06.01.59.jpg)

**V-3.2026.12.06.01.56**  
![Sanhattan, captura de la tercera versión](capturas/V-3.2026.12.06.01.56.jpg)

**V-2.2026.12.06.01.49**  
![Sanhattan, captura de la segunda versión](capturas/V-2.2026.12.06.01.49.jpg)

**V-1.2026.12.06.01.39**  
![Sanhattan, captura de la primera versión](capturas/V-1.2026.12.06.01.39.jpg)

</details>

## Detalles de la maqueta

La Gran Torre se modela como un obelisco de fachadas facetadas, según [sus arquitectos](https://pcparch.com/work/gran-torre-santiago). Titanium La Portada tiene un perfil más redondeado y ancho, y las tres torres de [Parque Titanium](https://aslarquitectos.com/portfolio-item/parque-titanium/) comparten el zócalo verde. Las ubicaciones y proporciones del entorno siguen siendo aproximadas. No se usan fotos como texturas: las capturas del historial son renders de la escena. La estación Canal San Carlos y el tramo de teleférico visible cerca de Costanera se muestran como reconstrucción aproximada, no como indicación de servicio.

### Referencias y pauta de iteración

- [World Trade Centers Association: WTC Santiago](https://www.wtca.org/locations/world-trade-center-santiago) y [fotografía de Rodrigo Fernández](https://commons.wikimedia.org/wiki/File:Edificio_World_Trade_Center_f00.jpg), para distinguir el pórtico claro, el paño de vidrio y el volumen central.
- [MOP: plano y fotografías del Teleférico Bicentenario](https://concesiones.mop.gob.cl/uploads/sites/4/2026/10/Informe-Ejecutivo_Teleferico-Bicentenario-agosto2026.pdf), para la estación Canal San Carlos, los pilares y el cambio de dirección. Solo se ha recreado el tramo visible cerca del sector; no están modeladas todas las estaciones ni se usa esta animación para indicar el estado del servicio.

- [AlexVanHeusen: perfil desde cerro San Cristóbal](https://commons.wikimedia.org/wiki/File:Sanhattan_desde_el_Cerro_San_Crist%C3%B3bal,_Santiago_de_Chile.jpg), para la silueta, el horizonte y las alturas aparentes.
- [WeHaKa: perspectiva desde Chacarillas](https://commons.wikimedia.org/wiki/File:Sanhattan_2013_a.jpg), para contrastar Gran Torre, Titanium y los volúmenes curvos del Parque Titanium. Es una foto histórica, con obras todavía en construcción.
- [Rjcastillo: vista desde puente Padre Letelier](https://commons.wikimedia.org/wiki/File:Vista_Costanera_Center.jpg), para observar caída y pendientes del cauce y proporciones de la Gran Torre a baja altura. Su iluminación muestra una celebración de 2016, no el aspecto habitual.
- [DTPM: manual gráfico de buses Red](https://www.dtpm.cl/descargas/manuales/MNGCap3_Buses%20Red_Sept2024_291124.pdf), para colores, ventanales y señalética vehicular. Los recorridos de la escena son simulados.

En cada iteración, toma primero una foto identificable y aproxima su punto de vista y hora. Compara la silueta de las torres, sus alturas aparentes, el ancho del cauce, la posición del horizonte y la escala de peatones y vehículos. Corrige primero la diferencia más notoria; prueba desde cerca para comprobar que la geometría se sostiene sin depender del ángulo. Mantén la simulación responsiva y registra lo que sigue siendo interpretativo. Prioriza similitud fotográfica, no más elementos por sí solos.

## Cómo explorar

- Arrastra para orbitar; usa la rueda o pellizca para acercarte. Usa Shift + arrastre, clic derecho o dos dedos para desplazar.
- Elige **Skyline**, **Aérea**, **Mapocho**, **Nivel calle**, **Cordillera** o **Teleférico**. **Cinemática** enlaza las vistas; vuelve a tomar control arrastrando.
- Cambia la hora para ver cómo evoluciona la luz y se encienden oficinas y vehículos. **Reloj en marcha** activa el avance automático. Ajusta bruma, tráfico, clima y calidad en **Controles**. **Nieve** es un escenario opcional: cae y se acumula por etapas en veredas, techos y asfalto; el tránsito deja franjas menos cubiertas. Al cambiar de clima, la cobertura baja gradualmente.
- **Pausa** detiene el tiempo de la simulación sin bloquear la cámara. **Capturar PNG** descarga la vista sin controles. Puedes ocultar la interfaz, cambiar entre español e inglés o usar pantalla completa si el navegador la admite.
- Teclado: **1–6** cambia de vista, **flechas** orbitan, **+ / −** acercan y alejan, **Espacio** pausa y **H** oculta la interfaz. Si el sistema pide movimiento reducido, la simulación empieza en pausa.

## Proyecto

Todo el contenido propio está en `index.html`: estilos, iluminación, cielo, agua, lluvia, terreno, fachadas, geometría y animación. Los únicos recursos externos son [Three.js r180](https://github.com/mrdoob/three.js/tree/r180) y OrbitControls desde jsDelivr con versión fija. Requiere WebGL 2 y conexión al CDN. No usa mapas de terceros, claves, backend, npm ni pasos de compilación.

La ciudad tiene geometría reproducible con semilla fija. Los vehículos siguen carriles y reaccionan a semáforos; el tráfico es estilizado y no reproduce condiciones reales. La escena agrupa objetos repetidos en instancias, limita la densidad de píxeles y ajusta resolución, sombras y lluvia según la carga. El rendimiento depende del dispositivo. Para medir la escena, se puede añadir `?diagnostics` a la URL y consultar `sceneMetrics` en la consola.

Para probar en local, sirve esta carpeta por HTTP (por ejemplo con `python -m http.server 8000`) y abre `http://localhost:8000`. Para publicar el proyecto, en [Settings → Pages](https://github.com/sergioescala/sanhattan/settings/pages) selecciona **Deploy from a branch → main → / (root)**. Véase la [documentación de GitHub Pages](https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
