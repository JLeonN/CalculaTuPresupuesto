export const DURACION_PRUEBA_MS = 7 * 24 * 60 * 60 * 1000;
export const DURACION_GRACIA_MS = 3 * 24 * 60 * 60 * 1000;
export const LIMITE_SIN_CONEXION_MS = 5 * 24 * 60 * 60 * 1000;

export interface EstadoComercialManual {
  pagoConfirmadoAlgunaVez: boolean;
  proActivo: boolean;
  exento: boolean;
  finGracia: number | null;
}

export interface AccesoManual {
  puedeGenerarSalida: boolean;
  puedeGestionarCopias: boolean;
  mostrarMarca: boolean;
  mostrarPublicidad: boolean;
  necesitaConexion: boolean;
}

export function resolverAccesoManual(
  inicioPrueba: number,
  estado: EstadoComercialManual,
  horaConfirmada: number,
  horaEvaluada: number,
): AccesoManual {
  const tiempoValido =
    Number.isSafeInteger(inicioPrueba) &&
    inicioPrueba >= 0 &&
    Number.isSafeInteger(horaConfirmada) &&
    horaConfirmada >= 0 &&
    Number.isSafeInteger(horaEvaluada) &&
    horaEvaluada >= horaConfirmada;
  const necesitaConexion = !tiempoValido || horaEvaluada - horaConfirmada >= LIMITE_SIN_CONEXION_MS;
  const pruebaVigente =
    tiempoValido &&
    !estado.pagoConfirmadoAlgunaVez &&
    horaEvaluada < inicioPrueba + DURACION_PRUEBA_MS;
  const graciaVigente =
    tiempoValido && estado.finGracia !== null && horaEvaluada < estado.finGracia;
  const vigente =
    !necesitaConexion && (estado.exento || estado.proActivo || graciaVigente || pruebaVigente);
  return {
    puedeGenerarSalida: vigente,
    puedeGestionarCopias: estado.exento || estado.pagoConfirmadoAlgunaVez,
    mostrarMarca: !vigente,
    mostrarPublicidad: !vigente && !necesitaConexion,
    necesitaConexion,
  };
}
