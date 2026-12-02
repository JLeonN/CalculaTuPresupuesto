import { test } from 'node:test';
import assert from 'node:assert/strict';
import { obtenerEnlaceSoporteWhatsapp } from '../src/configuracion/configuracionSoporte';

test('el soporte se habilita solo con un número válido', () => {
  assert.equal(obtenerEnlaceSoporteWhatsapp(''), null);
  assert.equal(obtenerEnlaceSoporteWhatsapp('abc'), null);
  assert.equal(obtenerEnlaceSoporteWhatsapp('+1'), null);
  const enlace = obtenerEnlaceSoporteWhatsapp('+598 91 234 567');
  assert.ok(enlace);
  assert.ok(enlace.startsWith('https://wa.me/59891234567?text='));
  assert.match(decodeURIComponent(enlace), /necesito ayuda/);
});
