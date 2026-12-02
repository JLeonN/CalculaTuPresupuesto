import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

let servidor;
let ServicioRespaldo;
let simulado;

before(async () => {
  const modulos = {
    '@/configuracion/configuracionSuscripcion': '\0config-copia-manual',
    '@/configuracion/firebase': '\0firebase-copia-manual',
    '@/stores/accesoManual': '\0estado-copia-manual',
  };
  servidor = await createServer({
    configFile: false,
    envFile: false,
    optimizeDeps: { noDiscovery: true },
    plugins: [
      {
        name: 'copias-manuales-aisladas',
        resolveId(id) {
          return Object.values(modulos).includes(id) ? id : null;
        },
        load(id) {
          if (id === '\0config-copia-manual')
            return 'export const ACCESO_MANUAL_HABILITADO = true;';
          if (id === '\0firebase-copia-manual')
            return "export const estaFirebaseConfigurado = () => true; export const obtenerFirebase = () => ({ autenticacion: { currentUser: { uid: 'sintetico' } } });";
          if (id === '\0estado-copia-manual')
            return `
          let permitido = false;
          export function establecerPermiso(valor) { permitido = valor; }
          export function useAccesoManualStore() { return { acceso: { puedeGestionarCopias: permitido } }; }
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
  ({ ServicioRespaldo } = await servidor.ssrLoadModule(
    '/src/servicios/respaldo/ServicioRespaldo.ts',
  ));
  simulado = await servidor.ssrLoadModule('\0estado-copia-manual');
});

after(async () => {
  await servidor?.close();
});

test('el servicio bloquea la copia antes de leer datos si no consta un pago', async () => {
  let lecturas = 0;
  const repositorio = {
    obtenerTodos: async () => {
      lecturas += 1;
      return [];
    },
  };
  const configuracion = { obtenerGuardada: async () => null };
  const servicio = new ServicioRespaldo(repositorio, repositorio, repositorio, configuracion);
  simulado.establecerPermiso(false);
  await assert.rejects(servicio.generarRespaldo(true), /primer pago/);
  await assert.rejects(servicio.previsualizarImportacion('{}', true), /primer pago/);
  await assert.rejects(servicio.importarFaltantes({}, {}, true), /primer pago/);
  assert.equal(lecturas, 0);
  simulado.establecerPermiso(true);
  const copia = await servicio.generarRespaldo(true);
  assert.equal(copia.datos.clientes.length, 0);
  assert.equal(lecturas, 3);
});
