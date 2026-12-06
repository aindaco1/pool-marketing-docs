---
title: Cómo contribuir
parent: Desarrollo
nav_order: 1
render_with_liquid: false
lang: es
---

# Contribuyendo a The Pool

## Última actualización

6 de diciembre de 2026

Esta guía cubre la incorporación, el flujo de trabajo de contribución y los patrones de desarrollo compartidos. Comience con [AGENTS](/es/docs/development/agents-operator-guide/) y el [índice de documentación](/es/docs/development/) para identificar la guía propietaria de su cambio.

## Configuración de desarrollo

Utilice la versión de Node.js en [.nvmrc](https://github.com/aindaco1/pool/blob/main/.nvmrc), Git y Podman para la ruta local estándar. El host Jekyll también necesita Ruby y Bundler; Stripe CLI es opcional para el reenvío de webhooks en modo de prueba real.

Desde la raíz del repositorio:

```bash
git submodule update --init --recursive
npm ci
npm run setup:deploy -- --mode=local
npm run podman:doctor
./scripts/dev.sh --podman
```

Consulte [Podman](/es/docs/operations/podman-local-dev/) para conocer la configuración del contenedor, los hosts admitidos, la supervisión del servicio, los requisitos de recursos y los registros. Utilice [Testing](/es/docs/operations/testing/) para la carga de datos de prueba, el pago manual y las pruebas del navegador; el arnés del navegador automatizado sirve a un sitio estático creado.

`npm run secrets:dev` crea/actualiza `worker/.dev.vars` ignorado en el ejemplo, genera secretos de sesión/firma local y solicita claves de proveedor opcionales sin imprimirlas. El acceso de arranque del administrador local utiliza `ADMIN_BOOTSTRAP_EMAILS`; el panel muestra solo el estado de las credenciales. [Security](/es/docs/operations/security/) define límites secretos y [Deployment](/es/docs/operations/deployment/) posee la configuración del espacio de nombres/cuenta alojada.

La configuración canónica pertenece a `_config.yml`. `_config.local.yml` solo realiza anulaciones locales. Los scripts de desarrollo/prueba compatibles sincronizan `worker/wrangler.toml`; después de cambios de configuración directos, reinicie la pila o ejecute `npm run sync:worker-config`. Consulte [Personalización](/es/docs/development/customization-guide/).

### Alternativa en el host

Instale las dependencias del host bloqueado desde la raíz del repositorio:

```bash
bundle install
npm ci --prefix worker
```

Luego use el lanzador existente:

```bash
./scripts/dev.sh
```

Para el inicio manual del servicio, ejecútelos en terminales independientes desde la raíz del repositorio:

```bash
bundle exec jekyll serve --config _config.yml,_config.local.yml --port 4000
```

```bash
npm --prefix worker run dev
```

Configure un único oyente Stripe y su secreto de webhook local correspondiente mediante [Payment Processor](/es/docs/operations/payment-processor/). La configuración del proveedor es opcional para verificaciones basadas en dispositivos; Los pagos en modo de prueba real necesitan las credenciales de prueba correspondientes. Si los estilos están obsoletos, `bundle exec jekyll clean` borra el sitio/caché generado.

## Flujo de trabajo de contribución

1. Inspeccionar `git status`; preservar las ediciones no relacionadas e inicializar las dependencias compartidas registradas.
2. Lea la implementación, las pruebas cercanas, [Arquitectura](/es/docs/development/architecture/) y la guía de dominio relevante antes de cambiar el comportamiento.
3. Utilice las rutas de persistencia, validación, representación y configuración compartidas existentes.
4. Ejecute la verificación significativa más limitada y luego la puerta `npm run test:premerge` completa para cambios sustanciales o de lanzamiento. [Testing](/es/docs/operations/testing/) posee los comandos y [Merge Smoke](/es/docs/operations/merge-smoke-checklist/) posee la aprobación del operador.
5. Actualice la guía autorizada cuando cambie el comportamiento, registre los cambios completados en No publicado en [Changelog](/es/docs/reference/changelog/) y mantenga el trabajo potencial en [Roadmap](/es/docs/reference/roadmap/).
6. Abra un PR enfocado usando la [plantilla de PR](/es/docs/reference/pull-request-template/), con información relevante de validación y reversión.

Utilice nombres de rama `feat/`, `fix/` o `docs/` y prefijos de confirmación convencionales como `feat`, `fix`, `docs`, `chore` o `infra`. Problemas relacionados con enlaces. Incluya capturas de pantalla renderizadas para cambios en la interfaz de usuario, incluidas vistas de escritorio/tableta/móvil y de administrador en español cuando esas superficies cambien.

Revise [Ethical Risk](/es/docs/development/ethical-risk-review/) para conocer cambios en el dinero, los datos de los patrocinadores, los mensajes, los análisis, el poder administrativo, la visibilidad o la automatización. El trabajo del panel también requiere los contratos pertinentes de [Accesibilidad](/es/docs/operations/accessibility/), [I18N](/es/docs/development/internationalization/), [Seguridad](/es/docs/operations/security/) y [SEO](/es/docs/operations/seo/).

## Limpieza del espacio de trabajo local

Ejecute la limpieza después de la validación y después de detener los servicios que utilizan la salida generada. Comience con `git status --short`, `git worktree list` y `git ls-files --others --ignored --exclude-standard --directory`; Ser ignorado no significa que un archivo sea desechable.

|Conservar para desarrollo, pruebas o recuperación|Regenerar cuando sea necesario|
| --- | --- |
|Fuente, `_campaigns/`, `_campaign_drafts/`, medios del repositorio, pruebas/accesorios y evidencia de lanzamiento comprometida|`_site/` y compilaciones de sitios duplicados temporales|
|Jev corpus/informe/archivos de revisión citados en la evidencia de divulgación|Jev ejecuta directorios `site/`|
|Root y Worker `node_modules/`, gemas Ruby instaladas, configuración de `.bundle/` y submódulos compartidos|`.jekyll-cache/`, `.sass-cache/` y `.jekyll-metadata`|
|`_config.local*.yml`, `worker/.dev.vars` y archivos de entorno local|`test-results/`, `playwright-report/` y salida de cobertura completados|
|`worker/.wrangler/state/`, perfiles/borradores del navegador y exportaciones de recuperación|Limas desechables inspeccionadas bajo `tmp/` y `worker/.wrangler/tmp/`|
|Máquinas Podman, imágenes/volúmenes de desarrollo e instalaciones del navegador Playwright|Registros y capturas de pantalla obsoletos ya conservados en la evidencia de publicación|

Inspeccione `tmp/` antes de borrarlo: las exportaciones de recuperación o una investigación sin terminar no son artefactos de compilación. Mueva la salida seleccionada a un directorio de recuperación con fecha fuera de la caja o de la Papelera del sistema, y ​​registre sus rutas originales. Evite `git clean -fdx` general, la limpieza del almacenamiento del navegador o la poda de contenedores/volumen. Al reiniciar `./scripts/dev.sh --podman` se reconstruye el sitio; el arnés del navegador también crea `_site/` automáticamente. [Testing](/es/docs/operations/testing/#datos-de-prueba-locales) posee reinicios deliberados de estado local.

Obtenga/elimine referencias remotas, compare cada punta de rama con su PR fusionado y verifique que ningún árbol de trabajo la utilice. Es posible que las ramas fusionadas por Squash no aparezcan en `git branch --merged`; verifique el jefe de relaciones públicas y combine el aporte en su lugar. Conserve el trabajo no fusionado o incorpore una corrección generada verificada antes de eliminar su rama. Guarde los nombres de las sucursales y los ID de confirmación, con un paquete Git para confirmaciones a las que no se puede acceder desde principal, antes de eliminar las referencias remotas y locales obsoletas. Vuelva a verificar las sugerencias inmediatamente antes de eliminarlas para conservar la confirmación más reciente de otro colaborador.

## Patrones de desarrollo

### Dónde editar las hojas de estilo

|Cambio|Archivo de origen|
| --- | --- |
|Colores, fuentes, radios de esquina y otros ajustes del tema del proyecto derivado|`_config.yml` y la integración con Liquid en `_includes/theme-vars.css`. Consulta la [Guía de personalización](/es/docs/development/customization-guide/).|
|Variables de Sass y configuración de diseño comunes a Pool|`assets/partials/_variables.scss` y `_foundation.scss`. Los dos puntos de entrada importan la base, que por sí sola no genera CSS.|
|Componentes públicos y diseño de las páginas|`assets/main.scss` establece el orden de la base de Platform, los formularios, el diseño, las utilidades y los parciales de los componentes de Pool. Mantén el progreso de la campaña en `_progress.scss`, el proceso de pago en `_cart-ui.scss` y las inserciones en `_embed.scss`.|
|Panel privado y vista previa protegida|`assets/admin.scss` incorpora los estilos privados. `assets/partials/_admin.scss` ordena el editor compartido y los parciales locales de `assets/partials/admin/`. Los ajustes adaptables que afectan a todo el panel se cargan al final.|

Reutiliza los mixins de Platform para apilamiento, agrupación, superficies, tipografía y puntos de corte cuando coincidan sus declaraciones. El progreso de financiación, la carga del vídeo y los resultados de las votaciones usan las clases de `u-width-pct-0` a `u-width-pct-100`. Al mover reglas, conserva el orden de importación porque una regla posterior puede prevalecer sobre otra con la misma especificidad.

Si mueves un archivo, compara las hojas de estilo generadas antes y después de la minificación. Si cambias un selector, comprueba el componente en anchos de móvil, tableta y escritorio, incluidos sus estados activo y oculto. La [Guía de rendimiento](/es/docs/operations/performance/) detalla los límites de tamaño y la minificación de los recursos generados.

### Liquid Incluye y colecciones

Dentro de una inclusión, lea los valores pasados ​​a través de `include`, por ejemplo `{{ include.pledged }}` para `{% include progress.html pledged=campaign.pledged_amount %}`. Una matriz YAML vacía es verdadera en Liquid; use una verificación de tamaño:

```liquid
{% if page.support_items and page.support_items.size > 0 %}
  <!-- Render the collection -->
{% endif %}
```

Cite cadenas YAML que contengan caracteres especiales y guarde la división por cero antes de calcular el progreso. [El modelo de contenido](/es/docs/development/content-model/) posee ejemplos de campos de campaña y límites de cuenta regresiva.

### Carro y capas móviles

La interfaz de usuario compartida se comunica con `window.PoolCartProvider` a través de scripts e inclusiones de tiempo de ejecución del carrito existentes. Stripe es propietario del iframe de pago. No introduzca una segunda ruta de carrito ni parches DOM de carrito alojado.

El menú móvil para alternar obtiene un apilamiento elevado solo mientras `.is-open`; su estado cerrado debe permanecer debajo de la superposición del carrito. Reutilice `_includes/header.html` y el patrón anclado de Plataforma `shared/dust-wave-platform/packages/design-core/styles/_layout.scss` al cambiar la navegación o los cuadros de diálogo. Las actualizaciones de código compartido siguen los límites inmutables de la Plataforma; no parchee el submódulo en su lugar.

### Ayudantes de accesibilidad y localización

Utilice `.sr-only` para admitir texto, controles etiquetados, estado SVG decorativo y el comportamiento de enfoque/regiones en vivo existentes. `_includes/a11y.html` suministra los patrones `sr-text` y `external-link`. Se recomienda el texto alternativo para imágenes significativas y no bloquea el guardado ni la publicación; Las imágenes decorativas intencionadas utilizan el estado decorativo explícito.

Las cadenas compartidas utilizan `_includes/t.html`, con interpolación y reserva de configuración regional. Los enlaces públicos utilizan los ayudantes locales; La preservación de token/consulta/hash es parte del contrato de esos ayudantes. Consulte [Accessibility](/es/docs/operations/accessibility/) y [I18N](/es/docs/development/internationalization/) para conocer los requisitos de verificación y comportamiento mantenido.
