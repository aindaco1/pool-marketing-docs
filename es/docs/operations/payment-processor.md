---
title: Procesador de pagos
parent: Operaciones
nav_order: 3
render_with_liquid: false
lang: es
---

# Procesador de pagos

## Última actualización

21 de diciembre de 2026

The Pool utiliza Stripe como procesador de pagos, con Cloudflare Worker como límite canónico de pago, aporte, webhook y liquidación. El sitio público puede recopilar la intención del carrito, pero Worker reconstruye la forma del dinero, crea sesiones Stripe, mantiene los aportes y luego cobra los métodos de pago guardados solo cuando una campaña de todo o nada tiene éxito.

Este documento describe la implementación actual desde la configuración hasta la integración. La conciliación instantánea específica del pago y las puertas requeridas antes de que se reanude la liquidación después de la recuperación se documentan en [BACKUP_RESTORE.md](/es/docs/operations/backup-restore/). También incorpora prácticas relevantes de ingeniería fintech del [Manual de ingeniería fintech](https://w.pitula.me/fintech-engineering-handbook/) de Voytek Pitula como guía operativa para The Pool.

## Modelo actual

The Pool no es una billetera de valor almacenado, un libro de mercado ni un sistema de saldo similar a un banco. Es un sistema de aportaciones de crowdfunding:

- Los patrocinadores guardan una tarjeta a través de Stripe Checkout en modo `setup`.
- Worker almacena registros de aporte en Cloudflare KV después de que Stripe confirma la sesión de configuración.
- Las tarjetas no se cargan en el momento del aporte.
- Después de la fecha límite de la campaña, las campañas financiadas se liquidan mediante la creación de Stripe PaymentIntents fuera de sesión con los métodos de pago guardados.
- Un pago de varias campañas se distribuye en un registro de aporte de alcance de campaña por campaña después de la confirmación.
- El envío, los impuestos y propina de plataforma se cobran en dólares, pero no todos cuentan para el progreso de la financiación de la campaña.

Stripe posee datos de tarjetas y campos de pago sensibles a PCI. The Pool posee la intención de aporte, la contabilidad de campañas, los correos electrónicos, los informes del panel y la orquestación de acuerdos.

## Principios de ingeniería

El código de pago optimiza la aburrida corrección sobre la inteligencia.

### Sin dinero inventado

Los valores monetarios en tiempo de ejecución que ingresan al almacenamiento de aportes, informes, correos electrónicos y solicitudes Stripe se representan como centavos enteros. Los autores de campañas y los archivos de configuración pueden usar dólares o tarifas por usabilidad, pero los registros Worker y las llamadas al procesador usan centavos en el límite.

Reglas para un nuevo código de pago:

- No almacene los montos prometidos como flotaciones.
- Empareja cada cantidad con su significado: `subtotal`, `tax`, `shipping`, `tipAmount`, `amount`.
- Mantenga explícitos los supuestos monetarios. El despliegue actual está orientado al USD; no introduzca silenciosamente campos multidivisa.
- Redondee solo en límites controlados y luego almacene el valor del centavo redondeado.
- El progreso de la campaña utiliza el subtotal de la campaña, no el importe total cobrado.

### Ningún estado perdido

El Worker debe poder explicar qué sucedió con un aporte incluso cuando una devolución de llamada externa se retrasa, se duplica o se vuelve a intentar.

Superficies del estado actual:

- `pledge:{orderId}` almacena el registro de aporte y `history`.
- `campaign-pledges:{slug}` indexa los ID de pedidos para informes, liquidaciones, reposiciones y lecturas de paneles.
- `stats:{slug}` y `tier-inventory:{slug}` son proyecciones reconstruibles.
- `stripe-event:{event.id}` evita el procesamiento de webhooks duplicados.
- `processor-event:v1:*` conserva la evidencia de solicitud/webhook redactada de Stripe durante 400 días.
- `checkout-intent:{orderId}` almacena el manifiesto de pago utilizado para conservar los pagos empaquetados.
- `settlement-job:{slug}` realiza un seguimiento del progreso de la liquidación por lotes.
- `settlement-group:v1:{slug}:*` registra el estado de precarga duradera para un grupo determinista de carga de campaña/patrocinador.
- `reconciliation-break:v1:{slug}:*` registra diferencias explícitas abiertas o resueltas entre la verdad del aporte, el trabajo de liquidación y Stripe.
- Los resúmenes de observabilidad del rendimiento y webhooks se encuentran en `PLEDGES` KV para que los revise el operador.

El sistema actual no mantiene un libro de doble entrada. Si The Pool posteriormente mantiene saldos, divide pagos, admite reembolsos o maneja movimientos de dinero entre múltiples partes, agregue un verdadero libro de contabilidad de solo anexos con saldos derivados en lugar de extender las proyecciones de aportes a la verdad contable.

### Sin confianza ciega

El navegador, la orden de entrega del webhook Stripe y el éxito de la API externa se tratan como entradas que no son de confianza.

Controles actuales:

- `/checkout-intent/start` reconstruye totales a partir de artículos de carrito propios, definiciones de campaña, reglas de envío, resultados del proveedor de impuestos y límites de propinas configurados.
- Los tokens de intención de pago están firmados por HMAC y son de corta duración.
- La reserva y liquidación de nivel limitado se serializan a través de Durable Objects.
- Las firmas del webhook Stripe se verifican en el cuerpo de la solicitud sin formato.
- Las llamadas Stripe utilizan claves de idempotencia donde la ejecución repetida podría crear un movimiento de dinero duplicado.
- La API Stripe solicita fijar `2026-02-25.clover` hasta que una actualización probada intencional cambie la constante del cliente compartido.
- La liquidación utiliza claves de idempotencia deterministas por grupo de carga de campaña/patrocinador.
- Las respuestas de pago confidenciales son `private, no-store`.
- Las rutas POST de pago y pago requieren el origen del sitio confiable.

## Configuración

Utilice el asistente de configuración de repositorio raíz siempre que sea posible:

```bash
npm run setup:deploy -- --mode=local
npm run setup:deploy -- --mode=production --dry-run
```

El asistente sincroniza la configuración pública en Worker, crea o reutiliza espacios de nombres KV, verifica las CLI del proveedor cuando es posible y escribe secretos solo después de la confirmación.

### Enlaces Worker necesarios

Los entornos de producción y desarrollo Worker necesitan:

- `PLEDGES` KV espacio de nombres
- `RATELIMIT` KV espacio de nombres
- Encuadernación `CHECKOUT_INTENTS` Durable Object
- Encuadernación `TIER_INVENTORY_COORDINATOR` Durable Object
- Encuadernación `SETTLEMENT_COORDINATOR` Durable Object

`VOTES` no es específico de pago, pero la mayoría de las implementaciones completas también lo configuran.

### Configuración pública

Estos valores no son secretos y se encuentran en `_config.yml`, luego se reflejan en `worker/wrangler.toml` a través de `npm run sync:worker-config`:

- `platform.site_url` -> `SITE_BASE`
- `platform.worker_url` -> `WORKER_BASE`
- `platform.timezone` -> `PLATFORM_TIMEZONE`
- `checkout.stripe_publishable_key` -> `STRIPE_PUBLISHABLE_KEY`
- `pricing.sales_tax_rate` -> `SALES_TAX_RATE`
- `pricing.default_tip_percent` -> `DEFAULT_PLATFORM_TIP_PERCENT`
- `pricing.max_tip_percent` -> `MAX_PLATFORM_TIP_PERCENT`
- `tax.*` -> `TAX_*`
- `shipping.*` -> `SHIPPING_*` y `USPS_*`

Las claves publicables de Stripe son visibles para el navegador y pueden almacenarse en config o Worker vars. Las claves secretas y los secretos de webhooks no se deben almacenar en `_config.yml`.

### Secretos requeridos

Los secretos del desarrollo local viven en `worker/.dev.vars` ignorados. Los secretos de producción pertenecen a los secretos Cloudflare Worker:

```bash
wrangler secret put STRIPE_SECRET_KEY_LIVE
wrangler secret put STRIPE_SECRET_KEY_TEST
wrangler secret put STRIPE_WEBHOOK_SECRET_LIVE
wrangler secret put STRIPE_WEBHOOK_SECRET_TEST
wrangler secret put CHECKOUT_INTENT_SECRET
wrangler secret put MAGIC_LINK_SECRET
wrangler secret put ADMIN_SECRET
wrangler secret put ADMIN_SESSION_SECRET
wrangler secret put RESEND_API_KEY
```

Secretos de alcance recomendados:

```bash
wrangler secret put ADMIN_SETTLEMENT_SECRET
wrangler secret put ABANDONED_CART_TOKEN_SECRET
wrangler secret put TURNSTILE_SECRET_KEY
```

Secretos de proveedor opcionales:

```bash
wrangler secret put USPS_CLIENT_SECRET
wrangler secret put ZIP_TAX_API_KEY
```

Cuando un flujo de trabajo de acciones GitHub llama a la liquidación u otras rutas protegidas, agregue también el secreto de alcance coincidente a los secretos del repositorio GitHub. Los secretos del repositorio GitHub no se convierten automáticamente en secretos de tiempo de ejecución de Worker.

### Stripe Webhooks

Cree puntos finales de webhook Stripe para el modo de prueba y en vivo.

Punto final de producción:

```text
https://worker.example.com/webhooks/stripe
```

Eventos:

- `checkout.session.completed`
- `payment_intent.payment_failed`

Copie cada secreto de firma de endpoint en el secreto Worker correspondiente:

- `STRIPE_WEBHOOK_SECRET_TEST`
- `STRIPE_WEBHOOK_SECRET_LIVE`

Para trabajo local, prefiera:

```bash
./scripts/dev.sh --podman
```

Esa ruta puede ejecutar el oyente Stripe, reenviar eventos a `127.0.0.1:8787/webhooks/stripe` y escribir el valor `whsec_...` del oyente en `worker/.dev.vars`.

## Integración de pago

### 1. Carro del navegador

El sitio estático posee la interfaz de usuario del carrito y almacena la estructura del carrito. Puede recopilar selecciones de contactos, envíos, facturación, propinas y carritos, pero no decide los totales finales.

El navegador llama:

```text
POST /checkout-intent/start
```

Los campos importantes incluyen:

- `campaignSlug`
- `items`
- `email`
- `tipPercent`
- `shippingAddress`
- `billingAddress`
- `shippingOption`
- `abandonedCartConsent`

### 2. Canonicalización Worker

El Worker reconstruye el pedido a partir de entradas confiables:

- definiciones de niveles de campaña
- complementos de campaña y complementos de plataforma
- artículos de soporte y cantidades personalizadas
- estado de campaña y puertas de umbral
- disponibilidad de nivel limitado
- ajustes preestablecidos de envío y USPS/política alternativa
- resultado del proveedor de impuestos
- límites de punta configurados

El manifiesto de pago resultante almacena valores de centavos y un hash del carrito canónico. Para un inventario limitado, Worker reserva niveles escasos a través del Durable Object por campaña antes de crear la sesión Stripe.

### 3. Sesión de configuración de Stripe

El Worker crea una sesión de pago Stripe en modo `setup`. La ruta normal devuelve un arranque de pago en el sitio personalizado:

```json
{
  "checkoutUiMode": "custom",
  "sessionId": "cs_test_...",
  "clientSecret": "cs_test_..._secret_...",
  "publishableKey": "pk_test_...",
  "orderId": "pool-intent-..."
}
```

Si el pago personalizado no está disponible porque falta la clave publicable, Worker recurre a una URL de pago Stripe alojada en lugar de fallarle al soporte.

Las nuevas sesiones de aporte personalizadas dejan `customer_email` sin configurar para que el campo de contacto en el sitio pueda proporcionar y corregir el correo electrónico a través de Stripe.js antes de la confirmación. El navegador proporciona su borrador de correo electrónico cuando se abre la interfaz de usuario de pago para que Stripe Link pueda reconocer a los usuarios que regresan antes de que elijan un método de pago. Las sesiones de pago alojadas usadas como alternativa aún reciben `customer_email`. El asistente del navegador compartido lee la sesión actual de Stripe y omite `updateEmail` cuando la dirección ya coincide; Stripe bloquea los correos electrónicos preestablecidos en el momento de la creación, incluidos los clientes existentes utilizados para las actualizaciones de tarjetas. Una dirección diferente aún pasa por la validación Stripe y los errores del proveedor siguen siendo visibles.

Los metadatos de la sesión Stripe incluyen un contexto de orden e integridad como:

- `orderId`
- `campaignSlug`
- `checkoutProvider`
- `checkoutNonce`
- `checkoutCartHash`
- `amountCents`
- `tipPercent`
- `hasPhysical`
- `preferredLang`

### 4. Finalización y webhook

Stripe envía `checkout.session.completed`. El Worker:

1. Lee el cuerpo de la solicitud sin formato.
2. Verifica la firma Stripe con el secreto del webhook correcto.
3. Comprueba la idempotencia de `stripe-event:{event.id}`.
4. Recupera los detalles de la sesión Stripe, SetupIntent, cliente y método de pago según sea necesario.
5. Carga el manifiesto de pago guardado.
6. Verifica la cotización Worker guardada con el hash de metadatos Stripe, incluida la opción de envío.
7. Serializa la finalización del webhook/recuperación por pedido a través de `CHECKOUT_INTENTS` y conserva un registro `pledge:{orderId}` por campaña con los totales de cotización aceptados.
8. Actualiza índices y proyecciones de campaña.
9. Confirma reservas de nivel limitado.
10. Envía un correo electrónico de confirmación al colaborador a través de Resend.
11. Elimina o marca el estado de pago/recordatorio transitorio.
12. Marca el evento Stripe procesado solo después de que la persistencia sea exitosa.

Esto hace que los webhooks duplicados sean seguros y que los fallos transitorios se puedan volver a intentar.

La finalización en el navegador y en el webhook utilizan las mismas claves de idempotencia para crear el cliente y asociar el método de pago. Si un método guardado ya pertenece a un cliente de Stripe, Pool reutiliza la asociación. Si Stripe devuelve `idempotency_key_in_use` y la consulta inmediata no encuentra un cliente asociado, Pool espera un segundo y vuelve a consultar el método de pago una vez. Si todavía no puede verificar la asociación, deja el aporte sin guardar y devuelve un error para que se pueda reintentar la finalización.


El sidecar de pago personalizado también tiene una ruta de recuperación protegida:

```text
POST /checkout-intent/complete
```

Esa ruta recupera la sesión Stripe existente y crea el aporte si el webhook se retrasa o se pierde, en producción o desarrollo. Tiene control de origen, alcance de pedido y límite de reintentos. Su exitosa respuesta de persistencia es autoritaria; el navegador no requiere una segunda lectura KV eventualmente consistente para mostrar éxito. Una finalización simultánea devuelve un conflicto que se puede volver a intentar. El coordinador por pedido conserva la evidencia de finalización durante 24 horas y expira su almacenamiento mediante alarma.

La configuración de la tarjeta no autoriza un total diferente. La finalización utiliza la cotización guardada verificada en lugar de volver a calcular los impuestos/envío desde la dirección más completa de Stripe o una respuesta modificada del proveedor. Las nuevas cotizaciones de pago conservan la dirección de envío proporcionada y utilizan su destino fiscal completo. Cumplimiento lee tanto `collected_information.shipping_details` como `shipping_details` heredado, con la dirección guardada como alternativa. Para sesiones de configuración personalizadas que omiten el envío desde la representación API actual, la recuperación recupera la misma sesión utilizando la representación `2022-11-15` heredada del webhook; Esta es una excepción de compatibilidad de solo lectura para el pin API predeterminado.

Cuando Stripe devuelve un ID de sesión, el formulario de pago y la página de resultado solicitan la finalización de inmediato. Si ya existe el aporte o se confirmó el conjunto de aportes y coincide el ID de sesión guardado, el sistema puede confirmar el resultado con los datos almacenados. Si el resultado es incierto, el navegador consulta el resumen del pedido por si un webhook completó la operación en paralelo. Si la URL de retorno solo contiene un ID de pedido, se consulta directamente el resumen. La página de resultado realiza las comprobaciones automáticas antes de mostrar el botón de consulta manual, la referencia y el contacto de soporte. Durante la comprobación, el panel de pago muestra el estado justo debajo del resumen del aporte. Tras 20 segundos de comprobación continua, el panel y la página de retorno muestran **La confirmación está tardando más de lo habitual** y siguen consultando el mismo aporte. En cuanto se verifica que el aporte quedó guardado, aparece la confirmación. Si las comprobaciones automáticas terminan sin confirmarlo, se habilita de inmediato **Revisar estado del aporte**, incluso si aún no han pasado 20 segundos. Una consulta manual reinicia el temporizador. En ambas vistas, el indicador de actividad respeta la preferencia de movimiento reducido y desaparece al finalizar la comprobación.

El navegador conserva la referencia del pedido o sesión y los identificadores y cantidades de las líneas del carrito enviado durante un máximo de 24 horas en el almacenamiento de sesión de esa pestaña. Los reintentos automáticos limitados y **Revisar estado del aporte** retoman el mismo pedido sin volver a solicitar la confirmación a Stripe ni iniciar otro proceso de pago. Si el estado sigue sin resolverse, se indica que el aporte sigue sin confirmar y que no hubo ningún cobro al guardar la tarjeta. También aparecen la referencia y el contacto de soporte configurado. Este estado se conserva al cerrar y volver a abrir el panel o al recargar la pestaña. Cerrar el panel libera las reservas de inventario limitado y mantiene el plazo de validez de 24 horas de la cotización para los webhooks que lleguen con retraso.

Las páginas de resultado en inglés y español ocultan el mensaje de éxito y conservan el carrito hasta que se recibe un comprobante de finalización o se dispone de un resumen guardado. Tras la confirmación, el navegador descuenta del carrito compartido las cantidades enviadas. Una marca de revisión actualiza las pestañas abiertas y las páginas que se recuperan con el botón Atrás. Los artículos añadidos después del envío siguen disponibles. La marca compartida no contiene datos del patrocinador ni de Stripe. Las URL de retorno de Stripe incluyen el ID de la sesión existente para poder recuperarla. La página lo elimina de la barra de direcciones y conserva la referencia en la misma pestaña. Si falta el manifiesto propio del pedido o ha caducado, la operación se detiene para evitar recalcular los totales con la configuración actual.

Para un incidente, inspeccione el estado de la sesión de configuración de Stripe, los registros de aporte canónicos y los resultados del webhook por separado. Varias sesiones de configuración pueden ser intentos repetidos de un aporte prevista. No recupere cada sesión a ciegas: primero concilie el pedido previsto, el total cotizado, los registros existentes y el inventario. Nunca cree un cargo para reparar la confirmación de pago.

## Administrar tarjeta de aporte y actualización

Los patrocinadores gestionan los aportes a través de enlaces mágicos con alcance de pedido, no cuentas.

Llamada de actualizaciones de métodos de pago:

```text
POST /pledge/payment-method/start
```

El Worker crea otra sesión de pago Stripe en modo de configuración. En el modo personalizado, el modo Administrar aporte monta la interfaz de usuario de pago seguro de Stripe en el sitio. Luego, el webhook actualiza los ID de cliente/método de pago del aporte almacenado.

Si la campaña financiada ya terminó y el aporte en estado `payment_failed` admite un nuevo intento, el Worker vuelve a intentar el cobro fuera de sesión en cuanto se guarda el nuevo método de pago. En los [pares de aportes corregidos](#recuperar-uno-de-dos-aportes-fallidos) se bloquean las actualizaciones de tarjeta y los reintentos automáticos.

## Liquidación

La liquidación se ejecuta solo después de que haya pasado la fecha límite de la campaña en la zona horaria configurada de la plataforma y la campaña esté financiada.

Ruta preferida:

```text
POST /admin/settle-dispatch/:slug
POST /admin/settle-batch
```

Comportamiento actual:

- `SETTLEMENT_COORDINATOR` bloquea una campaña a la vez.
- `settlement-job:{slug}` realiza un seguimiento del progreso por lotes.
- Cada lote procesa un conjunto limitado de ID de orden de aporte.
- Los ID de los pedidos de lotes deben ser distintos. los aportes se releen bajo el candado de campaña;
los aportes ya cobradas y canceladas se excluyen antes de la agrupación.

- los aportes activos no cobradas se agrupan por correo electrónico de apoyo dentro de la campaña.
- Se utiliza el método de pago guardado más reciente para el grupo de apoyo/campaña.
- Worker crea un PaymentIntent Stripe fuera de sesión por grupo de apoyo/campaña.
- Las claves de idempotencia Stripe son deterministas para el grupo de carga de campaña/patrocinador.
- Antes de llamar a Stripe, `settlement-group:v1:*` persiste como `submitted`; Los ID y estados del procesador exitoso se vuelven a escribir en el mismo registro.
- Los reintentos dentro del horizonte de idempotencia de 24 horas Stripe reutilizan la misma clave. Un PaymentIntent almacenado correctamente se recupera en lugar de volver a crearse.
- Un intento de no respuesta de más de 23 horas se convierte en `needsAttention`; El acuerdo no inventa una nueva clave ni recarga ciegamente al patrocinador.
- `settlement-job:{slug}` almacena el punto de control del lote actual antes del autodespacho y marca las reanudaciones obsoletas para evidencia del operador.
- Los aportes exitosos están marcados como `charged`.
- Los aportes fallidos se marcan como `payment_failed` y se envían por correo electrónico un enlace de Tarjeta de actualización.
- `campaign-charged:{slug}` se escribe sólo cuando no queda ningún aporte activo sin resolver.

La ruta de liquidación monolítica heredada todavía existe para casos pequeños/manuales:

```text
POST /admin/settle/:slug
```

Utilice `ADMIN_SETTLEMENT_SECRET` para la automatización de liquidación cuando esté configurado. Es más estrecho que `ADMIN_SECRET`.

### Reparar un enlace de cliente perdido

`POST /admin/backfill-customers/:slug` requiere autorización administrativa y comparte el bloqueo de liquidación de la campaña. Solo repara aportes activos, sin cobrar, que tienen un método de pago guardado pero carecen de identificador de cliente. Conserva el resto de cada registro de aporte.

Para un conjunto ya investigado, envía `orderIds` (entre 1 y 5 identificadores de esa campaña), `existingOnly: true` y `dryRun: true`. La respuesta muestra el cliente ya vinculado a cada método de pago en Stripe. Una simulación no crea clientes, vincula métodos ni realiza cobros. Si falta la vinculación, devuelve un error que requiere investigación. Repite con `dryRun: false` para guardar únicamente los vínculos verificados. `existingOnly: true` impide crear clientes durante la reparación; si se omite, permite crearlos cuando el método de pago realmente no está vinculado.

Antes de la liquidación, concilie cada pedido seleccionado con los pagos de Stripe y los grupos de liquidación persistentes, incluidos los pedidos pagados por separado para el mismo correo electrónico. Obtenga una vista previa de la lista de pedidos exacta con `/admin/settle-batch` y `dryRun: true`, luego envíe la misma lista. La reparación en sí no cobra ni envía correos electrónicos. La liquidación normal pone en cola los recibos en caso de éxito o un correo electrónico de actualización de la tarjeta en caso de error en el pago.

## Modelo de datos

### Registro de aporte

Los campos persistentes de subtotal, impuestos, envío, monto de propina y total son centavos enteros:

```json
{
  "orderId": "pool-intent-abc123",
  "email": "supporter@example.com",
  "campaignSlug": "hand-relations",
  "subtotal": 5000,
  "tax": 394,
  "shipping": 300,
  "tipPercent": 5,
  "tipAmount": 250,
  "amount": 5944,
  "currency": "usd",
  "valueTime": "2026-01-15T12:00:00Z",
  "bookedAt": "2026-01-15T12:00:01Z",
  "stripeCustomerId": "cus_...",
  "stripePaymentMethodId": "pm_...",
  "stripeSetupIntentId": "seti_...",
  "pledgeStatus": "active",
  "charged": false,
  "history": [
    {
      "type": "created",
      "subtotal": 5000,
      "tax": 394,
      "shipping": 300,
      "tipAmount": 250,
      "amount": 5944,
      "at": "2026-01-15T12:00:00Z"
    }
  ]
}
```

los aportes cargados también pueden almacenar datos financieros Stripe reales:

- `stripePaymentIntentId`
- `stripeChargeId`
- `stripeBalanceTransactionId`
- `stripeFinancials.grossAmount`
- `stripeFinancials.feeAmount`
- `stripeFinancials.netAmount`
- `stripeFinancials.source`

Los análisis del panel prefieren datos reales de transacciones de saldo Stripe cuando están presentes y etiquetas de estimaciones cuando faltan datos reales.

Los registros más antiguos sin `currency` se leen como USD. Esta es una compatibilidad predeterminada, no compatibilidad con múltiples monedas. `valueTime` describe cuándo ocurrió el evento de soporte/procesador, `bookedAt` describe la persistencia de Worker y `processorAvailableAt` se completa solo cuando los datos del saldo de Stripe exponen el tiempo de disponibilidad.

### Artículos de aporte e historial

los aportes pueden almacenar `tierId` / `tierQty`, `additionalTiers` (`id`, `qty`), `supportItems` (`id`, dólar `amount`), dólar `customAmount` y `bundleAddOns`. El `tipPercent` seleccionado está separado del centavo entero `tipAmount`. El pago de varias campañas crea registros separados con alcance de campaña. [Productos complementarios](/es/docs/development/add-on-products/) define la identidad del producto/variante y la regla histórica guardada `unitPrice` para selecciones sin cambios.

Las entradas del historial registran el nivel/estado del complemento del evento y la marca de tiempo ISO `at`:

|Campo|Significado|
| --- | --- |
|`type`|`created`, `modified` o `cancelled`|
|`subtotal` / `subtotalDelta`|Subtotal completo creado o cambio posterior en centavos|
|`tipAmount` / `tipAmountDelta`, `tipPercent`|Valor/cambio de propina en centavos y porcentaje seleccionado|
|`tax` / `taxDelta`, `shipping` / `shippingDelta`|Componentes de carga almacenados o cambios en centavos|
|`amount` / `amountDelta`|Total que incluye impuestos, envío y propina, o el cambio en ese total|
|`tierId`, `tierQty`, `additionalTiers`, `customAmount`, `bundleAddOns`|Selección de artículos después del evento.|

Las modificaciones conllevan deltas positivas o negativas; la cancelación revierte los montos prometidos. [Los informes del panel](/es/docs/operations/admin-dashboard/#informes) explican las filas del libro mayor, el cumplimiento del estado actual y la división campaña/plataforma.

### Registros de proyección

Estos son estados útiles, pero no son verdad contable:

- `stats:{slug}`
- `tier-inventory:{slug}`
- `campaign-pledges:{slug}`
- `add-on-inventory-sold:v1`

Utilice comprobaciones de deriva de proyección antes de la reparación:

```bash
./scripts/check-projections.sh
./scripts/check-projections.sh --podman
```

O llama:

```text
POST /stats/:slug/check
POST /admin/projections/check
```

### Lo que no se almacena

The Pool no almacena:

- números de tarjeta
- CVV
- Contenido sin formato del formulario de pago Stripe
- libros de contabilidad completos del procesador de pagos
- saldos permanentes

La implementación actual no conserva las cargas útiles del webhook Stripe sin procesar. Verifica el cuerpo sin formato, almacena ID/estado/cronograma e intención de solicitud redactada, y recupera objetos Stripe nuevamente cuando se necesita recuperación o reposición. Las filas del diario del procesador excluyen datos de tarjetas, direcciones, cargas útiles de metadatos sin procesar y direcciones de correo electrónico de los patrocinadores.

## Operaciones

### Observabilidad del webhook

Usar:

```text
GET /admin/observability/webhooks?days=2
```

O:

```bash
ADMIN_SECRET=... ./scripts/check-observability.sh --local
```

Revise entregas duplicadas, errores de firma, discrepancias de modo, eventos omitidos y resultados recientes.

### Webhook local perdido

Si el pago local se completó en Stripe pero no aparece ningún aporte:

1. Verifique el reenvío CLI de Stripe.
2. Confirme que el `STRIPE_WEBHOOK_SECRET*` local coincida con el oyente en ejecución.
3. Deje que el sidecar de pago vuelva a intentar `/checkout-intent/complete`.
4. Si es necesario, recupérelo manualmente:

```bash
curl -X POST http://localhost:8787/admin/recover-checkout \
  -H 'Authorization: Bearer YOUR_ADMIN_SECRET' \
  -H 'Content-Type: application/json' \
  -d '{"sessionId":"cs_test_..."}'
```

### Stripe Relleno financiero

Para aportes cargados más antiguas a las que les faltan detalles de transacción de saldo, los superadministradores pueden usar:

```text
POST /admin/analytics/stripe-financials/backfill
```

El relleno utiliza índices de aportes de campaña y búsquedas agrupadas de Stripe PaymentIntent. No escanea todo el espacio de nombres KV durante el funcionamiento normal.

### Lista de verificación de reconciliación

La conciliación se ejecuta diariamente en modo en vivo cuando `PAYMENT_RECONCILIATION_ENABLED=true` y puede ser invocada por un superadministrador:

```text
GET  /admin/reconciliation/:slug
POST /admin/reconciliation/:slug
```

Utiliza `campaign-pledges:{slug}` y recuperaciones limitadas de PaymentIntent. Detecta aportes cobradas a las que les falta un PaymentIntent, discrepancias cobradas/no exitosas, intenciones exitosas pero no reservadas, diferencias de monto/moneda, objetos de procesador no disponibles y trabajos de liquidación obsoletos. Las diferencias actuales son `open`; una pausa antigua que no aparece en una ejecución posterior se marca como `resolved`, lo que conserva la primera/última vista y el recuento de ocurrencias.

Una ruptura crítica abierta es evidencia para detener e investigar, no autoridad para crear un cargo de reemplazo. La recuperación manual de carga ambigua permanece deshabilitada hasta que dos operadores superadministradores distintos estén disponibles para un control real del fabricante/verificador.

Antes y después de la liquidación:

- Confirme que la campaña haya superado la fecha límite en `PLATFORM_TIMEZONE`.
- Realice un ensayo de liquidación cuando sea posible.
- Verifique la deriva de la proyección.
- Revise la observabilidad del webhook.
- Ejecute la conciliación de pagos de campaña y revise las rupturas críticas abiertas.
- Revisar los grupos de liquidación `submitted` de más de 23 horas; verifique Stripe directamente antes de cualquier intervención de código o datos.
- Verifique las filas `payment_failed` y los correos electrónicos de reintento del colaborador.
- Rellene los datos financieros de Stripe cuando los análisis necesiten tarifas/valores netos reales.
- Compare los informes CSV del panel con los resultados del script de aporte/cumplimiento para trabajos de cumplimiento de alto riesgo.

## Pruebas

Controles locales rápidos:

```bash
npm run test:unit
npm run test:security
npx vitest run tests/unit/stripe-client.test.ts tests/unit/email-outbox.test.ts tests/unit/worker-ops-integrity.test.ts
```

Cheques centrados en el pago:

```bash
npm run release:payment-smoke -- --no-dev-vars
npx vitest run \
  tests/unit/checkout-intent.test.ts \
  tests/unit/settlement.test.ts \
  tests/unit/worker-business-logic.test.ts \
  tests/unit/worker-ops-integrity.test.ts
```

Ayudantes locales de flujo completo:

```bash
./scripts/dev.sh --podman
./scripts/test-checkout.sh --podman
./scripts/smoke-pledge-management.sh --podman
./scripts/check-projections.sh --podman
```

Para obtener evidencia de divulgación local que ejerza rutas de aporte mutables sin enviar un correo electrónico:

```bash
PAYMENT_SMOKE_ALLOW_MUTATION=1 \
PAYMENT_SMOKE_WORKER_URL=http://127.0.0.1:8787 \
PAYMENT_SMOKE_SITE_URL=http://127.0.0.1:4000 \
POOL_EMAIL_DRY_RUN=true \
npm run release:payment-smoke -- --local-mutation
```

El humo de pago rechaza la producción de hosts The Pool en busca de evidencia de mutación a menos que se establezca explícitamente `PAYMENT_SMOKE_ALLOW_PRODUCTION=1`.

Tarjetas de prueba manuales Stripe:

- éxito: `4242 4242 4242 4242`
- 3D Seguro: `4000 0000 0000 3220`
- Tarjetas rechazadas/fallidas: utilice el catálogo actual de tarjetas de prueba Stripe

Para el comportamiento del procesador, prefiera el modo de prueba Stripe y la CLI Stripe en lugar de las cargas útiles de webhook creadas manualmente. Los entornos sandbox son útiles, pero no reemplazan la verificación de firmas, las pruebas de idempotencia y las comprobaciones de recuperación/conciliación.

## Documentos relacionados

- [ARQUITECTURA.md](/es/docs/development/architecture/)
- [SEGURIDAD.md](/es/docs/operations/security/)
- [PRUEBA.md](/es/docs/operations/testing/)
- [PANEL.md](/es/docs/operations/admin-dashboard/)
- [CORREO ELECTRÓNICO.md](/es/docs/operations/email-system/)
- [trabajador/README.md](/es/docs/operations/worker/)


## Pago integrado editable y funciones compartidas

El proceso de pago integrado mantiene los campos de contacto y dirección montados mientras prepara el pago. Los datos completos activan la preparación tras una breve pausa. Los campos de pago aparecen debajo y se desplazan a la vista una sola vez por visita, sin mover el foco del teclado; las ediciones posteriores conservan la posición de desplazamiento. Los conflictos entre código postal y estado aparecen una sola vez junto a los campos, y las correcciones de ciudad son opcionales. Un correo o código postal incompleto nunca prepara el pago. Editar datos ya preparados invalida la preparación anterior, espera la liberación de las reservas y prepara los nuevos datos. Las consultas preliminares de impuestos y envío se ejecutan en paralelo y comparten solicitudes pendientes idénticas. No bloquean los nuevos campos de pago; la confirmación permanece desactivada mientras se actualizan los totales preliminares. El Worker calcula los totales canónicos antes de crear cada sesión de configuración. El componente de pago monta los Payment Elements antes de esperar las acciones de sesión de Stripe, solapando las descargas y el renderizado con la carga de sesión. Si esta falla, desmonta los elementos antes de iniciar la liberación y el reintento existentes. Para habilitar la confirmación también se requiere el evento `ready` del Payment Element y la sincronización completa del contacto. Una llamada de montaje completada no habilita por sí sola Guardar. El panel muestra el mensaje localizado de carga mientras Stripe renderiza; un evento `loaderror` activa la liberación de reservas y el reintento. Se ignoran los eventos de configuraciones obsoletas. Las notificaciones del almacén de estado no reinician un montaje en curso solo porque su contenedor siga vacío.

Abrir el carrito carga Stripe.js inmediatamente, inicializa la clave pública configurada y precarga el SDK de Checkout con una promesa pendiente del secreto del cliente. Entrar directamente al proceso de pago también lo precarga cuando un flujo restaurado omite el carrito. Esta precarga no crea sesiones en el servidor ni Payment Elements especulativos. Una configuración canónica válida consume esa preparación una sola vez y proporciona su secreto; las sesiones posteriores reciben preparaciones nuevas. Una precarga sin usar no contiene datos del cliente y puede servir en una visita posterior dentro de la misma página. Los fallos de inicialización del SDK permiten reintentar. Platform site-shell comparte la carga de scripts y la reutilización de instancias del SDK por clave e idioma; Pool conserva la preparación de Checkout, los Elements, las sesiones y la confirmación. Las compilaciones locales de prueba deben usar en `_config.local.yml` la misma clave pública de prueba que su Worker. Las descargas de Stripe aún pueden retrasar el renderizado en una conexión lenta o sin caché. Las respuestas tardías de consulta o preparación no reemplazan los datos actuales. Los errores del proveedor siguen visibles y ofrecen un reintento explícito, sin bucles automáticos.

Platform site-shell gestiona la validez del correo y código postal, la espera tras las ediciones, el rechazo de consultas obsoletas, las firmas de los datos y el desplazamiento inicial a los campos de pago. Platform tax-core mantiene las referencias postales y de tasas locales; design-core proporciona campos móviles con texto de al menos 16px. Cada consumidor conserva su formulario, mensajes localizados, rutas, totales canónicos y recuperación.

Pool sigue usando sesiones de Stripe Checkout en modo de configuración y solo confirma el aporte cuando la configuración de la tarjeta se completa. Preparar o volver a preparar el pago no cobra ni confirma un aporte. La recuperación de confirmación conserva su comportamiento de solo lectura e idempotencia; la liquidación de campañas y las reservas siguen siendo responsabilidad de Pool. No se utiliza el flujo de PaymentIntent de Store. Si falla la liberación de una reserva, se bloquea una nueva preparación y se permite reintentar desde el mismo formulario.


### Retirar un duplicado impagado tras el cierre de la campaña

Un superadministrador con sesión iniciada puede enviar una solicitud POST a `/admin/reconciliation/<campaign>/withdraw-duplicate` con la cabecera CSRF del panel. Indica el `orderId` del pedido posterior, el `keptOrderId` del pedido pagado, el `expectedAmount` en centavos y el valor `preview` en `mode`. Antes de usar `apply`, confirma la solicitud del patrocinador y concilia los historiales completos de pago de ambos clientes en el entorno de producción de Stripe. Si hay un segundo pago confirmado o dudoso, se requiere una conciliación aparte. Mientras mantiene el bloqueo de liquidación de la campaña, el Worker comprueba el cobro realizado, los grupos de liquidación fallidos, las sesiones de pago abiertas, los avisos de fallo en cola, la coincidencia de las selecciones y que la campaña siga financiada. Si la recompensa tiene existencias limitadas, revisa el inventario por separado.

Al retirar el duplicado, el sistema registra la cancelación y quién la realizó, excluye el duplicado del cobro y de la preparación de pedidos en curso y corrige los totales afectados. Si se interrumpió la actualización de las proyecciones, un nuevo intento la completa. Concilia por separado las exportaciones anteriores. Las actualizaciones de tarjeta de cada pedido y las notificaciones de fallos omiten los aportes en estado terminal. Para retirar el duplicado solo se hacen consultas de lectura en Stripe.

### Recuperar uno de dos aportes fallidos

Si el patrocinador confirmó que quiere conservar la recompensa del primer pedido, inicia sesión como superadministrador, selecciona la campaña en **Reportes** y abre **Resolver dos aportes fallidos**. Revisa el correo, ambos totales y la propina que se conservará. Verifica el recibo original y los historiales de ambos clientes. La revisión previa exige dos pedidos fallidos con la misma recompensa, dirección de entrega (salvo el nombre del destinatario), envío e impuestos. Solo puede variar la propina. Un pago dudoso, otra sesión de pago abierta o un historial incompleto bloquean la operación.

Antes de modificar el registro contable, la corrección reserva ambos identificadores en el coordinador de liquidación de la campaña. Deja pendiente el primer pedido, cancela el segundo y corrige los índices y los totales. Revisa los pedidos en preparación y corrige por separado las listas de empaque que ya hayas exportado. La pausa bloquea los cobros automáticos, las actualizaciones de tarjeta, las respuestas tardías de operaciones anteriores y los recordatorios nuevos. Los aportes de los demás patrocinadores se siguen liquidando.

Al aplicar la corrección se crea una única sesión de Stripe Checkout alojada en Stripe, solo para tarjetas y por el importe original. Si se repite la operación, se puede recuperar la misma sesión abierta. Mantén la URL en privado. Para cobrar en el sitio, selecciona **Enviar correo de pago**. El enlace firmado del correo abre la página Gestionar aporte. Ni el envío del correo ni la apertura de la página inician otra sesión.

Al seleccionar **Pagar**, el Worker verifica el pedido exacto, el importe original, la financiación de la campaña, la cancelación del duplicado, el bloqueo del coordinador y el historial de Stripe. Cierra la sesión alojada antes de abrir una sesión personalizada que solo admite tarjetas. En esta sesión se desactiva el registro en Link para poder pagar sin que se solicite un número de teléfono. Si el pago ya se completó, hay otra sesión en conflicto o no se puede confirmar la caducidad, se bloquea el reemplazo. El coordinador guarda la sesión anterior antes de crear la nueva y el ID verificado de la nueva antes de mostrar el formulario. Si la creación se interrumpe, se puede reanudar con la misma clave de idempotencia de Stripe durante un máximo de 23 horas. Al volver a abrir un formulario vigente se reutiliza su sesión. Solo se puede sustituir una sesión si se verifica que caducó sin pago. Mantén en pausa los casos dudosos hasta conciliarlos.

El patrocinador confirma expresamente el importe en la página. El webhook firmado de finalización comprueba la vinculación de la sesión, el total, el cliente y el éxito del pago. Registra una única liquidación y pone en cola el recibo sin duplicarlo. El navegador espera a que se actualice el registro contable. Verifica el pago y la preparación del pedido antes del envío.
