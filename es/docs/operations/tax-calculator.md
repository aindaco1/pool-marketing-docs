---
title: Calculadora de impuestos
parent: Operaciones
nav_order: 12
render_with_liquid: false
lang: es
---

# Calculadora de impuestos

## Última actualización

27 de diciembre de 2026

Este documento cubre el modelo actual de cálculo de impuestos en The Pool, incluyendo selección de proveedor, configuración para forks, comportamiento del navegador, endpoints del Worker y las verificaciones que conviene correr antes de publicar cambios relacionados con impuestos.

Los impuestos son una preocupación de primera clase y no una tasa fija configurada en todas partes. Una implementación puede permanecer con una tarifa fija o cambiar a un cálculo basado en la ubicación respaldado o proporcionado por el proveedor sin bifurcar las matemáticas de pago en el navegador, Worker, administración de aportes, correos electrónicos e informes.

## Qué controla esta capa

La capa impositiva mantiene una respuesta consistente en:

- vistas previas del carrito
- UI de checkout personalizada
- canonicalización final del checkout
- recálculo en Manage Pledge
- totales guardados del pledge
- correos electrónicos de patrocinadores
- reportes y exportaciones

El transporte del proveedor utiliza el modo de redireccionamiento manual compatible con Cloudflare y rechaza explícitamente las respuestas 3xx. Esto mantiene las búsquedas en vivo utilizables en el tiempo de ejecución de Worker sin reenviar credenciales de proveedor ni consultas de direcciones para redirigir objetivos.

El plazo del proveedor compartido cubre tanto los encabezados como la lectura del cuerpo de respuesta, de modo que un cuerpo bloqueado no deje una cotización esperando indefinidamente. Los tiempos agotados se identifican como `tax_provider_timeout`; Pool conserva la política de estimaciones y alternativas de cada proveedor descrita abajo. Esto no añade reintentos automáticos ni almacena cotizaciones de impuestos en caché.

El Worker sigue siendo la fuente de la verdad. El navegador puede solicitar vistas previas, pero los totales persistentes provienen del cálculo del lado Worker. La cotización de pago propia aceptada se verifica mediante hash al finalizar y se retienen sus totales. La finalización no vuelve a calcular los impuestos de la dirección enriquecida de Stripe después de la configuración de la tarjeta. Las nuevas cotizaciones utilizan el destino completo de facturación o impuestos de envío proporcionado.

## Modos de proveedor actuales

Los modos de proveedor de cara al operador admitidos son:

|Proveedor|Qué hace|Cuándo conviene|
| --- | --- | --- |
|`flat`|Utiliza el `pricing.sales_tax_rate` configurado|Implementaciones simples que requieren una tarifa configurada|
|`offline_rules`|Usa reglas vendorizadas de VAT/GST y fallback a nivel estatal|Bifurcaciones que desean un comportamiento consciente de la ubicación sin una solicitud de jurisdicción local en vivo para cada cotización|
|`nm_grt`|Utiliza el conjunto de datos inicial de Nuevo México suministrado y puede refinar direcciones completas de Nuevo México con la API EDAC GRT|implementaciones centradas en Nuevo México que necesitan más precisión local|
|`zip_tax`|Utiliza ZIP.TAX para búsquedas de jurisdicciones de EE. UU. y Canadá y recurre a `offline_rules` para otros países.|Implementaciones que desean precisión fiscal local respaldada por el proveedor|

Worker todavía acepta el valor del proveedor heredado `external` como alias para `zip_tax`, pero las nuevas configuraciones y ediciones del panel deben usar `zip_tax`.

## Superficie de configuración

