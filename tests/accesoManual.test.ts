import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import {
  DURACION_PRUEBA_MS,
  DURACION_GRACIA_MS,
  LIMITE_SIN_CONEXION_MS,
  resolverAccesoManual,
  type EstadoComercialManual,
} from '../src/dominio/accesoManual';

const inicio = 1_000_000;
const sinPago: EstadoComercialManual = {
  pagoConfirmadoAlgunaVez: false,
  proActivo: false,
  exento: false,
  finGracia: null,
};

test('la prueba y las copias dependen de permisos distintos', () => {
  const prueba = resolverAccesoManual(inicio, sinPago, inicio, inicio);
  assert.equal(prueba.puedeGenerarSalida, true);
  assert.equal(prueba.puedeGestionarCopias, false);
  const vencida = resolverAccesoManual(
    inicio,
    sinPago,
    inicio + DURACION_PRUEBA_MS,
    inicio + DURACION_PRUEBA_MS,
  );
  assert.equal(vencida.puedeGenerarSalida, false);
  assert.equal(vencida.puedeGestionarCopias, false);
});

test('los límites de prueba y gracia se aplican al instante exacto', () => {
  const finPrueba = inicio + DURACION_PRUEBA_MS;
  assert.equal(
    resolverAccesoManual(inicio, sinPago, finPrueba - 1, finPrueba - 1).puedeGenerarSalida,
    true,
  );
  assert.equal(
    resolverAccesoManual(inicio, sinPago, finPrueba, finPrueba).puedeGenerarSalida,
    false,
  );
  const finGracia = finPrueba + DURACION_GRACIA_MS;
  const estado = { ...sinPago, pagoConfirmadoAlgunaVez: true, finGracia };
  assert.equal(
    resolverAccesoManual(inicio, estado, finGracia - 1, finGracia - 1).puedeGenerarSalida,
    true,
  );
  assert.equal(
    resolverAccesoManual(inicio, estado, finGracia, finGracia).puedeGenerarSalida,
    false,
  );
});

test('una exención confirmada conserva las copias aunque el reloj sea inválido', () => {
  const exento = { ...sinPago, exento: true };
  const acceso = resolverAccesoManual(inicio, exento, inicio, Number.NaN);
  assert.equal(acceso.puedeGestionarCopias, true);
  assert.equal(acceso.puedeGenerarSalida, false);
  assert.equal(acceso.necesitaConexion, true);
});

test('el pago habilita copias de forma permanente y la gracia vence', () => {
  const pago = { ...sinPago, pagoConfirmadoAlgunaVez: true, proActivo: true };
  assert.equal(resolverAccesoManual(inicio, pago, inicio, inicio).puedeGestionarCopias, true);
  const gracia = { ...pago, proActivo: false, finGracia: inicio + 100 };
  assert.equal(resolverAccesoManual(inicio, gracia, inicio, inicio + 99).puedeGenerarSalida, true);
  const vencida = resolverAccesoManual(inicio, gracia, inicio, inicio + 100);
  assert.equal(vencida.puedeGenerarSalida, false);
  assert.equal(vencida.puedeGestionarCopias, true);
});

test('después de cinco días sin verificación se pide conexión', () => {
  const pago = { ...sinPago, pagoConfirmadoAlgunaVez: true, proActivo: true };
  assert.equal(
    resolverAccesoManual(inicio, pago, inicio, inicio + LIMITE_SIN_CONEXION_MS - 1)
      .puedeGenerarSalida,
    true,
  );
  const acceso = resolverAccesoManual(inicio, pago, inicio, inicio + LIMITE_SIN_CONEXION_MS);
  assert.equal(acceso.puedeGenerarSalida, false);
  assert.equal(acceso.puedeGestionarCopias, true);
  assert.equal(acceso.necesitaConexion, true);
});
