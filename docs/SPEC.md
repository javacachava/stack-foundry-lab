# Especificación del producto: Stack Foundry Lab — DevOps

> Extracto del plan maestro. Describe la versión de producción objetivo. El prototipo implementa solo una parte; consulte la sección *Estado* del README.

**Slug:** `stack-foundry-lab`. **MVP:** infraestructura reproducible y tablero de salud sanitizado para dos aplicaciones de referencia.

- Linux + Docker Compose; proxy Nginx con TLS; imágenes reproducibles; GitHub Actions para pruebas/build/escaneo; Prometheus/Grafana para métricas; OpenTelemetry para trazas en una API; Trivy; respaldos cifrados de PostgreSQL y restauración comprobada en instancia separada. Entornos dev/staging independientes. Probar rollback a imagen anterior identificada por digest. Sin Kubernetes.
- Arquitectura: redes privadas por aplicación, entrada solo HTTPS, bases/Redis no expuestos, usuarios no root cuando compatible, health/readiness checks, límites de recursos, secretos fuera del código. Grafana/Prometheus privados. Caso de estudio público usa snapshot sanitizado, no acceso operativo.
- Datos: inventario declarativo de servicios, versiones y dependencias; logs sin secretos, métricas sin identificadores personales; política inicial retención 7 días métricas demo, backups 7 diarios para entorno de prueba, con presupuesto de almacenamiento confirmado antes de contratar.
- Identidad: `#111B2B`, `#54A7E8`, `#284568`, `#E6EEF8`; Geist Mono + Geist. Bloques modulares, diagramas de infraestructura, estado operativo con texto. No fabricar gráficas de uptime. (La app publicada usa desde el 24 de diciembre de 2026 hierro cálido `#131210`, un color por servicio y Barlow Semi Condensed + Martian Mono; ver `DESIGN-SYSTEM.md`.)
- Aceptación: reproducir dos servicios de muestra en local; CI verde, despliegue health OK, fallo inducido en staging detectado, restore verifica conteos y datos, rollback funciona, puertos internos no expuestos. Medir recursos antes de dimensionar hosting.
- Excluye: plataforma cloud comercial, HA, SLA, clúster, gestión remota pública, gasto automático en nube.



