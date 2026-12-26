# Guía de contribución

Gracias por el interés en Stack Foundry Lab. Este repositorio es un prototipo de portafolio; las contribuciones
son bienvenidas si respetan los criterios siguientes.

## Preparar el entorno

```sh
nvm use            # Node 24, según .nvmrc
npm ci
npm run dev
```

## Antes de abrir un pull request

1. `npm run lint`
2. `npm run typecheck`
3. `npm run build`
4. Las pruebas del proyecto (`npm test`, con el servidor de producción activo; consulte [docs/prototype/operations.md](docs/prototype/operations.md) o el README).
5. Actualizar la documentación y el [registro de cambios](CHANGELOG.md) si el cambio es visible.

## Convenciones

- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`).
- **Ramas:** `feat/<tema>`, `fix/<tema>`, `docs/<tema>`.
- **Accesibilidad:** la interfaz debe seguir cumpliendo WCAG 2.2 nivel AA; las pruebas incluyen axe.
- **Datos:** nunca se incluyen datos personales reales, credenciales ni material con licencia incompatible.
- **Decisiones de arquitectura:** un cambio que altere la arquitectura se acompaña de un ADR en `docs/adr/`.
