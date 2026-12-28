---
title: Guía de pruebas
parent: Operaciones
nav_order: 6
render_with_liquid: false
lang: es
---

# Guía de pruebas

## Última actualización

27 de diciembre de 2026

Esta guía cubre los conjuntos de pruebas automatizadas, la infraestructura de pruebas local y las rutas de verificación manual. La recuperación sintética semanal, los simulacros de vista previa protegida y la verificación posterior a la restauración están documentados en [BACKUP_RESTORE.md](/es/docs/operations/backup-restore/).

`npm run jekyll-template:check` verifica que los 17 archivos de integración Jekyll creados localmente aún coincidan exactamente con la plantilla de proyecto dorado anclada. La puerta previa a la fusión ejecuta esta verificación antes de las compilaciones y también rechaza el submódulo de plantilla de la salida generada del sitio. `npm run jekyll-template:sync` es una operación de rama de actualización explícita, no un paso de compilación.

El repositorio registra las revisiones de la plataforma y la plantilla Jekyll como enlaces de git exactos. Después de clonar, cambiar de rama o revisar una actualización de dependencia compartida, inicialice las confirmaciones registradas y ejecute el contrato estrecho de pin/deriva antes de realizar pruebas más amplias. Utilice `git submodule status` para inspeccionar las versiones grabadas actuales en lugar de copiarlas en otra guía:

```bash
git submodule update --init --recursive
npx vitest run tests/unit/platform-pin.test.ts tests/unit/jekyll-template-pin.test.ts
npm run jekyll-template:check
```

