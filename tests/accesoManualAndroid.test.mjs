import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { createPinia, setActivePinia } from 'pinia';

let servidor;
let useAccesoManualStore;
let servicio;
let reloj;

before(async () => {
  const modulos = {
    '@/configuracion/firebase': '\0firebase-android-ficticio',
    '@/servicios/suscripcion/accesoManualFirebase': '\0servicio-android-ficticio',
    '@/servicios/suscripcion/relojAndroid': '\0reloj-android-ficticio',
    '@capacitor/core': '\0capacitor-android-ficticio',
    '@capacitor/preferences': '\0preferencias-android-ficticio',
  };
  servidor = await createServer({
    configFile: false,
    envFile: false,
    optimizeDeps: { noDiscovery: true },
    plugins: [
      {
        name: 'android-manual-aislado',
        resolveId(id) {
          return Object.values(modulos).includes(id) ? id : null;
        },
        load(id) {
          if (id === '\0firebase-android-ficticio')
            return "export const obtenerFirebase = () => ({ aplicacion: { options: { projectId: 'ficticio' } } });";
          if (id === '\0capacitor-android-ficticio')
            return "export const Capacitor = { getPlatform: () => 'android' };";
          if (id === '\0preferencias-android-ficticio')
            return 'const datos = new Map(); export const Preferences = { async get({key}) { return {value: datos.get(key) ?? null}; }, async set({key,value}) { datos.set(key,value); } };';
          if (id === '\0servicio-android-ficticio')
            return `
          let respuesta = null; export function cambiarRespuesta(valor) { respuesta = valor; }
          export async function consultarAccesoManual() { if (!respuesta) throw new Error('Sin conexión'); return respuesta; }
        `;
          if (id === '\0reloj-android-ficticio')
            return `
          let reloj = { arranques: 1, milisegundosTranscurridos: 100 };
          export function cambiarReloj(valor) { reloj = valor; }
          export async function obtenerReferenciaRelojAndroid() { return reloj; }
          export function calcularTiempoTranscurrido(a,b) { return a.arranques === b.arranques && b.milisegundosTranscurridos >= a.milisegundosTranscurridos ? b.milisegundosTranscurridos - a.milisegundosTranscurridos : null; }
        `;
          return null;
        },
      },
    ],
    resolve: {
      alias: [
        ...Object.entries(modulos).map(([find, replacement]) => ({ find, replacement })),
        { find: '@', replacement: fileURLToPath(new URL('../src', import.meta.url)) },
      ],
    },
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'error',
  });
  ({ useAccesoManualStore } = await servidor.ssrLoadModule('/src/stores/accesoManual.ts'));
  servicio = await servidor.ssrLoadModule('\0servicio-android-ficticio');
  reloj = await servidor.ssrLoadModule('\0reloj-android-ficticio');
});

after(async () => {
  await servidor?.close();
});

test('Android conserva copias tras cinco días, reinicio y cambio de cuenta', async () => {
  setActivePinia(createPinia());
  const store = useAccesoManualStore();
  servicio.cambiarRespuesta({
    inicioPrueba: 1_000,
    horaServidor: 1_000,
    estado: { pagoConfirmadoAlgunaVez: true, proActivo: true, exento: false, finGracia: null },
  });
  await store.cargar('cuenta-a');
  assert.equal(store.acceso?.puedeGenerarSalida, true);
  servicio.cambiarRespuesta(null);
  reloj.cambiarReloj({ arranques: 1, milisegundosTranscurridos: 100 + 5 * 86400000 });
  await store.cargar('cuenta-a');
  assert.equal(store.acceso?.puedeGenerarSalida, false);
  assert.equal(store.acceso?.puedeGestionarCopias, true);
  assert.equal(store.acceso?.necesitaConexion, true);
  reloj.cambiarReloj({ arranques: 2, milisegundosTranscurridos: 200 });
  await store.cargar('cuenta-a');
  assert.equal(store.acceso?.puedeGestionarCopias, true);
  assert.equal(store.acceso?.necesitaConexion, true);
  await store.cargar('cuenta-b');
  assert.equal(store.acceso, null);
  store.limpiar();
});
