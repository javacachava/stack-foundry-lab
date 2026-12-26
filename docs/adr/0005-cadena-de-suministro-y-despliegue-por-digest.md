# ADR 0005: Cadena de suministro y despliegue por digest

- **Estado:** propuesta aceptada para la versión de producción. La integración continua de este repositorio ya aplica el punto 1 al frontend; el resto es diseño.
- **Fecha:** 2026-12-26

## Contexto

La [especificación](../SPEC.md) pide imágenes reproducibles, GitHub Actions para pruebas, compilación y escaneo, Trivy como escáner, entornos de desarrollo y de pruebas independientes y una **reversión probada a la imagen anterior, identificada por *digest***.

La cadena de suministro no es un riesgo teórico para este diseño: el escáner elegido fue el vector de un ataque. Según el [aviso de seguridad de GitHub GHSA-69fq-xp46-6x23](https://github.com/aquasecurity/trivy/security/advisories/GHSA-69fq-xp46-6x23) (CVE-2026-33634), el 19 de marzo de 2026 una persona atacante, con credenciales comprometidas, publicó una versión maliciosa de Trivy (v0.69.4), redirigió 76 de las 77 etiquetas de versión de `aquasecurity/trivy-action` a código que robaba credenciales y sustituyó las 7 etiquetas de `aquasecurity/setup-trivy`; el 22 de marzo publicó además imágenes maliciosas v0.69.5 y v0.69.6 en Docker Hub. El mismo aviso indica quién **no** resultó afectado: quien referenciaba las imágenes por *digest*, quien fijaba la acción a un *commit* seguro, quien usaba la versión 0.35.0 de la acción (protegida por las versiones inmutables de GitHub) y quien compilaba Trivy desde el código fuente.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **Acciones por *commit*, imágenes por *digest*, escáner por *digest* y despliegue por SSH restringido** (elegida) | Cada eslabón es inmutable y verificable; la reversión es volver a un *digest* conocido | Hay que actualizar los *commits* fijados (Dependabot lo automatiza) |
| Etiquetas de versión (`@v4`, `:latest`) | Cómodas; se actualizan solas | Una etiqueta es mutable: es exactamente lo que se explotó en marzo de 2026 |
| Un ejecutor autoalojado que despliega | Acceso directo al host | GitHub indica que debería usarse **casi nunca** con repositorios públicos, porque cualquiera puede abrir una petición de cambios y comprometer el entorno |
| Watchtower u otro actualizador automático | Cero intervención | Sigue etiquetas, sin compuertas de salud ni registro de lo desplegado |
| Controladores GitOps (Argo CD, Flux) | Reconciliación continua | Requieren Kubernetes, que la especificación excluye |
| Grype o Docker Scout en lugar de Trivy | Alternativas válidas | La especificación nombra Trivy; se mantiene, con una instalación controlada, y estas quedan como respaldo si hiciera falta cambiar |

## Decisión

1. **Permisos mínimos y acciones fijadas.** Todo flujo de trabajo declara `permissions: contents: read` y eleva solo el trabajo que lo necesita (`packages: write` únicamente en la publicación). Cada acción de terceros se fija a un *commit* de longitud completa, con la versión en un comentario. Dependabot propone las actualizaciones.
2. **Imágenes reproducibles en lo funcional.** Imágenes base por *digest*, dependencias con archivo de bloqueo y versiones de herramientas fijadas. No se afirma reproducibilidad bit a bit.
3. **Escaneo con Trivy instalado de forma controlada.** Se ejecuta la imagen de Trivy referenciada por *digest* (o un binario compilado desde el código fuente), nunca una acción de terceros por etiqueta. El trabajo de escaneo no tiene secretos ni credenciales de registro: analiza el archivo de la imagen que produjo el trabajo de compilación. Criterio de fallo: `--exit-code 1 --severity HIGH,CRITICAL --ignore-unfixed`. Las excepciones se registran en un archivo con motivo y fecha de caducidad.
4. **Publicación solo si el escaneo pasa.** La imagen se sube a GHCR y se anota su *digest*.
5. **Despliegue por SSH con clave restringida.** Un trabajo de GitHub Actions, que solo corre en la rama principal, usa una clave dedicada cuyo `authorized_keys` fuerza un único comando: un guion de despliegue que acepta únicamente `sha256:` seguido de 64 caracteres hexadecimales y solo para servicios conocidos. Sin ejecutores autoalojados.
6. **Registro de lanzamientos en el host.** El guion escribe en `releases.jsonl` el *digest* anterior y el nuevo de cada servicio, y marca como «último bueno» el que supera las compuertas. El resumen del trabajo de CI lo refleja.
7. **Compuertas de salud antes de dar por bueno un lanzamiento:** comprobaciones de salud y de preparación (con tiempo máximo), ninguna alerta activa en Prometheus (ver el [ADR 0004](0004-observabilidad-privada-con-retencion-acotada.md)) y puertos publicados iguales a la lista permitida (ver el [ADR 0003](0003-docker-compose-redes-privadas-y-entrada-https.md)).
8. **Reversión automática y manual.** Si una compuerta falla, el guion vuelve a desplegar el último *digest* bueno. La reversión manual es el mismo flujo con un *digest* indicado y validado.
9. **Promoción sin reconstruir.** El *digest* que pasó por pruebas es el que se promueve; una imagen nunca se recompila para otro entorno.

## Consecuencias

- **Actualizaciones constantes de *commits* fijados:** el costo de la inmutabilidad. Se acepta y lo absorbe Dependabot.
- **Hay un secreto en CI** (la clave de despliegue). Se limita con el comando forzado, el uso exclusivo desde la rama principal, la rotación periódica y el almacenamiento como secreto de un entorno de GitHub.
- **El escáner también es código de terceros.** Por eso corre aislado, sin secretos y por *digest*; un incidente como el de marzo de 2026 no encontraría en ese trabajo secretos de despliegue ni de registro que robar, solo un token de lectura del repositorio.
- **La política de excepciones puede degradarse** si no se revisa; las excepciones caducan y fallan la compilación al vencer.
- **La reversión solo cubre código, no datos.** Un cambio de esquema incompatible exige migraciones compatibles hacia atrás o una restauración (ver el [ADR 0006](0006-respaldos-cifrados-y-restauracion-verificada.md)).

## Verificación prevista

- Una comprobación automática falla si algún `uses:` de un flujo de trabajo no es un *commit* de 40 caracteres hexadecimales.
- Una imagen intencionadamente defectuosa (con una comprobación de salud que falla) provoca la reversión automática al último *digest* bueno.
- El guion de despliegue rechaza cualquier valor que no sea un *digest* válido o que pertenezca a un servicio desconocido.
- Una imagen base con una vulnerabilidad conocida y corregible hace fallar el escaneo.

## Referencias

- [Aviso de seguridad GHSA-69fq-xp46-6x23](https://github.com/aquasecurity/trivy/security/advisories/GHSA-69fq-xp46-6x23) · [relato de Aqua Security](https://www.aquasec.com/blog/trivy-supply-chain-attack/)
- [GitHub: uso seguro de Actions](https://docs.github.com/en/actions/reference/security/secure-use) · [agregar ejecutores autoalojados](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners)
- [Trivy: filtrado de resultados](https://trivy.dev/docs/latest/guide/configuration/filtering/) · [código de salida y severidad](https://trivy.dev/docs/latest/guide/configuration/others/)
- [Docker: buenas prácticas de construcción](https://docs.docker.com/build/building/best-practices/)
- [OpenSSF Scorecard](https://scorecard.dev/)
