# Arquitectura de Stack Foundry Lab

Este documento sigue el esquema [arc42](https://arc42.org/) en versión reducida y usa el modelo [C4](https://c4model.com/) para los diagramas. Describe dos cosas por separado, para que nadie confunda una con la otra:

- **Prototipo (hoy):** lo que el repositorio ejecuta realmente.
- **Producción (objetivo):** el diseño al que se llegaría, derivado de la [especificación](SPEC.md) y razonado en los [ADR](adr). Nada de lo descrito como objetivo está implementado ni verificado en este repositorio.

## 1. Objetivos y alcance

Stack Foundry Lab es un **entorno de infraestructura reproducible con un tablero de salud**: dos aplicaciones de referencia que se levantan con Docker Compose en un host Linux, se observan con métricas y trazas, se despliegan por *digest*, se respaldan y se restauran de forma comprobada. La interfaz pública es un caso de estudio que muestra una **instantánea sanitizada**, nunca acceso operativo.

| Objetivo | Cómo se mide |
|---|---|
| El entorno es reproducible | Dos servicios de ejemplo se levantan en local solo con el contenido del repositorio |
| Lo interno no está expuesto | Los únicos puertos publicados son 80 y 443; una prueba compara los puertos publicados con una lista permitida |
| Un fallo se detecta | Un fallo inducido en el entorno de pruebas activa una alerta visible |
| Se puede volver atrás | La reversión a la imagen anterior, identificada por *digest*, funciona y se prueba |
| Los datos se recuperan | La restauración en una instancia separada verifica los conteos y los datos |
| Lo público no filtra nada | El caso de estudio publica una instantánea sin nombres de host, direcciones ni identificadores personales |
| Se dimensiona con datos | Los recursos se miden antes de contratar el alojamiento |

**Fuera de alcance:** plataforma de nube comercial, alta disponibilidad, acuerdos de nivel de servicio, clúster (incluido Kubernetes), administración remota pública y gasto automático en la nube.

## 2. Restricciones

- Linux con Docker Compose; sin Kubernetes.
- Entrada solo por HTTPS; bases de datos y colas no expuestas.
- Los secretos viven fuera del código, de las imágenes y de los registros.
- Retención inicial: 7 días de métricas y trazas de demostración, y 7 respaldos diarios en el entorno de pruebas. **El presupuesto de almacenamiento se confirma antes de contratar** cualquier alojamiento.
- Los registros no contienen secretos y las métricas no contienen identificadores personales.
- Grafana y Prometheus son privados. No se fabrican gráficas de disponibilidad: lo que muestra el prototipo está etiquetado como sintético.

## 3. Contexto

```mermaid
flowchart LR
    visitor(["Visitante<br/>caso de estudio público"])
    operator(["Operador<br/>acceso por túnel SSH"])
    lab["Stack Foundry Lab<br/>entorno de referencia<br/>y tablero de salud"]
    github["GitHub<br/>repositorio, Actions<br/>y registro de imágenes"]
    storage["Almacén de respaldos<br/>cifrados"]
    cloud["Plataforma de nube comercial<br/>fuera de alcance"]
    visitor -->|"lee la instantánea sanitizada"| lab
    operator -->|"opera y observa"| lab
    github -->|"entrega imágenes por digest"| lab
    lab -->|"guarda respaldos cifrados"| storage
    lab -. "no depende de" .- cloud
```

## 4. Estrategia de la solución

| Requisito | Decisión | Documento |
|---|---|---|
| Entorno reproducible sin clúster | Docker Compose en un único host, con archivos versionados | [ADR 0003](adr/0003-docker-compose-redes-privadas-y-entrada-https.md) |
| Aislamiento entre aplicaciones y de lo interno | Una red privada por aplicación, redes internas para los datos y un único punto de entrada | [ADR 0003](adr/0003-docker-compose-redes-privadas-y-entrada-https.md) |
| Observabilidad sin exponer paneles | Prometheus, Grafana, Collector y Tempo en una red interna, con retención de 7 días | [ADR 0004](adr/0004-observabilidad-privada-con-retencion-acotada.md) |
| Despliegue reversible y cadena de suministro acotada | Acciones fijadas por *commit*, imágenes por *digest*, escaneo y compuertas de salud | [ADR 0005](adr/0005-cadena-de-suministro-y-despliegue-por-digest.md) |
| Datos recuperables | Volcados cifrados de PostgreSQL y restauración verificada en otra instancia | [ADR 0006](adr/0006-respaldos-cifrados-y-restauracion-verificada.md) |
| Publicación sin filtraciones | Instantánea sanitizada, validada con el mismo esquema que usa la interfaz | Sección 6.5 |

## 5. Vista de bloques

### 5.1 Prototipo (hoy)

```mermaid
flowchart LR
    browser(["Navegador"])
    subgraph app["Aplicación React compilada (archivos estáticos)"]
        route["route.ts<br/>idioma, vista e intervalo<br/>validados con Zod"]
        domain["domain.ts<br/>servicios, series<br/>y registros sintéticos"]
        views["Vistas<br/>Resumen, Servicios,<br/>Registros, Infraestructura"]
        charts["charts.tsx<br/>gráficas SVG con tabla equivalente"]
    end
    browser --> route
    route --> views
    domain --> views
    views --> charts
```

No hay servidor de aplicación, peticiones de datos, almacenamiento persistente ni secretos. El único estado persistente es el fragmento de la URL; los filtros de búsqueda viven en memoria.

### 5.2 Producción (objetivo): dos planos

```mermaid
flowchart TB
    visitor(["Visitante"])
    operator(["Operador<br/>HTTPS y túnel SSH a 127.0.0.1"])
    ci(["CI de GitHub Actions<br/>comprobaciones de salud"])
    subgraph publico["Plano público"]
        site["Sitio estático<br/>interfaz e instantánea sanitizada"]
    end
    subgraph hostlinux["Plano privado: host Linux con Docker Compose"]
        nginx["Nginx con TLS<br/>únicos puertos publicados: 80 y 443"]
        subgraph atlas["Aplicación de referencia 1"]
            atlasapi["API<br/>con healthz y readyz"]
            pg[("PostgreSQL<br/>red interna")]
        end
        subgraph ember["Aplicación de referencia 2"]
            emberworker["Proceso de trabajo"]
            redis[("Redis<br/>red interna")]
        end
        subgraph observ["Observabilidad (red interna)"]
            prom["Prometheus"]
            graf["Grafana"]
            otel["OpenTelemetry Collector"]
            tempo["Tempo"]
            exporters["Exportadores<br/>host, PostgreSQL, Redis, Nginx"]
        end
        snapjob["Trabajo de exportación<br/>de la instantánea"]
    end
    visitor --> site
    operator -->|"HTTPS"| nginx
    ci -->|"healthz y readyz"| nginx
    nginx --> atlasapi
    nginx --> emberworker
    atlasapi --> pg
    emberworker --> redis
    prom -->|"recoge métricas"| atlasapi
    prom -->|"recoge métricas"| emberworker
    prom -->|"recoge métricas"| exporters
    atlasapi -->|"OTLP"| otel
    otel --> tempo
    graf --> prom
    graf --> tempo
    operator -->|"túnel SSH"| graf
    prom --> snapjob
    snapjob -->|"snapshot.json validado"| site
```

El plano público no puede alcanzar el privado: la única conexión es un archivo `snapshot.json` que el trabajo de exportación genera, valida y entrega para su publicación estática. Cada aplicación de referencia tiene su propia red privada y no hay tráfico entre ellas.

## 6. Vista de ejecución

### 6.1 Cambio de intervalo en el prototipo

```mermaid
sequenceDiagram
    autonumber
    actor U as Persona usuaria
    participant A as Interfaz
    participant R as route.ts
    participant D as domain.ts
    U->>A: elige 6 h en el selector de intervalo
    A->>R: valida el intervalo con el esquema Zod
    R-->>A: intervalo válido o valor por defecto
    A->>D: lee series y registros del intervalo
    D-->>A: 12 muestras por métrica y eventos filtrados
    A-->>U: gráficas, resúmenes y tablas equivalentes
    Note over A,D: sin peticiones de red ni almacenamiento
```

### 6.2 Despliegue por digest con compuertas de salud y reversión (objetivo)

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Autor
    participant GH as GitHub Actions
    participant Reg as Registro de imágenes
    participant Host as Host de pruebas
    participant Prom as Prometheus
    Dev->>GH: integra un cambio en la rama principal
    GH->>GH: pruebas, compilación de la imagen y escaneo
    GH->>Reg: publica la imagen y obtiene su digest
    GH->>Host: despliega la imagen fijada por digest
    Host-->>GH: resultado de healthz y readyz
    GH->>Prom: consulta si hay alertas activas
    alt Todas las compuertas se superan
        GH->>GH: registra el digest como último bueno
    else Falla una compuerta
        GH->>Host: redespliega el último digest bueno
        GH-->>Dev: lanzamiento fallido y reversión realizada
    end
```

### 6.3 Estados de un lanzamiento (objetivo)

```mermaid
stateDiagram-v2
    [*] --> Construida
    Construida --> Escaneada: sin hallazgos críticos
    Construida --> Rechazada: hay hallazgos críticos
    Escaneada --> EnPruebas: despliegue por digest
    EnPruebas --> Verificada: salud y alertas correctas
    EnPruebas --> Revertida: compuerta fallida
    Verificada --> Registrada: digest guardado como último bueno
    Rechazada --> [*]
    Revertida --> [*]
    Registrada --> [*]
```

### 6.4 Respaldo y restauración verificada (objetivo)

```mermaid
sequenceDiagram
    autonumber
    participant T as Temporizador diario
    participant J as Trabajo de respaldo
    participant PG as PostgreSQL
    participant S as Almacén de respaldos
    participant V as Instancia de verificación
    participant M as Métricas
    T->>J: inicia el respaldo
    J->>PG: pg_dump en formato personalizado
    J->>J: cifra con claves públicas y calcula el manifiesto de conteos
    J->>S: guarda el archivo cifrado y su manifiesto
    J->>S: conserva solo los 7 más recientes
    J->>V: levanta una instancia separada y vacía
    J->>V: descifra y restaura con pg_restore
    V-->>J: conteos y sumas de comprobación restaurados
    alt Coinciden con el manifiesto
        J->>M: publica respaldo verificado
    else Difieren
        J->>M: publica verificación fallida
    end
```

### 6.5 Exportación de la instantánea sanitizada (objetivo)

```mermaid
flowchart LR
    prom["Prometheus<br/>plano privado"] -->|"consulta de rango<br/>series de una lista permitida"| job["Trabajo de exportación"]
    job --> san["Sanitización<br/>alias de servicios, sin etiquetas de red<br/>y 12 muestras por intervalo"]
    san --> val{"¿Cumple el esquema Zod<br/>y la lista permitida?"}
    val -->|"sí"| review["Revisión humana<br/>del cambio en snapshot.json"]
    val -->|"no"| fail["El trabajo falla<br/>y no se publica nada"]
    review --> pub["Publicación estática<br/>junto a la interfaz"]
```

El contrato de la instantánea parte de los tipos que hoy define `src/domain.ts` (vista, intervalo, servicio, serie de 12 muestras y evento de registro) y añade una versión de esquema y la fecha de generación. La interfaz mostraría siempre «instantánea del» y la fecha, y la frase «sin conexión en vivo».

## 7. Vista de despliegue

Un único host Linux ejecuta dos proyectos de Compose independientes. Cada entorno tiene su nombre de proyecto, sus redes, sus volúmenes, sus secretos y sus puertos.

| Aspecto | Desarrollo (local) | Pruebas (host Linux) |
|---|---|---|
| Propósito | Iterar y reproducir el entorno | Entorno de larga duración sobre el que se miden despliegues, fallos y restauraciones |
| Imágenes | Construidas en local | Fijadas por *digest* desde el registro |
| Datos | Descartables | Respaldos diarios cifrados, 7 conservados |
| Secretos | Archivos locales no versionados | Archivos montados en `/run/secrets`, fuera del repositorio |
| Puertos publicados | Solo en `127.0.0.1` | 80 y 443; el resto, nunca |
| Observabilidad | Opcional | Prometheus, Grafana, Collector y Tempo, privados |

Los límites de CPU, memoria y procesos de cada servicio se fijan en el archivo de Compose y se calibran con la medición de la fase 1 de la [hoja de ruta](ROADMAP.md); hasta entonces no se afirma ninguna cifra de dimensionamiento.

## 8. Modelo de datos

### 8.1 Prototipo: entidades de `src/domain.ts`

```mermaid
erDiagram
    PERIOD ||--|| METRIC_SET : "tiene"
    SERVICE ||--o{ LOG_EVENT : "emite"
    PERIOD {
        string id PK "1h, 6h o 24h"
        int minutes
    }
    METRIC_SET {
        int memory_percent "uno por intervalo"
        series cpu_percent "12 muestras"
        series duration_ms "12 muestras"
    }
    SERVICE {
        string id PK "gateway, app, worker, database o monitor"
        string name
    }
    LOG_EVENT {
        int age_minutes "relativo a la instantánea"
        string level "INFO o WARN"
        string key "clave del mensaje localizado"
    }
```

Los datos son constantes del código; no hay almacenamiento. El texto de cada evento se localiza a partir de su clave y los tiempos son relativos a una instantánea de ejemplo, no a la hora actual.

### 8.2 Producción: modelo lógico objetivo

El inventario es **declarativo** (archivos versionados en el repositorio), no una base de datos. Los registros de lanzamiento y de respaldo los producen CI y los trabajos de respaldo.

```mermaid
erDiagram
    ENVIRONMENT ||--o{ DEPLOYMENT : "recibe"
    SERVICE ||--o{ SERVICE_VERSION : "tiene"
    SERVICE_VERSION ||--o{ DEPLOYMENT : "se despliega como"
    SERVICE ||--o{ DEPENDENCY : "depende de"
    ENVIRONMENT ||--o{ BACKUP_RUN : "genera"
    BACKUP_RUN ||--o| RESTORE_CHECK : "se verifica con"
    ENVIRONMENT ||--o{ SNAPSHOT_EXPORT : "alimenta"
    ENVIRONMENT {
        string name PK "desarrollo o pruebas"
        string compose_project
    }
    SERVICE {
        string name PK
        string role "entrada, aplicacion, datos, trabajo u observabilidad"
        string network "red privada a la que pertenece"
    }
    SERVICE_VERSION {
        string image_digest PK "sha256 de la imagen"
        string version
        string base_image_digest
        string scan_result "sin hallazgos críticos"
    }
    DEPENDENCY {
        string depends_on "servicio del que depende"
        string kind "red, datos o cola"
    }
    DEPLOYMENT {
        datetime deployed_at
        string result "verificado o revertido"
        boolean last_good
    }
    BACKUP_RUN {
        datetime started_at
        string archive_name
        string manifest_sha256
    }
    RESTORE_CHECK {
        datetime checked_at
        boolean counts_match
        boolean checksums_match
    }
    SNAPSHOT_EXPORT {
        datetime generated_at
        string schema_version
        string content_sha256
    }
```

| Entidad | Dónde vive |
|---|---|
| ENVIRONMENT, SERVICE, DEPENDENCY | Archivos del inventario, revisados como cualquier cambio de código |
| SERVICE_VERSION, DEPLOYMENT | Registro de lanzamientos generado por CI; el último digest bueno es la referencia de reversión |
| BACKUP_RUN, RESTORE_CHECK | Manifiesto junto a cada respaldo y métrica de verificación en Prometheus |
| SNAPSHOT_EXPORT | `snapshot.json` versionado junto al sitio estático |

## 9. Conceptos transversales

- **Aislamiento de red:** una red privada por aplicación, redes `internal` para los datos y un único servicio (Nginx) con puertos publicados. Docker publica en todas las interfaces si no se indica una dirección, incluso con un cortafuegos del host que lo bloquee, así que cualquier puerto de operación se publica solo en `127.0.0.1` y se alcanza por túnel SSH. Detalle en el [ADR 0003](adr/0003-docker-compose-redes-privadas-y-entrada-https.md).
- **Endurecimiento de contenedores:** usuario sin privilegios cuando es compatible, sistema de archivos raíz de solo lectura, `cap_drop: [ALL]`, `no-new-privileges` y límites de CPU, memoria y procesos.
- **Secretos:** archivos montados en `/run/secrets` y leídos mediante variables `*_FILE`; nunca variables de entorno con el valor, imágenes ni registros.
- **Política de datos de observabilidad:** las etiquetas de las métricas no incluyen direcciones IP, identificadores de persona ni valores de cardinalidad ilimitada; los registros son JSON sin secretos. Detalle en el [ADR 0004](adr/0004-observabilidad-privada-con-retencion-acotada.md).
- **Retención:** 7 días de métricas (Prometheus) y de trazas (Tempo), rotación de registros por tamaño y 7 respaldos diarios.
- **Accesibilidad:** cada gráfica tiene descripción, resumen y tabla equivalente; ningún estado depende solo del color; hay alternativa sin JavaScript.
- **Idioma:** la interfaz se localiza con una función de traducción por cadena; el idioma se conserva en la URL.

### Amenazas y controles

| Amenaza | Control | Estado |
|---|---|---|
| Un puerto interno queda publicado por error | Solo Nginx publica puertos; una prueba compara los puertos de Compose y del host con una lista permitida | Diseñado |
| Secretos en el repositorio, las imágenes o los registros | Secretos por archivo, `.env` ignorado, registros sin secretos, revisión de cambios | Diseñado |
| Acción o herramienta de CI comprometida | Acciones fijadas por *commit*, permisos mínimos, trabajos de escaneo sin secretos, herramientas por *digest*. Ver [ADR 0005](adr/0005-cadena-de-suministro-y-despliegue-por-digest.md) | Parcial: el CI de este repositorio ya fija las acciones por *commit* |
| Imagen mutable o inesperada en el host | Despliegue siempre por *digest* y registro del último digest bueno | Diseñado |
| Pérdida de datos | Volcados diarios cifrados y restauración verificada | Diseñado |
| Robo de un respaldo | Cifrado con claves públicas; la clave de recuperación se custodia fuera del host | Diseñado |
| Exposición de Grafana o Prometheus | No se publican; acceso por túnel SSH a loopback; contraseña de administración por archivo | Diseñado |
| Filtración en la instantánea pública | Lista permitida de series, alias de servicios, validación con esquema y revisión humana del cambio | Diseñado |
| Agotamiento de recursos | Límites de CPU, memoria y procesos por servicio; tope de tamaño de la base de métricas | Diseñado |
| Explosión de cardinalidad de etiquetas | Política de etiquetas y revisión de nuevas métricas | Diseñado |
| Que la demostración se lea como datos reales | Etiqueta «sintético» o «instantánea del», sin gráficas de disponibilidad inventadas | Implementado en el prototipo |

## 10. Calidad

| Atributo | Escenario | Verificación |
|---|---|---|
| Mantenibilidad | Un cambio de infraestructura se revisa como un cambio de código | Archivos versionados, CODEOWNERS y revisión de cambios |
| Fiabilidad | Un respaldo del entorno de pruebas se restaura completo en otra instancia | Restauración diaria con comparación de conteos y sumas de comprobación |
| Reversibilidad | Un lanzamiento fallido vuelve al último digest bueno sin intervención manual | Prueba de reversión en el entorno de pruebas |
| Seguridad | Desde fuera del host solo responden los puertos 80 y 443 | Comparación de puertos publicados con una lista permitida |
| Observabilidad | Un servicio detenido a propósito genera una alerta | Prueba de fallo inducido |
| Accesibilidad | La interfaz se usa con teclado y con lector de pantalla | axe en tres navegadores (hoy); revisión con lector de pantalla pendiente |
| Eficiencia | Los límites de recursos salen de mediciones | Medición de la fase 1 antes de contratar |

## 11. Riesgos y deuda técnica

| Riesgo o deuda | Efecto | Tratamiento |
|---|---|---|
| Un único host es un punto único de fallo | Una caída del host detiene todo | Aceptado: la alta disponibilidad está fuera de alcance. Con respaldos diarios, la pérdida de datos puede llegar a 24 h |
| El archivo de Compose es configuración privilegiada | Un cambio malicioso puede montar el host o desactivar el aislamiento | Revisión obligatoria y comprobación automática de los campos sensibles. Ver el [ADR 0003](adr/0003-docker-compose-redes-privadas-y-entrada-https.md) |
| El presupuesto de almacenamiento no está confirmado | No se puede contratar alojamiento sin estimar | Medir en la fase 1 y confirmar antes de contratar |
| No hay registros centralizados en el alcance mínimo | La pestaña de registros de la interfaz no tiene origen real | Fase opcional en la [hoja de ruta](ROADMAP.md) |
| Publicar Grafana en loopback puede exigir una red no interna | Ampliaría la superficie de salida de ese contenedor | Comprobar en la fase 1; ver el [ADR 0004](adr/0004-observabilidad-privada-con-retencion-acotada.md) |
| La verificación automática necesita una clave que descifra respaldos | Si se compromete esa clave, se exponen los respaldos recientes | Clave dedicada, alcance limitado y clave de recuperación fuera del host. Ver el [ADR 0006](adr/0006-respaldos-cifrados-y-restauracion-verificada.md) |

## 12. Glosario

| Término | Significado |
|---|---|
| *Digest* | Identificador criptográfico inmutable de una imagen (`sha256:…`); a diferencia de una etiqueta, no cambia |
| Compose | Herramienta que define y ejecuta varios contenedores con un archivo declarativo |
| Red interna | Red de Compose sin salida a la red del host ni a Internet |
| *Scrape* | Recolección periódica de las métricas que expone un servicio |
| Retención | Tiempo que se conservan métricas, trazas o respaldos antes de borrarse |
| OTLP | Protocolo de OpenTelemetry para enviar trazas, métricas y registros |
| Traza | Recorrido de una petición a través de varios componentes, formado por tramos |
| Comprobación de salud y de preparación | Señales de que el proceso vive (*health*) y de que ya puede atender tráfico (*readiness*) |
| Instantánea sanitizada | Archivo con series agregadas y alias de servicios, sin nombres de host, direcciones ni identificadores |
| RPO | Cantidad máxima de datos que se acepta perder; con respaldos diarios puede llegar a 24 h |
