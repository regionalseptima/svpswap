"use server";

import { exigirRol } from "@/lib/auth/sesion";
import { falla, type Resultado as R } from "@/lib/errores";
import { calcularResultado, normalizarReglamento, type ConteoVotos, type Opcion, type ReglaMayoria, type Resultado } from "@/lib/reglamento";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServidor } from "@/lib/supabase/servidor";

interface DatosResultado {
  reglamento: unknown;
  regla: ReglaMayoria;
  totalCuerpo: number;
  presentes: number;
  presidenciaPresente: boolean;
  votos: ConteoVotos;
  votoPresidencia: Opcion | null;
  desempate: "afirmativo" | "negativo" | null;
}

/** Calcula con la lógica testeada (src/lib/reglamento) y guarda con la clave de servidor. */
async function calcularYRegistrar(votacionId: string, datos: DatosResultado): Promise<Resultado> {
  const resultado = calcularResultado({
    reglamento: normalizarReglamento(datos.reglamento),
    regla: datos.regla,
    totalCuerpo: datos.totalCuerpo,
    presentes: datos.presentes,
    presidenciaPresente: datos.presidenciaPresente,
    votos: datos.votos,
    votoPresidencia: datos.votoPresidencia,
    desempate: datos.desempate,
  });
  const { error } = await supabaseAdmin().rpc("registrar_resultado", {
    p_votacion: votacionId,
    p_resultado: resultado as never,
  });
  if (error) throw error;
  return resultado;
}

export async function cerrarVotacion(votacionId: string): Promise<R<Resultado>> {
  await exigirRol("admin", "presidencia");
  const sb = await supabaseServidor();
  // El cierre (con el control de rol y quórum) lo hace la base con la sesión del usuario.
  const { data, error } = await sb.rpc("cerrar_votacion", { p_votacion: votacionId });
  if (error) return falla(error);
  try {
    return { ok: true, datos: await calcularYRegistrar(votacionId, data as unknown as DatosResultado) };
  } catch (e) {
    return falla(e as Error);
  }
}

export async function desempatar(votacionId: string, opcion: "afirmativo" | "negativo"): Promise<R<Resultado>> {
  await exigirRol("admin", "presidencia");
  const sb = await supabaseServidor();
  const { error } = await sb.rpc("registrar_desempate", { p_votacion: votacionId, p_opcion: opcion });
  if (error) return falla(error);
  return recalcular(votacionId);
}

/** Por si el cálculo se interrumpió después del cierre: lo vuelve a hacer. */
export async function recalcular(votacionId: string): Promise<R<Resultado>> {
  await exigirRol("admin", "presidencia");
  const sb = await supabaseServidor();
  const { data, error } = await sb.rpc("datos_resultado", { p_votacion: votacionId });
  if (error) return falla(error);
  try {
    return { ok: true, datos: await calcularYRegistrar(votacionId, data as unknown as DatosResultado) };
  } catch (e) {
    return falla(e as Error);
  }
}
