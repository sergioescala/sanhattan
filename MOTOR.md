# Motor compartido de Santiago

El archivo release.json identifica las dos versiones y la huella conjunta del contenido visible. Antes de publicar desde main, ejecutar en este directorio

    node scripts/engine-test.mjs
    node --test tests/*.test.mjs
    node scripts/release.mjs
    node scripts/release.mjs --check

El segundo comando aumenta los dos números y usa la hora de America/Santiago. Reservar --refresh para correcciones de una entrega todavía sin publicar. Verificar también las dos pruebas de Chrome del proyecto Sanhattan. Sincronizar HTML, src, styles, scripts y release.json en la raíz del repositorio independiente y en sanhattan/ del portafolio. Mantener intactos los demás proyectos.

## Escenas y controles

src/engine contiene animación, tráfico, reflejos, audio, pavimento, calidad y gestión del detalle. src/explore.js controla las cámaras a pie y al volante. Los modos comunes conservan la navegación de la V-45 mediante src/gestures.js. Girar queda activo desde el inicio. Ambos botones laterales del mouse giran la cámara y el central desplaza. La rueda controla el acercamiento. En primera persona, W y S ajustan marcha o velocidad, A y D giran la mirada y Escape sale.

## Preparación para la ciudad continua

Registrar cada distrito en src/engine/districts.js con identificador, página, centro meteorológico y vecinos recíprocos. El menú Vista carga solo la página elegida y transmite idioma y estación. Los centros son aproximados. Los modelos mantienen sus coordenadas y escalas locales.

Para conectar las escenas sin recargar, primero calibrar al menos dos referencias geográficas por distrito y definir transformaciones (apoyadas en `geoToLocal` / `localToGeo` en `src/engine/districts.js`), entradas de calles y senderos. Separar después el montaje y desmontaje de cada escena (`disposeObject3D`) del renderer, los listeners, el audio y el reloj comunes. Cargar zonas vecinas por proximidad y liberar geometrías y texturas al salir. Comprobar continuidad de cámara, tráfico (`vehicleProfiles` en `src/engine/traffic.js`), banderas (`src/engine/flags.js`), sol estacional (`seasonalSunDirection` en `src/santiago.js`) y memoria antes de activar una conexión física.
