# Plan de prueba Pro y gestión manual

## Descripción del plan

Preparar el registro público con siete días de prueba desde el registro y funciones Pro al verificar el correo, cobros gestionados por Leo fuera de la app y gestión manual de permisos por Codex a pedido de Leo. La integración de Google Play queda en pausa y se conserva. Este documento es un borrador: su creación no autoriza implementar, desplegar ni publicar.

## Objetivo principal

- Separar el acceso Pro del derecho permanente a importar y exportar copias JSON adquirido con el primer pago confirmado.
- Conservar el modo visitante, la información de las cuentas y el funcionamiento sin conexión acordado.
- Preparar un procedimiento operativo seguro y verificaciones ejecutables por Codex.

## Estados acordados

| Cuenta | Funciones Pro | Importar y exportar JSON |
| --- | --- | --- |
| Prueba vigente y correo verificado, nunca pagó | Sí | No |
| Pago confirmado y Pro activo | Sí | Sí |
| Pagó anteriormente y Pro desactivado | No | Sí |
| Prueba terminada y nunca pagó | No | No |

Los siete días corren desde el registro, sin esperar a verificar el correo. La verificación habilita Pro únicamente por el tiempo restante de la prueba; no reinicia ni extiende el plazo. Si se verifica después del vencimiento, no hay prueba Pro restante. El indicador de primer pago debe conservarse al desactivar Pro. Las cuentas exentas acordadas mantienen acceso completo permanente, identificadas de forma segura por UID. La prueba no desbloquea las copias. La baja no borra información. El acceso visitante se mantiene como está.

Leo revisa los pagos y comunica a Codex cada alta, reactivación o impago. Cuando Leo avisa de un impago se inicia manualmente una gracia de tres días con funciones Pro; vencida la gracia, Pro se desactiva hasta nueva indicación y las copias permanecen habilitadas para quien ya pagó. El inicio exacto, persistencia y efecto sin conexión de esa gracia deben quedar definidos y verificarse en la implementación.

## Contexto técnico verificado

- Quasar, Vue 3, TypeScript, Pinia, Firebase Authentication y Firestore; web y Android comparten base. Las reglas locales de `firestore.rules` limitan datos al propietario con correo verificado.
- `src/configuracion/configuracionSuscripcion.ts` mantiene `SUSCRIPCION_HABILITADA = false`. Sin activarla, `src/stores/autenticacion.ts` concede salidas a cualquier cuenta autenticada; no asumir que las reglas de suscripción ya están activas.
- `functions/src/pruebaSuscripcion.ts` prepara la prueba transaccional de diez días, con estado privado y público y cuenta especial para usuarios anteriores a la activación. `functions/src/index.ts` expone la función invocable; no está lista para usar sin configuración y despliegue. Las funciones existentes también están conectadas con Google Play.
- `src/stores/suscripcion.ts`, `src/servicios/suscripcion/accesoSinConexion.ts`, `referenciaTiempo.ts` y `referenciaPersistente.ts` preparan referencias de servidor y reloj Android: la prueba no recibe margen; tras reinicio sin referencia válida se exige conexión. La web abierta conserva temporalmente el último estado. El margen previo de cinco días correspondía a una renovación de Play, no se traslada automáticamente al modelo manual.
- `src/components/configuracion/PanelCopiasSeguridad.vue` y `src/servicios/respaldo/ServicioRespaldo.ts` comprueban actualmente autenticación, no primer pago. Los repositorios leen y escriben datos normales de la cuenta: impedir el botón JSON en el cliente no impide que un usuario técnicamente avanzado acceda a sus propios datos mediante otros medios.
- Firebase de pruebas y producción se mantiene en el plan gratuito Spark. Leo decidió no usar Blaze en esta etapa; no proponer activarlo como solución actual. Las Cloud Functions preparadas no pueden asumirse desplegables bajo esta restricción: investigar un diseño compatible con Spark para fecha y permisos confiables y registrar cualquier limitación antes de implementar. Verificar proyecto, cuenta y entorno con el MCP de Firebase cuando corresponda. El plan anterior `Planes/PlanSuscripcionPro.md` permanece en pausa.
- La instrucción explícita de Leo para este trabajo es que Codex ejecute el testing. Para implementación y compilación Android se requiere la aprobación explícita establecida en `AGENTS.md`; Leo completa personalmente MFA y consentimientos. Este plan no autoriza producción ni cambios de facturación.

