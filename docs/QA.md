# QA — Stack Foundry Lab

> Registro histórico de la revisión del prototipo. Menciona maquetas estáticas, capturas y pruebas de revisión que pertenecen al repositorio de portafolio y no se incluyen aquí; las pruebas de este repositorio están en `tests/` y se describen en el README.

Revisión local del frontend, 30 noviembre 2026. Ejecutar desde este directorio con el portal servido en `127.0.0.1:8765` y las dependencias de prueba disponibles en el proyecto raíz:

```sh
node tests/ui.mjs
node tests/extra.mjs
```

- `tests/ui.mjs`: Chromium en 360, 390, 430, 768, 1440 y 1920 px; sin desbordamiento del documento. Comprobados períodos y muestras distintas, navegación de servicios a logs, búsqueda y filtrado, estado vacío, alternativa sin JavaScript y ausencia de errores capturados. Firefox móvil 390: recorrido de muestra comprobado.
- `tests/extra.mjs`: teclado y axe automático en las cuatro vistas a 390 px; cero infracciones detectadas en esa ejecución. También se inspeccionaron automáticamente las cuatro vistas en 390 y 1440 px con axe y se revisaron visualmente capturas de Overview en escritorio y Logs en móvil. Axe no equivale a una certificación de accesibilidad.
- Capturas reales de los seis anchos en `captures/`. El modo de movimiento reducido se utilizó durante las pruebas responsivas.
- Carga local puntual hasta `networkidle`: 725 ms en una ejecución; no es un benchmark ni representa rendimiento de producción.

Quedan pendientes: WebKit por dependencia de sistema no disponible, lector de pantalla y comprobación física de teclado/táctil. No se han probado servicios o infraestructura reales, seguridad operativa, despliegues, CI, restauración, rollback, métricas ni logs en vivo. Aprobación visual pendiente.

## Nueva revisión visual · 1 diciembre 2026

`CHROMIUM_PATH=/usr/bin/google-chrome node tests/ui.mjs` pasó seis anchos, períodos, servicios, logs, topología, fallback sin JS y Firefox móvil. `tests/extra.mjs` pasó teclado y axe en cuatro vistas a 390 px. La revisión sigue sin datos operativos ni conexión de infraestructura.

`tests/charts.mjs` comparó las doce muestras de ambas tablas en los tres períodos, el acceso por teclado y los filtros/estado vacío en Chromium 390 y 1440 y Firefox 390. Axe pasó en la vista con tabla abierta; `tests/ui.mjs` pasó nuevamente seis anchos y fallback sin JS. Se inspeccionó visualmente la tabla móvil. Los valores siguen siendo datos sintéticos, no mediciones de disponibilidad o rendimiento.

## WebKit automatizado · 1 diciembre 2026

`tests/webkit-front.mjs` comprobó filtro de eventos sin resultados en 390 y 1440 px, ausencia de desbordamiento y errores de página, y axe en 390 sin infracciones automáticas. `tests/webkit-depth.mjs` comprobó una alternativa visible sin JavaScript en 390. El navegador WebKit de Playwright se ejecutó con bibliotecas aisladas en `/tmp`; ver `09-qa/validacion-webkit.md`. Son pruebas puntuales en WebKit automatizado, no una prueba de Safari en dispositivo físico ni una certificación.

## Revisión bilingüe · 1 diciembre 2026

`tests/stack-language.mjs` comprobó las cuatro vistas en español a 320/360/390/430/768/1440/1920 px, navegación móvil visible, períodos, 12 valores de tabla, búsqueda, filtros, alternativas sin JS y enlaces desde el portafolio; axe no detectó infracciones automáticas en las cuatro vistas a 390/1440. Firefox y WebKit automatizados comprobaron las métricas y la conservación de vista/período al cambiar a inglés. `tests/test_stack_translation.py` comprobó regeneración idéntica y rechazo de texto sin traducir. Se repitieron las pruebas inglesas de seis anchos y tablas. Las capturas españolas inspeccionadas están en `captures/spanish-390.webp` y `captures/spanish-1440.webp`. La traducción requiere revisión editorial; siguen pendientes lector de pantalla y hardware físico. Ninguna prueba demuestra infraestructura operativa.

## Frontend independiente · 2 diciembre 2026

Pasaron lint, tipos, build, `npm ci --dry-run` y `npm audit --audit-level=high` (0 vulnerabilidades). Chromium verificó 320, 360, 390, 430, 768, 1440 y 1920 px; axe en las cuatro vistas a 390/1440; gráficas, 12 valores tabulados por teclado, intervalos, filtros por servicio/nivel/texto, detalle de evento, topología, ES/EN, historial del navegador y URL inválida. Firefox y WebKit automatizados verificaron intervalo, detalle de servicios, registros e idioma en móvil. Sin JavaScript se muestra una explicación. Capturas en `app-vite/evidence/`.

Todos los datos son sintéticos; no se han probado monitorización, salud, despliegues, trazas, backup ni infraestructura. Permanecen pendientes revisión editorial, lector de pantalla y dispositivos físicos.
