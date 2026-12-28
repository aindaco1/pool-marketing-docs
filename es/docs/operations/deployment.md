---
title: Despliegue
parent: Operaciones
nav_order: 16
render_with_liquid: false
lang: es
---

# Despliegue

## Última actualización

27 de diciembre de 2026

Esta guía contiene el cableado de producción por primera vez y el flujo de trabajo de lanzamiento del sitio/Worker. Utilice [Podman](/es/docs/operations/podman-local-dev/) para contenedores locales, [Contributing](/es/docs/development/contributing/) para desarrollo y [Merge Smoke](/es/docs/operations/merge-smoke-checklist/) para la aprobación del operador.

## Configurar una bifurcación

1. Inicialice los submódulos grabados e instale las dependencias bloqueadas como se describe en [Contribuir](/es/docs/development/contributing/).
2. Configura el [secreto de recuperación privado](/es/docs/operations/security/#recuperación-privada-del-acceso-administrativo) en el Worker. Sigue la [guía de personalización](/es/docs/development/customization-guide/) para definir la identidad, las URL del sitio y del Worker y los proveedores en `_config.yml`. Reserva `_config.local.yml` para ajustes locales.
3. Establezca el dominio personalizado de páginas de la bifurcación en las configuraciones `CNAME` y GitHub Pages, configure su asignación de DNS al host GitHub Pages y habilite HTTPS.
4. Obtenga una vista previa del asistente de configuración con `npm run setup:deploy -- --mode=production --dry-run`. Revise su cuenta, espacio de nombres, secreto, repositorio y plan de implementación antes de aplicarlo.
5. Configure las credenciales de pago y webhook a través de [Payment Processor](/es/docs/operations/payment-processor/), verificación de remitente/dominio a través de [Email](/es/docs/operations/email-system/) y cualquier proveedor de envío/impuestos habilitado a través de [Shipping](/es/docs/operations/shipping/) y [Tax Calculator](/es/docs/operations/tax-calculator/).
6. Verifique [Security](/es/docs/operations/security/), [Backup and Restore](/es/docs/operations/backup-restore/) y los requisitos de evidencia de publicación antes de un lanzamiento en vivo.

El asistente de configuración se encuentra en [`scripts/setup-deploy.mjs`](https://github.com/aindaco1/pool/blob/main/scripts/setup-deploy.mjs). Proporciona una configuración de nodo libre de dependencias para modos locales y de producción. Sus pruebas de proveedores falsos validan el comportamiento del ayudante; El aprovisionamiento real de la cuenta y la preparación del proveedor requieren pruebas separadas.

Los secretos de tiempo de ejecución de Worker pertenecen a Cloudflare. Acciones de suministro de secretos del repositorio GitHub; no se convierten automáticamente en secretos Worker. Mantenga los valores del proveedor y de firma local en `worker/.dev.vars` ignorados, no una copia de seguridad de las credenciales de producción. Los enlaces KV necesarios incluyen `PLEDGES`, `VOTES` y `RATELIMIT`; las rutas de escritura fallan al cerrarse si el almacenamiento con límite de velocidad no está disponible.

## Verificar una versión

La etiqueta identifica la versión. Consulta el historial de ejecuciones para comprobar qué revisión recibió cada servicio. Si [cambiaron los datos fiscales](/es/docs/operations/tax-calculator/#actualización-y-revisión), revisa la dependencia fijada en el Worker y usa datos ficticios para comparar un cálculo local con una estimación regional. La actualización de Pages solo verifica la parte del cambio que corresponde al sitio.

|Evento|Qué cambia|Cómo comprobarlo|
| --- | --- | --- |
|Envío de cambios solo en borradores|Cambia la copia de trabajo guardada en Git. Si solo cambia `_campaign_drafts/**`, no se ejecuta el flujo de Pages.|Revisa la versión de la copia de trabajo y la vista previa protegida.|
|Otros cambios en `main`|[Refresh Production Pages](https://github.com/aindaco1/pool/blob/main/.github/workflows/deploy.yml) compila y publica el sitio.|Compara el commit de la ejecución con la revisión prevista y [comprueba los datos públicos de las campañas](/es/docs/development/architecture/#verificar-una-campaña-publicada).|
|Actualización programada|Pages se actualiza a las 06:00 y a las 07:00 UTC para cubrir los cambios de horario de la zona de las Montañas Rocosas.|Comprueba la zona horaria de la campaña y el estado generado al compilar. Las tareas cron del Worker se ejecutan por separado.|
|[Release Provider Evidence](https://github.com/aindaco1/pool/blob/main/.github/workflows/release-provider-evidence.yml)|Resultados de las comprobaciones de DNS y de las políticas del panel.|Revisa el resultado por separado de ambos despliegues.|
|Ejecución manual de [Deploy Production](https://github.com/aindaco1/pool/blob/main/.github/workflows/deploy-production.yml)|El Worker y Pages se publican desde la revisión elegida.|Verifica por separado la referencia indicada, el despliegue del Worker, la publicación de Pages, la purga de caché, la política del panel y las pruebas de rastreo.|

Los dos flujos de publicación comparten el grupo de concurrencia `production-operations`. Una ejecución pendiente puede estar esperando a que termine una actualización de Pages. Revisa la ejecución activa antes de iniciar otra.

Si el despliegue se interrumpe después de publicar el Worker, los servicios pueden quedar en revisiones distintas. Anota qué pasos terminaron y comprueba por separado los datos públicos y la API. Para revertir el código, elige un commit anterior compatible y aprobado y sigue el mismo proceso de despliegue coordinado. Conserva los registros de pago y reserva, el historial de aportes y el estado de los correos. La [recuperación de datos](/es/docs/operations/backup-restore/) requiere una decisión aparte. Antes de cada tarea de mantenimiento, decide si corresponde [comprobar las entradas del diario](#comprobación-del-diario-posterior-a-la-implementación).

## Flujo de trabajo de lanzamiento

Para una actualización normal de Pages, integra en `main` una solicitud de cambios revisada.

Las versiones de Worker utilizan el flujo de trabajo de acciones **Implementar producción** GitHub enviado manualmente con una rama, etiqueta o confirmación revisada en su entrada `ref`. Ambos trabajos verifican esa entrada, así que use una confirmación exacta cuando el sitio y Worker deban reproducir la misma revisión inmutable. Ese flujo de trabajo implementa ambos:

- el sitio GitHub Pages
- el Cloudflare Worker de `worker/wrangler.toml`

Las ejecuciones rutinarias de **Actualizar páginas de producción**, incluidas las actualizaciones programadas del estado de la campaña, no implementan Worker. El respaldo manual exclusivo de Worker desde la raíz del repositorio es `npm run deploy:worker`.

Para las versiones de mantenimiento, establezca la entrada booleana `skip_diary_check` en `true` al enviar cualquiera de los flujos de trabajo de implementación. Esto publica la revisión seleccionada sin invocar la verificación del diario posterior a la implementación ni las transmisiones de sus patrocinadores. Por ejemplo:

```bash
gh workflow run deploy-production.yml --ref main \
  -f ref=REVIEWED_COMMIT_SHA -f reason=maintenance -f skip_diary_check=true
```

Los pushes automáticos a `main` solo ejecutan la comprobación del diario cuando cambia el contenido publicado en `_campaigns/` entre los commits exactos anterior y posterior al push. Las herramientas, el código y los borradores guardados no la activan por sí solos. Si el checkout tiene historial limitado, la comparación obtiene el commit exacto que falta; si no puede establecer la comparación, la compilación falla. Las actualizaciones programadas y las ejecuciones manuales o de campaña ordinarias conservan la comprobación del diario; la opción manual para omitirla vale `false` por defecto. Omitirla en mantenimiento no detiene las comprobaciones programadas posteriores ni otros procesos de notificación existentes.

El flujo de optimización de imágenes inicia expresamente la actualización de Pages con `skip_diary_check=true`. Así, publicar medios optimizados actualiza el sitio sin iniciar un envío del diario.

La publicación de campaña envía **Actualizar páginas de producción** con la confirmación guardada en su entrada opcional `ref`. Ambos trabajos utilizan esa revisión; el título de la ejecución lo registra como `Deploy <sha>` para que el progreso del panel pueda rastrear la compilación correcta incluso cuando la rama avanza. Si GitHub cancela un duplicado pendiente, el seguimiento sigue un reemplazo para la misma revisión inmutable y permite hasta 30 segundos para que aparezca en la lista de ejecución. Las ejecuciones para una revisión diferente nunca cuentan como éxito de publicación. Los envíos de solo borrador en `_campaign_drafts/` no inician la compilación de páginas. La credencial Worker GitHub necesita acceso de lectura de acciones, así como su acceso de envío/escritura existente. Consulte [Dashboard](/es/docs/operations/admin-dashboard/) para conocer el comportamiento guardado, implementado y en vivo.

La compilación de páginas ejecuta Jekyll primero, luego `npm run assets:minify` contra el CSS/JavaScript `_site/assets` generado y las copias generadas de los scripts del navegador Site Shell anclados antes de cargar el artefacto. Las raíces seleccionadas son explícitas y seguras para el recorrido; Los archivos fuente permanecen legibles en el repositorio. Cloudflare todavía maneja la compresión gzip/Brotli/Zstandard en el borde, por lo que Cloudflare Auto Minify permanece deshabilitado.

Credenciales del repositorio GitHub utilizadas por la implementación y los flujos de trabajo relacionados:

- `CLOUDFLARE_API_TOKEN` a partir de un **token de API de usuario** creado en **Mi perfil -> Tokens de API**, utilizando la plantilla **Editar Cloudflare Workers** y con alcance en esta cuenta y la zona `example.com`. No utilice un token API propiedad de la cuenta; Wrangler todavía llama a puntos finales de ámbito de usuario, como membresías, durante la implementación.
- `CLOUDFLARE_ACCOUNT_ID`
- `ADMIN_SECRET` para la verificación del diario posterior a la implementación
- `ADMIN_BROADCAST_SECRET` opcional para la verificación del diario posterior a la implementación cuando Worker usa credenciales de transmisión con alcance
- `CLOUDFLARE_CACHE_PURGE_TOKEN` opcional con permisos de purga de caché de zona si desea que la purga de caché utilice un token más estrecho que el token de implementación. Esto es recomendable; de lo contrario, también se debe permitir que el token de implementación purgue la caché.
- `CLOUDFLARE_DNS_API_TOKEN`, `CLOUDFLARE_ZONE_ID` y `CLOUDFLARE_ZONE` opcionales para el flujo de trabajo de publicación de evidencia del proveedor. El token DNS utiliza acceso de zona/DNS/lectura de solo lectura para la zona de producción.
- `CLOUDFLARE_CACHE_RULES_API_TOKEN` más `CLOUDFLARE_ZONE_ID` para aplicar/conciliar la regla de respuesta del administrador con alcance de ruta. Utilice un token dedicado con Edición de reglas de caché; La verificación pública posterior a la implementación no necesita credenciales.
- `DIARY_CHECK_BYPASS_SECRET` opcional si Cloudflare WAF desafía la verificación del diario posterior a la implementación

Para una configuración guiada por primera vez, ejecute:

```bash
npm run setup:deploy -- --mode=production --dry-run
npm run setup:deploy -- --mode=production --deploy
```

Revise el ensayo antes de aplicar los cambios. La ayuda automatiza la configuración repetitiva, pero no reemplaza la revisión de los alcances de los tokens Cloudflare, los permisos del repositorio GitHub, los puntos finales del webhook Stripe, la verificación del remitente Resend, los widgets Turnstile, las credenciales del proveedor USPS/ZIP.TAX y la lista de verificación de humo de fusión.

Establezca los secretos `ADMIN_BROADCAST_SECRET` o `ADMIN_SETTLEMENT_SECRET` coincidentes en Cloudflare Worker antes de confiar en la aplicación de rutas con alcance en producción. Agregue `ADMIN_SETTLEMENT_SECRET` a los secretos del repositorio GitHub solo si una acción GitHub o un flujo de trabajo del operador realmente llama a puntos finales de liquidación. Mantenga valores locales separados en `worker/.dev.vars`; no copie los valores de producción allí como copia de seguridad.

El flujo de trabajo también necesita permisos de implementación GitHub Pages. Mantenga `pages: write` y `id-token: write` explícitos en el trabajo de implementación de páginas si copia o refactoriza `.github/workflows/deploy.yml`.

Las cargas del panel solicitan el flujo independiente **Optimize dashboard media**. Este valida que la salida contenga solo imágenes y el manifiesto, ejecuta las comprobaciones reutilizables de Merge Smoke y aplica el commit probado a `main` mediante un avance rápido. Después, inicia explícitamente Pages y elimina la rama temporal. No despliega código del Worker. Consulte [Rendimiento](/es/docs/operations/performance/#optimización-de-medios) y [Medios del panel](/es/docs/operations/admin-dashboard/#medios-de-comunicación) para conocer el proceso.

## Comprobación del diario posterior a la implementación

Si la verificación del diario registra una página de desafío HTTP `403` Cloudflare, la solicitud se detiene antes de que llegue a Worker. Agregue una regla personalizada WAF Cloudflare que omita los desafíos administrados para:

- anfitrión es igual a `worker.example.com`
- ruta es igual a `/admin/diary/check`
- método es igual a `POST`
- encabezado `X-Pool-Diary-Check` es igual al valor `DIARY_CHECK_BYPASS_SECRET`

Expresión sugerida:

```text
(http.host eq "worker.example.com" and http.request.method eq "POST" and http.request.uri.path eq "/admin/diary/check" and any(http.request.headers["x-pool-diary-check"][*] eq "your-bypass-secret"))
```

Worker aún requiere `Authorization: Bearer ADMIN_BROADCAST_SECRET` cuando se configuran las credenciales de transmisión con alcance; de ​​lo contrario, `Authorization: Bearer ADMIN_SECRET`; el encabezado de omisión solo permite que la automatización de acciones GitHub llegue a ese punto final autenticado.

## Verificación y límite de artefactos

Utilice [Testing](/es/docs/operations/testing/) para la puerta local y [Merge Smoke](/es/docs/operations/merge-smoke-checklist/) para obtener la lista de verificación exacta del operador y la plantilla de aprobación. Registre el entorno, la revisión, las verificaciones requeridas del proveedor, las omisiones y los resultados en [evidencia de publicación](https://github.com/aindaco1/pool/tree/main/docs/release-evidence). Una compilación local o un envío de flujo de trabajo no establece la aceptación de la implementación o del proveedor.

El artefacto público excluye `docs/`, `AGENTS.md` y `CHANGELOG.md`, junto con README, LICENCIA, pruebas, herramientas y medios temporales generados. Los archivos raíz Acerca de, Términos, Administrador y Markdown de la lista de verificación del creador siguen siendo fuentes del sitio; sus URL localizadas y reglas de indexación se verifican por separado de los documentos del mantenedor.
