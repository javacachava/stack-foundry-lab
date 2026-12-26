# ADR 0003: Docker Compose en un host Linux, con redes privadas y entrada solo por HTTPS

- **Estado:** propuesta aceptada para la versión de producción; el prototipo no ejecuta contenedores.
- **Fecha:** 2026-12-26

## Contexto

La [especificación](../SPEC.md) pide un entorno reproducible con dos aplicaciones de referencia, entrada solo por HTTPS, bases de datos y colas no expuestas, usuarios sin privilegios cuando sea compatible, comprobaciones de salud, límites de recursos y secretos fuera del código. Excluye de forma expresa Kubernetes, la alta disponibilidad y las plataformas de nube comerciales.

El entorno debe poder levantarse en local con solo el contenido del repositorio y sobre un único host Linux, y cada decisión de aislamiento debe poder revisarse como código.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **Docker Compose en un host** (elegida) | Un archivo declarativo y revisable; redes, secretos, comprobaciones de salud y límites de recursos son parte de la especificación; el mismo archivo sirve en desarrollo y en pruebas | Un único host es un punto único de fallo; el archivo es configuración privilegiada |
| Kubernetes (por ejemplo k3s) | Estándar de la industria; reconciliación continua | Excluido por la especificación; el plano de control, la red y la entrada pesan más que las dos aplicaciones que se quieren mostrar |
| Docker Swarm | Más ligero que Kubernetes | Introduce un modelo de clúster que el alcance excluye |
| Podman con systemd | Sin demonio y con contenedores sin privilegios de forma nativa | Menos reproducible con las herramientas que ya conocen los revisores; puede ser una evolución posterior |
| Scripts con `docker run` | Sin dependencias | No son declarativos ni revisables; el aislamiento depende de recordar las opciones |
| Plataforma administrada de contenedores | Menos operación | Excluida por la especificación (plataforma de nube comercial) y quita justo lo que el laboratorio quiere demostrar |

## Decisión

1. **Un proyecto de Compose por entorno** (`foundry-dev` y `foundry-staging`), con los mismos archivos y diferencias solo en variables y secretos. Cada entorno tiene sus redes, volúmenes y puertos.
2. **Redes por función y por aplicación:**
   - `public`: la única red con salida; solo Nginx.
   - `<app>_front`: red `internal` que une Nginx con la aplicación.
   - `<app>_data`: red `internal` con el modo de pasarela `isolated` que une la aplicación con su base de datos o su cola; sin salida y sin acceso del host.
   - `obs`: red `internal` de observabilidad (ver el [ADR 0004](0004-observabilidad-privada-con-retencion-acotada.md)).
3. **Un solo servicio publica puertos:** Nginx, en 80 y 443. Cualquier otro puerto de operación no se publica o se publica solo en `127.0.0.1`.
4. **Orden de arranque por salud:** cada servicio declara `healthcheck`, y los dependientes esperan con `depends_on` y `condition: service_healthy`.
5. **Endurecimiento por servicio, como punto de partida:** usuario sin privilegios cuando la imagen lo permita, sistema de archivos raíz de solo lectura con `tmpfs` para las rutas que deban escribirse, `cap_drop: [ALL]`, `no-new-privileges` y límites de CPU, memoria y procesos. Las capacidades que una imagen demuestre necesitar se añaden una a una y quedan documentadas.
6. **Secretos por archivo:** secciones `secrets` de Compose montadas en `/run/secrets` y variables `*_FILE` (convención de las imágenes oficiales de PostgreSQL y MySQL). El valor nunca va en una variable de entorno, en la imagen ni en el repositorio.
7. **TLS en Nginx:** redirección de 80 a 443 y configuración de TLS tomada del generador de Mozilla en su perfil intermedio, revisada en cada cambio. El origen del certificado se decide al elegir el alojamiento.

### Fragmento ilustrativo

Valores y nombres ficticios; no se ejecuta en este repositorio.

