# Arquitectura

```mermaid
flowchart LR
  Data[Datos sintéticos fijos] --> Model[Filtros y cálculos locales]
  URL[Vista / intervalo / idioma] --> Model
  Model --> Charts[SVG y tablas equivalentes]
  Model --> Logs[Registros y contexto]
  Model --> Topology[Topología conceptual]
```

No hay peticiones de métricas, registros o servicios externos, ni secretos. Los períodos eligen arreglos y filtran eventos según minutos relativos a una instantánea; no son telemetría real. Las gráficas incluyen título, descripción, intervalo, resumen textual y tabla nativa. La UI valida las rutas y el intervalo desde la URL; los filtros permanecen en memoria.

Referencias de patrones: [Grafana, series temporales](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/time-series/), [Grafana, exploración de registros](https://grafana.com/docs/grafana/latest/visualizations/simplified-exploration/logs/), [OpenTelemetry, correlación de registros](https://opentelemetry.io/docs/specs/otel/logs/) y [W3C, imágenes complejas](https://www.w3.org/WAI/tutorials/images/complex/). No se copian código, marcas ni interfaces de esos productos.