## Alcance

### Incluye

- Prueba automática de siete días, permisos para salidas y copias, estados pendientes y conservación de datos.
- Operación manual de activación y desactivación; historial privado mínimo sin credenciales ni datos reales de clientes en Git.
- Aplicación coherente en Android, web, sin conexión y al cambiar de cuenta; mensajes de soporte sujetos a revisión de Google Play.
- Testing automatizado y de interfaz realizado por Codex con datos sintéticos y el teléfono de pruebas autorizado cuando proceda.

### No incluye

- Automatizar Mercado Pago, reactivar Play Billing, publicar, desplegar a producción ni cambiar facturación sin la autorización correspondiente.
- Implementar una solución contra pruebas repetidas antes de acordar la idea de Leo.
- Prometer protección absoluta contra extracción por clientes modificados o acceso a datos propios mediante Firebase.

## Decisiones pendientes antes de implementar

- Determinar cómo obtener el instante de creación confiable y aplicar el inicio desde el registro en Spark, tanto para correo como para Google; comprobar cómo se identifica la verificación en cada proveedor.
- Acordar la idea de Leo para prevenir abuso y evaluar su viabilidad antes de cerrar el diseño.
- Precisar tratamiento de cuentas anteriores a la activación, sin alterar las excepciones existentes ni sus datos.
- Acordar manejo de Pro manual sin conexión: vigencia, cuándo exigir reconexión y si existe margen; no aplicar automáticamente la regla histórica de Play.
- Definir si el mensaje de soporte enlazará a la futura web o mostrará un número de teléfono; revisar el recorrido y la política de Google Play vigente antes de implementarlo o publicarlo. Definir ubicación y formato del registro privado de clientes, separado de la aplicación.
- Diseñar una fuente de tiempo y permisos compatible con Spark; si no permite cumplir alguna garantía, explicar el límite a Leo sin activar facturación ni presentar Blaze como alternativa inmediata.

## Mapa de cambios

| Archivo o recurso | Acción | Símbolos principales | Propósito |
| --- | --- | --- | --- |
| `functions/src/pruebaSuscripcion.ts`, `functions/src/index.ts` | Adaptar | `iniciarPruebaUnica`, `iniciarPruebaSuscripcion` | Prueba única y estado confiable, preservando exenciones. |
| `functions/src/actualizacionCompra.ts` y servicios de Play | Revisar | estado público, reconciliación | Evitar que el código pausado sobrescriba permisos manuales; conservar integración. |
| `firestore.rules` | Adaptar si procede | `usuarios/{uid}/suscripcion/estado` | Estado comercial solo editable por servidor o administración confiable. |
| `src/dominio/suscripcion.ts` | Adaptar | `EstadoSuscripcion`, `AccesoSuscripcion`, `resolverAccesoSuscripcion` | Permisos independientes de salida y copias. |
| `src/stores/suscripcion.ts`, `src/stores/autenticacion.ts` | Adaptar | `acceso`, `cargar`, `notificarCambio` | Propagar y actualizar permisos por cuenta. |
| `src/servicios/suscripcion/servicioSuscripcion.ts`, `referenciaPersistente.ts`, `accesoSinConexion.ts` | Adaptar | respuesta, referencia y evaluación | Conservar permisos por usuario y proyecto sin conexión. |
| `src/components/configuracion/PanelCopiasSeguridad.vue`, `src/servicios/respaldo/ServicioRespaldo.ts` | Adaptar | `comprobarAcceso`, `generarRespaldo`, `importarFaltantes` | Aplicar y explicar el permiso JSON al iniciar y confirmar cada operación. |
| `src/composables/useAccesoSalida.ts`, `src/layouts/MainLayout.vue`, `src/components/suscripcion/PanelSuscripcion.vue` | Revisar y adaptar | permisos, aviso, publicidad | Integrar estados y soporte sin presentar compra Play activa. |
| `tests/`, `README.md`, `Planes/PlanesFuturos/AcuerdosSuscripcion.md` | Adaptar | pruebas, documentación | Validar y documentar el comportamiento vigente. |
| Registro privado fuera de Git | Crear tras definir ubicación | historial de gestión | Trazabilidad mínima de pagos confirmados y decisiones manuales. |

