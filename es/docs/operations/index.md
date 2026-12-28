---
title: Operaciones
nav_order: 4
has_children: true
lang: es
---

# Operaciones

## Última actualización

27 de diciembre de 2026

Esta sección cubre el panel de administración, el trabajador de aporte, las opciones de tiempo de ejecución local, los controles de calidad y las reglas operativas que protegen el comportamiento de pago y cumplimiento.

## Tiempo de ejecución local y servicios

- [Panel de administración](/es/docs/operations/admin-dashboard/) para guardar campañas, vistas previas protegidas, progreso del despliegue, recuperación de borradores en conflicto, resúmenes y exportaciones de comisiones de Stripe, carga de medios y gestión de usuarios.
- [Controles de las tablas del panel](/es/docs/operations/admin-dashboard/#encabezados-de-tabla-y-recuentos-de-filas) para consultar los límites de filas guardados, cargar más coincidencias y saber qué incluye cada exportación CSV.
- [Pledge Worker](/es/docs/operations/worker/) para el punto de entrada de desarrollo Worker y enlaces a sus guías propias.
- [Procesador de pagos](/es/docs/operations/payment-processor/) para configurar Stripe, verificar el proceso de pago, recuperar confirmaciones y gestionar webhooks, liquidaciones y conciliaciones.
- Los superadministradores pueden [retirar un duplicado impagado si ya se cobró el aporte original](/es/docs/operations/payment-processor/#retirar-un-duplicado-impagado-tras-el-cierre-de-la-campaña) o [recuperar un solo saldo si falló el cobro conjunto](/es/docs/operations/payment-processor/#recuperar-uno-de-dos-aportes-fallidos). Primero hay que conciliar cualquier pago dudoso.
- [Sistema de correo electrónico](/es/docs/operations/email-system/) para configuración del remitente, comportamiento del correo electrónico transaccional y de campaña, suscripciones a informes, programación, entrega y reintentos.
- [Recuperación de notificaciones de pago interrumpidas](/es/docs/operations/email-system/#recuperación-de-notificaciones-de-pago-interrumpidas) para contrastar una confirmación o un aviso de hito ausente con el aporte, la bandeja de salida y los registros del proveedor.
- [Podman Local Dev](/es/docs/operations/podman-local-dev/) para la pila local en contenedores, la matriz de soporte y el flujo de solución de problemas.

- [Verifica la versión](/es/docs/operations/deployment/#verificar-una-versión) para saber qué revisión usa cada servicio, tanto el sitio como el Worker.
- [API del Worker](/es/docs/reference/worker-api/) para consultar los contratos de cada ruta y ejemplos de solicitudes y respuestas.

## Comprobaciones de calidad, seguridad y liberación

- [Guía de pruebas](/es/docs/operations/testing/) para puertas automáticas, ejecuciones de regresión manual, creación de pruebas y piloto de asesoramiento de Jev.
- [Rendimiento](/es/docs/operations/performance/) para la carga de páginas públicas, la minificación de activos generados, la precarga por intención y las expectativas de validación.
- [Fusionar lista de verificación de humo](/es/docs/operations/merge-smoke-checklist/) para que el operador pueda verificar, modificar y cancelar la verificación antes de fusionar.
- [Guía de seguridad](/es/docs/operations/security/) para conocer los límites de seguridad actuales, el refuerzo aplicado, las pruebas y la respuesta a incidentes.
- [Security Test Suite](/es/docs/operations/security-test-suite/) para las comprobaciones de estilo de penetración que validan el contrato de seguridad.

## Barandillas de Comercio y Plataforma

- [Copias de seguridad, restauración y recuperación](/es/docs/operations/backup-restore/) para copias cifradas cada cuatro horas, copias verificadas en otro dispositivo, planes revisados de retención, limpieza de vistas previas, orden de restauración, conciliación con Stripe y evidencia de recuperación.
- [Shipping](/es/docs/operations/shipping/) para el modelo de envío centrado en el trabajador, el límite de integración de USPS y la política alternativa.
- La [calculadora de impuestos](/es/docs/operations/tax-calculator/) explica la [estimación que se muestra al confirmar el aporte](/es/docs/operations/tax-calculator/#cómo-interpretar-una-estimación-de-impuestos) y [cómo revisar una actualización de datos](/es/docs/operations/tax-calculator/#actualización-y-revisión).
- [Accesibilidad](/es/docs/operations/accessibility/) para prioridades actuales, superficies críticas, cobertura y comprobaciones manuales.
- [SEO](/es/docs/operations/seo/) para compartir campañas, configurar los metadatos de las imágenes para redes sociales y consultar las reglas de indexación, los datos estructurados y las comprobaciones.
