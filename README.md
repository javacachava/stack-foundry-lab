# Stack Foundry Lab

**Tablero de observabilidad en español e inglés: resumen del entorno, servicios, registros filtrables y topología, con gráficas que siempre incluyen su tabla equivalente.**
El repositorio contiene el prototipo funcional de la interfaz, que trabaja sobre una instantánea **sintética y fija**, y el diseño del entorno de producción que la alimentaría: Docker Compose en un host Linux, redes privadas por aplicación, entrada solo por HTTPS, Prometheus y Grafana privados, trazas con OpenTelemetry, imágenes desplegadas por *digest* y respaldos cifrados de PostgreSQL con restauración verificada.

*English: an observability dashboard (Spanish and English) over a fixed synthetic snapshot, plus the production design behind it: Docker Compose on a single Linux host, private networks, HTTPS-only ingress, private Prometheus and Grafana, OpenTelemetry traces, digest-pinned deployments and verified encrypted backups.*

[![CI](https://github.com/javacachava/stack-foundry-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/javacachava/stack-foundry-lab/actions/workflows/ci.yml)

[Demo en vivo](https://oliverascencio.com/demos/stack-foundry-lab/) · [Arquitectura](docs/ARCHITECTURE.md) · [Hoja de ruta](docs/ROADMAP.md) · [Decisiones (ADR)](docs/adr) · [Índice de documentación](docs/README.md)

![Resumen de infraestructura de Stack Foundry Lab con un color por servicio](docs/evidence/stack-foundry-vite-1440.png)

## Estado

> **Prototipo, versión 0.1.0.** Todos los servicios, valores y eventos son **datos sintéticos fijos** y los tiempos son relativos a una instantánea de ejemplo. La interfaz **no se conecta a infraestructura, no consulta métricas ni registros reales y no ejecuta ninguna operación**. Los estados «listo» y los avisos son ilustrativos y no demuestran disponibilidad, rendimiento ni seguridad.

| Área | Estado | Detalle |
|---|---|---|
| Interfaz de cuatro vistas | Implementado | Resumen, Servicios, Registros e Infraestructura, con navegación por teclado, foco visible y tres intervalos (1 h, 6 h, 24 h). |
| Gráficas accesibles | Implementado | Cada gráfica incluye título, descripción, resumen en texto y una tabla de 12 muestras; los ejes son fijos por métrica para que dos intervalos se comparen a simple vista. |
| Idioma, vista e intervalo en la URL | Implementado | Estado validado con Zod en el fragmento de la URL; un valor inválido vuelve a un estado seguro. El texto buscado no se guarda ni se añade a la URL. |
| Datos del entorno | Simulado | Cinco servicios ficticios, series de 12 muestras por intervalo y 9 eventos de registro definidos en `src/domain.ts`. |
| Topología | Concepto | Diagrama estático y explícitamente conceptual; no refleja un sistema en ejecución. |
| Entorno reproducible (Compose, redes privadas, entrada HTTPS, límites, secretos) | Diseñado | Ver [ADR 0003](docs/adr/0003-docker-compose-redes-privadas-y-entrada-https.md). |
| Observabilidad (Prometheus, Grafana, OpenTelemetry, retención de 7 días) | Diseñado | Ver [ADR 0004](docs/adr/0004-observabilidad-privada-con-retencion-acotada.md). |
| Integración continua, escaneo de imágenes, despliegue y reversión por *digest* | Diseñado | Ver [ADR 0005](docs/adr/0005-cadena-de-suministro-y-despliegue-por-digest.md). |
| Respaldos cifrados y restauración verificada | Diseñado | Ver [ADR 0006](docs/adr/0006-respaldos-cifrados-y-restauracion-verificada.md). |
| Conexión de la interfaz con una instantánea real sanitizada | Diseñado | Contrato y flujo descritos en [ARCHITECTURE.md](docs/ARCHITECTURE.md). |
| Kubernetes, alta disponibilidad, acuerdos de nivel de servicio, plataforma de nube comercial, administración remota pública y gasto automático en la nube | Fuera de alcance | El alcance es un host Linux con Compose. |

## Qué incluye

- **Resumen del entorno:** cuatro métricas (servicios, uso de CPU, memoria usada y duración media), con minigráficas de tendencia y un indicador de memoria, calibradas con ejes fijos.
- **Servicios:** inventario de cinco servicios ficticios, cada uno con su color, su rol y el acceso directo a sus registros.
- **Registros:** filtro por servicio, nivel e intervalo, búsqueda de texto en memoria y contexto del evento. La severidad `WARN` se señala con símbolo y palabra, no solo con color.
- **Infraestructura:** topología conceptual con su descripción textual (la entrada se conecta a la aplicación; esta, a la base de datos y al proceso de trabajo; el monitor observa el sistema).
- **Calidad de interfaz:** español e inglés, movimiento reducido, estados siempre acompañados de texto, alternativa sin JavaScript y comprobación con axe en Chromium, Firefox y WebKit.

## Stack

| Capa | Prototipo (hoy) | Producción (objetivo) |
|---|---|---|
| Interfaz | React 19, Vite 8, TypeScript estricto, Zod 4, Lucide | Igual, alimentada por una instantánea sanitizada |
| Entorno de ejecución | Archivos estáticos | Docker Compose en un host Linux; entornos de desarrollo y de pruebas independientes |
| Entrada | Servidor de archivos | Nginx con TLS como único puerto publicado (80 y 443) |
| Aplicaciones de referencia | Cinco servicios ficticios | Dos aplicaciones con redes privadas propias, base de datos no expuesta y comprobaciones de salud |
| Métricas y paneles | Series sintéticas | Prometheus y Grafana privados, retención de 7 días |
| Trazas | No existen | OpenTelemetry en una API, con Collector y Tempo |
| Imágenes y CI | Compilación del frontend | GitHub Actions, escaneo con Trivy, imágenes fijadas por *digest*, reversión por imagen anterior |
| Datos y respaldos | No existen | PostgreSQL con 7 respaldos diarios cifrados y restauración comprobada en otra instancia |
| Pruebas | Dominio, Playwright y axe | Además pruebas de puertos no expuestos, fallo inducido y restauración |

## Empezar

Requisitos: Node 24 (`nvm use`) y npm.

```sh
npm ci
npm run dev        # http://127.0.0.1:4340/
```

Verificación completa, igual que en CI:

```sh
npm run lint && npm run typecheck && npm run build
npx playwright install --with-deps chromium firefox webkit
npm run preview &  # sirve dist/ en http://127.0.0.1:4341/
STACK_ORIGIN=http://127.0.0.1:4341 npm test
```

## Estructura

```text
src/
  domain.ts           Esquemas Zod (vista, intervalo, servicio), series y registros sintéticos, escalas fijas
  route.ts            Estado de la URL (idioma, vista, intervalo) con validación y valores por defecto
  App.tsx             Estructura, navegación y cambio de idioma
  Overview.tsx        Métricas, gráficas y eventos recientes
  Services.tsx        Inventario de servicios y acceso a sus registros
  Logs.tsx            Filtros, búsqueda y contexto de eventos
  Infrastructure.tsx  Topología conceptual
  charts.tsx          Gráficas SVG con tabla equivalente
  identity.css        Identidad visual «muro de fundición»
public/               Marca, tipografías (Barlow Semi Condensed, Martian Mono) y sus licencias
tests/                domain.mjs (series y filtros) y site.mjs (interfaz, siete anchos, axe, tres navegadores)
docs/                 Arquitectura, hoja de ruta, ADR, especificación, QA, diseño y evidencias
```

## Documentación

| Documento | Contenido |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Contexto, bloques de hoy y objetivo, flujos de despliegue y respaldo, modelo de datos, amenazas y calidad, con diagramas |
| [ROADMAP.md](docs/ROADMAP.md) | Fases hacia producción, criterios de aceptación y preguntas abiertas |
| [adr/](docs/adr) | Decisiones de arquitectura con alternativas y consecuencias |
| [SPEC.md](docs/SPEC.md) | Especificación del producto de producción |
| [QA.md](docs/QA.md) | Registro histórico de verificaciones del prototipo |
| [design/](docs/design) | Identidad de marca y sistema visual |

## Calidad y seguridad

- TypeScript estricto, ESLint, compilación y pruebas en cada cambio (GitHub Actions con permisos de solo lectura y acciones fijadas por *commit*).
- `npm audit` y Dependabot semanal. Política de reporte en [SECURITY.md](SECURITY.md).
- Este repositorio no contiene credenciales, direcciones reales ni datos de un entorno en operación; los ejemplos de configuración del diseño usan valores ficticios.
- La interfaz no realiza peticiones a otros orígenes ni peticiones que no sean `GET`; una prueba automática lo comprueba en cada ancho.

## Licencia y créditos

El código y los textos propios se publican bajo licencia MIT (véase [LICENSE](LICENSE)). Las tipografías (Barlow Semi Condensed y Martian Mono, SIL OFL), React y Zod (MIT) y los iconos Lucide (ISC) conservan sus licencias; el detalle está en [docs/licenses.md](docs/licenses.md).

Autoría: Oliver Ascencio · [oliverascencio.com](https://oliverascencio.com)
