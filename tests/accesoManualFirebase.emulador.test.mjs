import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  reload,
} from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, doc, getDocFromServer } from 'firebase/firestore';

const requireFunciones = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp: iniciarAdmin, deleteApp: cerrarAdmin } =
  requireFunciones('firebase-admin/app');
const { getAuth: authAdmin } = requireFunciones('firebase-admin/auth');
const { getFirestore: firestoreAdmin } = requireFunciones('firebase-admin/firestore');
let servidor;
let firebase;
let admin;
let usuario;
let servicio;

before(async () => {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
  firebase = initializeApp(
    { apiKey: 'ficticia', projectId: 'demo-calcula-pruebas' },
    'cliente-ficticio',
  );
  const autenticacion = getAuth(firebase);
  const baseDatos = getFirestore(firebase);
  connectAuthEmulator(autenticacion, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, {
    disableWarnings: true,
  });
  const [host, puerto] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
  connectFirestoreEmulator(baseDatos, host, Number(puerto));
  admin = iniciarAdmin({ projectId: 'demo-calcula-pruebas' }, 'admin-ficticio');
  servidor = await createServer({
    configFile: false,
    envFile: false,
    optimizeDeps: { noDiscovery: true },
    plugins: [
      {
        name: 'firebase-emulado',
        resolveId(id) {
          return id === '\0firebase-emulado' ? id : null;
        },
        load(id) {
          return id === '\0firebase-emulado'
            ? 'let valor; export function configurar(v) { valor = v; } export function obtenerFirebase() { return valor; }'
            : null;
        },
      },
    ],
    resolve: {
      alias: [
        { find: '@/configuracion/firebase', replacement: '\0firebase-emulado' },
        { find: '@', replacement: fileURLToPath(new URL('../src', import.meta.url)) },
      ],
    },
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'error',
  });
  const configuracion = await servidor.ssrLoadModule('\0firebase-emulado');
  configuracion.configurar({ aplicacion: firebase, autenticacion, baseDatos });
  servicio = await servidor.ssrLoadModule('/src/servicios/suscripcion/accesoManualFirebase.ts');
  usuario = (
    await createUserWithEmailAndPassword(
      autenticacion,
      'cliente-sintetico@example.test',
      'clave-sintetica-123',
    )
  ).user;
});

after(async () => {
  await servidor?.close();
  await deleteApp(firebase);
  await cerrarAdmin(admin);
});

test('el cliente registra la prueba antes de verificar y lee el estado comercial tras verificar', async () => {
  await servicio.iniciarPruebaManual(usuario.uid);
  const baseDatos = getFirestore(firebase);
  const ruta = doc(baseDatos, 'usuarios', usuario.uid, 'accesoManual', 'prueba');
  const primera = (await getDocFromServer(ruta)).data().inicio.toMillis();
  await servicio.iniciarPruebaManual(usuario.uid);
  assert.equal((await getDocFromServer(ruta)).data().inicio.toMillis(), primera);
  await assert.rejects(servicio.consultarAccesoManual(usuario.uid), /Verificá/);
  await authAdmin(admin).updateUser(usuario.uid, { emailVerified: true });
  await reload(usuario);
  await usuario.getIdToken(true);
  const prueba = await servicio.consultarAccesoManual(usuario.uid);
  assert.equal(prueba.inicioPrueba, primera);
  assert.equal(prueba.estado.pagoConfirmadoAlgunaVez, false);
  await firestoreAdmin(admin).doc(`usuarios/${usuario.uid}/accesoManual/comercial`).set({
    pagoConfirmadoAlgunaVez: true,
    proActivo: true,
    exento: false,
    finGracia: null,
  });
  const pagada = await servicio.consultarAccesoManual(usuario.uid);
  assert.equal(pagada.estado.proActivo, true);
  assert.equal(pagada.estado.pagoConfirmadoAlgunaVez, true);
  assert.ok(pagada.horaServidor >= primera);
});

test('un alta interrumpida recupera la prueba al reintentar', async () => {
  const autenticacion = getAuth(firebase);
  const baseDatos = getFirestore(firebase);
  const nueva = (
    await createUserWithEmailAndPassword(
      autenticacion,
      'recuperacion-sintetica@example.test',
      'clave-sintetica-456',
    )
  ).user;
  const reglas = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
  const reglasInterrumpidas = reglas.replace(
    'allow create: if request.auth != null && request.auth.uid == uid',
    'allow create: if false && request.auth != null && request.auth.uid == uid',
  );
  assert.notEqual(reglasInterrumpidas, reglas);
  const actualizarReglas = async (contenido) => {
    const respuesta = await fetch(
      `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/demo-calcula-pruebas:securityRules`,
      { method: 'PUT', body: JSON.stringify({ rules: { files: [{ content: contenido }] } }) },
    );
    assert.equal(respuesta.ok, true);
  };
  await actualizarReglas(reglasInterrumpidas);
  try {
    await assert.rejects(servicio.iniciarPruebaManual(nueva.uid));
  } finally {
    await actualizarReglas(reglas);
  }
  await servicio.iniciarPruebaManual(nueva.uid);
  const referencia = doc(baseDatos, 'usuarios', nueva.uid, 'accesoManual', 'prueba');
  const inicio = (await getDocFromServer(referencia)).data().inicio.toMillis();
  await servicio.iniciarPruebaManual(nueva.uid);
  assert.equal((await getDocFromServer(referencia)).data().inicio.toMillis(), inicio);
});
