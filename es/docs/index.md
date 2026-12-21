---
title: Preguntas frecuentes
nav_order: 1
description: Preguntas frecuentes y ruta de lectura recomendada para The Pool.
lang: es
---

# Preguntas frecuentes

## Última actualización

21 de diciembre de 2026

Esta página es la **forma más rápida de orientarse** antes de sumergirse en los documentos completos.

## Preguntas comunes

### ¿Qué es The Pool?

The Pool es una **plataforma de financiación colectiva de todo o nada** para películas, medios y otros proyectos impulsados ​​por artistas. Está diseñado para que los patrocinadores lo sientan *ligero* y, al mismo tiempo, brinda a los mantenedores una infraestructura real para aportes, cumplimiento y actualizaciones continuas.

Para ver el marco público completo, lea [Acerca de The Pool](/es/docs/overview/about-the-pool/).

### ¿Cómo funciona el aporte de todo o nada?

Durante la campaña, los patrocinadores guardan un método de pago mediante Stripe. Las tarjetas **solo se cobran después de la fecha límite de una campaña que haya alcanzado su meta**. Si no alcanza la meta, la campaña termina sin recaudar fondos. Un proceso de pago que incluya varias campañas crea aportes separados, que se liquidan por separado.

Esa explicación para los patrocinadores se encuentra en [Acerca de The Pool](/es/docs/overview/about-the-pool/), y los detalles de implementación se encuentran en [Arquitectura](/es/docs/development/architecture/).

### ¿Cuándo puedo ver las metas ampliadas de una campaña?

