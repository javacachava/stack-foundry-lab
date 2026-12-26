# ADR 0004: Observabilidad privada con retención acotada

- **Estado:** propuesta aceptada para la versión de producción; el prototipo no recoge métricas ni trazas.
- **Fecha:** 2026-12-26

## Contexto

La [especificación](../SPEC.md) pide métricas con Prometheus y Grafana, trazas con OpenTelemetry en una API, paneles y servidor de métricas privados, registros sin secretos, métricas sin identificadores personales y una retención inicial de 7 días para las métricas de demostración. También exige que un fallo inducido en el entorno de pruebas se detecte, y que el caso de estudio público use una instantánea sanitizada y no acceso operativo.

La interfaz del prototipo ya fija qué se quiere ver: CPU, memoria, duración de las solicitudes, un inventario de servicios y registros filtrables.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **Prometheus, Grafana, OpenTelemetry Collector y Tempo, autoalojados** (elegida) | Cumple la especificación; una sola interfaz (Grafana) para métricas y trazas; todo queda en el host | Hay que dimensionar y operar cuatro componentes; sin alta disponibilidad |
| Servicio de observabilidad en la nube (Grafana Cloud, Datadog u otros) | Menos operación | Excluido por la especificación (nube comercial y gasto); los datos salen del host |
| VictoriaMetrics en lugar de Prometheus | Menor consumo de disco y memoria | La especificación nombra Prometheus; es una evolución posible si la medición lo justifica |
| Jaeger en lugar de Tempo | Interfaz de trazas propia y madura | Añade una segunda interfaz; Tempo se integra en Grafana y puede usar almacenamiento local |
| Zabbix o Netdata | Orientados al host, con agentes | Otro modelo de datos y de alertas; no es lo que pide la especificación |
| Pila de registros (Loki o Elastic) | Búsqueda de registros real | Fuera del alcance mínimo; se deja como fase opcional |

## Decisión

1. **Prometheus** recoge métricas de las aplicaciones de referencia y de los exportadores (host, PostgreSQL, Redis y Nginx). Intervalo inicial de 15 s, que se ajusta con las mediciones de la fase 1.
2. **Retención de 7 días en el archivo de configuración**, no con la opción de línea de comandos, que está marcada como obsoleta:

   ```yaml
   storage:
     tsdb:
       retention:
         time: 7d
         size: <tope por definir en la fase 1>
   ```

   La documentación de Prometheus indica que estas claves tienen prioridad sobre las opciones obsoletas, que la retención por tiempo y por tamaño se aplican a la que se cumpla primero y que **el borrado de bloques caducados puede tardar hasta dos horas**, por lo que «7 días» significa «al menos 7 días y poco más».
3. **Grafana sin puertos publicados.** Está solo en la red `obs`, con una dirección IPv4 fija, y la persona operadora llega con un túnel SSH hacia esa dirección (`ssh -L 3000:<ip fija>:3000 host`). Esto se apoya en que, en una red interna, el host puede comunicarse con cada contenedor. Configuración:
   - `GF_SERVER_ROOT_URL` con la dirección que se escribe en el navegador (`http://localhost:3000/`), que es lo que Grafana espera en `root_url`.
   - Contraseña de administración por archivo: `GF_SECURITY_ADMIN_PASSWORD__FILE=/run/secrets/grafana_admin_password` (la forma `GF_<Sección>_<Clave>__FILE` está documentada).
   - Acceso anónimo desactivado.
   - Fuentes de datos y paneles definidos como archivos versionados.
