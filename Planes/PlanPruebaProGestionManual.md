# Plan de prueba Pro y gestión manual

## Descripción del plan

Preparar el registro público con siete días de prueba desde el registro y funciones Pro al verificar el correo, cobros gestionados por Leo fuera de la app y gestión manual de permisos por Codex a pedido de Leo. La integración de Google Play queda en pausa y se conserva. El 2 de diciembre de 2026 Leo pidió preparar la puesta en producción y completar las comprobaciones pendientes. No autorizó expresamente hacer push ni crear un commit.

## Objetivo principal

- Separar el acceso Pro del derecho permanente a importar y exportar copias JSON adquirido con el primer pago confirmado.
- Conservar el modo visitante, la información de las cuentas y el funcionamiento sin conexión acordado.
- Preparar un procedimiento operativo seguro y verificaciones ejecutables por Codex.

## Estados acordados

| Cuenta                                         | Funciones Pro | Importar y exportar JSON |
| ---------------------------------------------- | ------------- | ------------------------ |
| Prueba vigente y correo verificado, nunca pagó | Sí            | No                       |
| Pago confirmado y Pro activo                   | Sí            | Sí                       |
| Pagó anteriormente y Pro desactivado           | No            | Sí                       |
| Prueba terminada y nunca pagó                  | No            | No                       |

Como objetivo, los siete días corren desde el registro, sin esperar a verificar el correo. Leo acepta que una demora o un fallo al registrar la fecha pueda dar más de siete días. La verificación habilita Pro por el tiempo restante del plazo registrado, sin reiniciarlo; si se verifica después del vencimiento, no hay prueba Pro restante. El indicador de primer pago debe conservarse al desactivar Pro. Las cuentas exentas acordadas mantienen acceso completo permanente, identificadas de forma segura por UID. La prueba no desbloquea las copias. La baja no borra información. El acceso visitante se mantiene como está.

Leo revisa los pagos y comunica a Codex cada alta, reactivación o impago. Cuando Leo avisa de un impago se inicia manualmente una gracia de tres días con funciones Pro; vencida la gracia, Pro se desactiva hasta nueva indicación y las copias permanecen habilitadas para quien ya pagó. El inicio exacto, persistencia y efecto sin conexión de esa gracia deben quedar definidos y verificarse en la implementación.

Leo decidió conservar Pro hasta cinco días sin conexión y después pedir que la persona se conecte para verificar el acceso. Implementar el límite desde la última verificación confiable, sin extender por ello el vencimiento conocido de la prueba ni los tres días de gracia ya recibidos; si aún no se recibió una baja remota, esta solo se conocerá al reconectar. Si no se puede verificar el reloj tras reiniciar, solicitar conexión como prevé el mecanismo Android existente. Conservar datos y el derecho a copias de clientes que ya pagaron.

Como medida inicial frente a pruebas repetidas, las copias JSON están bloqueadas hasta el primer pago para dificultar trasladar datos entre cuentas. No garantiza impedir cuentas repetidas ni extracción por otros medios; no agregar controles de identidad o dispositivos sin acordarlos. El mensaje de soporte debe prepararse para un enlace web o un teléfono, cuyo destino se definirá más adelante. Leo decidirá la ubicación del registro al llegar el primer cliente; posible carpeta `C:/Z-Programacion/SolucionesAMedida`, fuera de Git y sin secretos.

## Contexto técnico verificado

- Quasar, Vue 3, TypeScript, Pinia, Firebase Authentication y Firestore; web y Android comparten base. Las reglas locales de `firestore.rules` limitan datos al propietario con correo verificado.
- Al elaborar este plan, `src/configuracion/configuracionSuscripcion.ts` mantenía desactivados ambos interruptores y se concedían salidas a cualquier cuenta autenticada. El 2 de diciembre se activó localmente el acceso manual después de preparar las reglas y exenciones de producción; Play sigue en pausa.
- `functions/src/pruebaSuscripcion.ts` prepara la prueba transaccional de diez días, con estado privado y público y cuenta especial para usuarios anteriores a la activación. `functions/src/index.ts` expone la función invocable; no está lista para usar sin configuración y despliegue. Las funciones existentes también están conectadas con Google Play.
- `src/stores/suscripcion.ts`, `src/servicios/suscripcion/accesoSinConexion.ts`, `referenciaTiempo.ts` y `referenciaPersistente.ts` preparan referencias de servidor y reloj Android: la prueba no recibe margen; tras reinicio sin referencia válida se exige conexión. La web abierta conserva temporalmente el último estado. El margen previo de cinco días correspondía a una renovación de Play, no se traslada automáticamente al modelo manual.
- Al elaborar el plan, el panel y el servicio de copias comprobaban autenticación, no primer pago. Ahora comprueban ambos permisos. Los repositorios leen y escriben datos normales de la cuenta: impedir el botón JSON en el cliente no impide que un usuario técnicamente avanzado acceda a sus propios datos mediante otros medios.
- Firebase de pruebas y producción se mantiene en el plan gratuito Spark. Leo decidió no usar Blaze en esta etapa; no proponer activarlo como solución actual. Las Cloud Functions preparadas no pueden asumirse desplegables bajo esta restricción: investigar un diseño compatible con Spark para fecha y permisos confiables y registrar cualquier limitación antes de implementar. Verificar proyecto, cuenta y entorno con el MCP de Firebase cuando corresponda. El plan anterior `Planes/PlanSuscripcionPro.md` permanece en pausa.
- La instrucción explícita de Leo para este trabajo es que Codex ejecute el testing. Leo pidió completar la preparación para producción; él completa personalmente MFA y consentimientos. La solicitud no autoriza cambios de facturación.

