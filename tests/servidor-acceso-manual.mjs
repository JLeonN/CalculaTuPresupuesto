import { createServer } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';

const modulos = {
  '@/configuracion/configuracionSoporte': `export const NUMERO_WHATSAPP_SOPORTE = '+59891234567'; export function obtenerEnlaceSoporteWhatsapp(numero) { return numero ? 'https://wa.me/59891234567?text=consulta' : null; }`,
  '@/configuracion/configuracionSuscripcion':
    'export const SUSCRIPCION_HABILITADA = false; export const ACCESO_MANUAL_HABILITADO = true;',
  '@/configuracion/firebase': `export const estaFirebaseConfigurado = () => false; export const obtenerFirebase = () => { throw new Error('Firebase bloqueado en esta vista'); };`,
  '@/servicios/suscripcion/accesoManualFirebase': `export const iniciarPruebaManual = async () => { throw new Error('Bloqueado'); }; export const consultarAccesoManual = iniciarPruebaManual;`,
  '@/repositorios/almacenamiento/crearAlmacenamientoAplicacion': `const datos = new Map(); export const crearAlmacenamientoAplicacion = () => ({ obtener: async clave => datos.get(clave) ?? null, guardar: async (clave, valor) => { datos.set(clave, valor); }, eliminar: async clave => { datos.delete(clave); } });`,
  '@/composables/usePublicidad': `import { ref } from 'vue'; export const usePublicidad = () => ({ altoBanner: ref(0), mostrarOpcionesPrivacidad: ref(false), iniciarPublicidad: async () => {}, detenerPublicidad: async () => {}, abrirOpcionesPrivacidad: async () => {} });`,
  '@/components/ModalActualizacion.vue': 'export default { render: () => null };',
};
const alias = Object.fromEntries(Object.keys(modulos).map((nombre) => [nombre, `\0${nombre}`]));
const servidor = await createServer({
  root: fileURLToPath(new URL('./fixtures/', import.meta.url)),
  configFile: false,
  envFile: false,
  optimizeDeps: { noDiscovery: true },
  publicDir: false,
  plugins: [
    {
      name: 'acceso-manual-ficticio',
      resolveId(id) {
        return Object.values(alias).includes(id) ? id : null;
      },
      load(id) {
        const nombre = Object.keys(alias).find((clave) => alias[clave] === id);
        return nombre ? modulos[nombre] : null;
      },
    },
    vue(),
  ],
  resolve: {
    alias: [
      ...Object.entries(alias).map(([find, replacement]) => ({ find, replacement })),
      { find: '@', replacement: fileURLToPath(new URL('../src/', import.meta.url)) },
    ],
  },
  server: { host: '127.0.0.1', port: 4178, strictPort: true, hmr: false },
});
await servidor.listen();
console.log('Vista ficticia lista en http://127.0.0.1:4178/acceso-manual.html#/configuracion');
