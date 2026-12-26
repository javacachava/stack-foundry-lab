# Hoja de ruta hacia producción

La [especificación](SPEC.md) define el producto final; esta hoja de ruta ordena el trabajo restante para llegar a él. Cada fase termina con criterios de salida comprobables. No hay fechas: el orden y los criterios importan más que el calendario.

## Situación actual

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Interfaz de revisión con instantánea sintética, en español e inglés | Hecha (v0.1.0) |
| 1 | Dos aplicaciones de referencia, Compose local con redes privadas y medición de recursos | Pendiente |
| 2 | CI de imágenes, escaneo, despliegue por *digest* y reversión | Pendiente |
| 3 | Observabilidad privada, trazas y alertas con fallo inducido | Pendiente |
| 4 | Respaldos cifrados y restauración verificada | Pendiente |
| 5 | Instantánea sanitizada conectada a la interfaz pública | Pendiente |
| 6 | Registros centralizados y endurecimiento adicional (opcional) | Pendiente |

## Fase 1: aplicaciones de referencia, Compose local y medición

- Dos aplicaciones mínimas con comprobaciones de salud y de preparación, métricas en `/metrics` y registros JSON: una API con PostgreSQL y un proceso de trabajo con Redis. El lenguaje y el marco se deciden al empezar la fase y se registran en un ADR.
- Compose con el aislamiento del [ADR 0003](adr/0003-docker-compose-redes-privadas-y-entrada-https.md): redes por aplicación, redes internas de datos, único punto de entrada, endurecimiento por servicio, secretos por archivo y límites de recursos.
- Medición de CPU, memoria, disco y tamaño de un volcado con carga de ejemplo, para dimensionar el host y estimar el almacenamiento de los respaldos.
- **Salida:** `docker compose up` levanta las dos aplicaciones en local solo con el contenido del repositorio; los puertos publicados coinciden con la lista permitida; una prueba confirma que un contenedor de una red interna no tiene salida; hay un informe de recursos medidos.

## Fase 2: cadena de suministro y despliegue

- Flujos de GitHub Actions según el [ADR 0005](adr/0005-cadena-de-suministro-y-despliegue-por-digest.md): compilación de imágenes, escaneo con Trivy sin secretos, publicación en GHCR y registro del *digest*.
- Guion de despliegue con clave SSH restringida, compuertas de salud, registro de lanzamientos en el host y reversión automática al último *digest* bueno.
- Comprobación automática de que todo `uses:` está fijado a un *commit*.
- **Salida:** un cambio llega al entorno de pruebas por *digest*; una imagen defectuosa provoca la reversión automática; un cambio con una vulnerabilidad corregible hace fallar el escaneo.

## Fase 3: observabilidad privada

- Prometheus, Grafana, Collector, Tempo y exportadores en la red `obs`, con retención de 7 días y política de etiquetas ([ADR 0004](adr/0004-observabilidad-privada-con-retencion-acotada.md)).
- Trazas de una API de referencia con OpenTelemetry; paneles definidos como archivos versionados; reglas de alerta básicas.
- **Salida:** un fallo inducido en el entorno de pruebas activa la alerta; ningún componente de observabilidad figura entre los puertos publicados; la retención efectiva de Prometheus y de Tempo coincide con la política.

## Fase 4: respaldos y recuperación

- Volcado coherente con manifiesto, cifrado hacia dos destinatarios, retención de 7 respaldos y verificación diaria en una instancia separada ([ADR 0006](adr/0006-respaldos-cifrados-y-restauracion-verificada.md)).
- Métrica y alerta de verificación; restauración completa cronometrada.
- **Salida:** la restauración verifica conteos y sumas de comprobación; un archivo alterado o un conteo distinto hacen fallar la verificación y activan la alerta; queda registrado el tiempo de recuperación medido.

## Fase 5: instantánea sanitizada y conexión con la interfaz

- Trabajo de exportación con lista permitida de series, alias de servicios y validación con un esquema compartido con `src/domain.ts` ([ARCHITECTURE.md](ARCHITECTURE.md#65-exportación-de-la-instantánea-sanitizada-objetivo)).
- La interfaz muestra «instantánea del» más la fecha y mantiene la advertencia de que no hay conexión en vivo; revisión humana del cambio antes de publicar.
- **Salida:** la interfaz pública funciona solo con archivos estáticos; una instantánea con un nombre de host, una dirección IP o un identificador falla la validación; la revisión con lector de pantalla queda registrada en [QA.md](QA.md).

## Fase 6: registros centralizados y endurecimiento (opcional)

- Pila de registros (por ejemplo, Loki) con la misma retención de 7 días, para que la pestaña de registros tenga un origen real.
- Revisión de seguridad del host y de las redes, y evaluación de la copia física con archivado de WAL si el volumen de datos lo justifica.
- **Salida:** los registros de la interfaz se alimentan de datos reales sanitizados; resultados de la revisión registrados en [QA.md](QA.md).

## Preguntas abiertas

| Pregunta | Quién decide | Cuándo |
|---|---|---|
| Dónde se aloja el host Linux (máquina propia, servidor virtual privado u otro) y con qué presupuesto de almacenamiento | Autoría | Antes de contratar; con la medición de la fase 1 |
| Si el entorno de pruebas es accesible desde Internet o solo desde la red de quien opera | Autoría | Fase 1 |
| Origen del certificado TLS (autoridad pública o privada) | Autoría | Al elegir el alojamiento |
| Lenguaje y marco de las dos aplicaciones de referencia | Autoría | Inicio de la fase 1 |
| Versión de Docker Engine que admite el modo de pasarela `isolated` | Fase 1 | Antes de fijar las redes de datos |
| Dónde se custodia la clave de recuperación de los respaldos | Autoría | Fase 4 |

## Definición de terminado (todas las fases)

- Lint, tipos, compilación y pruebas pasan en CI; sin vulnerabilidades altas en `npm audit` ni en el escaneo de imágenes.
- Documentación y ADR al día; registro de cambios actualizado.
- Sin credenciales, direcciones reales ni datos de un entorno en operación en el repositorio.
