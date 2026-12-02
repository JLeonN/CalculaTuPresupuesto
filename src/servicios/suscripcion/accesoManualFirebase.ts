import {
  doc,
  getDocFromServer,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { obtenerFirebase } from '@/configuracion/firebase';
import type { EstadoComercialManual } from '@/dominio/accesoManual';

async function limitarEspera<T>(operacion: Promise<T>): Promise<T> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operacion,
      new Promise<never>((_, rechazar) => {
        temporizador = setTimeout(
          () => rechazar(new Error('No se pudo confirmar la conexión.')),
          10000,
        );
      }),
    ]);
  } finally {
    if (temporizador) clearTimeout(temporizador);
  }
}

export async function iniciarPruebaManual(uid: string): Promise<void> {
  const { autenticacion, baseDatos } = obtenerFirebase();
  if (!uid || autenticacion.currentUser?.uid !== uid) throw new Error('La sesión cambió.');
  const referencia = doc(baseDatos, 'usuarios', uid, 'accesoManual', 'prueba');
  await limitarEspera(
    runTransaction(baseDatos, async (transaccion) => {
      const anterior = await transaccion.get(referencia);
      if (!anterior.exists()) transaccion.set(referencia, { inicio: serverTimestamp() });
    }),
  );
}

export async function consultarAccesoManual(uid: string): Promise<{
  inicioPrueba: number;
  horaServidor: number;
  estado: EstadoComercialManual;
}> {
  const { autenticacion, baseDatos } = obtenerFirebase();
  if (autenticacion.currentUser?.uid !== uid || !autenticacion.currentUser.emailVerified)
    throw new Error('Verificá tu cuenta y volvé a iniciar sesión.');
  await iniciarPruebaManual(uid);
  const reloj = doc(baseDatos, 'usuarios', uid, 'accesoManual', 'reloj');
  await limitarEspera(setDoc(reloj, { hora: serverTimestamp() }));
  const [prueba, relojConfirmado, comercial] = await limitarEspera(
    Promise.all([
      getDocFromServer(doc(baseDatos, 'usuarios', uid, 'accesoManual', 'prueba')),
      getDocFromServer(reloj),
      getDocFromServer(doc(baseDatos, 'usuarios', uid, 'accesoManual', 'comercial')),
    ]),
  );
  if (autenticacion.currentUser?.uid !== uid) throw new Error('La sesión cambió.');
  const inicio = prueba.data()?.inicio;
  const hora = relojConfirmado.data()?.hora;
  if (!(inicio instanceof Timestamp) || !(hora instanceof Timestamp))
    throw new Error('No se pudo confirmar la fecha de acceso.');
  const datos = comercial.data();
  if (
    datos &&
    (typeof datos.pagoConfirmadoAlgunaVez !== 'boolean' ||
      typeof datos.proActivo !== 'boolean' ||
      typeof datos.exento !== 'boolean' ||
      !(datos.finGracia === null || datos.finGracia instanceof Timestamp))
  )
    throw new Error('El estado de la cuenta necesita revisión.');
  return {
    inicioPrueba: inicio.toMillis(),
    horaServidor: hora.toMillis(),
    estado: {
      pagoConfirmadoAlgunaVez: datos?.pagoConfirmadoAlgunaVez === true,
      proActivo: datos?.proActivo === true,
      exento: datos?.exento === true,
      finGracia: datos?.finGracia instanceof Timestamp ? datos.finGracia.toMillis() : null,
    },
  };
}