```yaml
name: foundry-staging

networks:
  public: {}                          # única red con salida; solo Nginx
  atlas_front:
    internal: true                    # Nginx y la API
  atlas_data:
    internal: true                    # la API y PostgreSQL; sin acceso del host
    driver_opts:
      com.docker.network.bridge.gateway_mode_ipv4: isolated
  obs:
    internal: true                    # Prometheus recoge las métricas por aquí

secrets:
  atlas_db_password:
    file: ./secrets/atlas_db_password # fuera del repositorio

services:
  nginx:
    image: nginx@sha256:<digest>
    ports: ["80:80", "443:443"]       # los únicos puertos publicados
    networks: [public, atlas_front]

  atlas-api:
    image: ghcr.io/<propietario>/atlas-api@sha256:<digest>
    networks: [atlas_front, atlas_data, obs]
    read_only: true
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    deploy:
      resources:
        limits: {cpus: "0.50", memory: 256M, pids: 128}
    healthcheck:
      test: ["CMD", "/app/healthcheck"]
      interval: 10s
      timeout: 3s
      retries: 5
      start_period: 10s
    depends_on:
      atlas-db:
        condition: service_healthy

  atlas-db:
    image: postgres@sha256:<digest>
    networks: [atlas_data]
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/atlas_db_password
    secrets: [atlas_db_password]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 3s
      retries: 5
```

## Consecuencias

- **Un único host:** una caída lo detiene todo. Es un compromiso aceptado, porque la alta disponibilidad está fuera de alcance.
- **El archivo de Compose es configuración privilegiada.** La [documentación de Compose](https://docs.docker.com/compose/trust-model/) enumera los campos con consecuencias de seguridad (`privileged`, `cap_add`, `security_opt`, montajes del host, `network_mode: host`, `pid: host`, `devices`, `image`, entre otros). Los cambios en esos campos exigen revisión y una comprobación automática los señala.
- **Publicar sin dirección abre todas las interfaces.** Según la documentación de Docker, si no se indica una dirección, el puerto se publica en `0.0.0.0` y es accesible desde fuera **incluso si UFW lo bloquea**, porque Docker gestiona sus propias reglas de `iptables`. Por eso solo Nginx publica y todo lo demás se limita a `127.0.0.1`.
- **«Interna» no significa «aislada del host».** En una red `internal` normal, el host puede comunicarse con cada contenedor y los contenedores pueden alcanzar servicios del host que escuchen en la dirección de la pasarela, incluidos los que escuchan en `0.0.0.0`. El modo `isolated` elimina esa dirección y se usa en las redes de datos, que nadie debe alcanzar desde el host. Se exige comprobar en la fase 1 la versión de Docker Engine que lo admite.
- **Salida bloqueada de verdad:** una prueba intenta una conexión de salida desde un contenedor de una red interna y espera el fallo.
- **Las capacidades se ajustan imagen por imagen.** `cap_drop: [ALL]` es un punto de partida; algunas imágenes oficiales (por ejemplo, Nginx o PostgreSQL) necesitan capacidades concretas o una variante sin privilegios. La fase 1 documenta cada excepción.

## Verificación prevista

- `docker compose config` produce el archivo resuelto, que se revisa en cada cambio de los campos sensibles.
- Comparación de los puertos publicados por Compose y por el host con una lista permitida (solo 80 y 443).
- Prueba de salida bloqueada desde una red `internal`.
- Los dependientes no arrancan hasta que su dependencia está sana.

## Referencias

- [Compose: redes](https://docs.docker.com/compose/how-tos/networking/) · [orden de arranque](https://docs.docker.com/compose/how-tos/startup-order/) · [secretos](https://docs.docker.com/compose/how-tos/use-secrets/) · [modelo de confianza](https://docs.docker.com/compose/trust-model/)
- [Docker: publicación de puertos y modos de pasarela](https://docs.docker.com/engine/network/port-publishing/) · [filtrado de paquetes y cortafuegos](https://docs.docker.com/engine/network/packet-filtering-firewalls/) · [controlador bridge](https://docs.docker.com/engine/network/drivers/bridge/)
- [Mozilla SSL Configuration Generator](https://ssl-config.mozilla.org/)
- [OWASP: hoja de seguridad de Docker](https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html)
