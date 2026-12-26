# ADR 0002 · identidad «muro de fundición»

**Fecha:** 24 de diciembre de 2026.

**Decisión:** sustituir el panel azul marino con un solo acento por una identidad propia. El fondo es hierro cálido y cada uno de los cinco servicios ficticios tiene su color (coral, menta, lila, cian y arena). Las métricas usan otros dos tonos (lima para la CPU y azul claro para la duración) y el ámbar queda reservado para WARN. La navegación pasa a pestañas pegadas a la cabecera y, en teléfonos, a una barra inferior.

**Motivo:** la versión anterior usaba un único azul para todo, de modo que el color no distinguía nada y la demo se confundía con cualquier tablero de métricas. Con un significado fijo por color, el servicio se reconoce igual en la ficha, los registros, la línea de tiempo y la topología, y un color nunca designa a la vez un servicio y una métrica.

**Consecuencias:** el estado nunca depende solo del color (WARN lleva triángulo y palabra, y cada servicio lleva su nombre). Las gráficas tienen ejes fijos por métrica para que dos intervalos se puedan comparar a simple vista. Se mantienen los nombres accesibles, el orden de tabulación, la tabla equivalente de cada gráfica y el texto que declara que todos los datos son ficticios, así que la decisión de [ADR 0001](0001-instantanea-sintetica.md) no cambia. Los prototipos estáticos de la raíz del proyecto conservan la primera propuesta visual.