## FASE 1: Resolver decisiones y definir el modelo

- [ ] Confirmar las decisiones pendientes con Leo; registrar las respuestas en este plan y actualizar los acuerdos vigentes sin eliminar el historial del plan pausado.
- [ ] Definir en `src/dominio/suscripcion.ts` un permiso explícito `puedeGestionarCopias` independiente de `puedeGenerarSalida`, calculado con estado confiable y el antecedente `pagoConfirmadoAlgunaVez`. La exención acordada concede ambos; `pendiente` no concede permisos no confirmados.
- [ ] Especificar campos, tipos, valores iniciales y migración de documentos privados y públicos por UID, con escrituras transaccionales desde un entorno administrativo; los clientes no deben poder asignarse pagos, Pro ni exenciones. Diseñar para conservar exenciones y evitar cambios accidentales en cuentas existentes.
- [ ] Definir transición explícita: confirmar primer pago activa Pro y fija `pagoConfirmadoAlgunaVez = true`; desactivar Pro conserva ese indicador; reactivar no reinicia prueba. La desactivación la solicita Leo, no Mercado Pago automáticamente.
- [ ] Revisar casos de carrera, datos ausentes o corruptos, cambios de cuenta, fallos parciales y conflicto con reconciliación de Play. Acordar conducta segura sin borrar datos ni atribuir pagos sin evidencia.

## FASE 2: Preparar servidor y operación manual

- [ ] Diseñar e implementar en Spark la prueba desde la fecha de creación de Authentication, con siete días y autorización Pro sujeta a correo verificado. Evaluar cuidadosamente qué fechas y estados pueden comprobar las reglas de Firestore sin servidor propio; no confiar en una fecha o permiso proporcionados por el cliente. Conservar el código de `iniciarPruebaUnica` en pausa si la solución no utiliza funciones.
- [ ] Adaptar el contrato y documento público de estado para entregar `pagoConfirmadoAlgunaVez`, estado manual y gracia, sin exponer información sensible. Ajustar `firestore.rules` para que el cliente solo lea su estado y no pueda editarlo. No depender de una función invocable desplegada que requiera Blaze.
- [ ] Diseñar operación administrativa ejecutable por Codex que identifique proyecto y UID de forma inequívoca, muestre antes y después sin secretos, conserve pagos anteriores y permita alta o baja idempotente. Nunca utilizar correos o datos reales de clientes en archivos versionados. No ejecutar operaciones reales sin solicitud específica de Leo.
- [ ] Aislar la reconciliación Play y toda actualización de suscripciones que pueda sustituir el estado manual; no borrar la integración en pausa ni activar compras. Mantener Spark, sin solicitar cambios de facturación.
- [ ] Definir la operación administrativa que, al aviso de Leo, registre el inicio y fin de los tres días de gracia en una fuente confiable; comprobar que el vencimiento quite Pro sin exigir que Leo vuelva a avisar y conserve el permiso de copias. Si Spark no permite garantizarlo, detener esa parte y explicar la limitación.
- [ ] Preparar el registro privado acordado, ignorado por Git y separado del código; anotar solo datos mínimos, fechas, estado y decisiones informadas por Leo. No guardar contraseñas, tokens ni datos sensibles de pago; no consultar o registrar pagos de forma automática.

## FASE 3: Integrar permisos e interfaz

- [ ] Adaptar `resolverAccesoSuscripcion`, `useSuscripcionStore` y `useAutenticacionStore` para la matriz de estados, observación del documento y limpieza al cambiar UID; no usar únicamente `estaAutenticado` como autorización de funciones Pro o copias.
- [ ] Adaptar `PanelCopiasSeguridad.vue`: bloquear descarga, selección, previsualización y confirmación si falta `puedeGestionarCopias`; explicar el requisito sin impedir otras opciones de configuración. Revalidar al confirmar y si cambia la cuenta o el permiso; invalidar selección pendiente cuando corresponda.
- [ ] Adaptar `ServicioRespaldo` y sus consumidores para comprobar permiso y cuenta vigente en todas las etapas, sin confiar solo en el estado visual; mantener importación de faltantes, manejo de cambios de sesión y recuperación ante importación parcial. Documentar que el control en el cliente no equivale a impedir el acceso directo a datos propios.
- [ ] Mantener el bloqueo de envío, descarga e impresión de presupuestos al finalizar Pro; conservar vista de prueba, publicidad y datos conforme al comportamiento confirmado con Leo. Revisar acciones compartidas y todos sus consumidores, no solo botones.
- [ ] Reutilizar el panel y avisos existentes para comunicar el fin de la prueba y el contacto de soporte tras revisar su recorrido; no presentar compra Google como activa. Usar `Variables.css` y componentes existentes, con interacción clara en teléfono y escritorio.

