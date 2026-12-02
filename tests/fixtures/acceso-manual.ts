import { createApp, defineComponent, h, type Component } from 'vue';
import { createPinia } from 'pinia';
import { createRouter, createWebHashHistory } from 'vue-router';
import { Quasar, Notify, Dialog } from 'quasar';
import * as elementosQuasar from 'quasar';
import 'quasar/dist/quasar.css';
import '@quasar/extras/material-icons/material-icons.css';
import '../../src/css/Variables.css';
import '../../src/css/app.css';
import App from '../../src/App.vue';
import routes from '../../src/router/routes';
import { useAutenticacionStore } from '../../src/stores/autenticacion';
import { useAccesoManualStore } from '../../src/stores/accesoManual';
import { resolverAccesoManual } from '../../src/dominio/accesoManual';

const pinia = createPinia();
const router = createRouter({ history: createWebHashHistory(), routes });
const aplicacion = createApp(
  defineComponent({
    setup() {
      const autenticacion = useAutenticacionStore(pinia);
      const manual = useAccesoManualStore(pinia);
      autenticacion.inicializada = true;
      autenticacion.usuario = {
        id: 'cuenta-ficticia',
        nombre: 'Prueba',
        correo: null,
        correoVerificado: true,
        proveedores: [],
        proveedor: 'firebase',
      };
      function seleccionar(tipo: 'prueba' | 'activo' | 'vencido' | 'gratis') {
        const hora = 1_000_000;
        const pago = tipo === 'activo' || tipo === 'vencido';
        manual.acceso = resolverAccesoManual(
          tipo === 'gratis' ? 0 : hora,
          {
            pagoConfirmadoAlgunaVez: pago,
            proActivo: tipo === 'activo',
            exento: false,
            finGracia: null,
          },
          hora + (tipo === 'gratis' ? 8 * 86400000 : 0),
          hora + (tipo === 'gratis' ? 8 * 86400000 : 0),
        );
      }
      seleccionar('prueba');
      return () =>
        h('div', [
          h(
            'nav',
            {
              'aria-label': 'Estados ficticios',
              style: 'position:fixed;top:60px;left:0;z-index:10000;background:white;color:black',
            },
            [
              ...(['prueba', 'activo', 'vencido', 'gratis'] as const).map((tipo) =>
                h(
                  'button',
                  { type: 'button', onClick: () => seleccionar(tipo) },
                  `Simular ${tipo}`,
                ),
              ),
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => {
                    const boton = [
                      ...document.querySelectorAll<HTMLButtonElement>(
                        '.navegacion-configuracion__item',
                      ),
                    ].find((elemento) => elemento.textContent?.includes('Copias de seguridad'));
                    boton?.click();
                  },
                },
                'Ir a copias',
              ),
            ],
          ),
          h(App),
        ]);
    },
  }),
);
for (const [nombre, componente] of Object.entries(elementosQuasar))
  if (/^Q[A-Z]/.test(nombre) && typeof componente === 'object')
    aplicacion.component(nombre, componente as Component);
aplicacion
  .use(pinia)
  .use(router)
  .use(Quasar, { config: { dark: true }, plugins: { Notify, Dialog } })
  .mount('#app');
