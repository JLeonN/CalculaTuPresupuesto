# Calcula tu presupuesto

Aplicación responsive para crear, calcular, guardar y compartir presupuestos profesionales desde navegador y Android. El nombre y el logo de cada empresa se configuran dentro de la aplicación.

## Stack

- Quasar CLI y Vite.
- Vue 3 con Composition API y `<script setup>`.
- TypeScript estricto.
- Vue Router en modo hash y Pinia.
- Capacitor 8 para Android.
- Modo oscuro permanente.

## Rutas importantes

- `src/css/Variables.css`: fuente única de decisiones visuales reutilizables.
- `src/pages/IndexPage.vue`: pantalla inicial mínima.
- `src-capacitor/`: proyecto nativo; el identificador Android es `com.calculatupresupuesto.app`.
- `.github/workflows/deploy-pages.yml`: compilación y despliegue de `dist/spa` en GitHub Pages.
- `Planes/`: planes ejecutables y registro de evolución del proyecto.
- `C:/Z-Programacion/SolucionesAMedida/Clientes/MallicTesla`: contexto comercial, separado del código.

`src/assets/LogoCalculaTuPresupuesto.png` es el logo predeterminado del producto. `src/assets/LogoMallicTeslaOriginal.jpg` se conserva únicamente como referencia histórica y no forma parte de la identidad visible.

## Comandos

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
npm run dev:android
npm run build:android
```

`npm run build` genera la SPA en `dist/spa` con ruta pública `/CalculaTuPresupuesto/`. Desarrollo y Capacitor mantienen `/` como ruta pública.

## GitHub Pages

El workflow se ejecutará al publicar cambios en `main`. En GitHub se debe seleccionar **Settings > Pages > Build and deployment > GitHub Actions** si la configuración no se activa automáticamente.

El repositorio definitivo es `https://github.com/JLeonN/CalculaTuPresupuesto`. CH no crea commits ni ejecuta push; Leo decide cuándo versionar y publicar los cambios.

## Firebase en entorno de pruebas

El modelo de prueba y gestión manual se documenta en `Planes/PlanPruebaProGestionManual.md`. El interruptor `ACCESO_MANUAL_HABILITADO` está activado en el código local; antes de publicar una compilación se deben verificar las reglas y las exenciones del entorno. Las reglas nuevas están desplegadas en pruebas y producción, y las cuentas existentes de producción tienen sus exenciones preparadas. El estado de pago y la gracia son independientes de la prueba; `npm run test:acceso-manual` comprueba el dominio, la referencia web y el bloqueo de copias con datos ficticios. La integración anterior con Google Play permanece en pausa y el canal de distribución queda pendiente de decisión de Leo.

El comando `npm run acceso:administrar -- <proyecto> <uid> <activar|iniciar-gracia|migrar-exencion>` prepara una vista previa sin cambios. Requiere credenciales de aplicación administradora y el proyecto explícito; solamente la acción solicitada por Leo puede ejecutarse con `--confirmar`. La migración exige una exención anterior; la gracia usa una fecha del servidor y no se reinicia si ya existe. Antes de operar con cuentas reales, comprobar identidad, proyecto, permisos y resultado, sin registrar correos, credenciales ni datos de clientes en Git. El procedimiento todavía debe validarse en el entorno de pruebas.

El MCP de Firebase ofrece otra vía administrativa con la cuenta de desarrollo, sin configurar credenciales de aplicación locales. Para iniciar una gracia se puede crear un documento de reloj temporal y usar su `createTime` de Firestore para calcular el vencimiento, leer el estado comercial y aplicar una actualización condicionada a su `updateTime`; verificar el resultado y retirar solo el documento temporal creado. Si el estado cambió, detenerse y revisar en lugar de sobrescribirlo. En el proyecto de pruebas se comprobó con una cuenta autenticada la respuesta de la aplicación a un pago, una baja y una gracia simulados; los documentos comerciales temporales se retiraron. También se verificó la migración de una exención anterior en ese entorno.

El directorio `functions/` prepara el servidor de suscripción y todavía no está listo para despliegue. Utiliza Firebase Admin para consultar Authentication y Firestore, Firebase Functions para funciones autenticadas y tareas programadas, y Google Auth para consultar la API oficial de Play con la identidad del servidor. La vinculación de compras, la conciliación y las notificaciones están implementadas localmente y cuentan con pruebas sintéticas; falta comprobar el flujo real y su configuración por entorno. No configurar la fecha de activación ni desplegar estas funciones hasta completar esas comprobaciones y revisar costos con Leo.

