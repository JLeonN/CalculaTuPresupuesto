import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';

const PROYECTOS_PERMITIDOS = new Set([
  'calculatupresupuesto-pru-b2e9a',
  'calculatupresupuesto-prod',
]);
const TRES_DIAS_MS = 3 * 24 * 60 * 60 * 1000;

function validarEstado(datos: FirebaseFirestore.DocumentData | undefined): void {
  if (
    datos &&
    (typeof datos.exento !== 'boolean' ||
      typeof datos.proActivo !== 'boolean' ||
      typeof datos.pagoConfirmadoAlgunaVez !== 'boolean' ||
      !(datos.finGracia === null || datos.finGracia instanceof Timestamp))
  ) {
    throw new Error('Estado anterior inválido; revisar sin sobrescribir.');
  }
}

async function administrarAccesoManual(): Promise<void> {
  const [proyecto, uid, accion, confirmar] = process.argv.slice(2);
  const esEmulador =
    proyecto === 'demo-calcula-pruebas' &&
    !!process.env.FIRESTORE_EMULATOR_HOST &&
    !!process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (
    !proyecto ||
    (!PROYECTOS_PERMITIDOS.has(proyecto) && !esEmulador) ||
    !uid ||
    uid.includes('/') ||
    !['activar', 'iniciar-gracia', 'migrar-exencion'].includes(accion ?? '')
  ) {
    throw new Error(
      'Indicá proyecto, UID y acción válidos. La ejecución sin --confirmar no modifica datos.',
    );
  }
  const app = initializeApp({ credential: applicationDefault(), projectId: proyecto });
  const auth = getAuth(app);
  const base = getFirestore(app);
  const usuario = await auth.getUser(uid);
  if (usuario.disabled)
    throw new Error('La cuenta está deshabilitada; revisar antes de continuar.');
  const comercial = base.doc(`usuarios/${uid}/accesoManual/comercial`);
  const anterior = await comercial.get();
  const datos = anterior.data();
  validarEstado(datos);
  if (datos?.exento === true) throw new Error('La cuenta ya es exenta; no se modificará.');
  if (accion === 'migrar-exencion') {
    const anteriorExento = await base.doc(`suscripcionesPrivadas/${uid}`).get();
    if (anteriorExento.get('exento') !== true)
      throw new Error('No existe una exención anterior confirmada para esta cuenta.');
  }
  if (accion === 'iniciar-gracia' && datos?.pagoConfirmadoAlgunaVez !== true)
    throw new Error('No consta un pago confirmado para esta cuenta.');

  console.log(`Proyecto: ${proyecto}. Acción: ${accion}. Cuenta encontrada: sí.`);
  console.log(
    `Estado anterior: ${JSON.stringify(
      datos
        ? {
            pagoConfirmadoAlgunaVez: datos.pagoConfirmadoAlgunaVez,
            proActivo: datos.proActivo,
            exento: datos.exento,
            finGracia: datos.finGracia?.toDate().toISOString() ?? null,
          }
        : null,
    )}`,
  );
  if (confirmar !== '--confirmar') {
    console.log(
      `Cambio previsto: ${
        accion === 'activar'
          ? 'activar Pro y conservar el pago confirmado'
          : accion === 'iniciar-gracia'
            ? 'iniciar tres días de gracia y conservar el pago confirmado'
            : 'conservar la exención y el historial de pago'
      }.`,
    );
    console.log('Vista previa: no se modificaron datos.');
  } else {
    // El documento efímero proporciona una hora confirmada por Firestore, no por el reloj local.
    const referenciaHora = base.collection('relojesAdministracion').doc();
    await referenciaHora.create({ hora: FieldValue.serverTimestamp() });
    try {
      const marca = (await referenciaHora.get()).get('hora');
      if (!(marca instanceof Timestamp))
        throw new Error('No se pudo confirmar la hora del servidor.');
      await base.runTransaction(async (tx) => {
        const actual = (await tx.get(comercial)).data();
        validarEstado(actual);
        if (accion === 'migrar-exencion') {
          const exencion = await tx.get(base.doc(`suscripcionesPrivadas/${uid}`));
          if (exencion.get('exento') !== true)
            throw new Error('La exención anterior cambió; operación cancelada.');
        }
        if (actual?.exento === true)
          throw new Error('La cuenta pasó a exenta; operación cancelada.');
        if (accion === 'iniciar-gracia' && actual?.pagoConfirmadoAlgunaVez !== true)
          throw new Error('No consta un pago confirmado; operación cancelada.');
        if (accion === 'iniciar-gracia' && actual?.finGracia instanceof Timestamp)
          throw new Error('Ya existe una gracia registrada; no se reiniciará automáticamente.');
        tx.set(
          comercial,
          accion === 'migrar-exencion'
            ? {
                pagoConfirmadoAlgunaVez: actual?.pagoConfirmadoAlgunaVez === true,
                proActivo: false,
                exento: true,
                finGracia: null,
              }
            : accion === 'activar'
              ? { pagoConfirmadoAlgunaVez: true, proActivo: true, exento: false, finGracia: null }
              : {
                  pagoConfirmadoAlgunaVez: true,
                  proActivo: false,
                  exento: false,
                  finGracia: Timestamp.fromMillis(marca.toMillis() + TRES_DIAS_MS),
                },
        );
      });
      console.log('Estado comercial actualizado.');
      const resultado = (await comercial.get()).data();
      validarEstado(resultado);
      console.log(
        `Estado posterior: ${JSON.stringify({
          pagoConfirmadoAlgunaVez: resultado?.pagoConfirmadoAlgunaVez,
          proActivo: resultado?.proActivo,
          exento: resultado?.exento,
          finGracia: resultado?.finGracia?.toDate().toISOString() ?? null,
        })}`,
      );
    } finally {
      await referenciaHora.delete();
    }
  }
}

void administrarAccesoManual().catch(() => {
  console.error(
    'No se pudo administrar el acceso. Verificá la cuenta, el proyecto y la configuración.',
  );
  process.exitCode = 1;
});
