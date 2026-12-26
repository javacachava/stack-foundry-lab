# ADR 0006: Respaldos cifrados y restauración verificada

- **Estado:** propuesta aceptada para la versión de producción; el prototipo no tiene base de datos.
- **Fecha:** 2026-12-26

## Contexto

La [especificación](../SPEC.md) pide respaldos cifrados de PostgreSQL con restauración **comprobada en una instancia separada**, una política inicial de **7 respaldos diarios** para el entorno de pruebas y una restauración que verifique conteos y datos. Un respaldo que nunca se ha restaurado es una hipótesis, no una copia de seguridad.

El presupuesto de almacenamiento no está confirmado y debe estarlo antes de contratar alojamiento, así que este diseño evita fijar cifras de tamaño que todavía no se han medido.

## Opciones consideradas

| Opción | A favor | En contra |
|---|---|---|
| **Volcado lógico (`pg_dump` en formato personalizado) y cifrado con age** (elegida) | Sencillo, portable entre versiones, restauración selectiva, fácil de verificar en una instancia vacía | Pérdida de datos de hasta 24 h; lento en bases muy grandes |
| Copia física con archivado de WAL (pgBackRest, WAL-G, `pg_basebackup`) | Recuperación a un instante (PITR), pérdida casi nula, rápido en bases grandes | Más piezas que operar; la alta disponibilidad queda fuera de alcance. Es la evolución natural si el volumen lo pide |
| Instantáneas del volumen o de la máquina virtual | Muy sencillo | Dependen del proveedor y de la coherencia del sistema de archivos; poco portables |
| Solo cifrado de disco | Sin herramientas adicionales | Las copias fuera del host quedan sin cifrar |
| GPG en lugar de age | Presente en todas partes | Llavero y configuración más complejos; age es pequeño y de uso directo |
| Servicio de respaldo en la nube | Menos operación | Excluido por la especificación (plataforma comercial y gasto) |

## Decisión

1. **Volcado lógico en formato personalizado** (`pg_dump -Fc`), que comprime y permite restaurar con `pg_restore`. Los roles y las extensiones se recrean desde las migraciones; el respaldo cubre esquema y datos.
2. **Cifrado con age hacia dos destinatarios independientes**, repitiendo la opción `-r`:
   - la **clave de recuperación**, cuya parte privada se custodia fuera del host;
   - la **clave de verificación**, cuya parte privada vive solo en el entorno de verificación y permite la comprobación diaria automática.

   El host que genera el respaldo solo tiene claves públicas: no puede descifrar sus propios respaldos.
3. **Manifiesto coherente con el volcado.** Una transacción de nivel `REPEATABLE READ` exporta una instantánea (`pg_export_snapshot()`), calcula en ella los conteos y las sumas de comprobación por tabla y mantiene la transacción abierta mientras `pg_dump --snapshot=<id>` vuelca esa misma vista. El manifiesto guarda la fecha, la versión de PostgreSQL, el nombre y el SHA-256 del archivo cifrado y esos valores.
4. **Retención de 7 respaldos diarios**, con una regla de seguridad: **nunca se borra el último respaldo verificado**, aunque haya otros más recientes que fallaron la verificación.
5. **Restauración verificada cada día, en una instancia separada y vacía:**
   1. Se valida el índice del archivo con `pg_restore -l`.
   2. Se crea una base desde `template0` y se restaura con `pg_restore -d`.
   3. Se comparan conteos y sumas de comprobación con el manifiesto.
   4. Se destruye la instancia.
6. **La verificación se mide.** El trabajo escribe, con el recolector de archivos de texto del exportador del host, una métrica de instante de la última verificación correcta y otra de éxito. Una regla de alerta falla si pasan más de 26 horas sin verificación correcta (24 h más un margen).
7. **Redis no se respalda.** Solo contiene estado transitorio de la cola, y los trabajos son idempotentes. Si esa premisa cambia, se revisa esta decisión.
8. **El almacén de respaldos está separado del volumen de datos** (otro disco u otro host). La elección concreta depende del presupuesto de almacenamiento, que se confirma antes de contratar. Los respaldos nunca se publican ni se guardan en el repositorio.
9. **Dimensionamiento medido:** el tamaño de los 7 respaldos y el espacio temporal de verificación se estiman en la fase 1 con un volcado real; no se afirma ninguna cifra antes.

## Consecuencias

- **Pérdida de datos de hasta 24 h** (RPO). Es aceptable para un entorno de pruebas y está dicho de forma explícita. El tiempo de recuperación se mide en la fase 4 y se publica con su medición.
- **La clave de verificación descifra respaldos recientes.** Si el entorno de verificación se compromete, se exponen los respaldos conservados. Se limita con una clave dedicada, un entorno mínimo sin salida de red, la rotación periódica y la separación respecto de la clave de recuperación. Un host comprometido, además, ya tendría acceso a la base de datos viva.
- **La verificación demuestra que el respaldo se restaura, no que la aplicación funciona con esos datos.** Una fase posterior puede añadir consultas de humo sobre la instancia restaurada.
- **El volcado lógico escala mal** con bases grandes. La vía de evolución (copia física y archivado de WAL) queda documentada y se evalúa cuando la medición lo justifique.
- **La coherencia depende de mantener abierta la transacción que exporta la instantánea** mientras dura el volcado; el guion lo comprueba y falla en caso contrario.

## Verificación prevista

- Alterar un byte del archivo cifrado debe hacer fallar el descifrado, y la verificación debe quedar en fallida y activar la alerta.
- Un manifiesto con un conteo distinto del restaurado debe hacer fallar la verificación.
- Con tres respaldos fallidos seguidos, el último verificado sigue en el almacén.
- La clave privada de recuperación no existe en el host ni en el almacén de respaldos.
- Una restauración completa en una instancia nueva, cronometrada, deja registrado el tiempo de recuperación.

## Referencias

- PostgreSQL: [pg_dump](https://www.postgresql.org/docs/current/app-pgdump.html) · [pg_restore](https://www.postgresql.org/docs/current/app-pgrestore.html) · [respaldo por volcado](https://www.postgresql.org/docs/current/backup-dump.html) · [funciones de instantáneas](https://www.postgresql.org/docs/current/functions-admin.html) · [archivado continuo y recuperación a un instante](https://www.postgresql.org/docs/current/continuous-archiving.html)
- [age](https://github.com/FiloSottile/age)
- [pgBackRest](https://pgbackrest.org/) · [WAL-G](https://github.com/wal-g/wal-g)
- [node_exporter: recolector de archivos de texto](https://github.com/prometheus/node_exporter#textfile-collector)