Las dependencias raíz `esbuild` y `smol-toml` son pines exactos que coinciden con los manifiestos Platform Build Core y Release Core revisados. Actualícelos junto con la plataforma gitlink, no de forma independiente en un PR de dependencia de rutina. La prueba de pin comprueba tanto los manifiestos raíz como las entradas de la versión instalada en el archivo de bloqueo. Dependabot pospone sus actualizaciones de versión de rutina mientras mantiene las actualizaciones de seguridad elegibles. Una solución de seguridad aún requiere una actualización de plataforma compatible revisada; No debilite la prueba del pin para evitarlo. Continúe ejecutando ambas auditorías de dependencia descritas en [SECURITY.md](/es/docs/operations/security/#seguridad-de-dependencias-y-versiones).

La optimización de medios inicia Pages con `skip_diary_check=true` para que el mantenimiento de archivos no inicie correos de diario a suscriptores.

La validación del optimizador usa FFmpeg para PNG/JPEG/GIF y Pillow con libwebp para WebP. El flujo de medios de Ubuntu instala `python3-pil` porque su FFmpeg no puede decodificar WebP animado. `node --test scripts/inspect-image.test.mjs` prueba la decodificación real estática y animada, la equivalencia de tiempos de GIF/WebP, los cambios de tiempos, los candidatos temporales y el rechazo de entradas dañadas antes de optimizar. Las ejecuciones locales requieren `python3` con soporte de Pillow/WebP además de las herramientas de medios existentes. La imagen de desarrollo instala el mismo paquete; reconstruye las imágenes existentes con `PODMAN_REBUILD=1 npm run media:optimize:check:podman` antes de la validación local. Cada fotograma animado se decodifica y compone; siguen aplicándose las comprobaciones de conservación del original y de tamaño, dimensiones, proporción y tiempos de las versiones derivadas.

Las comprobaciones de regresión de carga de medios de campaña se ejecutan con:

```bash
npx vitest run tests/unit/github-video-runtime.test.ts tests/unit/github-worker-runtime.test.ts tests/unit/admin-dashboard.test.ts
```

Los casos de API de imagen/audio ejercen los límites de imagen informados de 2,3 MB, imagen exacta de 8 MiB y audio de 25 MiB, y rechazo de un byte antes de que el proveedor escriba. El conjunto de tiempo de ejecución GitHub Worker verifica las transferencias JSON que preservan bytes en ambos límites con un proveedor simulado. Los límites del logotipo siguen siendo 512 KiB. Estas comprobaciones no establecen que el proveedor en vivo acepte el archivo real de un creador.

Los controles de vista previa protegida de YouTube están cubiertos por `npx playwright test tests/e2e/campaign-preview.spec.ts --project=chromium`. Los shells construidos en inglés/español se ejecutan con su CSP real y su sandbox opaco; Las respuestas de medios sintéticos verifican la reserva de miniaturas, la reproducción de clic/teclado, las referencias de solo origen, la posición/tamaño en línea a través de cambios de diseño y desplazamiento, la interacción continua del proyecto, el tamaño móvil, el rechazo de mensajes y la pérdida de acceso. Estas comprobaciones deterministas no establecen la reproducción del proveedor de YouTube para un vídeo de campaña en particular; verifique eso por separado en el navegador.

El paquete de tiempo de ejecución de video transmite un archivo sintético exacto de 100.000.000 bytes a través de workd con un receptor GitHub simulado y verifica el hash completo del cuerpo codificado. También cubre límites de fragmentos, declaraciones de gran tamaño, transmisiones truncadas o demasiado largas y errores/redirecciones de proveedores. Las pruebas de API cubren el alcance de la campaña, CSRF, validación de metadatos y optimización solo después de una persistencia exitosa. El conjunto de navegador del panel verifica que el cargador héroe envíe bytes binarios. Estas comprobaciones no establecen la aceptación del borde GitHub o Cloudflare en vivo; después de la implementación, verifique un MP4 real cercano al límite a través del tablero y confirme su recurso de repositorio y su vista previa reproducible.

El adaptador de vídeo de producto sólo local tiene una ruta de humo de interfaz real limitada:

```bash
npm run test:product-video
```

Se compila con el `_config.test.yml` rastreado, captura la ruta de campaña/nivel/complemento/vista previa de pago `smoke-editable` a través del motor de plataforma anclado y escribe solo la salida ignorada debajo de `tmp/product-video`. Consulte [PRODUCT_VIDEO_WORKFLOW.md](/es/docs/development/product-video-workflow/) para conocer los formatos de renderizado, los requisitos del host y los límites de limpieza.

Si un Worker de solo host de repente devuelve `503` mientras pasa la ruta de humo respaldada por Podman, detenga la pila de desarrollo del host e inspeccione el directorio local `worker/.wrangler/state` ignorado en busca de una copia en conflicto de Cloud Drive, como `v3 2`. Mueva solo ese directorio de desarrollo local duplicado a un lado y reinicie Worker; no cambie `wrangler.toml`, espacios de nombres remotos ni datos rastreados. Los contenedores Podman utilizan un estado aislado y lo restablecen para realizar comprobaciones de tiempo de ejecución reproducibles.

La puerta previa a la fusión también posee todos los procesos Worker y Jekyll que inicia. La limpieza señala el árbol secundario completo, espera solo un período de gracia limitado y luego detiene por la fuerza a cualquier superviviente. Una regresión enfocada utiliza un proceso secundario deliberadamente obstinado para garantizar que una puerta que pasa por completo no se bloquee hasta que expire el tiempo de espera del trabajo de CI después de imprimir su resumen de fase.

La recuperación del borrador de la campaña se realiza en `tests/unit/admin-content-draft-recovery.test.ts` y en el conjunto de navegadores del panel. Las comprobaciones cubren una restauración de página nueva contra una campaña de servidor vacío, Guardar borrador seguido de Publicar, la advertencia de actualización real, almacenamiento fallido o ilegible, cambios de otra pestaña, respuestas retrasadas, medios preparados y ediciones durante la publicación. Mantenga separadas las líneas base de copia de seguridad del navegador, guardado del servidor y versión pública. Las regresiones de textos de trabajo también cubren todas las secciones de creación de campañas, revisiones posteriores de campañas publicadas, aislamiento de datos en vivo, revisiones públicas/borradores obsoletos, escrituras fallidas y simultaneidad local de comparación y escritura.

## Elegir una prueba según el cambio

Ejecuta estos comandos desde la raíz del repositorio tras [configurar el entorno de desarrollo](/es/docs/development/contributing/#configuración-de-desarrollo). Usan datos de prueba locales. Añade [pruebas en el navegador](#pruebas-e2e-playwright) para las funciones del panel y de quienes aportan. Ejecuta `npm run test:premerge` antes de publicar la versión.

|Cambio|Comando específico|
| --- | --- |
|Copias de trabajo y vista previa protegida|`npx vitest run tests/unit/admin-content-draft-recovery.test.ts tests/unit/campaign-preview.test.ts tests/unit/campaign-preview-pages.test.ts`|
|Hora de lanzamiento, inventario y recuentos públicos|`npx vitest run tests/unit/campaign-state.test.ts tests/unit/tier-inventory-do.test.ts tests/unit/live-stats.test.ts`|
|Pago y recuperación de la confirmación|`npx vitest run tests/unit/checkout-intent.test.ts tests/unit/stripe-checkout-sidecar.test.ts tests/unit/pledge-result.test.ts`|
|Envío, destino e impuestos estimados|`npx vitest run tests/unit/shipping.test.ts tests/unit/tax.test.ts tests/unit/address-consistency.test.ts`|
|Cambios de aportes, liquidación y seguridad de los reintentos|`npx vitest run tests/unit/pledge-management.test.ts tests/unit/settlement-do.test.ts tests/unit/settlement.test.ts`|
|Entrega de avisos y textos traducidos|`npx vitest run tests/unit/pledge-notifications.test.ts tests/unit/email-outbox.test.ts tests/unit/i18n-completeness.test.ts`|

Cuando cambie el proceso de publicación, compara [la fuente de la campaña con los datos generados](/es/docs/development/architecture/#verificar-una-campaña-publicada). Para una versión, distingue los resultados de compilación de las [comprobaciones del despliegue](/es/docs/operations/deployment/#verificar-una-versión). Una prueba local no confirma el pago, la liquidación ni la entrega en producción.

## Auditorías de dependencias

`npm run test:dependencies` audita los archivos de bloqueo raíz y Worker, cada uno con alcances de dependencia total y solo de producción. Necesita Node/npm y submódulos inicializados, pero no instalación de dependencias. Para repetir una verificación:

```bash
npm run test:dependencies -- --target=worker --scope=full
```

Merge Smoke ejecuta estas cuatro comprobaciones como trabajos matriciales independientes con la función de falla rápida deshabilitada. Sus pasos de instalación utilizan `--no-audit`; La instalación y las pruebas exitosas no son evidencia de auditoría. Exigir que se aprueben las cuatro verificaciones de auditoría y la verificación de humo antes de fusionarse. La configuración de protección de sucursales del repositorio se administra por separado del flujo de trabajo.

Cada auditoría tiene como máximo tres intentos, un tiempo de espera de solicitud de npm de 30 segundos, una fecha límite de proceso de 45 segundos y retrasos de reintento de 5/10 segundos (como máximo 150 segundos por verificación, excluyendo la configuración del trabajo). Sólo se reintentan los fallos transitorios de red/servicio reconocidos. Los hallazgos y los errores de configuración/autenticación no lo son. Un informe válido con hallazgos moderados o altos sale 1; existen pruebas no disponibles, mal formadas o incompletas. 2. Los hallazgos por debajo del umbral permanecen visibles para su revisión. Una interrupción agotada nunca pasa ni renuncia a la auditoría de liberación: vuelva a ejecutar las comprobaciones fallidas después de que se recupere el servicio. El asistente no ejecuta `audit fix` ni modifica ninguno de los archivos de bloqueo.

## Referencia rápida

```bash
npm run test:unit          # Unit tests (Vitest)
npm run test:unit:watch    # Watch mode
npm run test:unit:coverage # With coverage report
npm run test:i18n          # Supported locale catalog completeness check
npm run test:jev           # Advisory synthetic text-evaluation preview (no network)
npm run test:seo           # Generated-site SEO/crawl audit; build _site first
npm run test:crawl-endpoints -- --base=https://site.example.com  # Live sitemap/robots/URL fetch audit
npm run test:performance:budgets  # Generated JS/CSS release ceilings
npm run test:performance:lighthouse # Core-route Lighthouse evidence in Podman
npm run test:performance:runtime # Authenticated/redacted Worker p95 evidence; requires input or token
npm run test:cache-policy  # Deployed public/private cache-header evidence
npm run test:secrets       # Secret exposure audit for local env files
npm run test:dependencies  # Production + full npm audits for root and Worker
npm run test:premerge      # Merge-readiness checks for changed Worker logic
npm run release:smoke -- --evidence-file /tmp/pool-release-smoke.md  # Release sign-off wrapper
npm run release:a11y-evidence   # Focused campaign/cart accessibility evidence
npm run release:i18n-seo-evidence  # Rendered i18n/SEO evidence over built _site
npm run release:pledge-evidence # Worker-backed pledge/report evidence
npm run release:providers -- --no-dev-vars  # Read-only external provider readiness
npm run release:payment-smoke -- --no-dev-vars  # Payment contract and no-send smoke evidence
npm run test:e2e           # E2E tests (Playwright) — fully automated browser coverage
npm run test:e2e:headless  # CI mode
npm run test:e2e:headless:podman  # Automated browser suite with Playwright in Podman
npm run test:e2e:parity    # First-party critical-path browser flows
npx playwright test tests/e2e/admin-dashboard.spec.ts --project=chromium  # Focused admin dashboard browser suite
npm run test:e2e:headless:podman -- tests/e2e/admin-dashboard.spec.ts --project=chromium  # Podman-backed admin create/preview/browser suite
npm run podman:doctor      # Cross-platform Podman readiness check
npm run test:security      # Security pen tests (Worker must be running)
npm run test:security:podman  # Security pen tests with a one-shot Podman-backed stack
npm run test:security:staging  # Security tests against a staging worker, if you maintain one
npm run media:optimize:check   # Check dashboard-uploaded media for pending optimization/responsive variants/derivatives
npm run media:optimize:check:podman  # Same media check inside the Podman toolchain
./scripts/test-checkout.sh --podman  # Manual checkout helper against the Podman stack
./scripts/test-e2e.sh --podman       # Automated browser helper against the Podman stack
npm run test:usps          # Live USPS credential + quote sanity check
npm test                   # Run all tests
```

`./scripts/test-e2e.sh --podman` es la ruta del navegador totalmente automatizada. Utilice `./scripts/test-checkout.sh --podman` cuando desee específicamente realizar el pago manualmente en un navegador real.

La ruta de prueba local de Worker utiliza versiones de nodo parcheadas que coinciden con las acciones de GitHub. Ejecute `nvm install` y `nvm use` desde la raíz del repositorio para el nodo 24.22.1. Los lanzadores de host conservan un Nodo parcheado que ya está en PATH; de lo contrario, seleccionan una versión de NVM instalada al menos 22.23.4, 24.22.1 o 26.12.1 en esas líneas principales. Se detienen si no hay ninguno disponible, en lugar de reemplazar un tiempo de ejecución reparado con una versión anterior en caché. Las pruebas del selector incluyen ese caso de degradación, los límites exactos del parche fijo y las rutas que contienen espacios.

Las compilaciones de contenedores Worker y Playwright copian el ejecutable verificado del Nodo 24.22.1; sus nuevas etiquetas de imagen omiten las imágenes locales antiguas y los puntos de entrada verifican el tiempo de ejecución antes de instalar dependencias. Se deben reiniciar los contenedores en ejecución existentes.

Para la sección del navegador centrada en la accesibilidad, utilice:

```bash
./scripts/podman-playwright-run.sh npx playwright test \
  tests/e2e/accessibility-public-pages.spec.ts \
  tests/e2e/manage-flows.spec.ts \
  tests/e2e/community-flows.spec.ts \
  tests/e2e/public-page-controls.spec.ts \
  tests/e2e/campaign-checkout.spec.ts \
  --project=chromium \
  --grep "Public Page Accessibility|keyboard-only|Community Flows|Public Page Keyboard Controls"
```

Si desea solo el barrido de regresión de accesibilidad pública y no desea depender del host Ruby/Bundler, prefiera la ruta respaldada por Podman:

```bash
npm run test:e2e:headless:podman -- tests/e2e/accessibility-public-pages.spec.ts --project=chromium
```

## Piloto orientativo de Jev

`npm run test:jev` crea páginas locales nuevas con `_config.test.yml` y captura 34 casos de mensajes de apoyo en inglés/español: confirmación de pago pendiente/guardado, tarjetas de aporte activas/bloqueadas/fallidas/cargadas/canceladas y cinco correos electrónicos transaccionales en HTML y texto sin formato. Ejecuta los scripts de página existentes en DOM aislados con respuestas sintéticas Worker y utiliza el modo de captura de carga útil de correo electrónico Worker existente. Antes de la evaluación, las verificaciones exactas cubren la visibilidad de la confirmación, los controles de edición/cancelación, los totales de correo electrónico y los enlaces de administración localizados.

```bash
npm run test:jev -- --dry-run
npm run test:jev -- --live
```

La vista previa predeterminada de las solicitudes sin autenticación ni llamadas de modelo. El comando en vivo utiliza `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_API_TOKEN`, o el inicio de sesión Wrangler instalado existente cuando el token no está configurado. Ninguna credencial está escrita como prueba. El comando requiere las dependencias normales de Bundler/Jekyll y npm del host. `JEKYLL_ENV=production` evita que la configuración local de la máquina ingrese a la compilación; la configuración de prueba rastreada proporciona URL locales. Esto no implementa nada.

El generador de solicitudes reutilizable, el transporte Cloudflare limitado, la validación de respuestas y la evaluación de lotes se encuentran en la entrada `test-core/jev` de participación voluntaria de la plataforma. The Pool posee el [adaptador de captura](https://github.com/aindaco1/pool/blob/main/scripts/jev-corpus.mjs), los controles sintéticos](https://github.com/aindaco1/pool/blob/main/tests/fixtures/jev/controls.json), los requisitos, el descubrimiento de credenciales, los límites de gasto y los informes. Ninguna aplicación/tiempo de ejecución Worker importa Jev. CutNotes permanece implementado de forma independiente y sin cambios.

Cada ejecución escribe un nuevo directorio `tmp/jev/<run>/` ignorado que contiene `corpus.json`, `report.json`, `review.md` y la compilación local. Los informes conservan respuestas sin procesar, texto de solicitud/candidato, hashes de fuente/candidato, modelos resueltos, probabilidades, uso y tiempo. No existe una opción de entrada arbitraria de archivos/datos de producción. Sólo los candidatos sintéticos y las preguntas van a Cloudflare/TypeSafe; Se excluyen las rutas de origen, los ID de cuentas, las credenciales y los datos reales de los patrocinadores. Las URL de correo electrónico se eliminan de la entrada semántica después de las comprobaciones de enrutamiento local. No se envía ningún correo electrónico.

Conserve `corpus.json`, `report.json` y `review.md` para las ejecuciones citadas en la evidencia de publicación. El directorio `site/` de la ejecución es una compilación desechable; la siguiente invocación crea una nueva. Siga [limpieza del espacio de trabajo](/es/docs/development/contributing/#limpieza-del-espacio-de-trabajo-local) para otras copias de salida y recuperación generadas.

Dieciséis ejemplos de control emparejados miden pases falsos, fallos falsos y revisiones. Estas etiquetas creadas por ingenieros son diagnósticos, no calificaciones humanas independientes ni un conjunto de validación invisible. El margen de probabilidad de 0,10 es provisional, tomado del flujo de trabajo de CutNotes en lugar de calibrado para The Pool. Los vínculos cercanos, la incertidumbre y las versiones desconocidas de los modelos pasan a revisión. Un piloto completado puede contener fallas; no establece el español nativo, el diseño del navegador, Stripe, la entrega o la aceptación de la liberación. Las pruebas deterministas existentes conservan autoridad sobre el dinero y el acceso.

Antes de proponer una comprobación obligatoria en CI, obtén evaluaciones de personas con dominio del inglés y del español, separa los ejemplos de calibración de los reservados para evaluación y mide la estabilidad en ejecuciones repetidas. Registra esa evidencia con el piloto; los controles actuales no demuestran esos criterios de aceptación.

El piloto permanece fuera de las puertas `npm test`, premerge y CI. La salida 0 significa una vista previa explícita o una ejecución de asesoramiento completa, incluso cuando los hallazgos necesitan revisión; la salida 2 significa configuración, autenticación o evaluación incompleta. No hay reintentos, retrocesos de proveedores, compras ni recargas automáticas. Se permiten como máximo 100 preguntas. El límite de gasto estimado predeterminado es de 0,25 USD (`--max-estimated-usd=...`, máximo estricto de 1 USD). La reserva presupuesta 32.000 tokens de entrada por pregunta utilizando la [tasa de entrada TypeSafe](https://docs.typesafe.ai/models) con fecha de 0,042 dólares/millón (2026-09-22); Esta es una estimación, no un límite de facturación de Cloudflare. La [referencia del modelo Cloudflare](https://developers.cloudflare.com/ai/models/typesafe/jev/) dirige las comprobaciones de precios reales al panel de la cuenta. Los encabezados de solicitud desactivan el registro/caché de la puerta de enlace; no son una garantía de retención de proveedores.

Consulte la [evidencia piloto](https://github.com/aindaco1/pool/blob/main/docs/release-evidence/2026-09-22-jev-pilot.md) para conocer los resultados medidos y la [mapa de ruta](/es/docs/reference/roadmap/) para conocer las condiciones antes de adoptar una puerta.

## Comprobaciones de automatización de imágenes

Ejecute comprobaciones de regresión enfocadas después de cambiar la automatización de medios:

```bash
npx vitest run tests/unit/media-automation.test.ts tests/unit/media-optimization-script.test.ts tests/unit/media-catalog-shared-contract.test.ts tests/unit/workflow-security.test.ts
```

Estas pruebas cubren las cargas pendientes tras guardados posteriores, las omisiones intencionales de variantes, la generación reproducible del manifiesto, la validación de originales y variantes, los límites de los archivos modificables y los cambios simultáneos en `main` durante la publicación. Valide la salida de los optimizadores nativos con `node scripts/validate-media-optimization.mjs <base-commit>` desde una copia de trabajo limpia del candidato después de optimizar. El validador rechaza cambios ajenos a la optimización en el árbol de trabajo.

Antes de fusionar cambios en el flujo, ejecute **Optimize dashboard media** desde la rama de desarrollo con `scope=changed`. Así se comprueban la optimización nativa, la validación del candidato, todas las comprobaciones reutilizables de Merge Smoke y la limpieza de ramas temporales, sin publicar en `main` ni en Pages. El pull request también debe superar Merge Smoke. Después de fusionarlo, verifique la ejecución del optimizador en `main`, el commit exacto publicado, la limpieza de ramas y la ejecución de Pages iniciada explícitamente. Consulte [Rendimiento](/es/docs/operations/performance/#optimización-de-medios) para recuperar una ejecución fallida.

## Liberar evidencia

Utilice el envoltorio de lanzamiento antes de la aprobación de producción:

```bash
npm run release:smoke -- --evidence-file /tmp/pool-release-smoke.md
```

El contenedor ejecuta la puerta de fusión, el ensayo de preparación para la producción de configuración/implementación, E2E sin cabeza de Podman cuando Podman está disponible, evidencia de accesibilidad enfocada, evidencia i18n/SEO renderizada, evidencia de informes/aportes respaldadas por los trabajadores, verificaciones de proveedores de solo lectura y preparación para el humo de pagos. La evidencia de transcripción del lector de pantalla opcional está disponible con `--screen-reader-evidence` cuando se prepara la captura local de VoiceOver/Whisper.

Los comandos enfocados son útiles cuando es necesario volver a ejecutar un segmento:

```bash
npm run release:a11y-evidence
npm run release:i18n-seo-evidence
npm run release:pledge-evidence
npm run release:providers -- --no-dev-vars
npm run release:payment-smoke -- --no-dev-vars
npm run test:performance:budgets
npm run test:performance:lighthouse
npm run test:performance:runtime -- --input=/path/to/redacted-performance-observability.json
npm run test:cache-policy
```

Las comprobaciones de tiempo de Lighthouse, de política de caché implementada y de Worker autenticadas siguen el modelo de evidencia de lanzamiento de Store y no son necesarias en todas las solicitudes de extracción. Sus evaluadores puros permanecen cubiertos por el conjunto de unidades, mientras que los límites de preparación, pestañas y tablas del panel los ejerce el conjunto de navegadores de administración. Human VoiceOver, NVDA y revisiones en español nativo son pruebas de divulgación opcionales; La accesibilidad automatizada, la integridad de i18n y las comprobaciones SEO renderizadas siguen siendo necesarias.

Las comprobaciones del proveedor son de solo lectura y utilizan primero las credenciales del shell. En CI, el flujo de trabajo de publicación de pruebas del proveedor ejecuta `npm run release:providers -- --cloudflare-dns-only --strict --no-dev-vars` con `CLOUDFLARE_DNS_API_TOKEN`, `CLOUDFLARE_ZONE_ID` y `CLOUDFLARE_ZONE`.

La auditoría de postura de producción programada también requiere que `preview_urls = false` sea explícito en `worker/wrangler.toml`. Las URL de vista previa de Worker faltantes o habilitadas son un hallazgo de desviación de configuración que bloquea la versión.

Configure `POOL_EMAIL_DRY_RUN=true` o `RESEND_EMAIL_DRY_RUN=true` para evidencia de no envío de correo electrónico durante el humo de mutación local. El humo de pago mantiene la aceptación de evidencia de mutación de aporte a través de `--local-mutation` / `PAYMENT_SMOKE_ALLOW_MUTATION=1` y rechaza los hosts de producción a menos que se anule explícitamente.

## Revisión de riesgos éticos

Las pruebas automatizadas no pueden demostrar que un cambio de producto sea éticamente seguro. Para funciones relacionadas con dinero, datos de patrocinadores, mensajes, análisis, automatización, uso compartido público o poder administrativo, incluya una breve [revisión de riesgos éticos](/es/docs/development/ethical-risk-review/) en las notas de publicación o de relaciones públicas.

La evidencia útil incluye:

- Comportamiento de consentimiento y exclusión voluntaria para recordatorios, Blast, vistas previas y comunicaciones con los patrocinadores.
- prueba de prueba/no envío antes de enviar correos electrónicos masivos o informes
- comprobaciones de noindex, mapa del sitio, vista previa social y captación previa para superficies privadas/tokenizadas
- Worker: comprobaciones totales canónicas del progreso de la campaña, complementos, propinas, impuestos, envío, inventario y liquidación
- Comprobaciones de accesibilidad y i18n para flujos de cara al usuario afectados.
- una nota sobre la ruta de abuso sobre cómo la función podría usarse para spam, acoso, fraude, doxxing, afirmaciones engañosas o presión de participación excesiva

Trate el nuevo seguimiento oculto, las notificaciones ilimitadas, los metadatos públicos engañosos, la lógica monetaria confiable del navegador o la exposición pública del estado privado/tokenizado como bloqueadores de liberación hasta que se mitiguen.

---

## Pruebas unitarias (Vitest)

Pruebas unitarias y de integración enfocadas en `tests/unit/`.

### Cobertura

|Módulo|Funciones probadas|
|--------|-----------------|
|`live-stats.js`|`formatMoney`, `updateProgressBar`, `updateMarkerState`, `checkTierUnlocks`, `checkLateSupport`, `updateSupportItems`, `updateTierInventory`|
|`platform-tip`|Desinfección de propinas, derivación del porcentaje de propinas, cálculo del monto de la propina|
|`pledge-management`|Cumplimiento de plazos según el horario de verano a través de la zona horaria configurada de la plataforma, cancelación/modificación/validación del método de pago, transiciones de estado de aporte, independencia de múltiples campañas, envío en registros de aporte, forma de respuesta API|
|`settlement` / `stripe-client`|Agregación de cargos, liquidación determinista, versión de API Stripe/idempotencia/normalización de errores, éxito/fracaso de pago, flujo de reintento, envío por lotes, estado obsoleto/reanudado, índice de aporte de campaña y latido cron|
|`email-broadcasts`|Extracción de extractos del diario (con truncamiento de puntos suspensivos), ayudas de seguimiento del diario/hitos, lógica de verificación de hitos, limitación de velocidad|
|`email-tip`|Desgloses de correos electrónicos de soporte conscientes de sugerencias en correos electrónicos de confirmación/modificados/cancelados/fallidos/cargados, además de recordatorio de lanzamiento y enrutamiento de correos electrónicos de pago abandonado a través del remitente de actualizaciones compartido|
|`email-outbox`|Deduplicación duradera en cola, carga útil congelada/idempotencia, tiempo de reintento del proveedor, supresión global/de campaña, verificación de firma de webhook Resend y evidencia de entrega|
|`votes`|Almacenamiento/descopia de votos basado en correo electrónico, recuperación del estado de los votos, resultados de campaña, agregación de resultados|
|`admin-dashboard`|Seguimiento del estado sucio del panel, serialización de configuraciones, normalización de contenido/editor, cargas de medios por etapas/selector de medios, análisis/relleno de tarifas reales de Stripe, informes de atribución de análisis, borradores compartidos de marketing, salud/supresión de pagos abandonados, ayudas de URL de referencia, utilidades de soporte responsivas/i18n|
|`i18n-completeness`|Los catálogos locales admitidos permanecen alineados con la superficie de claves anidadas en inglés|
|`campaign-page`|Construcción de URL de enlaces compartidos, preservación segura de consultas, texto compartido con reconocimiento de estado, envío de formularios de recordatorio de lanzamiento, controles de campañas públicas y comportamiento de la página de campaña sensible a SEO|
|`campaign-preview-pages`|Generación real de Jekyll a partir de fuentes no publicadas, shells localizados, prevención de rutas duplicadas y exclusión de borradores de rutas públicas, catálogos y mapas de sitio.|
|`page-prefetch`|Listas permitidas de rutas públicas del mismo origen, exclusiones de consultas confidenciales, protecciones de red, manejo de demoras/límites y creación de sugerencias de captación previa de documentos|
|`cart-runtime-loader`|Arranque diferido en tiempo de ejecución del carrito, detección de carrito persistente/de recuperación, carga idempotente y activadores de intención del usuario|
|`site-asset-minification`|Comportamiento de minificación CSS/JS generado `_site` y casos de falla del modo de verificación|
|`media-optimization-script`|Selección de archivos modificados, clasificación de origen/derivado, manifiestos deterministas, presupuestos de ubicación, decisiones de optimización de imágenes sin pérdidas, denominación de derivados de vídeo y reescrituras de referencias de origen a WebM|

### Correr

```bash
npm run test:unit          # Run once
npm run test:unit:watch    # Watch mode for development
npm run test:unit:coverage # Generate coverage report
```

---

## Runbook de regresión previo a la fusión

Úselo antes de fusionar ramas que toquen el pago, la lógica empresarial del trabajador, el cumplimiento o los flujos de transmisión.

### Puerta automatizada

```bash
npm run test:premerge
```

Esto se ejecuta:

- `npm run test:secrets` para verificar que los archivos env locales permanezcan ignorados y sus valores secretos no aparezcan en los archivos rastreados o en el historial de git
- `node --check` para los puntos de entrada de los trabajadores modificados
- Comprobaciones de idoneidad del comando de evidencia de publicación: sintaxis del script de publicación, `release:smoke -- --help`, `release:providers -- --help` y `release:payment-smoke -- --no-dev-vars`
- Suites de regresión enfocadas:
  - `tests/unit/worker-business-logic.test.ts`
  - `tests/unit/worker-ops-integrity.test.ts`
  - `tests/unit/stats-pagination.test.ts`
  - `tests/unit/setup-deploy-script.test.ts`
- Las suites de trabajo cubren la validación del registro de recordatorio de lanzamiento, la aceptación, el envío y la supresión de pago abandonado, enlaces de reanudación de pago firmado, supresión en el ámbito de la campaña, contadores de estado agregados, supresión de cancelación de suscripción, idempotencia de envío en cola y la ruta de envío compartida Resend.
- Las pruebas del asistente de configuración ejecutan la CLI de implementación en copias de repositorio temporales con comandos falsos `npm`, `npx`/Wrangler, `gh`, `stripe` y `ruby`. Cubren ayuda/manejo de errores, comportamiento de ejecución en seco sin escritura, reutilización/creación de espacios de nombres KV, generación de secretos locales no interactivos, secretos de trabajadores de producción generados y sondas de preparación de solo lectura sin mutaciones de proveedores en vivo.
- Regresiones del filtro de seguridad de contenido en `tests/unit/content-safety-filter.test.ts`, incluidos esquemas de enlaces Markdown inseguros, espaciado de énfasis creado por el panel y validación estricta de URL incrustadas estructuradas
- Cobertura de auditoría de contenido de campaña en `tests/unit/campaign-content-security.test.ts`, incluido el subconjunto HTML en línea permitido y el rechazo de etiquetas sin procesar no permitidas.
- Cobertura de serialización de inventario de niveles de objetos duraderos en `tests/unit/tier-inventory-do.test.ts`
- Guiones de humo locales contra la campaña mutable de solo prueba:
  - `scripts/test-worker.sh` para verificaciones de contrato de sitio/trabajador y verificación de `/checkout-intent/start` con formato incorrecto
  - `scripts/smoke-pledge-management.sh` para una cobertura de modificación/cancelación exitosa en la campaña mutable solo local, utilizando las respuestas de reconstrucción del administrador más verificaciones de deriva de proyección de solo lectura como fuente autorizada de estadísticas/inventario durante el humo.
El script rota sus IP de solicitud de administrador sintéticas durante esas llamadas de reconstrucción/verificación para que el limitador de velocidad de administrador real no cree un falso negativo en la activación de fusión local.
- Suite de unidad completa a través de `npm run test:unit`
- Paquete de seguridad a través de `npm run test:security` contra un trabajador local iniciado automáticamente
- Suite de seguridad respaldada por Podman a través de `npm run test:security:podman` cuando desea que el sitio/pila de trabajo se inicie y se ejerza en la misma invocación.
- Verificaciones de artefactos de compilación propios que ejecutan Jekyll, minimizan los activos CSS/JS `_site` generados, verifican que la salida minimizada no tiene ahorros restantes y ejecutan `npm run test:seo` contra la salida de rastreo/metadatos generada.
- Rendimiento de páginas públicas y regresiones de uso compartido a través de cobertura de unidades para captación previa de intenciones, carga diferida en tiempo de ejecución del carrito, minificación de activos generados y comportamiento de enlaces compartidos de campañas.
- Pruebas E2E con Playwright sin interfaz gráfica mediante `npm run test:e2e:headless`

El script previo a la combinación inicia automáticamente Jekyll con `_config.yml,_config.local.yml` cuando es necesario, de modo que la campaña `smoke-editable` solo local esté disponible durante la activación de la combinación y el arnés Playwright utilice la misma configuración combinada localmente. Esa puerta prueba primero la ruta del host Bundler/Jekyll, incluido un intento único de `bundle install` cuando Bundler está presente pero faltan gemas. Mantiene el humo más ligero del host Worker, pero ejecuta el humo de aporte mutable a través de la pila respaldada por Podman de modo que la ruta de modificación/cancelación con estado utiliza un estado de servicio local aislado incluso cuando la ruta de compilación del host tiene éxito. Si la ruta Ruby del host aún no puede compilarse limpiamente, recurre a una compilación Jekyll respaldada por Podman más los asistentes de humo/navegador compatibles con Podman restantes en lugar de fallar solo en la configuración del host.

Las fases del host heredan el `PATH` de la persona que llama, incluidas las herramientas rbenv Ruby y Node seleccionadas. No inician un shell de inicio de sesión: en macOS, los archivos de inicio de sesión pueden reemplazar esa ruta con el sistema Ruby después de que haya pasado la verificación de dependencia del host. Si una compilación de host vuelve inesperadamente a Podman, inspeccione el registro de fase y compare `command -v ruby`, `ruby -v`, `command -v bundle` y `bundle check` en el shell que inicia la puerta. La regresión de la cadena de herramientas ejercita rutas de envío de compilación con un restablecimiento de ruta de inicio de sesión simulado:

```bash
npx vitest run tests/unit/premerge-toolchain.test.ts
```
Ambos ayudantes de Jekyll fallan inmediatamente cuando falla su comando de compilación, por lo que la minificación y la validación de artefactos no pueden reutilizar accidentalmente la salida obsoleta de `_site`. Para ejecuciones directas del navegador sin cabeza, Playwright usa `jekyll serve --no-watch` con la misma configuración combinada. Esto construye el `_site` estático una vez y lo sirve a través del mismo servidor Jekyll que las rutas previas a la fusión y Podman. El servidor HTTP Python anterior restablecía intermitentemente las conexiones de activos durante solicitudes simultáneas del navegador.

El repositorio utiliza de forma predeterminada la ruta de tiempo de ejecución/carro propio tanto en `_config.yml` como en `_config.local.yml`; la ruta del navegador no es compatible con el antiguo tiempo de ejecución del carrito alojado.

La cobertura de seguridad actual en la puerta incluye:

- comportamiento de cierre fallido de `GET /pledge` cuando existe un token de enlace mágico pero la fila de aporte no
- Neutralización del esquema de enlaces de Markdown en contenido de formato largo
- Validación de origen exacto para incrustaciones estructuradas (`spotify`, `youtube`, `vimeo`)
- reservas serializadas de inventario de nivel limitado al inicio del pago y confirmación en el momento de persistencia exitosa
- recordatorio de lanzamiento Verificación de torniquete, almacenamiento de registro deduplicado, supresión de cancelación de suscripción con alcance y envío idempotente

La optimización de medios está intencionalmente separada de la puerta previa a la fusión porque depende de herramientas nativas como FFmpeg y optimizadores de imágenes. Las cargas de imágenes/videos del panel solicitan el optimizador después de la confirmación, pero cuando una rama incluye medios agregados manualmente o necesita verificar las variantes generadas antes de fusionar, ejecute:

```bash
npm run media:optimize:check
npm run media:optimize:check:podman # use when host-native media tools are missing
```

Los valores predeterminados locales de Worker en [worker/wrangler.toml](https://github.com/aindaco1/pool/blob/main/worker/wrangler.toml) coinciden con esa configuración propia. `./scripts/dev.sh --podman` genera automáticamente un `CHECKOUT_INTENT_SECRET` local en `worker/.dev.vars` si falta, por lo que los nuevos inicios de pago locales no fallan al cerrarse en un secreto de desarrollo no inicializado.

Cuando la puerta de fusión o el paquete de seguridad local utilizan el marcador de posición `STRIPE_SECRET_KEY=sk_test_smoke`, `/test/setup` genera ID de clientes de Stripe sintéticos deterministas en lugar de llamar a Stripe. Utilice una clave de prueba de Stripe real solo cuando necesite específicamente cobertura de humo de actualización de métodos de pago contra la API de Stripe.

Para trabajo local, prefiera `./scripts/dev.sh --podman`. Inicia a Jekyll y al Trabajador en contenedores Podman desarraigados, preservando al mismo tiempo los mismos puertos y el estado local de Wrangler.

Guarda los ajustes de tu proyecto en [`_config.yml`](https://github.com/aindaco1/pool/blob/main/_config.yml) y los de cada equipo en `_config.local.yml`, que Git ignora. En una copia limpia, el [script de comprobación previa a la integración](https://github.com/aindaco1/pool/blob/main/scripts/pre-merge-regression.sh) coloca temporalmente una copia de [`_config.test.yml`](https://github.com/aindaco1/pool/blob/main/_config.test.yml) en esa ubicación. Al terminar, elimina la copia temporal y conserva cualquier archivo local que ya existiera.

Los scripts de ayuda del navegador admiten el mismo modo:

```bash
./scripts/test-checkout.sh --podman
./scripts/test-e2e.sh --podman
./scripts/test-worker.sh --podman
./scripts/smoke-pledge-management.sh --podman
./scripts/pledge-report.sh --podman --local
./scripts/fulfillment-report.sh --podman --local
```

Esos ayudantes ejecutan Playwright y generan lógica de humo en el host, pero primero inician el sitio y Worker a través de la pila local compartida respaldada por Podman. Los scripts de informes también pueden ejecutarse directamente a través del contenedor Worker. Esto mantiene las pruebas y exportaciones locales más cerca de los límites de los servicios similares a los de producción sin forzar la configuración del host Ruby o del host Wrangler.

Para los comandos del lado del host que necesitan la pila respaldada por Podman sin depender de la persistencia de la pila separada en shells separados, use [`scripts/podman-stack-run.sh`](https://github.com/aindaco1/pool/blob/main/scripts/podman-stack-run.sh). `npm run test:security:podman` usa ese contenedor.

Para una ruta de navegador mayoritariamente independiente del host, `npm run test:e2e:headless:podman` ejecuta la suite automatizada Playwright dentro de un contenedor Podman dedicado en la misma red de pod local que el sitio y Worker.

La cobertura del navegador también incluye aserciones de ventana gráfica móvil dedicadas para:

- páginas de campaña y controles públicos secundarios
- Cajones de carrito/caja en tamaños de teléfono pequeños
- Administre la accesibilidad de la tarjeta de aporte y actualización en ventanas gráficas móviles cortas
- controles sin desbordamiento horizontal en las principales vías públicas y de gestión de aportes

La cobertura de páginas públicas también protege el Chrome de campaña localizado, que incluye:

- Estados de carga/reproducción de vídeo heroico
- copia teaser de la comunidad de patrocinadores
- etiquetas de pestañas del diario y estados vacíos
- etiquetas de la fase de producción y copia de CTA
- etiquetas de accesibilidad de la galería

El conjunto de filtros de seguridad de contenido en `tests/unit/content-safety-filter.test.ts` también recurre a Podman cuando las gemas host Bundler/Jekyll no están disponibles. Utiliza el punto final de la persona que llama o la conexión predeterminada seleccionada por Podman y requiere un motor accesible; no inicia ni reinicia una máquina compartida. Consulte [Podman](/es/docs/operations/podman-local-dev/#iniciar-desarrollo-local) para la configuración del host.

El alcance actual de Podman es intencionalmente limitado:

- incluido: Jekyll, Worker, `worker/.dev.vars` local, estado de Wrangler local, reenvío CLI de Stripe de host opcional, `test-checkout.sh`, `test-e2e.sh`, `test-worker.sh`, `smoke-pledge-management.sh`, `pledge-report.sh` y `fulfillment-report.sh` compatibles con Podman
- También se incluye: Playwright sin cabeza en contenedores para el conjunto de navegadores automatizados.
- Límite actual: el pago manual interactivo utiliza el navegador del host; se realiza un seguimiento de una alternativa en contenedores en el [roadmap](/es/docs/reference/roadmap/)

Utilice [docs/PODMAN.md](/es/docs/operations/podman-local-dev/) para conocer la configuración exacta y las limitaciones actuales.

Si cambia `pricing.sales_tax_rate` o `shipping.fallback_flat_rate` en la configuración de Jekyll, el repositorio sincroniza automáticamente los valores reflejados de Worker en [worker/wrangler.toml](https://github.com/aindaco1/pool/blob/main/worker/wrangler.toml) a través de las rutas principales de desarrollo/prueba. Reinicie `./scripts/dev.sh --podman` antes de probar las matemáticas de pago para que ambos servicios recojan los nuevos valores.

Si ajusta el comportamiento de lectura del plan gratuito, manténgalos sincronizados también:

- `cache.live_stats_ttl_seconds`
- `cache.live_inventory_ttl_seconds`
- `performance.intent_prefetch_enabled`
- `performance.intent_prefetch_delay_ms`
- `performance.intent_prefetch_limit`

Después de cambiar esos controles de rendimiento o caché localmente, reinicie `./scripts/dev.sh --podman` y vuelva a ejecutar:

```bash
npx vitest run tests/unit/live-stats.test.ts tests/unit/manage-page.test.ts tests/unit/config-boot.test.ts
```

Esas suites protegen la ruta de lectura combinada `/live/:slug`, el comportamiento de la caché del navegador y el cableado de arranque de configuración del que dependen las bifurcaciones.

Para las superficies públicas de captación previa, enlace compartido y tiempo de ejecución de carrito diferido, utilice:

```bash
npx vitest run \
  tests/unit/page-prefetch.test.ts \
  tests/unit/cart-runtime-loader.test.ts \
  tests/unit/campaign-page.test.ts \
  tests/unit/seo-layouts.test.ts \
  tests/unit/site-asset-minification.test.ts
```

Para el rastreo generado y la salida de metadatos estructurados, primero cree y minimice el sitio y luego ejecute:

```bash
SKIP_TESTS=1 bundle exec jekyll build --config _config.yml,_config.local.yml --quiet
npm run assets:minify
npm run test:seo
```

La auditoría SEO verifica las páginas creadas, `robots.txt`, `sitemap.xml`, el diagnóstico coincidente de una URL por línea `sitemap.txt`, las URL canónicas, las sugerencias de actualización escritas, las alternativas de hreflang, los metadatos de Open Graph/Twitter y JSON-LD. Se pueden crear campañas locales de prueba únicamente para la cobertura del humo, pero permanecen intencionalmente ausentes de cualquiera de los formatos de mapa del sitio.

Después de una implementación de producción, verifique la superficie de rastreo real orientada al origen:

```bash
npm run test:crawl-endpoints -- --base=https://site.example.com --attempts=6 --retry-delay-ms=5000
```

Es seguro ejecutar esta auditoría libre de dependencias en el trabajo de implementación una vez que desaparezcan las dependencias de compilación raíz. Compara los organismos de inspección ordinarios y de Google para los mapas de sitio XML y de texto, requiere que sus listas de URL públicas ordenadas coincidan, aplica los tipos MIME XML/texto/robots, verifica el anuncio canónico del mapa de sitio XML y recupera cada página enviada. Se permite una inyección normal de detección de JavaScript Cloudflare en una página HTML completa; un intersticial sin el enlace canónico de la página y el contenido principal falla. Los reintentos limitados cubren la propagación normal sin convertir un defecto de rastreo persistente en una advertencia.

En GitHub, la misma puerta se ejecuta automáticamente en el flujo de trabajo `Merge Smoke` para solicitudes de extracción dirigidas a `main`.

La puerta de combinación escribe un archivo de registro por fase e imprime un resumen final de PASA/FALLA con las rutas de registro. Si falla una fase tardía respaldada por Podman, comience con el directorio de registro impreso al final de la ejecución en lugar de desplazarse por toda la transcripción.

### Auditoría secreta

Ejecute esto antes de presionar cuando los secretos locales hayan cambiado, o deje que `npm run test:premerge` lo ejecute automáticamente:

```bash
npm run test:secrets
```

La auditoría comprueba:

- `worker/.dev.vars` permanece ignorado y sin seguimiento
- Los valores secretos no permitidos de los archivos env locales no aparecen en los archivos de repositorio con o sin seguimiento.
- esos valores no aparecen en el historial de git

CI permanece seguro cuando `worker/.dev.vars` no existe; en ese caso, la auditoría aún verifica las reglas de ignorar y omite el escaneo de valores locales.

### Comparación de sucursales principales

Ejecute la misma puerta automatizada en `main` en un árbol de trabajo limpio para que la línea base y la rama del parche sean directamente comparables. Si `main` es anterior a `test:premerge`, ejecute manualmente allí los comandos de sintaxis, unidad, seguridad y E2E equivalentes.

```bash
git worktree add ../pool-main-check main
ln -s "$(pwd)/node_modules" ../pool-main-check/node_modules
cd ../pool-main-check
npm run test:premerge
```

Si crea el árbol de trabajo temporal, elimínelo después de la comparación:

```bash
cd -
git worktree remove ../pool-main-check
```

### Lista de verificación manual de humo

Utilice [Merge Smoke](/es/docs/operations/merge-smoke-checklist/) para conocer los pasos del operador mantenidos, los resultados esperados, la regla de falla y la plantilla de aprobación. Registre la revisión/entorno probado y cualquier evidencia del proveedor que falte. Repita el flujo manual relevante cuando la cobertura automatizada no demuestre el cambio de comportamiento.

### Cambios de comportamiento intencionales

Al revisar los resultados, no los marque como regresiones:

- Los enlaces mágicos tienen un alcance de orden en lugar de un alcance de correo electrónico.
- `/checkout-intent/start` reserva un inventario limitado y escaso antes de la confirmación del pago, y la perseverancia exitosa confirma esa reserva.
- El `GET /checkout` heredado está deshabilitado intencionalmente.

### Agregar pruebas

Cree archivos en `tests/unit/` con la extensión `.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';

describe('myFunction', () => {
  it('does something', () => {
    expect(myFunction()).toBe(expected);
  });
});
```

---

## Pruebas E2E (Playwright)

Pruebas basadas en navegador para flujos de usuarios completos en `tests/e2e/`.

Con `show_test_campaigns` activado, las pruebas del carrito usan dos páginas de campaña locales generadas a partir de `tests/fixtures/cart-campaign.html`. Sus niveles de recompensa permanecen abiertos independientemente de la fecha. Las compilaciones de producción excluyen ambas páginas.

### Cobertura

**Estructura de la página de campaña:**
- Elementos de página requeridos (héroe, barra lateral, barra de progreso)
- Atributos de datos de la barra de progreso para live-stats.js
- Marcadores de hitos (1/3, 2/3, meta)
- Marcadores de meta estirados

**Tarjetas de nivel:**
- Atributos y ganchos de artículos de carrito propios
- Visualización de inventario para niveles limitados
- Estado de bloqueo de nivel cerrado e insignia de desbloqueo
- Estados deshabilitados en campañas no activas

**Productos físicos y envío:**
- Campo personalizado `_category` (físico/digital) en botones de nivel
- Los niveles físicos activan el estado de expectativa de envío propio antes de la recolección de Stripe
- Las campañas solo digitales no tienen niveles de categorías físicas

**Artículos de soporte:**
- Estructura (cantidad, progreso, entrada, botón)
- Entrada → sincronización de precios del carrito propio
- Atributos de datos de soporte tardío

**Cantidad personalizada:**
- Atributos de estructura y datos
- Entrada → sincronización de precios del carrito propio
- Atributos de soporte tardío

**Tarjetas de página de inicio y campaña:**
- Visualización de tarjetas y elementos requeridos.
- Enlaces de campaña válidos
- Atributos del botón de nivel destacado

**Integración en tiempo de ejecución del carrito:**
- Arranque en tiempo de ejecución y raíz de carrito neutral
- POOL_CONFIG para live-stats.js
- Funciones globales (refreshLiveStats, getTierInventory)

**Flujo del carrito:**
- Navegación y añadir al carrito
- Estado del carrito a través de PoolCartProvider
- Autocompletar de facturación/estado de pago controlado por el proveedor
- El control deslizante de propinas actualiza los totales del carrito inmediatamente
- Las campañas de un solo nivel reemplazan el nivel anterior inmediatamente cuando se selecciona un nuevo nivel.
- La vista previa del pago propio publica cargas útiles canónicas en `/checkout-intent/start`
- Las páginas de resultados canceladas o exitosas de origen restauran o hidratan el estado del aporte guardado

**Administrar flujo:**
- Carga de aportes respaldadas por tokens en `/manage/`
- Inicio de actualización del método de pago para aportes activos y `payment_failed`
- Cancelar publicaciones de confirmación en `/pledge/cancel`
- Modificar publicaciones de confirmación a `/pledge/modify`

**Accesibilidad:**
- Saltar enlace
- Hito de contenido principal
- Etiquetas de botones accesibles
- Etiquetas de entrada de formulario

**Temporizadores de cuenta regresiva:**
- Valores pre-renderizados (sin flash "00 00 00 00")
- El temporizador se actualiza cada segundo.

**Estados de la campaña:**
- Niveles habilitados para campañas en vivo
- Próximos niveles de campaña inhabilitados
- Indicadores estatales en progreso meta

**Aspectos destacados de la cobertura de pago:**
- Flujo completo del aporte: tiempo de ejecución del carrito → revisión del aporte → paso de pago de Stripe en el sitio → página de éxito
- Verifique que la vista previa del resumen del pedido de pago aparezca inmediatamente y se resuelva en totales que tengan en cuenta las propinas
- Cobertura de prueba de integración de API de trabajador para estadísticas en vivo y arranque de pago

**Aspectos destacados de la cobertura del panel de administración:**
- Inicio de sesión con enlace mágico, pestañas con alcance de función y restricciones de acceso de usuarios de campaña
- Configuración, complementos, campañas, análisis, informes, patrocinadores y comportamiento de la pestaña Marketing
- Superadministrador Cree un nuevo flujo de campaña, incluidos varios usuarios de campaña nuevos o existentes y el comportamiento del correo electrónico de asignación.
- Flujo de publicación de vista previa protegida, incluida la creación de vínculos al panel de control del usuario actual, UX de entrada de correo electrónico del revisor opcional, manejo de conflictos de revisión base, vínculos del revisor las 24 horas y cero persistencia del correo electrónico del revisor en la campaña Markdown
- Flujo de campaña de archivo de superadministrador, que incluye visibilidad no en vivo, rechazo de campaña en vivo, rechazo de usuario de campaña, movimientos de archivo local, cuerpo de envío de GitHub Action y presupuesto de redacción de eventos de auditoría
- Configuración -> Carga automática del uso del plan, texto de ayuda del proveedor, enlaces de proveedores localizados y presupuesto de lectura sin escritura
- Ingresos brutos de campaña/plataforma, ingresos netos de campaña/plataforma después de las tarifas de procesador asignadas y presentación de análisis de centavos exactos
- Editor de contenido Edición de bloques WYSIWYG, configuración de enlaces/medios, reutilización del editor de diario, estado de borrador, estado de publicación y vista previa móvil
- Códigos de referencia de marketing guardados, creador de URL de campaña, comportamiento de descarga de QR, flujos de ejecución en seco/prueba/envío en vivo de Blast, historial de Blast enviado, exportaciones CSV, clasificación y flujos de lectura sin escritura
- Capacidad de respuesta de escritorio/tableta/móvil, incluidos menús compactos de tableta en español
- Ax comprueba el shell del panel autenticado

### Correr

```bash
npm run test:e2e           # Full suite (auto-starts Jekyll)
npm run test:e2e:quick     # Headed mode (requires running server)
npm run test:e2e:headless  # CI mode (headless)
npm run test:e2e:parity    # Critical cart/manage browser regressions
npm run test:e2e:ui        # Interactive UI mode
npx playwright test tests/e2e/admin-dashboard.spec.ts --project=chromium
```

### Agregar pruebas

Cree archivos en `tests/e2e/` con la extensión `.spec.ts`:

```typescript
import { test, expect } from '@playwright/test';

test('user can do something', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.element')).toBeVisible();
});
```

---

## Pruebas de seguridad (Vitest)

Pruebas de penetración para la API Worker. Ubicado en `tests/security/`.

### Cobertura

|Categoría|Pruebas|
|----------|-------|
|Omisión de autenticación|Omisión de token de desarrollo, validación de token, caducidad, manipulación|
|Seguridad del webhook|Verificación de firma de franja, manejo de eventos duplicados, inyección de dirección de envío, manejo de webhooks heredados eliminados|
|Autorización|Puntos finales de administración, acceso entre usuarios, protecciones de puntos finales de prueba|
|Validación de entrada|XSS, inyección, desbordamiento, entrada con formato incorrecto, normalización de campos del panel de control, abuso de indicadores físicos, manipulación de tarifas de envío, niveles adicionales/inyección de artículos de soporte|
|Limitación de tasa|Solicitudes de ráfaga, resistencia DoS|

### Correr

```bash
# Start local Worker first
cd worker && wrangler dev

# In another terminal:
npm run test:security                # Against localhost:8787

# Against staging, if you maintain one:
npm run test:security:staging

# Against production (read-only tests):
WORKER_URL=https://worker.example.com PROD_MODE=true npm run test:security
```

### Requisitos previos

- Trabajador que se ejecuta localmente (`wrangler dev`) o URL de preparación/producción accesible
- Para una cobertura de prueba completa, establezca las variables de entorno:
  - `WORKER_URL`: URL base (predeterminada: `http://localhost:8787`)
  - `PROD_MODE`: omitir pruebas destructivas (predeterminado: `false`)
  - `ADMIN_SECRET`: para pruebas de autenticación de administrador
  - `ADMIN_SETTLEMENT_SECRET`: secreto de alcance opcional para pruebas de autenticación de liquidación o comprobaciones de preparación
  - `ADMIN_BROADCAST_SECRET`: secreto de alcance opcional para pruebas de autenticación de transmisión/diario o comprobaciones de preparación
  - `TEST_TOKEN` — Token de enlace mágico válido

Consulte [tests/security/README.md](/es/docs/operations/security-test-suite/) para obtener más detalles.

---

## Configuración de prueba manual

Utilice [Contributing](/es/docs/development/contributing/#configuración-de-desarrollo) para instalar dependencias y configurar credenciales locales, y [Podman](/es/docs/operations/podman-local-dev/) para iniciar la pila completa. La configuración específica del proveedor tiene un propietario:

- [Procesador de pagos](/es/docs/operations/payment-processor/): claves de prueba, reenvío CLI de Stripe, secreto del webhook coincidente y recuperación de pagos.
- [Email](/es/docs/operations/email-system/): verificación de remitente/dominio, envíos de prueba y verificación de evento de entrega firmado.
- [Implementación](/es/docs/operations/deployment/): enlaces alojados de Worker, secretos de tiempo de ejecución frente a acciones y cableado de producción.

Utilice el modo de prueba Stripe y una bandeja de entrada que usted controle para pagos manuales/verificaciones por correo electrónico. Inicie la pila local con `./scripts/dev.sh --podman` o utilice el respaldo de host documentado. El secreto de firma del webhook local debe provenir del mismo oyente que reenvía los eventos; Evite dos oyentes iniciados de forma independiente.

## Datos de prueba locales

En una prueba local en ejecución Worker, inicialice los accesorios del tablero con:

```bash
./scripts/seed-admin-test-campaigns.sh
```

El asistente por defecto es `hand-relations,smoke-editable`, llama a `/test/setup` e imprime los enlaces de dispositivo/administración resultantes. `/manage/?dev` proporciona datos simulados del navegador y no demuestra la persistencia de Worker.

Para el conjunto de datos sintéticos más amplio, `./scripts/seed-all-campaigns.sh` borra los datos de aportes locales existentes y genera escenarios con aportes activos, cargadas, canceladas, fallidas y modificadas, luego recalcula las proyecciones. Utilice el estado local desechable y la credencial de administrador local configurada; Inspeccione [`scripts/seed-all-campaigns.mjs`](https://github.com/aindaco1/pool/blob/main/scripts/seed-all-campaigns.mjs) para ver los montos de los partidos en lugar de tratar las fechas de la campaña o los totales de muestra como estado actual. La persistencia local depende del directorio de estado/lanzador; un reinicio de Worker no es garantía de que se hayan borrado todos los datos de KV. Las rutas de humo Podman utilizan un estado aislado y lo restablecen para lograr reproducibilidad.

Para una inspección local específica, ejecute desde `worker/`:

```bash
npx wrangler kv key list --binding PLEDGES --env dev --local
```

Detenga el Worker local antes de restablecer su estado; mueva un directorio estatal local no deseado a un lado para que siga siendo recuperable. Los restablecimientos remotos/de vista previa siguen a [Copia de seguridad y restauración](/es/docs/operations/backup-restore/) y requieren un entorno y un alcance explícitos, no un bucle de eliminación de espacio de nombres sin filtrar.

## Prueba completa de extremo a extremo

### Pruebe el flujo

1. **Añadir al carrito**: Ir a http://127.0.0.1:4000/campaigns/hand-relations/
   - Haga clic en "Prometer $5" en un nivel
   - El carrito se abre con el artículo.

2. **Pagar**: haga clic en "Continuar con el aporte" en la revisión del carrito propio
   - Verifique que la reseña muestre el subtotal + propina + impuestos + envío inmediatamente
   - Utilice la tarjeta de prueba Stripe: `4242 4242 4242 4242`
   - Cualquier vencimiento futuro, cualquier CVC

3. **Configuración de Stripe**: el segundo sidecar de pago lo mantiene en el sitio y monta la interfaz de usuario de pago seguro de Stripe.
   - La tarjeta está guardada (no cargada)
   - El cliente espera la confirmación de persistencia del aporte antes de considerar el flujo como exitoso.
   - Luego serás enviado a la página de éxito.

4. **Verificar correo electrónico**: confirma la recepción de los correos electrónicos de los patrocinadores con enlaces mágicos.

5. **Pruebe el acceso a la comunidad**:
   - Haga clic en el enlace de la comunidad en el correo electrónico.
   - O utilice: http://127.0.0.1:4000/community/hand-relations/?dev=1

6. **Votación de prueba**:
   - Votar sobre una decisión
   - Actualizar página: la votación persiste

### Tarjetas de prueba de Stripe

|Número de tarjeta|Escenario|
|-------------|----------|
|`4242 4242 4242 4242`|Guardado/configuración exitosos|
|`4000 0000 0000 3220`|Se requiere 3D Secure|
|`4000 0000 0000 9995`|Rechazado (fondos insuficientes)|
|`4000 0000 0000 0002`|Rechazado (genérico)|

---

## Prueba de componentes individuales

### Prueba de ficha de enlace mágico

```js
// In browser console on any page with the Worker running
const token = 'YOUR_TOKEN';
fetch(`http://localhost:8787/pledge?token=${token}`)
  .then(r => r.json())
  .then(console.log);
```

### API de votación de prueba

```bash
# Get vote status
curl "http://localhost:8787/votes?token=YOUR_TOKEN&decisions=poster,festival"

# Cast vote
curl -X POST http://localhost:8787/votes \
  -H "Content-Type: application/json" \
  -d '{"token":"YOUR_TOKEN","decisionId":"poster","option":"A"}'
```

### Pruebe KV localmente

```bash
# List keys
wrangler kv:key list --binding VOTES --preview

# Get a value
wrangler kv:key get "results:hand-relations:poster" --binding VOTES --preview
```

---

## Solución de problemas

### El inicio del proceso de pago falla y se cierra
- Verifique que `CHECKOUT_INTENT_SECRET` exista en `worker/.dev.vars`
- Confirme que la carga útil del carrito utilice ID de artículo propios válidos, como `{campaignSlug}__{tierId}`.

### Webhook no recibido
- Verifique que Stripe CLI se esté ejecutando y reenviando
- Verificar registros de trabajadores: `wrangler tail`
- Verificar que el secreto del webhook esté configurado

### Correo electrónico no enviado
- Verifique el panel de Resend para ver si hay errores
- Verifique que la clave API sea correcta
- Verifique que la dirección "de" esté verificada o use `onboarding@resend.dev`

### La página de la comunidad muestra "Acceso denegado"
- Utilice `?dev=1` para pruebas locales sin trabajador
- Verificar clave de almacenamiento de sesión: `supporter_token_hand-relations`

### Los votos no persisten
- Verifique el enlace KV en wrangler.toml
- Utilice el espacio de nombres `--preview` para desarrolladores locales
- Verifique los registros de trabajadores en busca de errores

---

## Prueba de mejoras de Worker

### Validación de campaña de prueba

1. **Construye Jekyll para generar campañas.json:**
   ```bash
   bundle exec jekyll build
   cat _site/api/campaigns.json  # Verify it exists
   ```

2. **Prueba de inicio de pago propio con formato incorrecto:**
   ```bash
   curl -X POST http://localhost:8787/checkout-intent/start \
     -H "Content-Type: application/json" \
     -d '{"campaignSlug":"hand-relations","items":[{"id":"bad-item","quantity":1}],"email":"test@example.com"}'
   ```
Esperado: Devuelve un error de validación de cierre fallido como `Invalid cart item id`

### Verificación de firma de Test Stripe Webhook

1. **Asegúrese de que Stripe CLI reenvíe webhooks:**
   ```bash
   ./scripts/dev.sh --podman
   # Or, manually: stripe listen --forward-to localhost:8787/webhooks/stripe
   ```

2. **Establecer el secreto del webhook:**
   ```bash
   # scripts/dev.sh --podman does this automatically for worker/.dev.vars
   # Manual setup only if you are not using the main Podman dev script
   ```

3. **Activar un webhook de prueba:**
   ```bash
   stripe trigger checkout.session.completed
   ```
Verifique los registros de trabajadores para ver el mensaje "Aporte confirmado".

4. **Prueba de firma no válida (fallo esperado):**
   ```bash
   curl -X POST http://localhost:8787/webhooks/stripe \
     -H "stripe-signature: invalid" \
     -d '{"type":"test"}'
   ```
Esperado: `{"error":"Invalid signature"}`

### Prueba de metadatos de aporte almacenados

Después de completar un flujo de contribución:

1. **Consulte los datos de los aportes respaldadas por los trabajadores** a través de `/pledge?token=...`
2. **Verifique que los datos contengan:**
   - `stripeCustomerId`
   - `stripePaymentMethodId`
   - `pledgeStatus: "active"`
   - `charged: false`

### Puntos finales de gestión de aportes de prueba

1. **Obtenga detalles del aporte (requiere un token válido):**
   ```bash
   # Use token from supporter email
   curl "http://localhost:8787/pledge?token=YOUR_TOKEN"
   ```
Esperado: devuelve detalles del pedido con indicadores `canModify`, `canCancel`.

2. **Cancelar aporte:**
   ```bash
   curl -X POST http://localhost:8787/pledge/cancel \
     -H "Content-Type: application/json" \
     -d '{"token":"YOUR_TOKEN"}'
   ```
Esperado: `{"success":true,"message":"Pledge cancelled"}`

3. **Verificar cancelación:**
   - Consulte el aporte ahora informa `pledgeStatus: "cancelled"`
   - Reintentar cancelar: confirmar una respuesta de error limpia

### Método de pago de actualización de prueba

```bash
curl -X POST http://localhost:8787/pledge/payment-method/start \
  -H "Content-Type: application/json" \
  -d '{"token":"YOUR_TOKEN"}'
```
Esperado: devuelve un arranque de sesión personalizado para `Update Card` en el sitio o una URL alojada en modo alternativo.

### Pruebe el punto final de estadísticas en vivo

1. **Obtenga estadísticas en vivo para una campaña:**
   ```bash
   curl http://localhost:8787/stats/hand-relations
   ```
Esperado: Devuelve `{ pledgedAmount, pledgeCount, tierCounts, goalAmount, ... }`

2. **Verificar la actualización de las estadísticas después del aporte:**
   - Haz un aporte de prueba
   - Llamar al punto final de estadísticas nuevamente
   - Confirmar que `pledgedAmount` aumentó

3. **Recalcular estadísticas (admin):**
   ```bash
   curl -X POST http://localhost:8787/stats/hand-relations/recalculate \
     -H "Authorization: Bearer YOUR_ADMIN_SECRET"
   ```

### Activador de reconstrucción de administrador de prueba

```bash
curl -X POST http://localhost:8787/admin/rebuild \
  -H "Authorization: Bearer YOUR_ADMIN_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"reason":"test-rebuild"}'
```
Esperado: devuelve `{ success: true }` y activa el flujo de trabajo de GitHub.

---

## Referencias de versiones y credenciales

[Merge Smoke](/es/docs/operations/merge-smoke-checklist/) es propietario de la lista de verificación del operador y la plantilla de aprobación. [Implementación](/es/docs/operations/deployment/) posee el cableado de producción. [Security](/es/docs/operations/security/#lista-de-verificación-de-secretos) posee requisitos de credenciales de administrador/firma; Las credenciales del proveedor de pago, correo electrónico, impuestos y envío están cubiertas en sus runbooks dedicados. Registrar explícitamente las omisiones del proveedor; El éxito de la unidad local, el dispositivo o el navegador no es una aceptación externa.


## Cobertura de regresión de pago compartida

La plataforma `packages/site-shell/test/checkout-utils.test.js` caracteriza la preparación del correo electrónico/ZIP compartido, la espera tras las ediciones, las respuestas concurrentes A → B → A y la primera aparición de los campos de pago. Las pruebas de tax-core de Platform verifican los alias postales, la cobertura desconocida/obsoleta, la distribución de importes en enteros y la validación del actualizador. El consumidor `platform-pin.test.ts` comprueba la confirmación inmutable, las versiones de los paquetes y las fuentes consumidas.

`checkout-edits.spec.ts` de The Pool cubre ediciones de facturación y envío en anchos de escritorio y móviles, correo electrónico válido → parcial → válido, cambios de código postal/estado, corrección de ciudad opcional, actualización de impuestos, respuestas de configuración obsoletas, fallas de liberación/montaje, desplazamiento solo en la primera aparición, tamaño de entrada y superposiciones de administrador de contraseñas. Los accesorios del SDK exponen únicamente la sesiones de Checkout en modo de configuración; nunca exponen las API PaymentIntent de Store. El conjunto de edición también envía solicitudes de liberación al controlador Worker real a través de un origen HTTP local separado para que se ejecute el CORS del navegador y verifique los montos de envío mostrados y los totales para los cambios de ZIP y opciones de entrega en ambos cajones. Las regresiones de vista previa lenta mantienen abiertas las respuestas de impuestos/envío después de una edición de ZIP/estado y verifican que los campos de pago de reemplazo se monten después de la liberación de la reserva, que las vistas previas pendientes idénticas compartan una solicitud y que la confirmación permanezca deshabilitada hasta que los totales mostrados terminen de actualizarse. Una respuesta fiscal retenida anterior también debe dejar intactos los totales y la preparación de pago de un código postal/estado más nuevo cuando finalmente llegue. La regresión del carrito `90210` → checkout `87048` retiene el evento renderizado de Stripe después de que regresa el montaje: Guardar debe permanecer deshabilitado con un mensaje de carga hasta que los campos sean visibles. La cobertura adicional verifica un contenedor vacío durante la inicialización, devoluciones de llamadas obsoletas listas para errores/preparadas, recuperación de errores de carga de elementos y reutilización de instancias Stripe separadas por clave e idioma. Los fixtures estándar de Stripe emiten explícitamente `ready`. La cobertura de acción de sesión retenida verifica que los campos de pago se puedan representar simultáneamente mientras Guardar permanece deshabilitado, y que una sesión anterior que finaliza después de una edición ZIP no puede reemplazar la interfaz de usuario de pago actual. Las pruebas unitarias de Sidecar verifican la limpieza tanto de los errores de sesión devueltos como de las promesas rechazadas al cargar acciones. Las pruebas Worker verifican CORS local/fork y el almacenamiento en caché privado en las respuestas de liberación de reservas. `campaign-checkout.spec.ts` conserva la confirmación explícita de configuración de la tarjeta, el correo electrónico modificado, el correo electrónico preestablecido, el resumen obsoleto y los contratos de reintento después de la recarga. Las pruebas Worker rechazan conflictos a través de solicitudes directas y preservan formas de contribución firmadas heredadas.

### Cobertura de regresión temprana Stripe

Las pruebas de Sidecar cubren la reutilización de instancias entre el calentamiento y el montaje del pago, la separación por clave pública/localización y los reintentos después de un calentamiento fallido. Las pruebas de plataforma caracterizan la carga simultánea, la eliminación de etiquetas fallidas y el desalojo de inicializadores fallidos. Las pruebas del navegador The Pool afirman la inicialización del SDK de Checkout antes de completar los detalles, cero solicitudes/elementos de configuración durante el calentamiento y un uso único del SDK preparado. Las ediciones ZIP, las acciones retrasadas y las devoluciones de llamadas obsoletas conservan sus garantías de preparación.
