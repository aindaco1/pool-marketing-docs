---
title: README de la plataforma
parent: Desarrollo
nav_order: 11
render_with_liquid: false
lang: es
---

# The Pool

## Última actualización

27 de diciembre de 2026

**Base de plataforma de crowdfunding de código abierto**

La versión actual es **[v1.4.0](https://github.com/aindaco1/pool/releases/tag/v1.4.0)**. Consulta el [historial de cambios](/es/docs/reference/changelog/), las [comprobaciones de la versión](https://github.com/aindaco1/pool/blob/main/docs/release-evidence/v1.4.0.md) y la [hoja de ruta](/es/docs/reference/roadmap/) para conocer los planes futuros.

The Pool combina un sitio estático Jekyll, un carrito de navegador propio y un Cloudflare Worker para un crowdfunding creativo de todo o nada. Los patrocinadores guardan una tarjeta mediante un paso de pago Stripe en el sitio. Las campañas financiadas cobran después de su fecha límite; Las campañas fallidas no cobran. Un pago puede incluir varias campañas, cada una de las cuales persiste y se liquida como un aporte de campaña independiente.

## Características

- Aportes sin cuentas y enlaces mágicos con alcance de pedido para administrar, cancelar o actualizar una tarjeta.
- El Worker verifica los precios, el envío, las propinas opcionales para la plataforma y las existencias de recompensas limitadas.
- [Estimaciones de impuestos locales](/es/docs/operations/tax-calculator/#cómo-interpretar-una-estimación-de-impuestos) para los códigos postales de EE. UU. con cobertura y un aviso visible cuando puedan faltar impuestos locales.
- Niveles físicos y digitales, complementos de campaña y plataforma, precios de variantes e informes de cumplimiento.
- Resúmenes diarios de aportes y exportaciones CSV con comisiones de Stripe reales o estimadas y montos de campaña después de comisiones.
- Cronogramas de campaña, objetivos ambiciosos, diarios de producción y decisiones exclusivas de los patrocinadores.
- Un panel privado con alcance de roles para campañas, configuraciones, productos, informes, patrocinadores, análisis, marketing y usuarios.
- [Guardar proyecto, vista previa protegida y publicación explícita](/es/docs/operations/admin-dashboard/#guardar-y-publicar) para campañas nuevas y revisiones no publicadas de campañas activas.
- Páginas públicas localizadas en inglés y español, flujos de patrocinadores, controles del panel y correos electrónicos.
- Recordatorios de lanzamiento y pago basados en el consentimiento, actualizaciones de campañas y entrega duradera de correo electrónico a través de Resend.
- Inserciones de campaña, tarjetas para compartir en redes sociales, optimización de medios que preservan la fuente y marca configurable.
- Liquidación por lotes, conciliación de pagos, herramientas de copia de seguridad/recuperación cifradas y comprobaciones de liberación ejecutables.

## Arquitectura

|capa|Responsabilidad|
| --- | --- |
|Jekyll / GitHub Pages|Páginas públicas estáticas, rutas localizadas, contenido de campaña y recursos del navegador|
|Cloudflare Worker|Pago canónico, persistencia de aportes, estadísticas en vivo, administración, correo electrónico y liquidación programada|
|Stripe|Campos de pago seguros, métodos de pago guardados y cargos fuera de sesión|
|Git/YAML/rebaja|Configuración de plataforma, campañas y fuente de medios revisables|

Los gitlinks grabados fijan revisiones inmutables de la plataforma Dust Wave y de la plantilla Jekyll. The Pool conserva los modelos de sus productos, rutas, almacenamiento, contenido, localización, credenciales, política de proveedor, implementación y reversión. Consulte [Arquitectura](/es/docs/development/architecture/) para obtener detalles sobre la propiedad y el ciclo de vida.

### Cómo seguir un cambio en The Pool

|Tarea|Empieza aquí|
| --- | --- |
|Ver qué guardó el equipo de la campaña y qué ve el público|[Mapa del sistema](/es/docs/development/architecture/#mapa-del-sistema) y [verificación de la campaña publicada](/es/docs/development/architecture/#verificar-una-campaña-publicada)|
|Entender el registro de una tarjeta, un aporte pendiente o un cobro demorado|[Ciclo de vida de los aportes](/es/docs/development/architecture/#ciclo-de-vida-de-campañas-y-aportes) y [resolución de problemas con un aporte](/es/docs/reference/worker-api/#resolver-problemas-con-un-aporte)|
|Comprobar un precio, las existencias o el total recaudado|[Importes e inventario](/es/docs/development/architecture/#dinero-e-inventario) y [estimaciones de impuestos](/es/docs/operations/tax-calculator/)|
|Probar una parte concreta del código|[Pruebas específicas](/es/docs/operations/testing/#elegir-una-prueba-según-el-cambio)|
|Identificar las revisiones del sitio y del Worker que están en producción|[Verificación de una versión](/es/docs/operations/deployment/#verificar-una-versión)|

## Inicio rápido

Ejecute desde la raíz del repositorio con la versión de Node.js en [.nvmrc](https://github.com/aindaco1/pool/blob/main/.nvmrc) y Podman:

```bash
git submodule update --init --recursive
npm ci
npm run setup:deploy -- --mode=local
npm run podman:doctor
./scripts/dev.sh --podman
```

El sitio se ejecuta en `http://127.0.0.1:4000`; el Worker se ejecuta en `http://127.0.0.1:8787`. [Configuración de Podman](/es/docs/operations/podman-local-dev/) cubre requisitos previos, soporte de plataforma, contenedores y solución de problemas. [Contributing](/es/docs/development/contributing/) cubre la instalación de dependencias, el respaldo del host, los patrones de desarrollo y el flujo de trabajo de contribución.

La configuración principal de tu copia del proyecto reside en [_config.yml](https://github.com/aindaco1/pool/blob/main/_config.yml). Los ajustes de cada equipo se guardan en `_config.local.yml`. En local, guarda las credenciales del Worker en `worker/.dev.vars`, que Git ignora. En producción, usa los secretos de Cloudflare Workers. Consulta [Personalización](/es/docs/development/customization-guide/) y las guías de proveedores enlazadas allí.

## Verificación e implementación

Utilice el control relevante más limitado durante el desarrollo. La puerta completa previa a la fusión es:

```bash
npm run test:premerge
```

[Testing](/es/docs/operations/testing/) cubre suites y verificación local; [Fusionar Smoke](/es/docs/operations/merge-smoke-checklist/) posee la aprobación del operador.

Al integrar cambios en `main` se actualiza GitHub Pages, salvo que solo hayan cambiado borradores de campañas. El flujo manual **Deploy Production** despliega ambos servicios desde la revisión seleccionada. Consulta [Despliegue](/es/docs/operations/deployment/) para configurar las credenciales, publicar la versión y verificar el resultado.

## Documentación

Comience con el [índice de documentación](/es/docs/development/), organizado por tarea y audiencia. Los creadores que estén preparando un lanzamiento pueden utilizar la [Lista de verificación para creadores de campañas](https://github.com/aindaco1/pool/blob/main/creator-campaign-checklist.md), también disponible [en español](https://github.com/aindaco1/pool/blob/main/es/creator-campaign-checklist.md).

La guía de cambios para todo el repositorio se encuentra en [AGENTS.md](/es/docs/development/agents-operator-guide/). El proyecto utiliza la [licencia MIT](https://github.com/aindaco1/pool/blob/main/LICENSE).
