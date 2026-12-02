import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { resolverAccesoManual, type EstadoComercialManual } from '@/dominio/accesoManual';
import { obtenerFirebase } from '@/configuracion/firebase';
import { consultarAccesoManual } from '@/servicios/suscripcion/accesoManualFirebase';
import {
  calcularTiempoTranscurrido,
  obtenerReferenciaRelojAndroid,
  type ReferenciaRelojAndroid,
} from '@/servicios/suscripcion/relojAndroid';

interface ReferenciaManual {
  uid: string;
  proyecto: string;
  inicioPrueba: number;
  horaServidor: number;
  estado: EstadoComercialManual;
  reloj: ReferenciaRelojAndroid;
}
const CLAVE = 'calcula-tu-presupuesto:acceso-manual-v1';

function interpretarReferencia(
  valor: string | null,
  uid: string,
  proyecto: string,
): ReferenciaManual | null {
  try {
    const dato: unknown = JSON.parse(valor ?? 'null');
    if (!dato || typeof dato !== 'object') return null;
    const r = dato as ReferenciaManual;
    if (
      r.uid !== uid ||
      r.proyecto !== proyecto ||
      !r.estado ||
      !r.reloj ||
      !Number.isSafeInteger(r.inicioPrueba) ||
      r.inicioPrueba < 0 ||
      !Number.isSafeInteger(r.horaServidor) ||
      r.horaServidor < 0 ||
      typeof r.estado.pagoConfirmadoAlgunaVez !== 'boolean' ||
      typeof r.estado.proActivo !== 'boolean' ||
      typeof r.estado.exento !== 'boolean' ||
      !(
        r.estado.finGracia === null ||
        (Number.isSafeInteger(r.estado.finGracia) && r.estado.finGracia >= 0)
      ) ||
      !Number.isSafeInteger(r.reloj.arranques) ||
      r.reloj.arranques < 0 ||
      !Number.isSafeInteger(r.reloj.milisegundosTranscurridos) ||
      r.reloj.milisegundosTranscurridos < 0
    )
      return null;
    return r;
  } catch {
    return null;
  }
}

export const useAccesoManualStore = defineStore('accesoManual', () => {
  const uid = ref<string | null>(null);
  const cargando = ref(false);
  const error = ref<string | null>(null);
  const acceso = ref<ReturnType<typeof resolverAccesoManual> | null>(null);
  const disponible = computed(() => acceso.value !== null);
  let generacion = 0;
  let intervalo: ReturnType<typeof setInterval> | null = null;
  let colaPersistencia: Promise<void> = Promise.resolve();
  let referenciaWeb: {
    uid: string;
    inicioPrueba: number;
    horaServidor: number;
    estado: EstadoComercialManual;
    inicioMonotono: number;
  } | null = null;

  function limpiar(): void {
    generacion += 1;
    uid.value = null;
    acceso.value = null;
    error.value = null;
    cargando.value = false;
    if (intervalo) clearInterval(intervalo);
    intervalo = null;
    referenciaWeb = null;
  }

  async function cargar(id: string): Promise<void> {
    const webAnterior = uid.value === id ? referenciaWeb : null;
    limpiar();
    uid.value = id;
    const actual = generacion;
    const android = Capacitor.getPlatform() === 'android';
    const proyecto = obtenerFirebase().aplicacion.options.projectId ?? '';
    cargando.value = true;
    try {
      const reloj = android ? await obtenerReferenciaRelojAndroid() : null;
      const confirmado = await consultarAccesoManual(id);
      if (actual !== generacion) return;
      const inicioMonotono = performance.now();
      if (android && reloj) {
        const referencia: ReferenciaManual = { uid: id, proyecto, ...confirmado, reloj };
        const pendiente = colaPersistencia.then(async () => {
          if (actual === generacion)
            await Preferences.set({ key: CLAVE, value: JSON.stringify(referencia) });
        });
        colaPersistencia = pendiente.catch(() => {});
        await pendiente;
        if (actual !== generacion) return;
        await evaluarAndroid(referencia, actual);
        intervalo = setInterval(() => {
          void evaluarAndroid(referencia, actual);
        }, 1000);
      } else {
        referenciaWeb = { uid: id, ...confirmado, inicioMonotono };
        const evaluar = () => {
          if (actual !== generacion) return;
          const transcurrido = Math.max(0, Math.floor(performance.now() - inicioMonotono));
          acceso.value = resolverAccesoManual(
            confirmado.inicioPrueba,
            confirmado.estado,
            confirmado.horaServidor,
            confirmado.horaServidor + transcurrido,
          );
        };
        evaluar();
        intervalo = setInterval(evaluar, 1000);
      }
    } catch {
      if (actual !== generacion) return;
      if (android) {
        await colaPersistencia;
        if (actual !== generacion) return;
        const guardado = await Preferences.get({ key: CLAVE });
        if (actual !== generacion) return;
        const referencia = interpretarReferencia(guardado.value, id, proyecto);
        if (referencia) {
          await evaluarAndroid(referencia, actual);
          if (actual !== generacion) return;
          intervalo = setInterval(() => {
            void evaluarAndroid(referencia, actual);
          }, 1000);
        }
      } else if (webAnterior) {
        referenciaWeb = webAnterior;
        const evaluar = () => {
          if (actual !== generacion) return;
          const transcurrido = Math.max(
            0,
            Math.floor(performance.now() - webAnterior.inicioMonotono),
          );
          acceso.value = resolverAccesoManual(
            webAnterior.inicioPrueba,
            webAnterior.estado,
            webAnterior.horaServidor,
            webAnterior.horaServidor + transcurrido,
          );
        };
        evaluar();
        intervalo = setInterval(evaluar, 1000);
      }
      error.value = 'Conectate para verificar el acceso. Tus datos permanecen guardados.';
    } finally {
      if (actual === generacion) cargando.value = false;
    }
  }

  async function evaluarAndroid(referencia: ReferenciaManual, actual: number): Promise<void> {
    try {
      const reloj = await obtenerReferenciaRelojAndroid();
      const transcurrido = calcularTiempoTranscurrido(referencia.reloj, reloj);
      if (actual !== generacion) return;
      if (transcurrido === null) throw new Error('Reloj no verificable.');
      acceso.value = resolverAccesoManual(
        referencia.inicioPrueba,
        referencia.estado,
        referencia.horaServidor,
        referencia.horaServidor + transcurrido,
      );
    } catch {
      if (actual === generacion) {
        // El derecho permanente a copias no depende de comprobar el reloj.
        acceso.value = resolverAccesoManual(
          referencia.inicioPrueba,
          referencia.estado,
          referencia.horaServidor,
          NaN,
        );
        error.value = 'Conectate para verificar el acceso. Tus datos permanecen guardados.';
      }
    }
  }
  return { uid, cargando, error, acceso, disponible, cargar, limpiar };
});
