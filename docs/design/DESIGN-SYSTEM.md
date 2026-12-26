# Sistema visual — Stack Foundry Lab

La identidad es una propuesta de infraestructura editorial y técnica: fondo azul muy oscuro `#0B1422`, paneles `#111B2B`, acento azul `#54A7E8`, texto `#E6EEF8` y divisores fríos. Los colores semánticos y el espacio base figuran en `tokens.json`; el contraste complementa los tokens en los estados visibles.

Geist y Geist Mono están alojadas localmente en `assets/`; sus licencias están en `GEIST-LICENSE.txt` y `GEIST-MONO-LICENSE.txt`. Geist organiza títulos y contenido; Geist Mono identifica períodos, etiquetas y datos técnicos. La composición utiliza una barra lateral adaptable, paneles de métricas, gráficos SVG con resumen textual, listas de servicio, filtros y diagrama conceptual. La navegación móvil se desplaza horizontalmente dentro de su propio contenedor. Se ofrecen estados seleccionados, vacíos y foco visible; movimiento reducido desactiva transiciones.

`logo.svg` es el símbolo original propuesto. `assets/isotipo.svg`, `favicon.svg`, `logo-light.svg` y `logo-dark.svg` son derivados monocromos o de uso de la misma geometría; no son marcas definitivas. No se copian activos ni interfaces de las referencias.

## Revisión visual · 1 diciembre 2026

La consola incorpora una composición técnica azul con superficies en capas, topología sobre cuadrícula y áreas sutiles bajo las series sintéticas. Los iconos Lucide tienen licencia en `assets/icons/LICENSE`; los valores siguen etiquetados como ficticios. Referencias de patrones: [Grafana: rango temporal](https://grafana.com/docs/grafana/latest/visualizations/dashboards/use-dashboards/) y [Vercel: filtros de logs](https://vercel.com/docs/logs/runtime).
# Lectura alternativa de gráficos

Cada gráfico incluye una escala explícita, un resumen y una tabla desplegable con encabezados y muestras ficticias. Se consultaron las guías de [imágenes complejas](https://www.w3.org/WAI/tutorials/images/complex/) y [tablas](https://www.w3.org/WAI/tutorials/tables/) de W3C; la comprobación automática no sustituye una revisión con lector de pantalla.

## Muro de fundición · 24 diciembre 2026

La app publicada dejó el panel azul marino con un solo acento celeste, que se parecía a cualquier otro tablero de métricas, y adoptó una identidad propia: un muro de instrumentos sobre hierro cálido (`#131210`). La navegación pasó de una barra lateral a pestañas pegadas a la cabecera (Resumen, Servicios, Registros e Infraestructura); la página activa se marca con una línea clara bajo la pestaña. En teléfonos las pestañas pasan a una barra inferior fija con los mismos cuatro destinos.

El color tiene un significado fijo y no se comparte entre categorías. Los cinco servicios tienen cada uno el suyo (coral, menta, lila, cian y arena) y aparece igual en la ficha del servicio, en los registros, en la línea de tiempo y en la topología. Las métricas usan otros dos tonos, lima para la CPU y azul claro para la duración, de modo que un mismo color nunca significa un servicio y una métrica a la vez. El ámbar se reserva para WARN y siempre acompaña a un triángulo y a la palabra, así que el estado nunca depende solo del color.

Las gráficas tienen ejes fijos por métrica (CPU de 0 a 50 %, duración de 0 a 80 ms), etiquetas de eje en HTML, una animación de revelado de 0,8 s al cambiar de intervalo y una lectura al pasar el puntero con el valor y el tiempo relativo. Con `prefers-reduced-motion` la gráfica aparece sin animación. El resumen textual y la tabla desplegable de 12 muestras se mantienen.

La tipografía es Barlow Semi Condensed (400, 600 y 700) para interfaz y títulos y Martian Mono para tiempos, etiquetas y datos, a un ancho del 80 % (`font-stretch`). Ese ancho se declara al final de la hoja porque el atajo `font` lo reinicia. Se retiraron las etiquetas en mayúsculas con espaciado, la numeración de las secciones y la palabra acentuada al final de los títulos. Los radios son pequeños y duros: 6 px en controles, 8 px en paneles y 3 px en las etiquetas.

La topología se dibuja con HTML (nodos y conectores) en lugar de SVG, con etiquetas en los enlaces («solicitudes», «consultas» y «tareas») y barras discontinuas hacia el monitor. Sigue siendo un diagrama conceptual sin estado en vivo. Puntos de corte: 1180 px (filtros en tres columnas), 900 px (topología en una columna), 760 px (barra inferior y filas apiladas) y 520 px (filtros en una columna y nodos de la bifurcación con la marca sobre el texto).