## Alcance

### Incluye

- Prueba automática de siete días, permisos para salidas y copias, estados pendientes y conservación de datos.
- Operación manual de activación y desactivación; historial privado mínimo sin credenciales ni datos reales de clientes en Git.
- Aplicación coherente en Android, web, sin conexión y al cambiar de cuenta; mensajes de soporte sujetos a revisión de Google Play.
- Testing automatizado y de interfaz realizado por Codex con datos sintéticos y el teléfono de pruebas autorizado cuando proceda.

### No incluye

- Automatizar Mercado Pago, reactivar Play Billing, publicar, desplegar a producción ni cambiar facturación sin la autorización correspondiente.
- Implementar mecanismos adicionales contra pruebas repetidas, más allá de la restricción de copias acordada.
- Prometer protección absoluta contra extracción por clientes modificados o acceso a datos propios mediante Firebase.

## Decisiones pendientes antes de implementar

- Validar con emulador la recuperación cuando Authentication crea la cuenta pero falla el registro de la prueba en Firestore; Leo acepta que una inicialización tardía pueda otorgar más de siete días desde el registro.
- Antes de cualquier cambio, comprobar las cuentas anteriores en ambos proyectos como se indica en la fase 1; si aparece una cuenta no identificada entre las autorizadas, avisar a Leo y resolver su tratamiento antes de afectar su acceso o sus datos.
- Definir si el mensaje de soporte enlazará a la futura web o mostrará un número de teléfono; revisar el recorrido y la política de Google Play vigente antes de implementarlo o publicarlo. Leo elegirá la ubicación y formato del registro privado cuando llegue el primer cliente.
- Validar en emulador y en pruebas separadas de producción el diseño Spark propuesto abajo, antes de dar por resueltas sus garantías.

## Investigación técnica: diseño propuesto en Spark

