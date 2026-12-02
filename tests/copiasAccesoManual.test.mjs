import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

let servidor;
let ServicioRespaldo;
let simulado;
let firebaseSimulado;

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
            return "let uid = 'sintetico'; export const cambiarCuenta = valor => { uid = valor; }; export const estaFirebaseConfigurado = () => true; export const obtenerFirebase = () => ({ autenticacion: { currentUser: { uid } } });";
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
  firebaseSimulado = await servidor.ssrLoadModule('\0firebase-copia-manual');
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

test('interrumpe la copia si se retira el permiso durante la lectura', async () => {
  let lecturas = 0;
  const repositorio = {
    obtenerTodos: async () => {
      lecturas += 1;
      simulado.establecerPermiso(false);
      return [];
    },
  };
  const configuracion = { obtenerGuardada: async () => null };
  const servicio = new ServicioRespaldo(repositorio, repositorio, repositorio, configuracion);
  simulado.establecerPermiso(true);
  await assert.rejects(servicio.generarRespaldo(true), /primer pago/);
  assert.equal(lecturas, 1);
});

test('interrumpe la copia si cambia la cuenta durante la lectura', async () => {
  let lecturas = 0;
  const repositorio = {
    obtenerTodos: async () => {
      lecturas += 1;
      firebaseSimulado.cambiarCuenta('otra-cuenta');
      return [];
    },
  };
  const configuracion = { obtenerGuardada: async () => null };
  const servicio = new ServicioRespaldo(repositorio, repositorio, repositorio, configuracion);
  simulado.establecerPermiso(true);
  firebaseSimulado.cambiarCuenta('sintetico');
  await assert.rejects(servicio.generarRespaldo(true), /sesión cambió/);
  assert.equal(lecturas, 1);
});

test('detiene la importación si el permiso se pierde entre grupos', async () => {
  firebaseSimulado.cambiarCuenta('sintetico');
  simulado.establecerPermiso(true);
  let escriturasPosteriores = 0;
  const clientes = {
    obtenerTodos: async () => [],
    agregarFaltantes: async () => {
      simulado.establecerPermiso(false);
      return 0;
    },
  };
  const otros = {
    obtenerTodos: async () => [],
    agregarFaltantes: async () => {
      escriturasPosteriores += 1;
      return 0;
    },
  };
  const configuracion = { obtenerGuardada: async () => null };
  const servicio = new ServicioRespaldo(clientes, otros, otros, configuracion);
  const copia = await servicio.generarRespaldo(true);
  const vista = await servicio.previsualizarImportacion(JSON.stringify(copia), true);
  await assert.rejects(servicio.importarFaltantes(vista.respaldo, vista.resumen, true), {
    name: 'Error',
    message: /importación se interrumpió/,
  });
  assert.equal(escriturasPosteriores, 0);
});
