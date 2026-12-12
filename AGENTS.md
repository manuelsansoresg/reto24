# RETO24

Aplicación familiar en español de México. Mantén la navegación sencilla y prueba primero en móvil. Usa README.md para conocer el estado del proyecto.

- Las rutas y páginas viven en src/app. Mantén las reglas en src/modules por dominio. Comparte infraestructura en src/lib.
- Valida entradas en servidor. Obtén la identidad desde la sesión, verifica pertenencia y permisos en cada operación y filtra por familia. El perfil infantil no debe heredar permisos del adulto.
- Cada actividad representa una ocurrencia en una fecha civil familiar. Aprobar y acreditar forman una sola transacción. XP acumulada y monedas canjeables son independientes.
- Separa funciones del plan, tarifas y renovación. Comprueba capacidades por clave. Conserva las condiciones aceptadas y usa enteros en unidades monetarias menores.
- Usa migraciones versionadas y conserva datos existentes. Nunca registres contraseñas, tokens o URLs con credenciales.
- Verifica cambios con npm test, npm run check y npm run build según corresponda. Documenta qué se probó con MySQL real.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
