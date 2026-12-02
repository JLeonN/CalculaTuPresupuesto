import { crearEnlaceWhatsapp, normalizarNumeroWhatsapp } from '@/dominio/whatsapp';

/** Completar con el número de soporte y su código de país cuando esté disponible. */
export const NUMERO_WHATSAPP_SOPORTE = '';

export function obtenerEnlaceSoporteWhatsapp(numero: string): string | null {
  if (!numero.trim()) return null;
  const normalizado = normalizarNumeroWhatsapp(numero);
  if (!/^\d{8,15}$/.test(normalizado)) return null;
  return crearEnlaceWhatsapp(normalizado, 'Hola, necesito ayuda con Calcula tu presupuesto.');
}