- Authentication expone metadatos de creación de cuenta, pero el cliente no es una fuente administrativa confiable: un cliente modificado podría falsear lo que escribe. `auth_time` representa la última autenticación, no garantiza ser la fecha de creación. Las reglas pueden validar `request.time`, propiedad y campos; no se ha demostrado que puedan consultar directamente la fecha de creación de Authentication. Fuentes: [metadatos de usuario](https://firebase.google.com/docs/reference/admin/node/firebase-admin.auth.usermetadata), [datos de autenticación en reglas](https://firebase.google.com/docs/rules/rules-and-auth) y [reglas de Firestore](https://firebase.google.com/docs/firestore/security/rules-conditions).
- La aplicación debe intentar inmediatamente después de crear la cuenta un documento inicial inmutable para la prueba con marca de tiempo de Firestore validada por reglas, tanto para correo como para Google. La escritura y el alta de Authentication son operaciones separadas: pueden fallar o demorarse, y no se puede garantizar que el documento represente exactamente la creación. Leo acepta que una creación tardía extienda la prueba; no presentar `auth_time` de un ingreso posterior como fecha real de registro.
- Propuesta de recuperación: si falla la creación inicial, reintentar sin borrar ni recrear la cuenta; una marca del servidor posterior puede otorgar más de siete días desde el registro, algo aceptado por Leo. Hasta contar con referencia confirmada, mantener Pro pendiente y conservar datos. La aplicación debe intentar iniciar el documento antes de cerrar la sesión posterior al registro por correo, sin exigir correo verificado para esa escritura concreta. Validar en pruebas la recuperación y documentar que no impide retrasos deliberados; la prevención de abuso se decidirá aparte.
- Guardar separado, bajo rutas protegidas por UID: el inicio inmutable de prueba y el estado comercial administrado (`pagoConfirmadoAlgunaVez`, estado manual, fin de gracia y exención). El cliente no puede escribir ni eliminar el estado comercial; limitar la creación inicial de prueba a propietario, campos y marca de tiempo validados. Un administrador autorizado puede registrar pagos y gracia desde fuera de la app, sin Cloud Functions. [Reglas de Firestore](https://firebase.google.com/docs/firestore/security/rules-conditions).
- Como propuesta para obtener una referencia temporal en línea sin Functions, escribir por usuario una marca `serverTimestamp()` y leer la confirmación del servidor, con reglas que solo permitan esa marca y limiten su frecuencia/uso dentro de lo técnicamente verificable. No confundir valores pendientes de caché con confirmación del servidor. Validar ida y vuelta, errores, coste de cuotas y seguridad en emulador y pruebas; la referencia resuelve el reloj de la app honesta, no impide un cliente modificado.
- Al aviso de Leo, el procedimiento administrativo establece inicio y fin de gracia de tres días en el estado protegido. La app compara el fin con la referencia de tiempo; no se necesita una tarea programada para cambiar el documento en el instante de vencimiento. Si el dispositivo está desconectado antes de recibir el cambio, no puede conocer la baja: se exige reconexión tras cinco días desde la última verificación confiable.
- Google puede devolver el correo como verificado según proveedor; comprobar `emailVerified` y el token, no asumirlo solo por pulsar el botón Google. En el registro con correo, iniciar la referencia mientras existe sesión antes del cierre actual; si falla, no borrar ni recrear automáticamente la cuenta ni prolongar la prueba.
- El cliente construye y comparte archivos localmente y los datos de la cuenta ya son legibles por su propietario. Las restricciones de UI y servicio protegen el flujo habitual, no garantizan impedir extracción o envío mediante modificaciones del cliente. No restringir la lectura general de Firestore tras la baja, pues eso impediría conservar y utilizar los datos y copias acordadas.
- Estas decisiones se registraron antes de la implementación; los resultados posteriores figuran en las fases y en el avance. Los detalles de reglas, recuperación de alta interrumpida, reloj y concurrencia son condiciones de aceptación obligatorias, no resultados ya confirmados.

### Comprobación de la base existente: 1 de diciembre de 2026

- Codex ejecutó `npm run test:reloj` (2 casos), `npm run test:suscripcion` (13 casos) y `npm run test:firebase` con el proyecto ficticio y emulador de Firestore (24 casos): todos pasaron. El emulador mostró un aviso de consulta de metadatos y denegaciones de permisos esperadas dentro de las pruebas; no hubo fallos.
- Estas pruebas ejercitan el diseño anterior y las reglas actuales; no prueban la solución Spark propuesta, los cinco días desde última verificación, los permisos JSON ni la gracia manual. Esos casos siguen pendientes de implementación y validación específica.

## Mapa de cambios

| Archivo o recurso                                                                                                     | Acción                       | Símbolos principales                                                  | Propósito                                                                          |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `functions/src/pruebaSuscripcion.ts`, `functions/src/index.ts`                                                        | Conservar en pausa           | `iniciarPruebaUnica`, `iniciarPruebaSuscripcion`                      | No depender de funciones desplegadas para el modelo Spark.                         |
| `functions/src/actualizacionCompra.ts` y servicios de Play                                                            | Revisar                      | estado público, reconciliación                                        | Evitar que el código pausado sobrescriba permisos manuales; conservar integración. |
| `firestore.rules`                                                                                                     | Adaptar si procede           | `usuarios/{uid}/suscripcion/estado`                                   | Estado comercial solo editable por servidor o administración confiable.            |
| `src/dominio/suscripcion.ts`                                                                                          | Adaptar                      | `EstadoSuscripcion`, `AccesoSuscripcion`, `resolverAccesoSuscripcion` | Permisos independientes de salida y copias.                                        |
| `src/stores/suscripcion.ts`, `src/stores/autenticacion.ts`                                                            | Adaptar                      | `acceso`, `cargar`, `notificarCambio`                                 | Propagar y actualizar permisos por cuenta.                                         |
| `src/servicios/suscripcion/servicioSuscripcion.ts`, `referenciaPersistente.ts`, `accesoSinConexion.ts`                | Adaptar                      | respuesta, referencia y evaluación                                    | Conservar permisos por usuario y proyecto sin conexión.                            |
| `src/components/configuracion/PanelCopiasSeguridad.vue`, `src/servicios/respaldo/ServicioRespaldo.ts`                 | Adaptar                      | `comprobarAcceso`, `generarRespaldo`, `importarFaltantes`             | Aplicar y explicar el permiso JSON al iniciar y confirmar cada operación.          |
| `src/composables/useAccesoSalida.ts`, `src/layouts/MainLayout.vue`, `src/components/suscripcion/PanelSuscripcion.vue` | Revisar y adaptar            | permisos, aviso, publicidad                                           | Integrar estados y soporte sin presentar compra Play activa.                       |
| `tests/`, `README.md`, `Planes/PlanesFuturos/AcuerdosSuscripcion.md`                                                  | Adaptar                      | pruebas, documentación                                                | Validar y documentar el comportamiento vigente.                                    |
| Registro privado fuera de Git                                                                                         | Crear tras definir ubicación | historial de gestión                                                  | Trazabilidad mínima de pagos confirmados y decisiones manuales.                    |

## FASE 1: Resolver decisiones y definir el modelo

- [x] Registrar las decisiones de Leo y actualizar los acuerdos sin eliminar el historial del plan pausado. El contacto de soporte y la ubicación del registro privado quedan diferidos por decisión de Leo.
- [x] Antes de implementar o modificar Firebase, Codex debe verificar en Authentication las cuentas registradas de producción y pruebas por separado, usando la cuenta de desarrollo y confirmando cada proyecto. Comparar con la cuenta conocida de Pablo, las cuentas verificadas al elaborar el plan y las cuentas de prueba anotadas en `.credenciales-pruebas.local.md`; Leo confirmó que las cuentas verificadas hasta ahora son suyas salvo la de Pablo. Consultar ese archivo solo para esta comprobación y sin imprimir ni copiar contraseñas, credenciales o contenido sensible a comandos, registros, archivos versionados o chat.
  - Si aparece cualquier cuenta distinta o no identificada, avisar a Leo y pedirle que indique cómo tratarla antes de aplicar cambios que puedan afectar su acceso o datos. No borrar, deshabilitar ni modificar usuarios durante esta revisión.
- [x] Definir en `src/dominio/accesoManual.ts` un permiso explícito `puedeGestionarCopias` independiente de `puedeGenerarSalida`, calculado con estado confiable y el antecedente `pagoConfirmadoAlgunaVez`. La exención acordada concede ambos; `pendiente` no concede permisos no confirmados.
- [x] Especificar campos, tipos, valores iniciales y migración de documentos por UID, con escrituras transaccionales desde un entorno administrativo; los clientes no deben poder asignarse pagos, Pro ni exenciones. Diseñar para conservar exenciones y evitar cambios accidentales en cuentas existentes. La migración de producción sigue pendiente de su despliegue autorizado.
- [x] Definir transición explícita: confirmar primer pago activa Pro y fija `pagoConfirmadoAlgunaVez = true`; desactivar Pro conserva ese indicador; reactivar no reinicia prueba. La desactivación la solicita Leo, no Mercado Pago automáticamente.
- [x] Revisar casos de carrera, datos ausentes o corruptos, cambios de cuenta, fallos parciales y conflicto con reconciliación de Play. Aplicar conducta segura sin borrar datos ni atribuir pagos sin evidencia.

## FASE 2: Preparar servidor y operación manual

- [x] Implementar el diseño Spark después de validar la inicialización y el alta interrumpida; intentar iniciar los siete días inmediatamente al registrarse y sujetar Pro a correo verificado. Aceptar la extensión causada por inicialización tardía, sin confiar en fechas suministradas por el cliente. Conservar `iniciarPruebaUnica` en pausa.
- [x] Adaptar el contrato y documento público de estado para entregar `pagoConfirmadoAlgunaVez`, estado manual y gracia, sin exponer información sensible. Ajustar `firestore.rules` para que el cliente solo lea su estado y no pueda editarlo. No depender de una función invocable desplegada que requiera Blaze.
- [x] Diseñar operación administrativa ejecutable por Codex que identifique proyecto y UID de forma inequívoca, muestre antes y después sin secretos, conserve pagos anteriores y permita alta o baja segura sin reiniciar una gracia existente. Nunca utilizar correos o datos reales de clientes en archivos versionados. No ejecutar operaciones reales sin solicitud específica de Leo.
- [x] Aislar la reconciliación Play y toda actualización de suscripciones que pueda sustituir el estado manual; no borrar la integración en pausa ni activar compras. Mantener Spark, sin solicitar cambios de facturación.
- [x] Definir la operación administrativa que, al aviso de Leo, registre el inicio y fin de los tres días de gracia en una fuente confiable; comprobar que el vencimiento quite Pro sin exigir que Leo vuelva a avisar y conserve el permiso de copias. Si Spark no permite garantizarlo, detener esa parte y explicar la limitación.
- [x] Preparar la estructura del registro privado: identificador del cliente y UID, proyecto, contacto mínimo, fecha y resultado de cada aviso de pago, período de gracia y fecha de cada decisión de Leo. Guardar el registro separado del código y fuera de Git; no incluir contraseñas, tokens ni datos sensibles de pago. Leo elegirá la ubicación y el formato al llegar el primer cliente, por lo que todavía no se crea el archivo con datos.

## FASE 3: Integrar permisos e interfaz

- [x] Integrar la matriz mediante `resolverAccesoManual`, `useAccesoManualStore` y `useAutenticacionStore`, conservando el store anterior de Play en pausa. Observar el documento y limpiar el estado al cambiar UID; no usar únicamente `estaAutenticado` como autorización de funciones Pro o copias.
- [x] Adaptar `PanelCopiasSeguridad.vue`: bloquear descarga, selección, previsualización y confirmación si falta `puedeGestionarCopias`; explicar el requisito sin impedir otras opciones de configuración. Revalidar al confirmar y si cambia la cuenta o el permiso; invalidar selección pendiente cuando corresponda.
- [x] Adaptar `ServicioRespaldo` y sus consumidores para comprobar permiso y cuenta vigente en todas las etapas, sin confiar solo en el estado visual; mantener importación de faltantes, manejo de cambios de sesión y recuperación ante importación parcial. Documentar que el control en el cliente no equivale a impedir el acceso directo a datos propios.
- [x] Mantener el bloqueo de envío, descarga e impresión de presupuestos al finalizar Pro; conservar vista de prueba, publicidad y datos conforme al comportamiento confirmado con Leo. Revisar acciones compartidas y todos sus consumidores, no solo botones.
- [x] Utilizar los avisos existentes para comunicar el fin de la prueba y el contacto de soporte sin presentar compra Google como activa. El enlace o teléfono concreto queda pendiente de la decisión de Leo.

## FASE 4: Adaptar funcionamiento sin conexión

- [x] Adaptar referencia persistida para incluir permiso de copias, UID y proyecto; invalidar referencias antiguas o incompletas de forma segura y definir migración sin filtrar permisos entre cuentas.
- [x] Reutilizar hora de servidor y reloj monotónico Android para aplicar el fin exacto de la prueba; si el reloj no es verificable después de reiniciar, pedir conexión y conservar datos. El margen previo de Play no se aplica a la prueba.
- [x] Aplicar como máximo cinco días sin conexión desde la última verificación confiable para Pro manual; después pedir conexión. No extender prueba ni gracia cuyo vencimiento sea conocido. Documentar que una baja remota no llega a un dispositivo desconectado. Mantener el permiso de copia confirmado de quien pagó, sujeto a la disponibilidad real de sus datos.
- [x] En web conservar el comportamiento documentado para sesión abierta y reconectar; no prometer disponibilidad offline no implementada. Revisar estados de carga, errores y cambio de proyecto.

## FASE TESTING

### Pruebas automatizadas por Codex

- [x] Ejecutar las pruebas específicas del diseño Spark en emuladores con datos ficticios y en el proyecto de pruebas identificado. Se comprobaron la fecha del servidor, recuperación de alta, permisos y cinco días sin conexión simulados.
- [x] Cubrir las cuatro filas de la matriz, exenciones, prueba vencida, activación, baja, reactivación y pago conservado; incluir límites exactos de siete y tres días, verificación y ausencia de reinicio de la prueba. La falta de referencia conserva el acceso pendiente hasta comprobarlo.
- [x] Cubrir transacciones simultáneas, estado privado no modificable por cliente, cuentas anteriores, reinicio de app, cambio de usuario y proyecto, referencias incompletas y comportamiento sin red con datos sintéticos.
- [x] Cubrir descarga, lectura, confirmación e importación JSON antes y después del pago; cambios de sesión o permisos durante operaciones y errores parciales; comprobar que funciones Pro y copias se controlan por separado. La descarga web se verificó interceptando el enlace; el selector Android se probó con datos ficticios.
- [x] Ejecutar las pruebas pertinentes de suscripción, respaldo, reloj, panel, Firebase, TypeScript y formato. Las pruebas de Firebase se ejecutaron con puertos alternativos porque el puerto habitual estaba ocupado; no se modificaron los proyectos reales durante esas pruebas.

### Interfaz y Android por Codex

- [ ] Con datos sintéticos, verificar en web y teléfono la matriz, el aviso, las salidas y ambas acciones JSON; cubrir anchos de teléfono y escritorio, errores y reconexión. Usar las instalaciones y herramientas autorizadas sin afectar datos reales.
- [x] Antes de compilar o modificar código obtener la aprobación explícita requerida para la ejecución. Para instalar solo usar el dispositivo `f18c5937`, verificar su estado y el paquete `com.calculatupresupuesto.app`; no borrar datos ni reemplazar cuentas reales. Leo completa cualquier MFA o consentimiento.
- [x] Probar con reloj modificado, pérdida de red, reinicio y acceso recuperado; contrastar los resultados reales con los límites acordados. La ventana de cinco días se verificó con tiempo simulado; no se validaron pagos reales.
- [ ] Revisar diff y estado Git, actualizar documentación vigente y comunicar resultados, riesgos y pasos pendientes sin hacer commit ni push salvo solicitud.

## Progreso del plan

- [x] Fase 1: Resolver decisiones y definir el modelo. Las decisiones que Leo aplazó permanecen registradas como pendientes.
- [x] Fase 2: Preparar servidor y operación manual. El archivo privado con clientes se creará cuando Leo indique su ubicación y llegue el primero.
- [x] Fase 3: Integrar permisos e interfaz. El contacto concreto de soporte queda pendiente de decisión.
- [x] Fase 4: Adaptar funcionamiento sin conexión. Las pruebas del límite de cinco días usan tiempo simulado.
- [ ] Fase Testing.

Fecha de creación: 1 de diciembre de 2026

Fecha de última actualización: 2 de diciembre de 2026

Estado: EN PROCESO

## Avance de implementación

- [x] Leo eligió WhatsApp para soporte. Se preparó el botón con el número centralizado y vacío hasta que tenga el chip; sin un número válido se conserva el mensaje genérico.
- [x] El botón de WhatsApp se mostró en una vista web aislada y en el POCO con un número ficticio; no se abrió una conversación ni se enviaron mensajes. Se verificó que el aviso de salida ofrece WhatsApp solo si hay número y no falta conexión. Las pruebas de reloj anteriores incluyen desconexión, reinicio físico y recuperación; el límite de cinco días sigue comprobado con tiempo simulado.
- [x] Con un número personal facilitado por Leo exclusivamente para pruebas, una versión Android aislada abrió WhatsApp desde el botón de soporte. WhatsApp quedó buscando el destino, por lo que no se confirmó la apertura de la conversación; no se envió ningún mensaje. El número definitivo sigue pendiente y la configuración versionada permanece vacía.
- [x] En el POCO se adelantó manualmente la fecha un día y el puente de reloj Android siguió proporcionando una referencia coherente. Se restableció la hora automática y se confirmó la fecha correcta. Esta comprobación del puente no sustituye una prueba integral del acceso con la fecha modificada; el límite de cinco días se probó con tiempo simulado.
- [x] El enlace directo de prueba con el número temporal de Leo abrió en el navegador de Codex WhatsApp Web y su conversación, con el texto preparado. Se borró el texto sin enviarlo; esta prueba no recorrió el botón de la app web, cuya configuración sigue sin número definitivo.
- [x] Se volvieron a ejecutar en computadora `test:acceso-manual` (12 casos) y `test:reloj` (2 casos): todos pasaron. El vencimiento de cinco días se comprueba mediante reloj simulado.
- [x] En el POCO, con Firebase de pruebas, se configuró temporalmente una cuenta no exenta como cliente Pro activo. Tras verificar la referencia del servidor, se desactivó Wi-Fi, se adelantó un día la fecha y se reinició la app: se pudo generar un PDF. Se atrasó luego la fecha un día respecto de la fecha real, se reinició la app y se volvió a generar el PDF. Se restauraron el estado comercial original de prueba, la hora automática y Wi-Fi, y la app recuperó el estado original del servidor. No se esperaron cinco días reales ni se modificó Firebase de producción.
- [x] El 2 de diciembre de 2026 Leo decidió posponer la conversación sobre las condiciones de cobro y el canal Android. Continuar con las comprobaciones técnicas sin asumir que autorizó un canal de distribución concreto.
- [x] El 2 de diciembre de 2026 pasaron 29 pruebas de reglas, concurrencia, autenticación y administración en emuladores. Además, se forzó el rechazo de la creación de la prueba, se restauraron las reglas y se confirmó que el reintento crea una fecha única; dos casos de integración pasaron. Un intento anterior de simular la desconexión no era fiable por las conexiones separadas del SDK y se sustituyó por el rechazo controlado; no demuestra una desconexión real durante el registro.
- [x] La compilación web con configuración de producción y acceso manual activado se generó en una copia temporal aislada, sin publicarla.
- [x] El 2 de diciembre de 2026 se validaron y desplegaron únicamente las reglas de Firestore en producción y se comprobó su presencia. Se prepararon y verificaron las exenciones de las tres cuentas existentes; dos conservaban una exención anterior y la tercera se incluyó por la decisión de Leo sobre las cuentas existentes. No se publicaron versiones de la app.
- [x] El acceso manual se activó en el código local después de preparar producción. `test:respaldo` se adaptó para utilizar un permiso de copia simulado y sus dos casos pasaron; `test:acceso-manual` pasó con once casos.
- [x] La aplicación local conectada a producción conservó la sesión existente y mostró ambas acciones de copia habilitadas tras la migración. No se descargaron ni importaron datos reales.
- [x] Se comprobó que las referencias Android de otro proyecto o incompletas no conceden permisos. Con el acceso manual activado pasaron doce casos de `test:acceso-manual`, dos de respaldo, trece de suscripción, dos de reloj y siete del panel. La compilación web del proyecto con configuración de producción también terminó correctamente.
- [x] En una vista web aislada con datos ficticios, se bloqueó la lectura de JSON antes del pago y se completó la previsualización, confirmación e importación después; tras la baja se pudo volver a leer sin duplicar registros. Un nuevo intento de observar el evento de descarga agotó el tiempo en el navegador de pruebas; no se considera repetida esa descarga.
- [x] Se aclaró el intento anterior: el aviso de Pro impedía el clic en descarga. Al cerrarlo y repetir la prueba con pago anterior y Pro vencido, la vista ficticia generó el enlace de descarga JSON y mostró el aviso de inicio. Se interceptó el enlace para no guardar archivos; la prueba no verifica el guardado físico.
- [x] En la vista de copias web con datos ficticios se comprobó el ancho del contenido a 360, 768 y 1280 píxeles: el diseño no desbordó horizontalmente en ninguno de los tres tamaños.
- [x] Se regeneró y compiló Android con la configuración de Firebase y publicidad de producción. La APK generada es de release, sin firma, y se verificó su paquete. No se instaló ni publicó.
- [x] La comprobación final de TypeScript y `lint:check` pasó con el acceso manual activado. Las modificaciones siguen sin commit ni push.
- [ ] Antes de distribuir mediante Google Play, revisar el modelo de cobro propuesto: la [política de pagos de Google Play](https://support.google.com/googleplay/android-developer/answer/9858738?hl=es) exige normalmente Play Billing para funciones digitales y limita dirigir usuarios a otros medios de pago, sujeto a excepciones y programas aplicables. Un mensaje genérico de soporte no garantiza por sí solo que el recorrido de cobro cumpla la política.

- [x] Revisión en Authentication de ambos proyectos: las cuentas visibles coinciden con las confirmadas por Leo; no se modificaron usuarios ni proyectos.
- [x] Modelo aislado de acceso manual con prueba, pago histórico, gracia y límite sin conexión; tres pruebas de dominio aprobadas.
- [x] Reglas para inicio inmutable con hora de servidor y protección del estado comercial: 26 pruebas aprobadas en el emulador. Las reglas se validaron con el MCP y se desplegaron únicamente al proyecto de pruebas; producción no se modificó.
- [x] Pruebas aisladas del acceso manual y de la conservación de la referencia web para la misma cuenta; compilación TypeScript del proyecto y de `functions/` aprobadas.
- [x] El servicio de copias rechaza la exportación antes de leer datos si la cuenta no tiene permiso; prueba aislada aprobada. La interfaz revalida el permiso al solicitar o confirmar una operación.
- [x] Preparado el procedimiento administrativo con vista previa, fechas del servidor y verificación de la exención anterior. Validado en emuladores; con el proyecto Firebase real de pruebas sigue pendiente porque no hay credenciales de aplicación predeterminadas configuradas en esta PC.
- [x] La prueba integrada con emuladores de Authentication y Firestore verificó el registro de prueba antes de verificar el correo, la lectura del estado de pago y la gestión manual de activación, gracia, reactivación y migración de exención.
- [x] En el POCO, una vista ficticia comprobó el bloqueo de copia en prueba, el aviso de soporte al perder Pro, el selector para guardar JSON y el selector de importación tras un pago anterior. También se comprobó el puente del reloj nativo. No equivalen a una prueba completa con cuentas reales.
- [x] El store Android se probó con reloj y almacenamiento simulados para el límite de cinco días, reinicio y cambio de cuenta, conservando el permiso de copias solo para la cuenta correcta.
- [x] En Firebase Spark de pruebas se creó un documento comercial sintético con el MCP, se actualizó una gracia usando tiempo del servidor y precondición de versión, se comprobó el pago conservado y se eliminó el documento; se verificó su ausencia. No se modificaron cuentas.
- [x] En la vista aislada de Android se corrigió y volvió a comprobar la desaparición del aviso de bloqueo anterior cuando se habilitan las copias.
- [x] Prueba web autenticada en una instancia aislada con el acceso manual activado y Firebase Spark de pruebas: cuenta verificada sin pago, copia bloqueada, simulación administrativa de pago que habilita ambas acciones y baja simulada que muestra el aviso Pro mientras conserva las copias. Se verificó que el inicio de prueba no cambió y se eliminó el estado comercial temporal mediante precondición de versión; se cerró la sesión. El documento de inicio de prueba creado para la cuenta de pruebas se conserva.
- [x] Compilación Android de la copia aislada con el acceso manual activado, Firebase y publicidad de pruebas: `npm run build:android` completado. El artefacto no es para distribución.
- [x] Se compiló la variante Android de depuración, se verificó el paquete y se instaló en el POCO autorizado conservando los datos.
- [x] En el POCO desbloqueado, con la sesión existente y Firebase de pruebas, se observó Pro habilitado y ambas copias bloqueadas sin pago confirmado. Al apagar Wi-Fi y reiniciar el proceso de la app se conservó ese acceso mediante la referencia local; al reconectar se actualizó sin error. Se restauró Wi-Fi. Esto no prueba el vencimiento real de cinco días ni un reinicio completo del teléfono.
- [x] En la misma sesión Android se simuló un primer pago en Firestore de pruebas: se habilitaron Pro y copias. Al simular la baja, Pro se desactivó y apareció el aviso, mientras las copias continuaron habilitadas; ese permiso sobrevivió a cerrar y abrir la app sin Wi-Fi. Tras reconectar se eliminó el documento comercial temporal con precondición de versión y se confirmó que volvió el estado inicial sin pago; no se borraron datos de la cuenta.
- [x] En Android y Firebase de pruebas se simuló una gracia de tres días con referencia del servidor: Pro y copias quedaron habilitados. Al cambiar temporalmente el vencimiento a una fecha pasada, Pro se bloqueó, apareció el aviso y las copias permanecieron habilitadas. Se eliminó el documento comercial temporal con precondición de versión.
- [x] En el proyecto de pruebas se comprobó una exención anterior en `suscripcionesPrivadas`, se migró con el MCP al nuevo estado comercial y el POCO confirmó acceso Pro y a copias. Esta migración es permanente en pruebas; no se modificó producción.
- [x] Tras reiniciar completamente el POCO con conexión, la aplicación recuperó la sesión, volvió a consultar el acceso y mantuvo los permisos de la exención migrada sin error.
- [x] Tras reiniciar completamente el POCO sin Wi-Fi, la referencia de reloj anterior dejó de ser verificable: la aplicación pidió conexión, suspendió Pro y conservó el derecho a copias. Al restaurar Wi-Fi verificó el acceso y recuperó ambos permisos sin error.
- [x] Se reforzó la comprobación del estado administrativo y de la exención dentro de la transacción, y se agregó una vista previa y resultado sin credenciales. Las operaciones de copias vuelven a comprobar cuenta y permiso después de preparar o leer el archivo.
- [x] Las pruebas administrativas con emuladores aprobaron vista previa, pago, gracia, reactivación, migración y rechazo de un documento incompleto; las pruebas de copias también comprobaron la revocación del permiso durante la lectura. Un primer intento de emulador encontró el puerto ocupado y se repitió con puertos libres.
- [x] La interfaz web aislada comprobó con un archivo ficticio que una revocación durante la lectura cancela la previsualización y muestra el aviso. Las pruebas automáticas también cubren el cambio de cuenta durante la lectura, la revocación entre grupos de importación, los límites exactos de prueba y gracia y la exención con reloj inválido; `test:acceso-manual` pasó con once casos y `typecheck` terminó correctamente.
- [x] Tras la corrección de copias, se recompiló Android con Firebase y publicidad de pruebas, se verificó el paquete y se reinstaló en el POCO sin borrar datos. Se confirmó que recuperó la sesión y ambos permisos de la exención migrada.
- [ ] Completar las comprobaciones autenticadas pendientes. La migración de exenciones ya se verificó en producción mediante el MCP; la herramienta administrativa CLI sigue necesitando credenciales de aplicación no configuradas en esta PC.
- [x] Comprobar en el POCO desconexión, reconexión y reinicio; el límite de cinco días se comprobó con tiempo simulado.
- [x] Regenerar los recursos Android para producción antes de preparar distribución. La APK de depuración instalada en el POCO sigue usando Firebase y publicidad de pruebas; la APK de release generada no está firmada.
- [ ] Completar la integración, las pruebas del flujo real y la documentación operativa antes de activar el acceso manual.