La configuración de impuestos orientada a la bifurcación se encuentra en [`_config.yml`](https://github.com/aindaco1/pool/blob/main/_config.yml) y se describe en [CUSTOMIZATION.md](/es/docs/development/customization-guide/).

Claves actuales:

- `tax.provider`
- `tax.origin_country`
- `tax.use_regional_origin`
- `tax.nm_grt_api_base`
- `tax.zip_tax_api_base`

Ejemplo:

```yml
tax:
  provider: nm_grt
  origin_country: US
  use_regional_origin: false
  nm_grt_api_base: https://grt.edacnm.org
  zip_tax_api_base: https://api.zip-tax.com
```

La línea base de compatibilidad sigue estando disponible:

- `pricing.sales_tax_rate` es utilizado por `flat`
- `SALES_TAX_RATE` refleja esa tarifa configurada en Worker

## Espejo del Worker y secretos

La configuración de impuestos no secreta se refleja desde la configuración del sitio en el entorno Worker:

- `TAX_PROVIDER`
- `TAX_ORIGIN_COUNTRY`
- `TAX_USE_REGIONAL_ORIGIN`
- `NM_GRT_API_BASE`
- `ZIP_TAX_API_BASE`
- `SALES_TAX_RATE` para `flat`

Si habilita `zip_tax`, configure también `ZIP_TAX_API_KEY`. Mantenga esa clave fuera de `_config.yml`; configúrelo como un secreto Worker o en `worker/.dev.vars` ignorado para el trabajo local.

Los [datos iniciales de Nuevo México](/es/docs/development/customization-guide/#tax) se actualizan por separado en Platform. Usa el paquete compartido para actualizarlos. La [consulta por código postal de EE. UU.](#cómo-interpretar-una-estimación-de-impuestos) tiene sus propias fuentes y calendario.

## Comportamiento del navegador y del checkout

El navegador puede mostrar un estado provisional antes de tener suficientes detalles del destino.

Comportamiento actual:

- carrito y checkout pueden mostrar el impuesto como `--`
- el navegador solicita una vista previa a través de `POST /tax/quote`
- el pago canónico se realiza a través de `POST /checkout-intent/start`
- un proveedor con reconocimiento de ubicación puede requerir detalles de facturación o destino de envío
antes de devolver una cotización
- `nm_grt` prueba la API EDAC solo cuando una dirección de Nuevo México incluye una
calle analizable más ciudad y código postal; de lo contrario usa el motor de arranque
conjunto de datos o respaldo plano configurado

Por lo tanto, una vista previa de impuestos puede permanecer incompleta al principio del proceso de pago y resolverse una vez que los detalles de facturación o envío estén presentes.

Manage Pledge utiliza el mismo monto validado `/tax/quote` para el resumen de página actualizado y el modo de confirmación. Un monto cero o tasa efectiva es una cotización explícita, no un valor faltante; ambas pantallas lo conservan, incluida la etiqueta de tarifa. Si una actualización falla o devuelve un monto no válido, ambas pantallas usan el respaldo existente basado en la tasa efectiva del aporte (incluido cero), o la tasa configurada cuando no hay una tasa guardada disponible. Las respuestas retrasadas de ediciones anteriores no sobrescriben el resumen actual. El Worker aún recalcula los totales autorizados cuando el patrocinador confirma una modificación. Ambas rutas seleccionan primero una dirección de facturación almacenada normalizada, luego la dirección de envío almacenada y luego el destino de cotización histórico. Una instantánea histórica incompleta no debe ocultar una dirección de envío utilizable. Las cotizaciones históricas aceptadas permanecen sin cambios hasta que un patrocinador confirme una actualización. Las etiquetas de tarifas conservan hasta cuatro decimales (por ejemplo, 7,5625%).

## Endpoints principales

### `POST /tax/quote`

Este punto final devuelve una vista previa de impuestos calculados por Worker para el carrito propio y la interfaz de usuario de pago.

Sirve para:

- visualización provisional en carrito
- resúmenes del checkout personalizado
- recálculo después de cambios de destino

Reglas operativas:

- la solicitud debe provenir del origen del sitio confiable
- La ruta tiene tarifa limitada y tamaño corporal limitado.
- la respuesta es privada y no almacenable en caché
- la ruta es para vistas previas de la interfaz de usuario propias, no para uso público de terceros
- faltando el detalle de destino requerido devuelve un error en lugar de un supuesto
resultado de impuestos con reconocimiento de ubicación

### `POST /checkout-intent/start`

Este es el bootstrap de pago autorizado. Él:

- canonicaliza el carrito
- valida campaña e inventario
- calcula los totales finales de pago
- persiste la instantánea de pago firmada utilizada por Stripe y Worker

Si el impuesto del navegador parece incorrecto, determine si el problema afecta solo al estado de vista previa de `/tax/quote` o también al resultado canónico de `/checkout-intent/start`.

## Desarrollo Local

Para trabajos locales normales:

```bash
npm run podman:doctor
./scripts/dev.sh --podman
```

Comportamiento importante:

- reinicie la pila local después de cambiar `_config.yml` para que el espejo Worker sea
refrescado
- La cobertura de humo de aporte variable admite configuraciones impulsadas por el proveedor, como
`tax.provider: nm_grt`
- un dispositivo sin suficientes detalles de facturación o envío puede producir un resultado esperado
Estado provisional en lugar de un error del producto.

Consulte [PODMAN.md](/es/docs/operations/podman-local-dev/), [TESTING.md](/es/docs/operations/testing/) y [Worker README](/es/docs/operations/worker/) para conocer el tiempo de ejecución circundante.

## Verificación

Cuando cambie la configuración de impuestos, el código de proveedor, el manejo del destino de pago o la visualización de precios, verifique:

- la vista previa del carrito se actualiza cuando cambia el destino
- el comportamiento provisional `--` aparece solo cuando corresponde
- `POST /tax/quote` devuelve la forma esperada para el proveedor configurado
- `POST /checkout-intent/start` devuelve totales finales que coinciden con las reglas de implementación
- Manage Pledge mantiene el subtotal, los impuestos, el envío, la propina y el total coherentes
- los totales de aportes almacenados, los correos electrónicos y los informes utilizan la misma respuesta de impuestos
- La copia localizada del asistente fiscal sigue siendo correcta.
- Pases `npx vitest run tests/unit/tax.test.ts`
- Se superan las pruebas del carrito afectado, de la gestión del aporte, de la lógica empresarial Worker y del panel de control.

## Solución de problemas

### El impuesto siempre se ve plano

Controlar:

- `tax.provider` en `_config.yml`
- valores Worker reflejados en `worker/wrangler.toml`
- si reiniciaste la pila local después de cambiar la configuración

### El impuesto se queda en `--`

Controlar:

- si el proveedor necesita más detalles sobre el destino
- si el navegador envía los campos de facturación o envío que utiliza el proveedor
- si el problema afecta solo a la vista previa o también al pago canónico

### ZIP.TAX no está disponible

Controlar:

- `tax.provider: zip_tax`
- `tax.zip_tax_api_base`
- `ZIP_TAX_API_KEY`

### Los resultados de Nuevo México son demasiado amplios

Controlar:

- si el destino incluye una calle, ciudad y código postal analizables
- si hace falta refrescar el dataset inicial
- si `nm_grt` es el proveedor adecuado para la implementación

## Documentación relacionada

- [PERSONALIZACIÓN.md](/es/docs/development/customization-guide/)
- [PAYMENT_PROCESSOR.md](/es/docs/operations/payment-processor/)
- [PRUEBA.md](/es/docs/operations/testing/)
- [PODMAN.md](/es/docs/operations/podman-local-dev/)
- [ARQUITECTURA.md](/es/docs/development/architecture/)
- [trabajador/README.md](/es/docs/operations/worker/)


## Cómo interpretar una estimación de impuestos

Antes de comparar tasas de EE. UU. con los datos incluidos, consulta el campo `coverage` del cálculo. Ambos resultados son estimaciones.

|Cobertura|Qué ocurrió|Qué revisar|
| --- | --- | --- |
|`zip_local`|El código postal coincide con una sola tasa general aplicable.|Comprueba las fechas de vigencia de la edición, `sourceUpdatedAt` y `dataVersion`. El código postal por sí solo no determina la jurisdicción de una calle.|
|`state_only`|El Worker usó la estimación regional.|Busca el aviso de que pueden faltar impuestos locales, incluso si el importe es cero. Comprueba si hay ambigüedad en el código postal, una edición caducada o un límite de subtotal.|

La revisión semanal de fuentes puede terminar sin que cambie el cálculo de los aportes. Platform prepara una propuesta para su revisión. Después, el equipo actualiza la revisión fijada de Platform y despliega el Worker. Recompilar solo Pages deja intactas las tasas del Worker. Volver a descargar el mismo archivo no reinicia el plazo de vigencia de 90 días.

## Datos compartidos de tarifas locales y postales de EE. UU.

[Platform Tax Core 0.6.0](https://github.com/aindaco1/dust-wave-platform/blob/4d3100258a24089e4e8dbdf305b84403099371ef/packages/tax-core/refresh/README.md) consulta fuentes de 19 estados. Solo se admiten códigos postales con una tasa general vigente e inequívoca. La [tabla de fuentes de Platform](https://github.com/aindaco1/dust-wave-platform/blob/4d3100258a24089e4e8dbdf305b84403099371ef/packages/tax-core/refresh/README.md#sources-and-meaning) detalla cada caso. En Alaska se cotejan dos hojas de la comisión de ventas a distancia. En Virginia los datos deben coincidir con la tabla general de localidades. En los estados de Streamlined Sales Tax se exige un registro para todo el código postal y concordancia con cada dirección y registro ZIP+4 aplicable. Si dos estados reclaman el mismo código postal, se descarta. La tabla de correspondencias de OpenSalesTax, su licencia Apache-2.0 y su aviso se conservan en Platform.

Si solo se conoce el subtotal, se omite la consulta local por encima de $500 en Alaska y $300 en Tennessee para respetar los límites locales. Encontrar una tasa local no autoriza su cobro. Con la configuración de origen actual de EE. UU., la biblioteca sales-tax devuelve `charge.direct = false` para Alaska. El cálculo conserva la fuente y el cobro es cero. Cuando hay una coincidencia con una fuente estatal, el Worker registra `state_agency_zip_snapshot`, el resumen de la versión y la fecha y hora de la fuente.

Los importes locales son estimaciones. El código postal no identifica la jurisdicción de una dirección concreta. Se requiere una edición vigente de menos de 90 días. Si la coincidencia es incompleta, el destino carece de cobertura o hay un intervalo sin datos vigentes, se usa la estimación regional. Cada fuente conserva su propia fecha.

The Pool usa estos datos con `offline_rules` y, para destinos de EE. UU. fuera de Nuevo México, con `nm_grt`. Nuevo México conserva su proveedor de direcciones. The Pool sigue gestionando las tasas fijas, el servicio de pago ZIP.TAX y las reglas internacionales.

Consulta las licencias y exclusiones en [Platform Tax Core](https://github.com/aindaco1/dust-wave-platform/blob/4d3100258a24089e4e8dbdf305b84403099371ef/packages/tax-core/README.md). Los aportes confirmados y el proceso de liquidación siguen igual.

`POST /address/check` usa únicamente país, código postal, estado y ciudad. Sus respuestas son privadas y no se almacenan en caché; comprueba el origen y limita la frecuencia de solicitudes. Los conflictos conocidos entre código postal y estado bloquean las cotizaciones canónicas y el proceso de pago. Las sugerencias de ciudad son opcionales; no se añaden restricciones de coherencia para direcciones desconocidas o internacionales. La consulta no conserva datos de clientes. Los archivos de referencia se incluyen en el Worker y se excluyen del sitio estático.

## Actualización y revisión

Platform revisa los archivos de las agencias los lunes a las 09:17 UTC y cuando se inicia el proceso manualmente. La tarea de solo lectura publica los cambios validados para su revisión. Para preparar una propuesta local, sigue la [guía de configuración de Python y revisión de datos](https://github.com/aindaco1/dust-wave-platform/blob/4d3100258a24089e4e8dbdf305b84403099371ef/packages/tax-core/refresh/README.md) y ejecuta `npm run tax:update -- --output=/absolute/candidate.json`. El comando conserva los datos incluidos y la revisión fijada del submódulo.

Revisa las fechas, la cobertura y los cambios de tasas antes de publicar Platform. Actualiza la revisión exacta y las versiones esperadas en cada aplicación. Ejecuta las pruebas de impuestos y `npm run test:premerge` y sigue el procedimiento de despliegue del Worker. En caso de reversión, restaura a la vez la revisión y las versiones esperadas. Los datos caducados siguen dando lugar a una estimación regional identificada como tal.

Los metadatos de estimación fiscal (`estimated`, `coverage`, `dataVersion` y `sourceUpdatedAt`) se conservan en la respuesta del Worker y tras la normalización de los datos almacenados. Las pruebas de regresión de cotizaciones públicas cubren tanto las referencias locales por código postal como el respaldo exclusivamente estatal.
