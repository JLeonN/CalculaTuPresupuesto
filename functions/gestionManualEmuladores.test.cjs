const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');

const ejecutar = promisify(execFile);
const proyecto = 'demo-calcula-pruebas';
const uid = 'cuenta-sintetica-gestion-manual';
let auth;
let base;

before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const app = initializeApp({ projectId: proyecto });
  auth = getAuth(app);
  base = getFirestore(app);
  await auth.createUser({ uid, email: 'sintetico@example.test', emailVerified: true });
});

after(async () => {
  await auth.deleteUser(uid);
  await base.doc(`usuarios/${uid}/accesoManual/comercial`).delete();
  await base.doc(`suscripcionesPrivadas/${uid}`).delete();
});

test('la gestión manual conserva pago, no reinicia gracia y permite reactivar', async () => {
  const ruta = `usuarios/${uid}/accesoManual/comercial`;
  const comando = (accion, confirmar = false) =>
    ejecutar(
      process.execPath,
      [
        'functions/lib/administrarAccesoManual.js',
        proyecto,
        uid,
        accion,
        ...(confirmar ? ['--confirmar'] : []),
      ],
      { env: process.env },
    );
  const vistaPrevia = await comando('activar');
  assert.match(vistaPrevia.stdout, /Estado anterior: null/);
  assert.match(vistaPrevia.stdout, /Cambio previsto:/);
  assert.equal((await base.doc(ruta).get()).exists, false);
  const activacion = await comando('activar', true);
  assert.match(activacion.stdout, /Estado posterior:/);
  let estado = (await base.doc(ruta).get()).data();
  assert.equal(estado.proActivo, true);
  assert.equal(estado.pagoConfirmadoAlgunaVez, true);
  await comando('iniciar-gracia', true);
  estado = (await base.doc(ruta).get()).data();
  assert.equal(estado.proActivo, false);
  assert.equal(estado.pagoConfirmadoAlgunaVez, true);
  assert.ok(estado.finGracia instanceof Timestamp);
  const fin = estado.finGracia.toMillis();
  await assert.rejects(comando('iniciar-gracia', true));
  assert.equal((await base.doc(ruta).get()).data().finGracia.toMillis(), fin);
  await comando('activar', true);
  estado = (await base.doc(ruta).get()).data();
  assert.equal(estado.proActivo, true);
  assert.equal(estado.finGracia, null);
  await assert.rejects(comando('migrar-exencion', true));
  await base.doc(`suscripcionesPrivadas/${uid}`).set({ exento: true });
  await comando('migrar-exencion', true);
  estado = (await base.doc(ruta).get()).data();
  assert.equal(estado.exento, true);
  assert.equal(estado.pagoConfirmadoAlgunaVez, true);
});

test('un estado comercial incompleto no se sobrescribe', async () => {
  const referencia = base.doc(`usuarios/${uid}/accesoManual/comercial`);
  const incompleto = { pagoConfirmadoAlgunaVez: true, proActivo: false };
  await referencia.set(incompleto);
  await assert.rejects(
    ejecutar(
      process.execPath,
      ['functions/lib/administrarAccesoManual.js', proyecto, uid, 'activar', '--confirmar'],
      { env: process.env },
    ),
  );
  assert.deepEqual((await referencia.get()).data(), incompleto);
});
