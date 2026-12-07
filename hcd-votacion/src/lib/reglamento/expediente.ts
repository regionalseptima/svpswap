/**
 * Número de expediente: número correlativo, letra(s) de la iniciativa y año.
 * Ej.: 1234-D-2026 (D = Concejales), 567-I-2026, 12-AM-2026.
 * El significado de cada letra depende de cada Concejo; acá solo se valida la forma.
 */
export const PATRON_EXPEDIENTE = /^(\d{1,5})-([A-Z]{1,3})-(\d{4})$/;

export function normalizarNumeroExpediente(entrada: string): string {
  return entrada.trim().toUpperCase().replace(/\s+/g, "").replace(/[–—_/]/g, "-");
}

export function esNumeroExpedienteValido(numero: string): boolean {
  return PATRON_EXPEDIENTE.test(numero);
}
