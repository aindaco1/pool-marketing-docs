---
title: Desarrollo
nav_order: 3
has_children: true
lang: es
---

# Desarrollo

## Última actualización

27 de diciembre de 2026

## Obtener el código de la versión

Clona la versión con las revisiones correspondientes de Dust Wave Platform y Jekyll Template.

```bash
git clone --branch {{ site.data.pool.release }} \
  --recurse-submodules \
  https://github.com/aindaco1/pool.git
cd pool
```

Sigue la [guía de configuración del entorno de desarrollo](/es/docs/development/contributing/#configuración-de-desarrollo) para instalar las dependencias e iniciar el sitio y el Worker en tu equipo.

## Ruta recomendada

1. [README de la plataforma](/es/docs/development/platform-readme/) para una breve introducción y una guía de inicio rápido.
2. [Contribuyendo](/es/docs/development/contributing/) para dependencias, configuración local, flujo de trabajo de contribución y convenciones de implementación.
3. [Mapa del sistema](/es/docs/development/architecture/#mapa-del-sistema) para seguir una campaña desde la edición guardada hasta el pago y la liquidación.
4. [Modelo de contenido de campaña](/es/docs/development/content-model/) para campos, niveles, medios, entradas de diario y decisiones de campaña.
5. [API del Worker](/es/docs/reference/worker-api/) para consultar los contratos de cada ruta y ejemplos de solicitudes y respuestas.
6. [Implementación](/es/docs/operations/deployment/) para configuración inicial, credenciales y páginas separadas y flujos de lanzamiento de Worker.
7. [Guía de agentes y operadores](/es/docs/development/agents-operator-guide/) para conocer las reglas del repositorio y los límites de la fuente de la verdad.

## Propiedad de la guía

Mantenga los procedimientos detallados en la guía propietaria. La arquitectura posee las relaciones del sistema; El modelo de contenido de campaña posee campos de creación; La API Worker posee contratos de punto final. La personalización posee configuraciones y espejos. La configuración del proveedor pertenece al Procesador de pagos, Calculadora de impuestos, Envío y Correo electrónico. La implementación es propietaria del cableado de liberación, las pruebas son propietarias de la ejecución de las pruebas y Merge Smoke es propietaria de la aprobación del operador. La Plataforma y los README Worker son puntos de entrada a estas guías.

## Configuración y extensión

- [Guía de personalización](/es/docs/development/customization-guide/) para la superficie `_config.yml` compatible, tokens de diseño, precios, envío y perillas de marca de horquilla.
- [Internacionalización](/es/docs/development/internationalization/) para configuración local, enrutamiento, catálogos de traducción y flujo de trabajo de adición de idiomas.
- [Campaña Embeds](/es/docs/development/campaign-embeds/) para rutas de inserción alojadas, comportamiento de cambio de tamaño y reglas de localización.
- [Productos complementarios](/es/docs/development/add-on-products/) para catálogos de plataformas y campañas, precios de variantes, inventario limitado o ilimitado y comportamiento de envío.
- [Flujo de trabajo de vídeo del producto](/es/docs/development/product-video-workflow/) para captura, representación, verificación y límites de publicación locales.
- [Revisión de riesgos éticos](/es/docs/development/ethical-risk-review/) para evaluar cambios relacionados con dinero, datos, mensajería, automatización, poder administrativo, visibilidad y uso compartido.
- [Guía para agentes y operadores](/es/docs/development/agents-operator-guide/) para obtener invariantes de repositorio, orientación sobre fuentes de verdad y flujos de trabajo seguros para colaboradores/LLM.

## Uso diario

Esta sección es la base de operaciones adecuada cuando abre su primer PR, asigna una característica a una arquitectura existente o adapta The Pool a una bifurcación de marca.

|Tarea|guía de propiedad|
| --- | --- |
|Configurar el orden, la visibilidad y las descripciones de las metas ampliadas|[Modelo de contenido de campaña](/es/docs/development/content-model/#metas-extendidas)|
|Modificar las hojas de estilo del sitio público o del panel|[Guía de contribución sobre las hojas de estilo](/es/docs/development/contributing/#dónde-editar-las-hojas-de-estilo)|
|Guarde una campaña, comparta una vista previa protegida o publique cambios|[Panel: Guardar y publicar](/es/docs/operations/admin-dashboard/#guardar-y-publicar)|
|Recuperar ediciones de campaña locales del navegador|[Panel: Borrador de recuperación](/es/docs/operations/admin-dashboard/#recuperar-un-borrador-perdido-del-navegador)|
|Ejecute o recupere la optimización automática de imágenes|[Rendimiento: Optimización de medios](/es/docs/operations/performance/#optimización-de-medios)|
|Seguir la confirmación de un aporte pendiente y ver cuándo se actualiza el carrito|[Finalización del proceso de pago y webhook](/es/docs/operations/payment-processor/#4-finalización-y-webhook)|
|Procesar un saldo corregido en la página Gestionar aporte|[Recuperación de pagos](/es/docs/operations/payment-processor/#recuperar-uno-de-dos-aportes-fallidos)|
|Configurar las imágenes para compartir campañas y verificar las vistas previas en redes sociales|[SEO](/es/docs/operations/seo/#implementación-actual)|
|Mantenga el proceso de pago editable y ayudas de preparación compartidas|[Procesador de pagos: Pago en línea editable](/es/docs/operations/payment-processor/#pago-integrado-editable-y-funciones-compartidas)|
|Averiguar por qué se usa una estimación regional para un código postal|[Cómo interpretar una estimación de impuestos](/es/docs/operations/tax-calculator/#cómo-interpretar-una-estimación-de-impuestos)|
|Configure instantáneas cifradas y verifique los archivos de recuperación|[Copia de seguridad, restauración y recuperación](/es/docs/operations/backup-restore/)|
|Configurar destinatarios de informes, cancelaciones y reintentos programados|[Correo electrónico: Informes del corredor de campaña](/es/docs/operations/email-system/#informes-para-responsables-de-campaña)|
|Ejecute la evaluación del mensaje de apoyo de asesoramiento|[Prueba: Asesor Jev Pilot](/es/docs/operations/testing/#piloto-orientativo-de-jev)|
|Limpie los archivos generados mientras preserva el estado local y la evidencia.|[Contribuyendo: Limpieza del espacio de trabajo local](/es/docs/development/contributing/#limpieza-del-espacio-de-trabajo-local)|
