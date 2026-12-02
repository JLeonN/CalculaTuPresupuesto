import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import { useAutenticacionStore } from '@/stores/autenticacion';
import { useSuscripcionStore } from '@/stores/suscripcion';
import { useAccesoManualStore } from '@/stores/accesoManual';
import { ACCESO_MANUAL_HABILITADO } from '@/configuracion/configuracionSuscripcion';
import {
  NUMERO_WHATSAPP_SOPORTE,
  obtenerEnlaceSoporteWhatsapp,
} from '@/configuracion/configuracionSoporte';

export function useAccesoSalida() {
  const autenticacion = useAutenticacionStore();
  const suscripcion = useSuscripcionStore();
  const router = useRouter();
  const $q = useQuasar();
  function solicitarAccesoSalida(): void {
    if (!autenticacion.estaAutenticado) {
      autenticacion.solicitarInicioSesion();
      return;
    }
    if (ACCESO_MANUAL_HABILITADO) {
      const accesoManual = useAccesoManualStore();
      const necesitaConexion = !accesoManual.disponible || accesoManual.acceso?.necesitaConexion;
      const enlaceSoporte = obtenerEnlaceSoporteWhatsapp(NUMERO_WHATSAPP_SOPORTE);
      $q.notify({
        message: necesitaConexion
          ? 'Conectate a internet para verificar tu acceso.'
          : 'Para recuperar las funciones Pro, contactá con soporte.',
        position: 'top',
        classes: 'notificacion-error',
        ...(!necesitaConexion && enlaceSoporte
          ? {
              actions: [
                {
                  label: 'WhatsApp',
                  handler: () => {
                    window.open(enlaceSoporte, '_blank', 'noopener,noreferrer');
                  },
                },
              ],
            }
          : {}),
      });
      return;
    }
    if (
      suscripcion.estado.tipo === 'pendiente' ||
      (suscripcion.error && !suscripcion.acceso.puedeGenerarSalida)
    ) {
      $q.notify({
        message: 'Conectate para verificar tu suscripción e intentá nuevamente.',
        position: 'top',
        classes: 'notificacion-error',
      });
      return;
    }
    $q.notify({
      message: 'Para descargar, enviar o imprimir presupuestos necesitás Pro.',
      position: 'top',
      actions: [
        {
          label: 'Ver suscripción',
          handler: () => {
            void router.push({ path: '/configuracion', query: { seccion: 'suscripcion' } });
          },
        },
      ],
    });
  }
  return { solicitarAccesoSalida };
}
