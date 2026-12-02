import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { createPinia, setActivePinia } from 'pinia';

let servidor;
let useAccesoManualStore;
let simulado;

before(async () => {
  servidor = await createServer({
    configFile: false,
    envFile: false,
    optimizeDeps: { noDiscovery: true },
    plugins: [
      {
        name: 'aislar-acceso-manual',
        enforce: 'pre',
        resolveId(id) {
          if (id === '\0firebase-manual-simulado' || id === '\0consulta-manual-simulada') return id;
          if (id === '@/configuracion/firebase') return '\0firebase-manual-simulado';
          if (id === '@/servicios/suscripcion/accesoManualFirebase')
            return '\0consulta-manual-simulada';
          return null;
        },
        load(id) {
          if (id === '\0firebase-manual-simulado')
            return "export const obtenerFirebase = () => ({ aplicacion: { options: { projectId: 'ficticio' } } });";
          if (id === '\0consulta-manual-simulada')
            return `
          let respuesta = null;
          export function cambiarRespuesta(valor) { respuesta = valor; }
          export async function consultarAccesoManual() {
            if (!respuesta) throw new Error('Sin conexión');
            return respuesta;
          }
        `;
          return null;
        },
      },
    ],
    resolve: {
      alias: [
        { find: '@/configuracion/firebase', replacement: '\0firebase-manual-simulado' },
        {
          find: '@/servicios/suscripcion/accesoManualFirebase',
          replacement: '\0consulta-manual-simulada',
        },
        { find: '@', replacement: fileURLToPath(new URL('../src', import.meta.url)) },
      ],
    },
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: 'custom',
    logLevel: 'error',
  });
  ({ useAccesoManualStore } = await servidor.ssrLoadModule('/src/stores/accesoManual.ts'));
  simulado = await servidor.ssrLoadModule('\0consulta-manual-simulada');
});

after(async () => {
  await servidor?.close();
});

test('conserva permiso confirmado sin conexión solo para la misma cuenta', async () => {
  setActivePinia(createPinia());
  const store = useAccesoManualStore();
  simulado.cambiarRespuesta({
    inicioPrueba: 1_000,
    horaServidor: 1_000,
    estado: { pagoConfirmadoAlgunaVez: true, proActivo: true, exento: false, finGracia: null },
  });
  await store.cargar('cuenta-a');
  assert.equal(store.acceso?.puedeGenerarSalida, true);
  assert.equal(store.acceso?.puedeGestionarCopias, true);
  simulado.cambiarRespuesta(null);
  await store.cargar('cuenta-a');
  assert.equal(store.acceso?.puedeGestionarCopias, true);
  await store.cargar('cuenta-b');
  assert.equal(store.acceso, null);
  store.limpiar();
});
