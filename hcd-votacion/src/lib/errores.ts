import type { PostgrestError } from "@supabase/supabase-js";

export type Resultado<T = undefined> = { ok: true; datos?: T } | { ok: false; error: string };

/** Traduce errores de Postgres/PostgREST a mensajes para el usuario. */
export function mensajeError(e: PostgrestError | Error | null | undefined): string {
  if (!e) return "Ocurrió un error inesperado.";
  const pe = e as PostgrestError;
  switch (pe.code) {
    case "23505":
      if (pe.message.includes("expedientes_numero")) return "Ya existe un expediente con ese número.";
      if (pe.message.includes("sesiones_periodo")) return "Ya existe una sesión de ese tipo con ese número en el período.";
      return "Ya existe un registro con esos datos.";
    case "23503":
      return "No se puede borrar: está siendo usado en otra parte (por ejemplo, en una sesión).";
    case "23514":
      if (pe.message.includes("numero")) return "El número de expediente no tiene el formato correcto (ej.: 1234-D-2026).";
      if (pe.message.includes("color")) return "El color no es válido.";
      return "Algún dato no cumple el formato esperado.";
    case "42501":
      return pe.message.startsWith("new row violates") || pe.message.startsWith("permission denied")
        ? "No tenés permiso para hacer esto."
        : pe.message;
    case "P0001":
      return pe.message;
  }
  return pe.message || "Ocurrió un error inesperado.";
}

export function falla(e: PostgrestError | Error | null | undefined): { ok: false; error: string } {
  return { ok: false, error: mensajeError(e) };
}