4. **Trazas con OpenTelemetry en una sola API de referencia.** El SDK envía OTLP al Collector (puertos estándar 4317 y 4318, solo en `obs`); el Collector limita la memoria, agrupa por lotes, elimina o enmascara atributos con datos personales con un procesador de atributos y exporta a Tempo. Tempo usa almacenamiento local en un binario único.
5. **Trazas también con 7 días.** El valor por defecto de `block_retention` en Tempo es **336 h (14 días)**, el doble de la política; se fija en **168 h**.
6. **Política de etiquetas.** Las etiquetas de las métricas llevan servicio, entorno y rol; no llevan direcciones IP de clientes, identificadores de persona, rutas con identificadores ni valores de cardinalidad ilimitada (las rutas se registran como plantilla). Cada métrica nueva se revisa antes de aceptarse y se vigila el número de series activas.
7. **Alertas como reglas de Prometheus:** objetivo caído, comprobación de salud fallida, respaldo sin verificar (ver el [ADR 0006](0006-respaldos-cifrados-y-restauracion-verificada.md)) y disco por encima de un umbral. No hay gestor de notificaciones en el alcance mínimo: el estado de las alertas se consulta en la API de Prometheus, y la compuerta de CI del [ADR 0005](0005-cadena-de-suministro-y-despliegue-por-digest.md) lo usa.
8. **Registros:** las aplicaciones escriben JSON en la salida estándar, sin secretos. El controlador `json-file` de Docker no rota por defecto (`max-size` es ilimitado), así que cada servicio fija `max-size` y `max-file` (este último solo tiene efecto junto con `max-size`).
9. **Exportación pública separada.** Un trabajo del plano privado consulta la API de rangos de Prometheus con una lista permitida de series y produce la instantánea sanitizada descrita en la [arquitectura](../ARCHITECTURE.md#65-exportación-de-la-instantánea-sanitizada-objetivo). Ningún panel ni dato operativo se publica.

## Consecuencias

- **Sin tendencias de largo plazo:** con 7 días no hay comparación semanal ni mensual. Es coherente con un entorno de pruebas, y el presupuesto de almacenamiento se confirma con la medición antes de ampliar.
- **Dos valores por defecto contradicen la política** y se corrigen de forma explícita: la retención de Prometheus (15 días si no se configura) y la de Tempo (14 días). Una prueba comprueba la retención efectiva en la configuración cargada.
- **Las redes internas no son opacas para el host:** los contenedores de `obs` pueden alcanzar servicios del host que escuchen en la dirección de la pasarela (incluidos los de `0.0.0.0`). Se comprueba qué escucha en el host y, si procede, se filtra con reglas del host.
- **Los registros de la interfaz no tienen origen real** hasta que se añada una pila de registros (fase opcional de la [hoja de ruta](../ROADMAP.md)); hasta entonces, la pestaña de registros del prototipo es una simulación.
- **Cuatro componentes que dimensionar:** se miden en la fase 1 y los límites de recursos salen de esas mediciones.

## Verificación prevista

- Fallo inducido: se detiene la API de pruebas y debe activarse la alerta de objetivo caído.
- Ningún componente de observabilidad aparece entre los puertos publicados del host.
- La configuración cargada de Prometheus y la de Tempo muestran 7 días y 168 h.
- Ninguna métrica ni traza contiene direcciones IP de clientes ni identificadores de persona (revisión de etiquetas y de atributos).

## Referencias

- [Prometheus: almacenamiento y retención](https://prometheus.io/docs/prometheus/latest/storage/) · [configuración](https://prometheus.io/docs/prometheus/latest/configuration/configuration/) · [reglas de alerta](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/)
- [Grafana: configuración con secretos de Docker](https://grafana.com/docs/grafana/latest/setup-grafana/configure-docker/) · [parámetros de configuración](https://grafana.com/docs/grafana/latest/setup-grafana/configure-grafana/)
- [Tempo: configuración](https://grafana.com/docs/tempo/latest/configuration/)
- [OpenTelemetry Collector](https://opentelemetry.io/docs/collector/) · [OTLP](https://opentelemetry.io/docs/specs/otlp/)
- [Docker: controlador de registros json-file](https://docs.docker.com/engine/logging/drivers/json-file/)