La persona que crea la campaña puede mostrar todas las metas ampliadas públicas desde el principio o revelarlas una a una. En el segundo caso, alcanzar la meta base de financiación revela la primera meta ampliada. Al alcanzarla, aparece la siguiente. Cada meta se marca como **alcanzada** cuando los aportes cubren su propio importe. Si se reducen o cancelan aportes, pueden cambiar tanto la marca como las metas visibles. [Configuración de las metas ampliadas](/es/docs/development/content-model/#metas-extendidas)

### ¿Los patrocinadores necesitan una cuenta?

No. Los patrocinadores gestionan sus aportes a través de enlaces de correo electrónico seguros en lugar de nombres de usuario y contraseñas.

Si desea la versión técnica de ese flujo, comience con [Architecture](/es/docs/development/architecture/) y luego [Worker API](/es/docs/reference/worker-api/).

### ¿Cómo funcionan los enlaces mágicos?

Tu correo de confirmación incluye un enlace privado para ese aporte. Puedes modificarlo o cancelarlo hasta la fecha límite de la campaña, incluso si ya se alcanzó la meta.

Lea [Acerca de The Pool](/es/docs/overview/about-the-pool/) para obtener una explicación en lenguaje sencillo y [Arquitectura](/es/docs/development/architecture/) más [Guía de seguridad](/es/docs/operations/security/) para ver el modelo de ingeniería.

### ¿Qué sucede cuando edito los detalles de pago?

Los campos de contacto y dirección siguen disponibles mientras se cargan los campos de pago. Al completar los datos, el pago se prepara automáticamente tras una breve pausa. Cambiar el correo o el destino actualiza la preparación del pago, los impuestos y el envío sin reemplazar el formulario. Preparar el pago no confirma un aporte ni cobra una tarjeta; el patrocinador todavía debe completar la confirmación.

Consulte [Procesador de pagos](/es/docs/operations/payment-processor/#pago-integrado-editable-y-funciones-compartidas) para conocer la preparación, la liberación de reservas y el comportamiento de reintento.

### ¿Qué hago si mi aporte sigue pendiente?

Tanto el formulario de pago como la página de retorno comprueban automáticamente el mismo aporte. A los 20 segundos aparece un mensaje que explica la demora. Cuando terminen las comprobaciones automáticas, selecciona **Revisar estado del aporte**. El aporte puede haberse guardado aunque el correo se retrase. Si sigues con dudas, contacta con el equipo de soporte de la campaña e indica tu referencia antes de volver a aportar.

Cuando [se confirma el aporte](/es/docs/operations/payment-processor/#4-finalización-y-webhook), el carrito descuenta solo las cantidades que enviaste. Los artículos que añadiste mientras esperabas se quedan en el carrito, incluso si los añadiste en otra pestaña.

### ¿Por qué recibí una solicitud de pago por un aporte corregido?

Si hiciste dos aportes para la misma recompensa y falló el cobro conjunto, un superadministrador puede [cancelar el duplicado y pausar los reintentos automáticos](/es/docs/operations/payment-processor/#recuperar-uno-de-dos-aportes-fallidos). Abre **Gestionar aporte** desde el enlace privado del correo y revisa el total original, incluida la propina. Abrir el enlace no genera ningún cobro. Si los datos son correctos, selecciona **Pagar** y confirma el importe. Si hay alguna diferencia, contacta con el equipo de soporte de la campaña.

### ¿Cómo comparto una campaña en Instagram?

Selecciona Instagram en la página pública de la campaña. Elige **Historia** (9:16) o **Publicación** (4:5) y descarga la imagen o compártela desde un dispositivo compatible. Copia el enlace de la campaña por separado. Conserva el idioma de la página, el código de referencia y los parámetros UTM admitidos.

### ¿Los montos de impuestos y envío son siempre exactos?

El Worker calcula los totales del proceso de pago. El impuesto depende del proveedor configurado y de los datos disponibles del destino. Las tasas incluidas por código postal de Estados Unidos tienen cobertura parcial y siguen siendo estimaciones; una tasa estatal de respaldo puede omitir impuestos locales incluso con una dirección completa. Deben corregirse los conflictos conocidos entre código postal y estado; las sugerencias de ciudad son opcionales. El envío utiliza la cotización del transportista o las reglas de respaldo configuradas.

Consulta [Calculadora de impuestos](/es/docs/operations/tax-calculator/), [Envíos](/es/docs/operations/shipping/) y [Términos y pautas creativas](/es/docs/overview/terms-and-guidelines/). Actualizar los datos de referencia no cambia el precio de los aportes ya confirmados.

### ¿Guardar una campaña la publica?

No. **Guardar** almacena una copia de trabajo compartida; **Vista previa** permite que los revisores autorizados la examinen; **Publicar** la incorpora al sitio público. El panel sigue el despliegue de la revisión guardada antes de indicar que está en línea. Los borradores locales del navegador son copias de recuperación separadas. Los cambios en conflicto se conservan para compararlos, en lugar de sobrescribir una copia de trabajo más reciente.

Lea [Guardar y publicar](/es/docs/operations/admin-dashboard/#guardar-y-publicar) y [Recuperación de borrador](/es/docs/operations/admin-dashboard/#recuperar-un-borrador-perdido-del-navegador).

### ¿Quién puede ver el borrador de mi campaña en GitHub?

Si tu campaña usa un repositorio público de GitHub, cualquiera puede leer los borradores que guardes allí y ver los archivos que subas para la campaña, incluso antes de pulsar **Publicar**. Las direcciones de correo que añadas para recibir informes de la campaña también pueden aparecer en el repositorio. Usa una dirección del proyecto que puedas compartir públicamente. Si retiras algo del sitio o lo editas después, la versión anterior puede seguir visible en el historial de GitHub.

### ¿Los reportes de campaña incluyen las comisiones de Stripe?

Sí. Los correos diarios de aportes, las vistas previas de reportes y los CSV muestran la parte de las comisiones de Stripe que corresponde a la campaña y su monto después de descontarlas. Las comisiones registradas tienen prioridad; las estimaciones para planificar se identifican claramente. El avance bruto hacia la meta no cambia y el monto después de comisiones no garantiza un desembolso. Las cifras actuales de comisiones aparecen una sola vez por aporte en el registro CSV, aunque el aporte tenga varias filas de historial.

Consulta [Resumen diario de aportes](/es/docs/operations/admin-dashboard/#resumen-diario-de-aportes) para conocer las reglas de estimación, asignación y exportación.

### ¿Qué filas se incluyen al descargar un CSV?

Los CSV de los informes de aportes y de cumplimiento incluyen todas las filas que coinciden con los filtros, aunque la vista previa solo muestre 25. Las secciones de análisis y patrocinadores exportan las filas visibles. Selecciona **Todas** para exportar todas las coincidencias de esas tablas. [Controles de las tablas del panel](/es/docs/operations/admin-dashboard/#encabezados-de-tabla-y-recuentos-de-filas)

### ¿Cómo se protegen los aportes y el correo electrónico durante la recuperación?

Si el proceso de pago se interrumpe después de guardar un aporte, el programador puede reanudar el envío del correo de confirmación y de los avisos de hitos que correspondan. Comprueba las cancelaciones y respeta las bajas de la campaña al enviar avisos de hitos. Los reintentos automáticos terminan 23 horas después del primer momento en que el proveedor pudo haber enviado el correo. El equipo puede comprobar los resultados dudosos antes de volver a enviarlo. [Recuperación del correo](/es/docs/operations/email-system/#recuperación-de-notificaciones-de-pago-interrumpidas)

Las personas operadoras pueden configurar copias cifradas de producción cada cuatro horas, verificar el archivo remoto y seguir un proceso documentado de restauración y conciliación con Stripe. Las copias en otro dispositivo se comprueban contra la suma de verificación del archivo seleccionado. La eliminación por retención y la limpieza de vistas previas validan todo el conjunto revisado antes de borrar registros o copias. Una verificación de respaldo satisfactoria no demuestra que se haya probado una restauración. Consulta [Sistema de correo electrónico](/es/docs/operations/email-system/) y [Copias de seguridad, restauración y recuperación](/es/docs/operations/backup-restore/).

### ¿Para quién es The Pool?

Está diseñado para creadores que desean **apoyo directo a la campaña** sin convertir la experiencia en una plataforma comercial convencional con muchas cuentas. También está diseñado para que las bifurcaciones puedan adaptar el sistema a otros proyectos de crowdfunding de marca.

El contexto público está en [Acerca de The Pool](/es/docs/overview/about-the-pool/) y la superficie de personalización orientada hacia la horquilla está en [Guía de personalización](/es/docs/development/customization-guide/).

### ¿Cómo se construye?

Jekyll genera el sitio público para GitHub Pages. Un Worker de Cloudflare controla los totales del proceso de pago, el almacenamiento de aportes, la administración y la liquidación; Stripe guarda métodos de pago y procesa cobros, y Resend entrega el correo. Podman permite el desarrollo local. Los paquetes fijados de Dust Wave Platform aportan componentes compartidos para pagos, edición de bloques, referencias postales e impuestos, medios y otras funciones; Pool conserva las reglas de campañas y aportes.

Comience con [Acerca de The Pool](/es/docs/overview/about-the-pool/) y [Arquitectura](/es/docs/development/architecture/) para el mapa del sistema.

### ¿Es de código abierto?

Sí. The Pool es **de código abierto** y cuenta con documentación para colaboradores, responsables de mantenimiento y proyectos derivados.

## Ruta de lectura recomendada

1. [Acerca de The Pool](/es/docs/overview/about-the-pool/) para conocer el alcance del producto, el modelo de patrocinadores, la pila y la forma de implementación.
2. [Arquitectura](/es/docs/development/architecture/) para el mapa del sistema y los límites de la arquitectura.
3. [API del Worker](/es/docs/reference/worker-api/) para consultar los contratos de cada ruta y ejemplos de solicitudes y respuestas.
4. [Procesador de pagos](/es/docs/operations/payment-processor/) para pago canónico, webhooks Stripe, liquidación y conciliación.
5. [Deployment](/es/docs/operations/deployment/) para la configuración, las credenciales y el flujo de trabajo de lanzamiento del sitio/Worker.
6. [Panel de administración](/es/docs/operations/admin-dashboard/) cuando edita campañas, configuraciones, complementos, informes, análisis, enlaces de marketing, medios o usuarios.
7. [Guía de pruebas](/es/docs/operations/testing/) antes de enviar cualquier cambio de comportamiento.

## Explorar por sección

Comience con la sección que coincida con el tipo de trabajo que está realizando:

- [Descripción general](/es/docs/overview/) para contexto público, marco de plataforma y páginas de políticas.
- [Desarrollo](/es/docs/development/) para la configuración, arquitectura, personalización, incrustaciones, localización, revisión ética y trabajo de extensión de los contribuyentes.
- [Operaciones](/es/docs/operations/) para Worker y configuración de pagos, correo electrónico, copia de seguridad/recuperación, entornos locales, envío, seguridad, accesibilidad, SEO y preparación para fusión.
- [Referencia](/es/docs/reference/) para notas de la versión, trabajos potenciales, plantillas de procesos compartidos y el mapa fuente de The Pool a marketing.