El servidor incluye cifrado autenticado para conservar tokens de compra sin texto claro; la clave de 256 bits debe obtenerse de Secret Manager con acceso restringido y separado por entorno, sin guardarla en el repositorio. La función de registro coordina la comprobación, la reserva y la confirmación; el procesamiento de notificaciones y la reconciliación están preparados localmente, pero no están desplegados ni probados con Play real. La creación y operación de secretos puede generar costos y requiere revisión previa con Leo.

Para integrar compras Android se utilizará `@capgo/native-purchases` 8.9.6, necesario para consultar precios y compras mediante Google Play Billing sin un backend comercial adicional. La versión declara compatibilidad con Capacitor 8 y emplea Billing 9.1.0. La configuración nativa desactiva globalmente `autoFinishTransactions` y cada compra también desactiva `autoAcknowledgePurchases`, para que la confirmación corresponda al servidor. Antes de distribuir una compilación, verificar que la configuración generada conserve ese valor y probar compras, recuperación y eventos recibidos en Android.

El plugin está bajo [MPL-2.0](https://www.mozilla.org/en-US/MPL/2.0/); el paquete npm identifica como origen la [revisión 085c482 de su repositorio](https://github.com/Cap-go/capacitor-native-purchases/tree/085c482dc0b8be0c407e56b909b801164a9ba5ed). Según la licencia, al distribuir el ejecutable hay que poner a disposición el código fuente cubierto por MPL y avisar a quienes reciban la app cómo obtenerlo; si se modifica ese código, también hay que ofrecer las modificaciones cubiertas bajo MPL y conservar los avisos aplicables. La licencia permite combinarlo con código propio separado. En «Más» se preparó un aviso con enlaces a la licencia y la fuente; antes de distribuir, comprobar su presentación y funcionamiento en la compilación definitiva y revisar cualquier modificación al plugin. Esta revisión no acredita todavía que la distribución cumpla todos los requisitos.

La conexión de suscripción está controlada por `SUSCRIPCION_HABILITADA` y permanece desactivada. Antes de cualquier activación hay que revisar y probar por separado cada entorno: configurar desde servidor la fecha de activación y los identificadores de producto y plan, asignar las exenciones por UID, definir el secreto, permisos de Play y el tema Pub/Sub de ese proyecto. Las notificaciones de Play no cambian de entorno automáticamente con Firebase; verificar expresamente su destino y que las compras de prueba no entren en producción. La revisión programada propuesta usa Cloud Scheduler y procesa hasta 100 compras pendientes y 100 cuentas por ejecución, cada seis horas; su tiempo máximo está configurado en nueve minutos. Los reintentos se aplazan al menos una hora, pero dependen de la siguiente ejecución y pueden demorar más si hay acumulación o fallos. Comprobar capacidad, cuotas y costos antes de desplegarla. Una alerta de presupuesto ordinaria no detiene el gasto automáticamente.

Para preparar una futura integración, cada proyecto requiere los siguientes recursos y verificaciones, todavía pendientes de configuración y comprobación real:

- `configuracionSuscripcion/activacion`: campo `fecha` de tipo Timestamp, establecido por el servidor cuando se acuerde activar la prueba.
- `configuracionSuscripcion/play`: campos `producto` y `plan`, coincidentes con la suscripción y el plan base configurados en Play.
- El secreto `CLAVE_CIFRADO_PLAY`, generado por separado para cada entorno y accesible solo a las funciones que lo necesitan. Nunca guardar su valor en el repositorio ni en registros.
- Una identidad de servicio con los permisos necesarios para consultar Google Play y el tema Pub/Sub `avisos-play` con los permisos adecuados para recibir los avisos.
- Definir y comprobar el destino de los avisos para compras de prueba y producción; seleccionar otro proyecto Firebase no cambia automáticamente el destino configurado en Play.
- Desplegar reglas y funciones en el proyecto correcto solo después de revisar la facturación, los permisos y las pruebas; comprobar las notificaciones y la reconciliación antes de habilitar el interruptor.

Las pruebas sintéticas de suscripción se ejecutan con `npm run test:suscripcion`. Para las reglas y transacciones del servidor se necesitan las dependencias de la raíz y de `functions/`, y se usa `npm run test:firebase`; este comando inicia Firestore en el emulador con el proyecto ficticio `demo-calcula-pruebas` y puertos propios. No utiliza los datos de los proyectos reales.

`npm run test:reloj` comprueba el adaptador TypeScript con un plugin simulado: acepta una referencia válida, rechaza valores inválidos y no solicita el reloj nativo en la web. La prueba no reemplaza las comprobaciones en Android.

`npm run test:panel-suscripcion` renderiza el componente web con estados ficticios y reemplaza la configuración Firebase por un adaptador que rechaza cualquier intento de conexión. También comprueba los permisos centrales por estado y simula el resultado pendiente del plugin Android y su registro. Estas pruebas aisladas no habilitan la suscripción ni sustituyen las comprobaciones reales en navegador y teléfono.

Para revisar visualmente el panel web y las copias con estados ficticios, ejecutar `npm run test:panel-visual` y abrir `http://127.0.0.1:4179/tests/fixtures/panel-suscripcion.html`. El servidor escucha solo en esta computadora y sustituye Firebase por un adaptador que rechaza las conexiones. Los datos de esta vista se guardan localmente en su propio origen de prueba. Detenerlo con Ctrl+C al terminar. Es una vista aislada, no una prueba de las pantallas completas, publicidad o compras reales.

El mismo servidor también ofrece `http://127.0.0.1:4179/tests/fixtures/aplicacion-suscripcion.html` para revisar las pantallas de la aplicación con una cuenta y estados ficticios. Las operaciones usan almacenamiento local de ese origen; no prueban Firebase, compras ni publicidad nativa. Los botones superiores cambian el estado simulado y no activan la suscripción de la aplicación.

Leo decidió mantener ambos proyectos en el plan gratuito Spark mientras se evalúa el crecimiento de la aplicación. Las pruebas locales anteriores no requieren activar facturación; desplegar Cloud Functions para la suscripción requiere Blaze y una revisión previa de sus costos. La cantidad de clientes por sí sola no garantiza mantenerse dentro de las cuotas gratuitas.

Para esa revisión, la programación actual contiene una tarea cada seis horas por entorno: unas 120 ejecuciones en un mes de 30 días, además de las consultas y reintentos que cada ejecución genere. [Cloud Scheduler](https://cloud.google.com/scheduler/pricing) incluye tres tareas mensuales gratuitas por cuenta de facturación, compartidas entre sus proyectos; después cobra por tarea, no por ejecución. [Secret Manager](https://cloud.google.com/secret-manager/pricing) incluye seis versiones activas y 10.000 accesos mensuales por cuenta de facturación. [Pub/Sub](https://cloud.google.com/pubsub/pricing) incluye 10 GiB mensuales de tráfico básico por cuenta de facturación. Estas cuotas no garantizan un costo total cero: también deben estimarse funciones, cómputo, compilación, almacenamiento, Firestore, red, impuestos y otros usos de la misma cuenta antes de decidir.

Producción utiliza el proyecto independiente `calculatupresupuesto-prod`. El despliegue de GitHub Pages requiere las seis variables `QCLI_FIREBASE_*` en **Settings > Secrets and variables > Actions > Variables** del repositorio; el workflow comprueba que estén completas y que el proyecto sea el de producción. Estos valores forman parte pública del cliente: nunca colocar contraseñas ni claves privadas en ellos.

Para alternar los entornos locales, conservar los archivos ignorados `.env.firebase.pruebas`, `.env.firebase.produccion`, `google-services.pruebas.json` y `google-services.produccion.json` en la raíz. Las variables web se obtienen de la app web de cada proyecto y los JSON de sus apps Android correspondientes. El selector valida proyecto y paquete antes de copiar la pareja a `.env.local` y `src-capacitor/android/app/google-services.json`:

```bash
npm run firebase:pruebas
npm run firebase:produccion
```

Elegí el entorno antes de cada compilación y reiniciá Quasar si estaba abierto. No alternes mientras se está compilando ni cambies manualmente uno solo de los dos archivos activos. Si el selector informa que no pudo restaurarlos, revisá ambos antes de compilar. Las huellas de Play actuales y anteriores están registradas en producción y el JSON Android se volvió a descargar; si cambian las firmas, hay que actualizar las huellas y descargarlo otra vez. El acceso con Google de la versión distribuida por Play sigue pendiente de comprobación.

Los recursos Android generados pueden conservar la configuración y la publicidad de la última compilación de prueba aunque los archivos de configuración ya estén restaurados. Antes de compilar para otro entorno, volver a generar la app con Quasar y sincronizar Capacitor; no asumir que ejecutar Gradle directamente actualiza esos recursos.

La APK de depuración incluye una instrumentación del reloj dentro del paquete principal. En el POCO de pruebas, después de instalar una APK debug del entorno adecuado, se puede ejecutar `adb -s f18c5937 shell am instrument -w com.calculatupresupuesto.app/.RelojConfiableInstrumentacion`. El resultado correcto indica que dos lecturas nativas coinciden con el reloj monotónico y el contador de arranques de Android. Esta comprobación no prueba el puente JavaScript ni el comportamiento ante reinicios o cambios de hora. La instrumentación pertenece a `src/debug` y no se incluye en la compilación release.

Para comprobar el adaptador TypeScript real y el puente de Capacitor, ejecutar `npm run test:reloj-android:preparar` antes de compilar la APK debug. El comando genera un módulo temporal a partir del código vigente; está ignorado por Git y debe regenerarse si cambia el adaptador. Después de instalar esa APK, abrir la actividad con `adb -s f18c5937 shell am start -n com.calculatupresupuesto.app/.PruebaPuenteRelojActivity` y consultar el resultado con `adb -s f18c5937 logcat -d -s CH_PUENTE_RELOJ:I '*:S'`. Comprobar la fecha y hora de la línea para no confundirla con una ejecución anterior: `OK` confirma que el adaptador recibió una referencia coherente; no comprueba el ciclo completo de acceso. La actividad y el módulo se incluyen únicamente en `src/debug`.

Para examinar el store de suscripción en el POCO sin usar Firebase, `npm run test:ciclo-android:preparar` genera otro módulo de depuración con servidor ficticio y una clave de almacenamiento separada. Tras compilar e instalar una APK debug del entorno de pruebas, la actividad `PruebaCicloSuscripcionActivity` admite las acciones `iniciar`, `sin-conexion`, `reinicio` y `reconectar` mediante el argumento `--es accion`; consultar `CH_CICLO_SUSCRIPCION` en logcat. También se puede preparar un vencimiento ficticio de cuatro días con `iniciar-margen` y evaluarlo con `sin-conexion`, o uno de seis días con `iniciar-vencido` y evaluarlo con `sin-conexion-vencido`. Las acciones `referencia-ausente` y `referencia-corrupta` comprueban esos casos en la clave ficticia; `otra-cuenta`, después de `iniciar`, comprueba el aislamiento por cuenta. Las acciones usan un UID y un proyecto ficticios, el reloj y Preferences reales, y no modifican la referencia de suscripción habitual. El resultado no sustituye una prueba con servidor y compra reales. Antes de probar un reinicio, guardar la referencia con `iniciar`, cortar el Wi-Fi y mantenerlo apagado hasta comprobar `reinicio` tras desbloquear el teléfono.

Para revisar la interfaz completa dentro del WebView Android sin Firebase ni Play, `npm run test:interfaz-android:preparar` genera recursos exclusivos de depuración. Después de compilar e instalar una APK debug de pruebas, abrir `com.calculatupresupuesto.app/.PruebaInterfazSuscripcionActivity`. La actividad usa datos en memoria y simula publicidad, referencias de suscripción y compras; el reloj y las acciones de archivos son nativos. No sustituye la comprobación de publicidad, cobros ni servidor reales. El generador rechaza recursos que contengan identificadores reales de proyecto, referencia o anuncio.

La variante `node scripts/preparar-interfaz-android.mjs --admob-prueba` usa el SDK de publicidad con la unidad oficial de prueba. Para no aceptar consentimientos durante la prueba, esta variante no abre el formulario: si no se permite solicitar anuncios, no mostrará el banner. Las cuentas, los datos, las compras y las referencias siguen siendo ficticios; hay que regenerar la APK debug después de cambiar de variante.

El proyecto Firebase de desarrollo es `calculatupresupuesto-pru-b2e9a` (plan Spark). Firestore está en `southamerica-east1`. Authentication admite correo/contraseña y Google; el registro por correo exige verificarlo antes de usar la cuenta. Los dominios autorizados por ahora son `localhost` y los propios de Firebase. En Android solo se registraron las huellas SHA de depuración; antes de publicar una versión nueva hay que registrar la huella de la firma de Play. La configuración web y Android se obtienen siempre desde la cuenta de desarrollo indicada en `Memory.md`.

Copiá `.env.example` a `.env.local` y completá allí los identificadores públicos de la app web registrada en Firebase Console. Reiniciá Quasar después de cambiarlos. Si faltan, la app permite el uso local como visitante, sin iniciar sesión. El antiguo usuario y contraseña de prueba ya no forman parte del cliente. La configuración de Android se descarga con Firebase CLI al archivo ignorado `src-capacitor/android/app/google-services.json`:

```bash
npx --yes firebase-tools@14.22.0 apps:sdkconfig ANDROID 1:769212974243:android:624c9427548ee56839ab16 --out src-capacitor/android/app/google-services.json --project calculatupresupuesto-pru-b2e9a
```

Las pruebas Android se hacen en el teléfono dedicado de Leo con el identificador habitual `com.calculatupresupuesto.app`. No crear una segunda variante de la aplicación para probarla.

Las credenciales personales, claves de servicio y futuros secretos de pagos nunca deben escribirse en el cliente. El antiguo `.env.local` con credenciales provisionales quedó en el historial Git anterior a `v0.0.7`; si esa contraseña se reutilizó en otro servicio, hay que cambiarla.

### Credenciales locales de cuentas de prueba

Leo puede abrir `.credenciales-pruebas.local.md` y completar allí las cuentas de prueba y la cuenta dedicada al desarrollo de Firebase. El archivo está ignorado por Git, pero su contenido queda en texto plano en esta PC. No colocar allí cuentas personales, claves de servicio ni secretos de pagos. CH solo lo consultará cuando una tarea lo requiera y no mostrará las contraseñas en respuestas ni registros. Los pasos de verificación de Google siguen siendo manuales.

El visitante guarda clientes, materiales, presupuestos y configuración en su dispositivo. La cuenta autenticada usa `usuarios/{uid}/{clientes|materiales|presupuestos}/{id}` y `usuarios/{uid}/configuracion/principal` en Firestore. La app no sube automáticamente los datos locales: se exporta un JSON desde la versión anterior y se importa bajo la cuenta elegida; la importación conserva IDs y agrega solo faltantes. Las reglas publicadas permiten acceso únicamente al dueño con correo verificado. El comando para reproducirlas es:

```bash
npx --yes firebase-tools@14.22.0 deploy --only firestore:rules --project calculatupresupuesto-pru-b2e9a
```

Android usa la caché persistente de Firestore; la web usa caché en memoria para no dejar datos en el almacenamiento persistente de una PC compartida. Al cambiar de cuenta se vacían los stores, se remontan las páginas y se ignoran lecturas antiguas. Si una escritura demora más de tres segundos, la app permite continuar y avisa que el cambio quedó pendiente de sincronización; informa cuando se confirma o falla. Ediciones simultáneas del mismo documento se resuelven por la última escritura. La sincronización sin red todavía necesita comprobación manual en Android y web antes de considerarse cerrada. Las transacciones de importación requieren conexión.

Cloud Storage no está activado porque exigiría Blaze. Los logos se guardan dentro de configuración y presupuestos con límite de 350 KB; cada documento se rechaza si su JSON supera 900 KB. Las copias antiguas con logos mayores pueden requerir reducirlos antes de importar.

Durante estas pruebas, Descargar y Enviar siguen habilitados por sesión iniciada; Imprimir se muestra únicamente en el navegador de escritorio. El visitante ve la marca `VERSIÓN DE PRUEBA`. Prueba gratuita, exención de Pablo y pagos pertenecen a otro plan. Las variables web de producción están configuradas en GitHub y el workflow actualizado se desplegó correctamente; la web publicada usa Firebase de producción. En el POCO se comprobó una APK de producción con correo y contraseña, lectura de datos, vista previa y descarga de PDF. Falta comprobar Google Login en una versión distribuida y firmada por Play; la firma debug de esta PC está asociada al proyecto de pruebas y no puede registrarse con el mismo paquete en el de producción.

La identidad visual reutilizable se mantiene centralizada en `src/css/Variables.css`.

## Evolución funcional

Cada módulo tendrá un plan ejecutable propio y no debe implementarse
improvisadamente desde el plan maestro. Orden recomendado:

1. Base visual y navegación.
2. Clientes y catálogo de materiales.
3. Creación y cálculo de presupuestos.
4. PDF configurable y envío por WhatsApp.
5. Adicionales y aceptación del cliente.
6. Persistencia, sincronización, Google Login y seguridad con Firebase.

Ya existen implementaciones locales de clientes, materiales, presupuestos, configuración, PDF y envío por WhatsApp. Los módulos restantes deben continuar mediante planes independientes.

## Identidad técnica y almacenamiento

El paquete npm usa `calcula-tu-presupuesto`, la ruta pública es `/CalculaTuPresupuesto/` y Android usa `com.calculatupresupuesto.app`.

Los repositorios locales escriben bajo claves `calcula-tu-presupuesto:*`. Durante la lectura, un adaptador privado reconoce las claves históricas `mallic-tesla:*`, copia su contenido exacto, verifica la copia y solo entonces elimina la clave anterior.

## Copias de seguridad

En **Configuración > Seguridad**, una sesión iniciada permite descargar o importar una copia JSON. Incluye todos los clientes, materiales, presupuestos y la configuración que se haya guardado, con sus identificadores y datos anidados. No incluye la sesión, las credenciales de acceso ni preferencias de interfaz.

La importación compara identificadores y agrega solamente registros faltantes. Si un cliente, material o presupuesto ya existe, conserva el registro local completo, aunque la copia tenga otra versión de sus datos. Tampoco borra los registros locales que no aparecen en el archivo. Antes de importar muestra un resumen y pide confirmación. Una importación interrumpida se puede repetir con el mismo archivo para completar lo pendiente.

En Android se debe elegir un destino externo desde la hoja de compartir, por ejemplo Archivos o una unidad propia. Una copia que solo permanezca dentro de la aplicación puede perderse al desinstalarla. El JSON contiene teléfonos y puede contener datos bancarios: guardarlo en un lugar privado. El formato de respaldo tiene versión propia y no depende de las claves locales; el futuro plan de Firebase deberá leerlo bajo el `uid` autenticado y con reglas de acceso, sin instalar Firebase en este módulo.

## Publicidad AdMob en Android

El banner inferior se solicita únicamente para visitantes de Android, después de consultar el consentimiento. La SPA web y las sesiones iniciadas no solicitan anuncios. El ID de aplicación Android (`ca-app-pub-7620083100302566~7742704663`) está en el manifiesto mediante `admob_app_id`; la unidad del banner (`ca-app-pub-7620083100302566/2220669269`) y la unidad oficial de prueba están en `src/configuracion/configuracionPublicidad.ts`. El ID de editor es `pub-7620083100302566`.

`PUBLICIDAD_DE_PRUEBA = false` deja seleccionada la publicidad de producción para la próxima compilación de publicación. Para compilar una APK de prueba, cambiarlo temporalmente a `true` y restaurarlo después. Toda unidad futura, incluidos los formatos de video, debe aportar sus IDs real y de demostración a `obtenerConfiguracionSolicitudPublicidad`; este booleano seguirá siendo el único interruptor global.

El plugin `@capacitor-community/admob` está instalado en los paquetes raíz y `src-capacitor`. Antes de compilar Android, queda pendiente ejecutar `npx cap sync android` desde `src-capacitor` para registrar el plugin nativo.

`app-ads.txt` sigue pendiente por decisión de Leo. Cuando defina el sitio del desarrollador en Play, deberá publicar en su raíz un archivo con esta línea y pulsar «Verificar si hay actualizaciones» en AdMob:

```text
google.com, pub-7620083100302566, DIRECT, f08c47fec0942fa0
```

Antes de subir una versión con publicidad, Leo debe revisar en Play Console «Seguridad de los datos», los mensajes de privacidad y la política de privacidad. La declaración anterior de «No se recopilan datos» podría dejar de ser correcta.

Para probar el banner también es necesario configurar y publicar al menos un formulario de consentimiento para esta aplicación en AdMob. Sin él, `requestConsentInfo()` devuelve `Publisher misconfiguration` y la app no solicita el anuncio, incluso en modo de prueba.