## FASE 4: Adaptar funcionamiento sin conexión

- [ ] Adaptar referencia persistida para incluir permiso de copias, UID y proyecto; invalidar referencias antiguas o incompletas de forma segura y definir migración sin filtrar permisos entre cuentas.
- [ ] Reutilizar hora de servidor y reloj monotónico Android para aplicar el fin exacto de la prueba; si el reloj no es verificable después de reiniciar, pedir conexión y conservar datos. El margen previo de Play no se aplica a la prueba.
- [ ] Aplicar el criterio acordado para Pro manual sin conexión; documentar que una baja remota no llega a un dispositivo desconectado y que su efecto depende de la próxima verificación. Mantener el permiso de copia confirmado según el criterio offline acordado.
- [ ] En web conservar el comportamiento documentado para sesión abierta y reconectar; no prometer disponibilidad offline no implementada. Revisar estados de carga, errores y cambio de proyecto.

## FASE TESTING

### Pruebas automatizadas por Codex

- [ ] Crear o adaptar pruebas de dominio que cubran las cuatro filas de la matriz, exenciones, prueba vencida, pendiente, activación, baja, reactivación y pago conservado; incluir límites exactos de siete y tres días, verificación tardía y sin reinicio de prueba.
- [ ] Cubrir transacciones simultáneas, estado privado no modificable por cliente, cuentas anteriores, reinicio de app, cambio de usuario y proyecto, referencias obsoletas y comportamiento sin red con datos sintéticos.
- [ ] Cubrir descarga, lectura, confirmación e importación JSON antes y después del pago; cambios de sesión o permisos durante operaciones y errores parciales; comprobar que funciones Pro y copias se controlan por separado.
- [ ] Ejecutar los comandos existentes pertinentes: `npm run test:suscripcion`, `npm run test:respaldo`, `npm run test:reloj`, `npm run test:panel-suscripcion`, `npm run test:firebase`, `npm run typecheck` y `npm run lint:check`. Revisar dependencias y requisitos del emulador; registrar fallos y omisiones sin afirmar éxito no observado.

### Interfaz y Android por Codex

- [ ] Con datos sintéticos, verificar en web y teléfono la matriz, el aviso, las salidas y ambas acciones JSON; cubrir anchos de teléfono y escritorio, errores y reconexión. Usar las instalaciones y herramientas autorizadas sin afectar datos reales.
- [ ] Antes de compilar o modificar código obtener la aprobación explícita requerida para la ejecución. Para instalar solo usar el dispositivo `f18c5937`, verificar su estado y el paquete `com.calculatupresupuesto.app`; no borrar datos ni reemplazar cuentas reales. Leo completa cualquier MFA o consentimiento.
- [ ] Probar con reloj modificado, pérdida de red, reinicio y acceso recuperado; contrastar los resultados reales con los límites acordados. No afirmar validación real de pagos a partir de simulaciones.
- [ ] Revisar diff y estado Git, actualizar documentación vigente y comunicar resultados, riesgos y pasos pendientes sin hacer commit ni push salvo solicitud.

## Progreso del plan

- [ ] Fase 1: Resolver decisiones y definir el modelo.
- [ ] Fase 2: Preparar servidor y operación manual.
- [ ] Fase 3: Integrar permisos e interfaz.
- [ ] Fase 4: Adaptar funcionamiento sin conexión.
- [ ] Fase Testing.

Fecha de creación: 1 de diciembre de 2026  
Fecha de última actualización: 1 de diciembre de 2026  
Estado: BORRADOR
